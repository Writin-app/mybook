import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDownTrayIcon, ArrowLeftIcon, PlusIcon, SwatchIcon } from '@heroicons/react/24/outline'
import { RedoIcon, UndoIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import Konva from 'konva'
import { Layer, Line, Rect, Stage, Transformer } from 'react-konva'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'

import { db } from '../../database/db'
import { fileRepository } from '../../database/repositories'
import { useAutosave } from '../../hooks/useAutosave'
import type { CanvasDocument, CanvasObject, CanvasPoint, CanvasShapeKind, CanvasTool, CanvasViewport } from '../../types/canvas'
import { parseCanvasDocument } from '../../types/canvas'
import { EditorStatus } from '../document-editor/EditorStatus'
import { Button } from '../ui/button'
import { CanvasObjectRenderer } from './CanvasObjectRenderer'
import { CanvasSelectionBar } from './CanvasSelectionBar'
import { CanvasToolbar } from './CanvasToolbar'
import {
  boxesIntersect,
  clampScale,
  computeFitViewport,
  computeWheelViewport,
  computeZoomAroundCenter,
  createCanvasObject,
  isEditableTarget,
  isObjectInsideFrame,
  mutateTableData,
  normalizeBox,
  normalizePencilPoints,
  uniqueId,
} from './canvasUtils'
import { useCanvasTools } from './useCanvasTools'

const SHAPE_TOOLS = new Set<CanvasShapeKind>([
  'rectangle',
  'rounded-rectangle',
  'circle',
  'ellipse',
  'triangle',
  'diamond',
  'polygon',
  'star',
  'line',
  'arrow',
])

type InlineEditorState =
  | { kind: 'text'; id: string; x: number; y: number; width: number; height: number }
  | { kind: 'frame'; id: string; x: number; y: number; width: number }
  | { kind: 'table-cell'; id: string; row: number; col: number; x: number; y: number; width: number; height: number }

export function WritinCanvasEditor({ fileId }: { fileId: string }) {
  const navigate = useNavigate()
  const file = useLiveQuery(async () => (await fileRepository.get(fileId)).data, [fileId])
  const documents = useLiveQuery(async () => db.files.filter((item) => item.type === 'document' && !item.isDeleted).toArray(), [])
  const { content, hydratedFileId, isHydrated, setContent, save, status } = useAutosave(file)

  const [canvas, setCanvas] = useState<CanvasDocument | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [history, setHistory] = useState<CanvasDocument[]>([])
  const [future, setFuture] = useState<CanvasDocument[]>([])
  const [inlineEditor, setInlineEditor] = useState<InlineEditorState | null>(null)
  const [inlineDraft, setInlineDraft] = useState('')
  const [viewportState, setViewportState] = useState<CanvasViewport>({ x: 0, y: 0, scale: 1 })
  const [isPanningState, setIsPanningState] = useState(false)
  const [marqueeBox, setMarqueeBox] = useState<{ x: number; y: number; width: number; height: number } | null>(null)
  const [draftShapeBox, setDraftShapeBox] = useState<{ start: CanvasPoint; end: CanvasPoint; type: CanvasShapeKind | 'frame' } | null>(null)
  const [drawingPoints, setDrawingPoints] = useState<CanvasPoint[] | null>(null)

  const stageRef = useRef<Konva.Stage>(null)
  const transformerRef = useRef<Konva.Transformer>(null)
  const layerRef = useRef<Konva.Layer>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [stageSize, setStageSize] = useState({ width: 800, height: 600 })

  const hydratedCanvasFileIdRef = useRef<string | null>(null)
  const lastSerializedRef = useRef<string>('')
  const viewportRef = useRef<CanvasViewport>({ x: 0, y: 0, scale: 1 })
  const viewportPersistTimeoutRef = useRef<number | null>(null)
  const isPanningRef = useRef(false)
  const lastPointerRef = useRef({ x: 0, y: 0 })
  const marqueeStartRef = useRef<CanvasPoint | null>(null)
  const dragSnapshotRef = useRef<CanvasDocument | null>(null)
  const frameChildrenRef = useRef<Map<string, { x: number; y: number }>>(new Map())
  const frameStartPosRef = useRef<{ x: number; y: number } | null>(null)
  const internalClipboardRef = useRef<CanvasObject[]>([])

  const tools = useCanvasTools({ isEditingText: Boolean(inlineEditor) })
  const { effectiveTool, selectedTool, selectTool, activeShape, setActiveShape, pencilColor, setPencilColor, pencilWidth, setPencilWidth, stickyColor, setStickyColor, activeStamp, setActiveStamp } = tools

  const syncGridBackground = useCallback((vp: CanvasViewport, gridVisible: boolean) => {
    const el = containerRef.current
    if (!el) return
    if (!gridVisible) {
      el.style.backgroundImage = 'none'
      return
    }
    el.style.backgroundImage = 'radial-gradient(circle, rgba(148,163,184,0.38) 1px, transparent 1px)'
    el.style.backgroundSize = `${20 * vp.scale}px ${20 * vp.scale}px`
    el.style.backgroundPosition = `${vp.x}px ${vp.y}px`
  }, [])

  const applyViewport = useCallback(
    (nextViewport: CanvasViewport, persistImmediately = false) => {
      const clamped: CanvasViewport = {
        x: nextViewport.x,
        y: nextViewport.y,
        scale: clampScale(nextViewport.scale),
      }
      viewportRef.current = clamped

      const stage = stageRef.current
      if (stage) {
        stage.position({ x: clamped.x, y: clamped.y })
        stage.scale({ x: clamped.scale, y: clamped.scale })
        stage.batchDraw()
      }

      syncGridBackground(clamped, canvas?.settings.gridVisible ?? true)
      setViewportState(clamped)

      if (viewportPersistTimeoutRef.current !== null) {
        window.clearTimeout(viewportPersistTimeoutRef.current)
        viewportPersistTimeoutRef.current = null
      }

      if (persistImmediately) {
        setCanvas((prev) => (prev ? { ...prev, viewport: clamped } : prev))
      } else {
        viewportPersistTimeoutRef.current = window.setTimeout(() => {
          viewportPersistTimeoutRef.current = null
          setCanvas((prev) => (prev ? { ...prev, viewport: viewportRef.current } : prev))
        }, 300)
      }
    },
    [canvas?.settings.gridVisible, syncGridBackground]
  )

  useEffect(() => {
    return () => {
      if (viewportPersistTimeoutRef.current !== null) {
        window.clearTimeout(viewportPersistTimeoutRef.current)
      }
    }
  }, [])

  // Hydrate canvas state ONLY once per file ID to avoid autosave <-> state feedback loops.
  useEffect(() => {
    if (!file || !isHydrated || hydratedFileId !== file.id) return
    if (hydratedCanvasFileIdRef.current === file.id) return
    const parsed = parseCanvasDocument(content, file.id, file.name)
    hydratedCanvasFileIdRef.current = file.id
    lastSerializedRef.current = JSON.stringify(parsed)
    viewportRef.current = parsed.viewport
    setViewportState(parsed.viewport)
    setCanvas(parsed)
    setSelectedIds([])
    setHistory([])
    setFuture([])
  }, [file, isHydrated, hydratedFileId, content])

  // Sync canvas changes to useAutosave without re-triggering hydration.
  useEffect(() => {
    if (!canvas || hydratedCanvasFileIdRef.current !== canvas.id) return
    const serialized = JSON.stringify(canvas)
    if (serialized === lastSerializedRef.current) return
    lastSerializedRef.current = serialized
    setContent(serialized)
  }, [canvas, setContent])

  // Sync document card titles when referenced documents are renamed.
  useEffect(() => {
    if (!canvas || !documents?.length) return
    const names = new Map(documents.map((doc) => [doc.id, doc.name]))
    let changed = false
    const objects = canvas.objects.map((object) => {
      if (object.type !== 'document' || !object.documentId) return object
      const name = names.get(object.documentId)
      if (!name || object.name === name) return object
      changed = true
      return { ...object, name, text: name, updatedAt: new Date().toISOString() }
    })
    if (changed) {
      setCanvas((prev) => (prev ? { ...prev, objects } : prev))
    }
  }, [documents, canvas])

  // Sync Stage transform & grid when Stage mounts or grid visibility toggles.
  useEffect(() => {
    const stage = stageRef.current
    if (stage) {
      stage.position({ x: viewportRef.current.x, y: viewportRef.current.y })
      stage.scale({ x: viewportRef.current.scale, y: viewportRef.current.scale })
      stage.batchDraw()
    }
    syncGridBackground(viewportRef.current, canvas?.settings.gridVisible ?? true)
  }, [canvas?.id, canvas?.settings.gridVisible, syncGridBackground])

  // Observe container resize.
  useEffect(() => {
    if (!containerRef.current) return
    const updateSize = () => {
      const rect = containerRef.current?.getBoundingClientRect()
      if (rect) {
        setStageSize({ width: Math.max(1, rect.width), height: Math.max(1, rect.height - 56) })
      }
    }
    updateSize()
    const observer = new ResizeObserver(updateSize)
    observer.observe(containerRef.current)
    return () => observer.disconnect()
  }, [canvas?.id])

  const commit = useCallback((next: CanvasDocument) => {
    setCanvas((current) => {
      if (!current) return next
      setHistory((items) => [...items.slice(-49), structuredClone(current)])
      setFuture([])
      return { ...next, viewport: viewportRef.current, updatedAt: new Date().toISOString() }
    })
  }, [])

  const undo = useCallback(() => {
    setHistory((items) => {
      if (!items.length) return items
      const previous = items.at(-1)
      if (!previous) return items
      setCanvas((current) => {
        if (current) {
          setFuture((f) => [structuredClone(current), ...f].slice(0, 50))
        }
        return { ...structuredClone(previous), viewport: viewportRef.current }
      })
      setSelectedIds([])
      return items.slice(0, -1)
    })
  }, [])

  const redo = useCallback(() => {
    setFuture((items) => {
      if (!items.length) return items
      const next = items[0]
      if (!next) return items
      setCanvas((current) => {
        if (current) {
          setHistory((h) => [...h.slice(-49), structuredClone(current)])
        }
        return { ...structuredClone(next), viewport: viewportRef.current }
      })
      setSelectedIds([])
      return items.slice(1)
    })
  }, [])

  // Update Konva Transformer nodes only when selection or object list changes (NOT on viewport pan/zoom).
  useEffect(() => {
    const stage = stageRef.current
    const transformer = transformerRef.current
    if (!stage || !transformer) return
    const nodes =
      effectiveTool === 'hand'
        ? []
        : selectedIds
            .map((id) => stage.findOne((node: Konva.Node) => node.id() === id))
            .filter((node): node is Konva.Node => Boolean(node))
    transformer.nodes(nodes)
    transformer.getLayer()?.batchDraw()
  }, [selectedIds, canvas?.objects, effectiveTool])

  const closeCanvas = async () => {
    await save()
    navigate(file?.folderId ? `/folders/${file.folderId}` : '/home')
  }

  const getCanvasPoint = useCallback((clientPoint?: { x: number; y: number }): CanvasPoint => {
    const stage = stageRef.current
    if (!stage) return { x: 0, y: 0 }
    const vp = viewportRef.current
    if (clientPoint) {
      const rect = stage.container().getBoundingClientRect()
      return {
        x: (clientPoint.x - rect.left - vp.x) / vp.scale,
        y: (clientPoint.y - rect.top - vp.y) / vp.scale,
      }
    }
    const pointer = stage.getPointerPosition()
    if (!pointer) return { x: (-vp.x + stageSize.width / 2) / vp.scale, y: (-vp.y + stageSize.height / 2) / vp.scale }
    return { x: (pointer.x - vp.x) / vp.scale, y: (pointer.y - vp.y) / vp.scale }
  }, [stageSize.height, stageSize.width])

  const updateObject = useCallback((id: string, changes: Partial<CanvasObject>, pushHistory = true) => {
    setCanvas((prev) => {
      if (!prev) return prev
      if (pushHistory) {
        setHistory((items) => [...items.slice(-49), structuredClone(prev)])
        setFuture([])
      }
      return {
        ...prev,
        objects: prev.objects.map((object) =>
          object.id === id ? { ...object, ...changes, updatedAt: new Date().toISOString() } : object
        ),
        updatedAt: new Date().toISOString(),
      }
    })
  }, [])

  const deleteSelected = useCallback(() => {
    if (!canvas || !selectedIds.length) return
    commit({ ...canvas, objects: canvas.objects.filter((object) => !selectedIds.includes(object.id)) })
    setSelectedIds([])
  }, [canvas, commit, selectedIds])

  const duplicateSelected = useCallback(() => {
    if (!canvas || !selectedIds.length) return
    const now = new Date().toISOString()
    const copies: CanvasObject[] = canvas.objects
      .filter((object) => selectedIds.includes(object.id))
      .map((object) => ({
        ...structuredClone(object),
        id: uniqueId(),
        x: object.x + 24,
        y: object.y + 24,
        createdAt: now,
        updatedAt: now,
      }))
    commit({ ...canvas, objects: [...canvas.objects, ...copies] })
    setSelectedIds(copies.map((object) => object.id))
  }, [canvas, commit, selectedIds])

  // Global keyboard shortcuts (excluding Spacebar, which is managed by useCanvasTools).
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (inlineEditor || isEditableTarget(event.target)) return

      const modifier = event.metaKey || event.ctrlKey
      const key = event.key.toLowerCase()

      if (modifier) {
        if (key === 'z') {
          event.preventDefault()
          if (event.shiftKey) redo()
          else undo()
          return
        }
        if (key === 'y') {
          event.preventDefault()
          redo()
          return
        }
        if (key === 'd') {
          event.preventDefault()
          duplicateSelected()
          return
        }
        if (key === 'a') {
          event.preventDefault()
          setSelectedIds(canvas?.objects.filter((o) => o.visible && !o.locked).map((o) => o.id) ?? [])
          return
        }
        if (key === 'c') {
          event.preventDefault()
          const selected = canvas?.objects.filter((o) => selectedIds.includes(o.id)) ?? []
          internalClipboardRef.current = structuredClone(selected)
          void navigator.clipboard?.writeText(JSON.stringify(selected)).catch(() => {})
          return
        }
        if (key === 'v') {
          event.preventDefault()
          const pasteObjects = (items: CanvasObject[]) => {
            if (!canvas || !items.length) return
            const now = new Date().toISOString()
            const copies = items.map((object) => ({
              ...structuredClone(object),
              id: uniqueId(),
              x: object.x + 24,
              y: object.y + 24,
              createdAt: now,
              updatedAt: now,
            }))
            commit({ ...canvas, objects: [...canvas.objects, ...copies] })
            setSelectedIds(copies.map((o) => o.id))
          }
          if (navigator.clipboard?.readText) {
            void navigator.clipboard
              .readText()
              .then((text) => {
                try {
                  const parsed = JSON.parse(text) as CanvasObject[]
                  if (Array.isArray(parsed) && parsed.length) {
                    pasteObjects(parsed)
                    return
                  }
                } catch {
                  // Fall back to internal clipboard
                }
                pasteObjects(internalClipboardRef.current)
              })
              .catch(() => pasteObjects(internalClipboardRef.current))
          } else {
            pasteObjects(internalClipboardRef.current)
          }
          return
        }
        return
      }

      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault()
        deleteSelected()
        return
      }

      if (event.key === 'Escape') {
        setDrawingPoints(null)
        setDraftShapeBox(null)
        setMarqueeBox(null)
        setSelectedIds([])
        selectTool('select')
        return
      }

      if (key === 'i') {
        event.preventDefault()
        fileInputRef.current?.click()
        return
      }

      const shortcuts: Record<string, CanvasTool> = {
        v: 'select',
        h: 'hand',
        p: 'pencil',
        n: 'sticky',
        s: 'shapes',
        t: 'text',
        f: 'frame',
        g: 'table',
      }
      const nextTool = shortcuts[key]
      if (nextTool) {
        event.preventDefault()
        selectTool(nextTool)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [canvas, commit, deleteSelected, duplicateSelected, inlineEditor, redo, selectTool, selectedIds, undo])

  const handleWheel = useCallback(
    (event: Konva.KonvaEventObject<WheelEvent>) => {
      event.evt.preventDefault()
      const stage = stageRef.current
      if (!stage) return
      const pointer = stage.getPointerPosition()
      if (!pointer) return
      const nextViewport = computeWheelViewport(viewportRef.current, pointer, {
        deltaX: event.evt.deltaX,
        deltaY: event.evt.deltaY,
        ctrlKey: event.evt.ctrlKey,
        metaKey: event.evt.metaKey,
        shiftKey: event.evt.shiftKey,
      })
      applyViewport(nextViewport, false)
    },
    [applyViewport]
  )

  const handleImageFile = useCallback(
    (imageFile: File, dropPoint?: CanvasPoint) => {
      if (!canvas) return
      const reader = new FileReader()
      reader.onload = () => {
        const src = String(reader.result)
        const probe = new window.Image()
        probe.onload = () => {
          const maxDim = 360
          const ratio = probe.naturalWidth && probe.naturalHeight ? probe.naturalWidth / probe.naturalHeight : 1.45
          let width = probe.naturalWidth || 320
          let height = probe.naturalHeight || 220
          if (width > maxDim || height > maxDim) {
            if (ratio >= 1) {
              width = maxDim
              height = Math.round(maxDim / ratio)
            } else {
              height = maxDim
              width = Math.round(maxDim * ratio)
            }
          }
          const point = dropPoint ?? getCanvasPoint()
          const imageObject = createCanvasObject(
            'image',
            { x: point.x - width / 2, y: point.y - height / 2, width, height },
            { imageSrc: src }
          )
          setCanvas((prev) => {
            if (!prev) return prev
            setHistory((items) => [...items.slice(-49), structuredClone(prev)])
            setFuture([])
            return { ...prev, objects: [...prev.objects, imageObject], updatedAt: new Date().toISOString() }
          })
          setSelectedIds([imageObject.id])
          selectTool('select')
        }
        probe.src = src
      }
      reader.readAsDataURL(imageFile)
    },
    [canvas, getCanvasPoint, selectTool]
  )

  const startPanning = (clientX: number, clientY: number) => {
    isPanningRef.current = true
    setIsPanningState(true)
    lastPointerRef.current = { x: clientX, y: clientY }
  }

  const movePanning = (clientX: number, clientY: number) => {
    if (!isPanningRef.current) return
    const dx = clientX - lastPointerRef.current.x
    const dy = clientY - lastPointerRef.current.y
    lastPointerRef.current = { x: clientX, y: clientY }
    const vp = viewportRef.current
    applyViewport({ ...vp, x: vp.x + dx, y: vp.y + dy }, false)
  }

  const stopPanning = () => {
    if (!isPanningRef.current) return
    isPanningRef.current = false
    setIsPanningState(false)
    applyViewport(viewportRef.current, true)
  }

  const handlePointerDown = (event: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    if (!canvas) return
    const isMouse = 'button' in event.evt
    const mouseEvt = event.evt as MouseEvent

    if (effectiveTool === 'hand' || (isMouse && mouseEvt.button === 1)) {
      const clientX = isMouse ? mouseEvt.clientX : (event.evt as TouchEvent).touches[0]?.clientX ?? 0
      const clientY = isMouse ? mouseEvt.clientY : (event.evt as TouchEvent).touches[0]?.clientY ?? 0
      startPanning(clientX, clientY)
      return
    }

    const pt = getCanvasPoint()

    if (effectiveTool === 'pencil') {
      setDrawingPoints([pt])
      return
    }

    if (effectiveTool === 'shapes' || SHAPE_TOOLS.has(effectiveTool as CanvasShapeKind) || effectiveTool === 'frame') {
      const targetType: CanvasShapeKind | 'frame' =
        effectiveTool === 'frame'
          ? 'frame'
          : SHAPE_TOOLS.has(effectiveTool as CanvasShapeKind)
            ? (effectiveTool as CanvasShapeKind)
            : activeShape
      setDraftShapeBox({ start: pt, end: pt, type: targetType })
      return
    }

    if (effectiveTool === 'sticky' || effectiveTool === 'text' || effectiveTool === 'table' || effectiveTool === 'stamp') {
      if (event.target !== event.target.getStage()) return
      const created = createCanvasObject(
        effectiveTool,
        { x: pt.x, y: pt.y },
        {
          stickyColor,
          stampId: activeStamp,
        }
      )
      commit({ ...canvas, objects: [...canvas.objects, created] })
      setSelectedIds([created.id])
      selectTool('select')
      return
    }

    if (effectiveTool === 'select' && event.target === event.target.getStage()) {
      marqueeStartRef.current = pt
      setMarqueeBox({ x: pt.x, y: pt.y, width: 0, height: 0 })
      if (!isMouse || !mouseEvt.shiftKey) {
        setSelectedIds([])
      }
    }
  }

  const handlePointerMove = (event: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    if (isPanningRef.current) {
      const isMouse = 'clientX' in event.evt
      const clientX = isMouse ? (event.evt as MouseEvent).clientX : (event.evt as TouchEvent).touches[0]?.clientX ?? lastPointerRef.current.x
      const clientY = isMouse ? (event.evt as MouseEvent).clientY : (event.evt as TouchEvent).touches[0]?.clientY ?? lastPointerRef.current.y
      movePanning(clientX, clientY)
      return
    }

    const pt = getCanvasPoint()

    if (drawingPoints) {
      const last = drawingPoints.at(-1)
      if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 1.5) {
        setDrawingPoints((prev) => (prev ? [...prev, pt] : [pt]))
      }
      return
    }

    if (draftShapeBox) {
      setDraftShapeBox((prev) => (prev ? { ...prev, end: pt } : null))
      return
    }

    if (marqueeStartRef.current) {
      setMarqueeBox(normalizeBox(marqueeStartRef.current, pt))
    }
  }

  const handlePointerUp = (event: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    if (isPanningRef.current) {
      stopPanning()
      return
    }

    if (drawingPoints && canvas) {
      const normalized = normalizePencilPoints(drawingPoints)
      setDrawingPoints(null)
      if (drawingPoints.length >= 2 || normalized.width > 4 || normalized.height > 4) {
        const strokeObj = createCanvasObject(
          'pencil',
          { x: normalized.x, y: normalized.y, width: normalized.width, height: normalized.height },
          { points: normalized.points, strokeColor: pencilColor, strokeWidth: pencilWidth }
        )
        commit({ ...canvas, objects: [...canvas.objects, strokeObj] })
        setSelectedIds([strokeObj.id])
      }
      return
    }

    if (draftShapeBox && canvas) {
      const { start, end, type } = draftShapeBox
      setDraftShapeBox(null)
      const isLineLike = type === 'line' || type === 'arrow'
      const dragDist = Math.hypot(end.x - start.x, end.y - start.y)

      let created: CanvasObject
      if (dragDist < 8) {
        created = createCanvasObject(type, { x: start.x, y: start.y })
      } else if (isLineLike) {
        const minX = Math.min(start.x, end.x)
        const minY = Math.min(start.y, end.y)
        const width = Math.max(4, Math.abs(end.x - start.x))
        const height = Math.max(4, Math.abs(end.y - start.y))
        created = createCanvasObject(
          type,
          { x: minX, y: minY, width, height },
          {
            points: [
              { x: start.x - minX, y: start.y - minY },
              { x: end.x - minX, y: end.y - minY },
            ],
          }
        )
      } else {
        const box = normalizeBox(start, end)
        if (type === 'circle') {
          const size = Math.max(box.width, box.height, 24)
          created = createCanvasObject(type, { x: box.x, y: box.y, width: size, height: size })
        } else {
          created = createCanvasObject(type, {
            x: box.x,
            y: box.y,
            width: Math.max(20, box.width),
            height: Math.max(20, box.height),
          })
        }
      }

      commit({ ...canvas, objects: [...canvas.objects, created] })
      setSelectedIds([created.id])
      selectTool('select')
      return
    }

    if (marqueeStartRef.current && canvas) {
      const box = marqueeBox
      marqueeStartRef.current = null
      setMarqueeBox(null)
      if (box && (box.width > 4 || box.height > 4)) {
        const hits = canvas.objects
          .filter((obj) => obj.visible && !obj.locked && boxesIntersect(box, { x: obj.x, y: obj.y, width: obj.width, height: obj.height }))
          .map((obj) => obj.id)
        const shiftKey = 'shiftKey' in event.evt && Boolean((event.evt as MouseEvent).shiftKey)
        setSelectedIds((prev) => (shiftKey ? Array.from(new Set([...prev, ...hits])) : hits))
      }
    }
  }

  const addDocumentObject = async () => {
    if (!canvas) return
    const liveFiles = await db.files.filter((item) => item.type === 'document' && !item.isDeleted).toArray()
    let doc = liveFiles[0]
    if (!doc) {
      const result = await fileRepository.create('document', file?.folderId ?? null)
      doc = result.data
    }
    if (!doc) return
    const pt = getCanvasPoint()
    const obj = createCanvasObject('document', { x: pt.x - 110, y: pt.y - 60 }, { documentId: doc.id, name: doc.name, text: doc.name })
    commit({ ...canvas, objects: [...canvas.objects, obj] })
    setSelectedIds([obj.id])
  }

  const selectedObjects = useMemo(
    () => (canvas ? canvas.objects.filter((o) => selectedIds.includes(o.id)) : []),
    [canvas, selectedIds]
  )

  const selectionBarPosition = useMemo(() => {
    if (!selectedObjects.length || effectiveTool === 'hand') return null
    const minX = Math.min(...selectedObjects.map((o) => o.x))
    const minY = Math.min(...selectedObjects.map((o) => o.y))
    const maxX = Math.max(...selectedObjects.map((o) => o.x + Math.max(1, o.width)))
    const centerX = ((minX + maxX) / 2) * viewportState.scale + viewportState.x
    const topY = minY * viewportState.scale + viewportState.y + 56
    return {
      left: Math.min(Math.max(140, centerX), Math.max(140, stageSize.width - 140)),
      top: Math.max(60, topY - 48),
    }
  }, [effectiveTool, selectedObjects, stageSize.width, viewportState])

  const zoomPercent = Math.round(viewportState.scale * 100)

  const handleUpdateSelectedStyle = (changes: Partial<CanvasObject['style']>) => {
    if (!canvas || !selectedIds.length) return
    const now = new Date().toISOString()
    commit({
      ...canvas,
      objects: canvas.objects.map((obj) =>
        selectedIds.includes(obj.id) ? { ...obj, style: { ...obj.style, ...changes }, updatedAt: now } : obj
      ),
    })
  }

  const handleMutateTable = (objectId: string, action: 'add-row' | 'remove-row' | 'add-col' | 'remove-col') => {
    if (!canvas) return
    const target = canvas.objects.find((o) => o.id === objectId)
    if (!target?.tableData) return
    const result = mutateTableData(target.tableData, action)
    updateObject(objectId, { tableData: result.tableData, width: result.width, height: result.height })
  }

  const commitInlineEditor = () => {
    if (!inlineEditor || !canvas) {
      setInlineEditor(null)
      return
    }
    if (inlineEditor.kind === 'text') {
      updateObject(inlineEditor.id, { text: inlineDraft })
    } else if (inlineEditor.kind === 'frame') {
      updateObject(inlineEditor.id, { name: inlineDraft.trim() || 'Frame', text: inlineDraft.trim() || 'Frame' })
    } else if (inlineEditor.kind === 'table-cell') {
      const target = canvas.objects.find((o) => o.id === inlineEditor.id)
      if (target?.tableData) {
        const nextTable = structuredClone(target.tableData)
        if (nextTable.cells[inlineEditor.row]?.[inlineEditor.col]) {
          nextTable.cells[inlineEditor.row]![inlineEditor.col]!.text = inlineDraft
          updateObject(inlineEditor.id, { tableData: nextTable })
        }
      }
    }
    setInlineEditor(null)
  }

  if (file === undefined || canvas === null) {
    return <div className="flex min-h-[calc(100dvh-7rem)] items-center justify-center text-sm text-muted-foreground">Loading canvas…</div>
  }
  if (!file || file.isDeleted) return <div className="p-6 text-sm text-muted-foreground">Canvas not found.</div>

  const stageCursorClass =
    effectiveTool === 'hand'
      ? isPanningState
        ? 'cursor-grabbing'
        : 'cursor-grab'
      : effectiveTool === 'select'
        ? 'cursor-default'
        : 'cursor-crosshair'

  return (
    <div
      ref={containerRef}
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes('Files')) event.preventDefault()
      }}
      onDrop={(event) => {
        const droppedFile = event.dataTransfer.files?.[0]
        if (!droppedFile || !droppedFile.type.startsWith('image/')) return
        event.preventDefault()
        const pt = getCanvasPoint({ x: event.clientX, y: event.clientY })
        handleImageFile(droppedFile, pt)
      }}
      className="relative h-[calc(100dvh-5.5rem)] min-h-[480px] w-full touch-none overflow-hidden bg-[var(--token-colors-background-canvas)]"
    >
      <header className="absolute inset-x-0 top-0 z-20 flex h-14 items-center gap-2 bg-transparent px-3">
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Close canvas" onClick={() => void closeCanvas()}>
          <ArrowLeftIcon className="size-4" />
        </Button>
        <input
          aria-label="Canvas title"
          value={file.name}
          onChange={(event) => void fileRepository.update(file.id, { name: event.target.value })}
          className="min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none"
        />
        <EditorStatus status={status} workspace={file.workspaceType === 'local' || file.syncStatus === 'local' ? 'local' : 'drive'} />
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Undo" title="Undo (Ctrl/Cmd+Z)" disabled={!history.length} onClick={undo}>
          <HugeiconsIcon icon={UndoIcon} size={16} />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Redo" title="Redo (Ctrl/Cmd+Shift+Z)" disabled={!future.length} onClick={redo}>
          <HugeiconsIcon icon={RedoIcon} size={16} />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Insert document card" title="Insert document card" onClick={() => void addDocumentObject()}>
          <PlusIcon className="size-4" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          leadingIcon={<ArrowDownTrayIcon className="size-4" />}
          onClick={() => {
            if (!stageRef.current) return
            const link = document.createElement('a')
            link.download = `${file.name}.png`
            link.href = stageRef.current.toDataURL({ pixelRatio: 2 })
            link.click()
          }}
        >
          Export PNG
        </Button>
      </header>

      <CanvasToolbar
        effectiveTool={effectiveTool}
        selectedTool={selectedTool}
        activeShape={activeShape}
        pencilColor={pencilColor}
        pencilWidth={pencilWidth}
        stickyColor={stickyColor}
        activeStamp={activeStamp}
        onSelectTool={selectTool}
        onSelectShape={(shape) => {
          setActiveShape(shape)
          selectTool('shapes')
        }}
        onChangePencilColor={setPencilColor}
        onChangePencilWidth={setPencilWidth}
        onChangeStickyColor={setStickyColor}
        onSelectStamp={setActiveStamp}
        onTriggerImageUpload={() => fileInputRef.current?.click()}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          const picked = event.target.files?.[0]
          if (picked) handleImageFile(picked)
          event.target.value = ''
        }}
      />

      <CanvasSelectionBar
        selectedObjects={selectedObjects}
        position={selectionBarPosition}
        onUpdateStyle={handleUpdateSelectedStyle}
        onMutateTable={handleMutateTable}
        onDuplicate={duplicateSelected}
        onDelete={deleteSelected}
      />

      <div className="absolute inset-x-0 bottom-0 top-14">
        <Stage
          ref={stageRef}
          width={stageSize.width}
          height={stageSize.height}
          className={stageCursorClass}
          onWheel={handleWheel}
          onMouseDown={handlePointerDown}
          onMouseMove={handlePointerMove}
          onMouseUp={handlePointerUp}
          onTouchStart={handlePointerDown}
          onTouchMove={handlePointerMove}
          onTouchEnd={handlePointerUp}
        >
          <Layer ref={layerRef}>
            {canvas.objects.map((object) => (
              <CanvasObjectRenderer
                key={object.id}
                object={object}
                isSelected={selectedIds.includes(object.id)}
                isDraggable={effectiveTool === 'select'}
                onSelect={(id, shiftKey) => {
                  setSelectedIds((ids) =>
                    shiftKey ? (ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]) : [id]
                  )
                }}
                onDragStart={(obj) => {
                  dragSnapshotRef.current = structuredClone(canvas)
                  if (obj.type === 'frame') {
                    frameStartPosRef.current = { x: obj.x, y: obj.y }
                    const children = new Map<string, { x: number; y: number }>()
                    canvas.objects.forEach((candidate) => {
                      if (isObjectInsideFrame(candidate, obj)) {
                        children.set(candidate.id, { x: candidate.x, y: candidate.y })
                      }
                    })
                    frameChildrenRef.current = children
                  } else {
                    frameStartPosRef.current = null
                    frameChildrenRef.current.clear()
                  }
                }}
                onDragMove={(obj, node) => {
                  if (obj.type === 'frame' && frameStartPosRef.current && frameChildrenRef.current.size) {
                    const dx = node.x() - frameStartPosRef.current.x
                    const dy = node.y() - frameStartPosRef.current.y
                    const stage = stageRef.current
                    if (!stage) return
                    frameChildrenRef.current.forEach((origPos, childId) => {
                      const childNode = stage.findOne((n: Konva.Node) => n.id() === childId)
                      if (childNode) {
                        childNode.position({ x: origPos.x + dx, y: origPos.y + dy })
                      }
                    })
                  }
                }}
                onDragEnd={(obj, node) => {
                  const nx = node.x()
                  const ny = node.y()
                  const dx = frameStartPosRef.current ? nx - frameStartPosRef.current.x : 0
                  const dy = frameStartPosRef.current ? ny - frameStartPosRef.current.y : 0
                  const now = new Date().toISOString()

                  setCanvas((prev) => {
                    if (!prev) return prev
                    if (dragSnapshotRef.current) {
                      setHistory((items) => [...items.slice(-49), dragSnapshotRef.current!])
                      setFuture([])
                    }
                    return {
                      ...prev,
                      objects: prev.objects.map((item) => {
                        if (item.id === obj.id) return { ...item, x: nx, y: ny, updatedAt: now }
                        const origChild = frameChildrenRef.current.get(item.id)
                        if (origChild) return { ...item, x: origChild.x + dx, y: origChild.y + dy, updatedAt: now }
                        return item
                      }),
                      updatedAt: now,
                    }
                  })
                  frameStartPosRef.current = null
                  frameChildrenRef.current.clear()
                }}
                onTransformEnd={(obj, node) => {
                  const scaleX = node.scaleX()
                  const scaleY = node.scaleY()
                  node.scaleX(1)
                  node.scaleY(1)
                  const nextW = Math.max(16, obj.width * scaleX)
                  const nextH = Math.max(16, obj.height * scaleY)
                  const nextPoints = obj.points?.map((p) => ({ x: p.x * scaleX, y: p.y * scaleY }))
                  updateObject(obj.id, {
                    x: node.x(),
                    y: node.y(),
                    width: nextW,
                    height: nextH,
                    rotation: node.rotation(),
                    ...(nextPoints ? { points: nextPoints } : {}),
                  })
                }}
                onOpenTextEditor={(obj) => {
                  const vp = viewportRef.current
                  setInlineDraft(obj.text ?? '')
                  setInlineEditor({
                    kind: 'text',
                    id: obj.id,
                    x: obj.x * vp.scale + vp.x,
                    y: obj.y * vp.scale + vp.y,
                    width: Math.max(120, obj.width * vp.scale),
                    height: Math.max(60, obj.height * vp.scale),
                  })
                }}
                onOpenFrameRename={(obj) => {
                  const vp = viewportRef.current
                  setInlineDraft(obj.name ?? obj.text ?? 'Frame')
                  setInlineEditor({
                    kind: 'frame',
                    id: obj.id,
                    x: obj.x * vp.scale + vp.x,
                    y: (obj.y - 26) * vp.scale + vp.y,
                    width: Math.max(160, obj.width * vp.scale),
                  })
                }}
                onOpenTableCellEditor={(obj, row, col, cellX, cellY, cellW, cellH) => {
                  const vp = viewportRef.current
                  const cellText = obj.tableData?.cells[row]?.[col]?.text ?? ''
                  setInlineDraft(cellText)
                  setInlineEditor({
                    kind: 'table-cell',
                    id: obj.id,
                    row,
                    col,
                    x: (obj.x + cellX) * vp.scale + vp.x,
                    y: (obj.y + cellY) * vp.scale + vp.y,
                    width: Math.max(60, cellW * vp.scale),
                    height: Math.max(32, cellH * vp.scale),
                  })
                }}
                onOpenDocument={(docId) => navigate(`/document/${docId}`)}
              />
            ))}

            {drawingPoints && drawingPoints.length > 1 ? (
              <Line
                points={drawingPoints.flatMap((p) => [p.x, p.y])}
                stroke={pencilColor}
                strokeWidth={pencilWidth}
                tension={0.4}
                lineCap="round"
                lineJoin="round"
                listening={false}
              />
            ) : null}

            {draftShapeBox ? (
              draftShapeBox.type === 'line' || draftShapeBox.type === 'arrow' ? (
                <Line
                  points={[draftShapeBox.start.x, draftShapeBox.start.y, draftShapeBox.end.x, draftShapeBox.end.y]}
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dash={[6, 4]}
                  listening={false}
                />
              ) : (
                <Rect
                  {...normalizeBox(draftShapeBox.start, draftShapeBox.end)}
                  fill="rgba(59, 130, 246, 0.08)"
                  stroke="#3b82f6"
                  strokeWidth={1.5}
                  dash={[6, 4]}
                  listening={false}
                />
              )
            ) : null}

            {marqueeBox ? (
              <Rect
                x={marqueeBox.x}
                y={marqueeBox.y}
                width={marqueeBox.width}
                height={marqueeBox.height}
                fill="rgba(59, 130, 246, 0.1)"
                stroke="#3b82f6"
                strokeWidth={1}
                dash={[4, 4]}
                listening={false}
              />
            ) : null}

            <Transformer
              ref={transformerRef}
              rotateEnabled
              rotateAnchorOffset={24}
              padding={4}
              keepRatio={selectedIds.length === 1 && selectedObjects[0]?.type === 'image'}
              borderStroke="#2563eb"
              borderStrokeWidth={1.5}
              anchorFill="#ffffff"
              anchorStroke="#2563eb"
              anchorStrokeWidth={1.75}
              anchorSize={10}
              anchorCornerRadius={5}
            />
          </Layer>
        </Stage>
      </div>

      {inlineEditor ? (
        inlineEditor.kind === 'frame' ? (
          <input
            aria-label="Rename frame"
            value={inlineDraft}
            onChange={(event) => setInlineDraft(event.target.value)}
            onBlur={commitInlineEditor}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === 'Escape') {
                event.preventDefault()
                commitInlineEditor()
              }
            }}
            autoFocus
            style={{ left: inlineEditor.x, top: inlineEditor.y + 56, width: inlineEditor.width }}
            className="absolute z-40 rounded-md border border-[var(--token-colors-border-accent)] bg-white px-2 py-0.5 text-xs font-semibold text-slate-900 shadow-sm outline-none"
          />
        ) : (
          <textarea
            aria-label="Edit canvas text"
            value={inlineDraft}
            onChange={(event) => setInlineDraft(event.target.value)}
            onBlur={commitInlineEditor}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault()
                commitInlineEditor()
              }
            }}
            autoFocus
            style={{
              left: inlineEditor.x,
              top: inlineEditor.y + 56,
              width: inlineEditor.width,
              height: inlineEditor.height,
            }}
            className="absolute z-40 resize-none rounded-[8px] border border-[var(--token-colors-border-accent)] bg-white p-2.5 text-sm text-slate-900 shadow-md outline-none"
          />
        )
      ) : null}

      <div
        onMouseDown={(event) => event.stopPropagation()}
        onPointerDown={(event) => event.stopPropagation()}
        className="absolute bottom-4 right-4 z-20 flex items-center gap-1 rounded-[var(--token-dimension-radius-12,12px)] border border-[var(--app-border)] bg-[var(--token-colors-background-canvas)] p-1 shadow-[var(--token-shadow-button-secondary)]"
      >
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Zoom out"
          onClick={() =>
            applyViewport(
              computeZoomAroundCenter(viewportRef.current, stageSize.width, stageSize.height, viewportRef.current.scale / 1.2),
              true
            )
          }
        >
          -
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label="Reset zoom"
          onClick={() => applyViewport({ x: 0, y: 0, scale: 1 }, true)}
        >
          {zoomPercent}%
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Zoom in"
          onClick={() =>
            applyViewport(
              computeZoomAroundCenter(viewportRef.current, stageSize.width, stageSize.height, viewportRef.current.scale * 1.2),
              true
            )
          }
        >
          +
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label="Fit to screen"
          onClick={() => applyViewport(computeFitViewport(canvas.objects, stageSize.width, stageSize.height), true)}
        >
          Fit
        </Button>
        <Button
          type="button"
          variant={canvas.settings.gridVisible ? 'secondary' : 'ghost'}
          size="icon-sm"
          aria-label="Toggle grid"
          onClick={() =>
            setCanvas((prev) =>
              prev ? { ...prev, settings: { ...prev.settings, gridVisible: !prev.settings.gridVisible } } : prev
            )
          }
        >
          <SwatchIcon className="size-4" />
        </Button>
      </div>
    </div>
  )
}
