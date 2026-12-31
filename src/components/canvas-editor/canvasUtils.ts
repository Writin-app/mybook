import type {
  CanvasObject,
  CanvasPoint,
  CanvasShapeKind,
  CanvasStampId,
  CanvasTableData,
  CanvasViewport,
} from '../../types/canvas'
import { createDefaultTableData } from '../../types/canvas'

export const MIN_ZOOM = 0.15
export const MAX_ZOOM = 4
export const ZOOM_STEP = 1.08

export function uniqueId(): string {
  return crypto.randomUUID()
}

export function clampScale(scale: number): number {
  if (!Number.isFinite(scale)) return 1
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, scale))
}

export function computeZoomViewport(
  current: CanvasViewport,
  pointer: CanvasPoint,
  deltaY: number,
  step = ZOOM_STEP
): CanvasViewport {
  const oldScale = clampScale(current.scale)
  const mousePointTo = {
    x: (pointer.x - current.x) / oldScale,
    y: (pointer.y - current.y) / oldScale,
  }
  const factor = deltaY > 0 ? 1 / step : step
  const nextScale = clampScale(oldScale * factor)
  return {
    x: pointer.x - mousePointTo.x * nextScale,
    y: pointer.y - mousePointTo.y * nextScale,
    scale: nextScale,
  }
}

export function computeWheelViewport(
  current: CanvasViewport,
  pointer: CanvasPoint,
  wheel: { deltaX: number; deltaY: number; ctrlKey: boolean; metaKey?: boolean; shiftKey?: boolean }
): CanvasViewport {
  // Pinch-to-zoom on trackpads sets ctrlKey=true on wheel events.
  if (wheel.ctrlKey) {
    const oldScale = clampScale(current.scale)
    const mousePointTo = {
      x: (pointer.x - current.x) / oldScale,
      y: (pointer.y - current.y) / oldScale,
    }
    const clampedDelta = Math.max(-60, Math.min(60, wheel.deltaY))
    const factor = Math.exp(-clampedDelta * 0.01)
    const nextScale = clampScale(oldScale * factor)
    return {
      x: pointer.x - mousePointTo.x * nextScale,
      y: pointer.y - mousePointTo.y * nextScale,
      scale: nextScale,
    }
  }

  // Two-finger scroll on trackpad or mouse wheel pans the canvas.
  const dx = wheel.shiftKey && wheel.deltaX === 0 ? wheel.deltaY : wheel.deltaX
  const dy = wheel.shiftKey && wheel.deltaX === 0 ? 0 : wheel.deltaY
  return {
    x: current.x - dx,
    y: current.y - dy,
    scale: current.scale,
  }
}

export function computeZoomAroundCenter(
  current: CanvasViewport,
  width: number,
  height: number,
  nextScaleRaw: number
): CanvasViewport {
  const center = { x: width / 2, y: height / 2 }
  const oldScale = clampScale(current.scale)
  const nextScale = clampScale(nextScaleRaw)
  const worldCenter = {
    x: (center.x - current.x) / oldScale,
    y: (center.y - current.y) / oldScale,
  }
  return {
    x: center.x - worldCenter.x * nextScale,
    y: center.y - worldCenter.y * nextScale,
    scale: nextScale,
  }
}

export function computeFitViewport(
  objects: CanvasObject[],
  width: number,
  height: number
): CanvasViewport {
  if (!objects.length) return { x: 0, y: 0, scale: 1 }
  const minX = Math.min(...objects.map((o) => o.x))
  const minY = Math.min(...objects.map((o) => o.y))
  const maxX = Math.max(...objects.map((o) => o.x + Math.max(1, o.width)))
  const maxY = Math.max(...objects.map((o) => o.y + Math.max(1, o.height)))
  const contentWidth = Math.max(1, maxX - minX)
  const contentHeight = Math.max(1, maxY - minY)
  const scale = clampScale(
    Math.min((width - 120) / contentWidth, (height - 120) / contentHeight, 2)
  )
  return {
    x: (width - contentWidth * scale) / 2 - minX * scale,
    y: (height - contentHeight * scale) / 2 - minY * scale,
    scale,
  }
}

export function normalizeBox(start: CanvasPoint, end: CanvasPoint) {
  const x = Math.min(start.x, end.x)
  const y = Math.min(start.y, end.y)
  const width = Math.abs(end.x - start.x)
  const height = Math.abs(end.y - start.y)
  return { x, y, width, height }
}

export function boxesIntersect(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number }
): boolean {
  return (
    a.x <= b.x + b.width &&
    a.x + a.width >= b.x &&
    a.y <= b.y + b.height &&
    a.y + a.height >= b.y
  )
}

export function isObjectInsideFrame(obj: CanvasObject, frame: CanvasObject): boolean {
  if (obj.id === frame.id || obj.type === 'frame') return false
  const cx = obj.x + obj.width / 2
  const cy = obj.y + obj.height / 2
  return (
    cx >= frame.x &&
    cx <= frame.x + frame.width &&
    cy >= frame.y &&
    cy <= frame.y + frame.height
  )
}

export function normalizePencilPoints(rawPoints: CanvasPoint[]) {
  if (!rawPoints.length) {
    return { x: 0, y: 0, width: 1, height: 1, points: [{ x: 0, y: 0 }] }
  }
  const minX = Math.min(...rawPoints.map((p) => p.x))
  const minY = Math.min(...rawPoints.map((p) => p.y))
  const maxX = Math.max(...rawPoints.map((p) => p.x))
  const maxY = Math.max(...rawPoints.map((p) => p.y))
  const width = Math.max(4, maxX - minX)
  const height = Math.max(4, maxY - minY)
  const points = rawPoints.map((p) => ({ x: p.x - minX, y: p.y - minY }))
  return { x: minX, y: minY, width, height, points }
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.matches('input, textarea, select, [contenteditable="true"]')) return true
  if (target.isContentEditable) return true
  return Boolean(target.closest('[contenteditable="true"]'))
}

export const STICKY_COLORS = [
  { label: 'Butter', value: '#fde68a' },
  { label: 'Mint', value: '#bbf7d0' },
  { label: 'Sky', value: '#bae6fd' },
  { label: 'Rose', value: '#fecdd3' },
  { label: 'Lavender', value: '#ddd6fe' },
]

export const SHAPE_LABELS: Record<CanvasShapeKind, string> = {
  rectangle: 'Rectangle',
  'rounded-rectangle': 'Rounded rectangle',
  circle: 'Circle',
  ellipse: 'Ellipse',
  triangle: 'Triangle',
  diamond: 'Diamond',
  polygon: 'Polygon',
  star: 'Star',
  line: 'Line',
  arrow: 'Arrow',
}

export const STAMP_OPTIONS: { id: CanvasStampId; label: string; color: string }[] = [
  { id: 'check', label: 'Check mark', color: '#16a34a' },
  { id: 'cross', label: 'Cross', color: '#dc2626' },
  { id: 'star', label: 'Star', color: '#eab308' },
  { id: 'question', label: 'Question mark', color: '#2563eb' },
  { id: 'exclamation', label: 'Exclamation mark', color: '#ea580c' },
  { id: 'lightbulb', label: 'Lightbulb', color: '#ca8a04' },
  { id: 'heart', label: 'Heart', color: '#e11d48' },
  { id: 'flag', label: 'Flag', color: '#7c3aed' },
  { id: 'pin', label: 'Pin', color: '#0d9488' },
  { id: 'number-1', label: 'Marker 1', color: '#2563eb' },
  { id: 'number-2', label: 'Marker 2', color: '#2563eb' },
  { id: 'number-3', label: 'Marker 3', color: '#2563eb' },
  { id: 'number-4', label: 'Marker 4', color: '#2563eb' },
  { id: 'number-5', label: 'Marker 5', color: '#2563eb' },
]

export function createCanvasObject(
  type: CanvasObject['type'],
  bounds: { x: number; y: number; width?: number; height?: number },
  options?: {
    stickyColor?: string
    stampId?: CanvasStampId
    strokeColor?: string
    strokeWidth?: number
    points?: CanvasPoint[]
    text?: string
    imageSrc?: string
    documentId?: string
    name?: string
  }
): CanvasObject {
  const now = new Date().toISOString()
  const defaultWidth =
    type === 'sticky'
      ? 180
      : type === 'document'
        ? 220
        : type === 'frame'
          ? 400
          : type === 'table'
            ? 360
            : type === 'stamp'
              ? 48
              : type === 'circle'
                ? 120
                : 160
  const defaultHeight =
    type === 'sticky'
      ? 160
      : type === 'document'
        ? 120
        : type === 'frame'
          ? 280
          : type === 'table'
            ? 120
            : type === 'stamp'
              ? 48
              : type === 'circle'
                ? 120
                : 100

  const width = bounds.width ?? defaultWidth
  const height = bounds.height ?? defaultHeight
  const isLineLike = type === 'line' || type === 'arrow'
  const stampMeta = options?.stampId
    ? STAMP_OPTIONS.find((s) => s.id === options.stampId)
    : undefined

  return {
    id: uniqueId(),
    type,
    x: bounds.x,
    y: bounds.y,
    width,
    height,
    rotation: 0,
    text:
      options?.text ??
      (type === 'text'
        ? 'Type something'
        : type === 'sticky'
          ? 'New note'
          : type === 'document'
            ? 'Document card'
            : type === 'frame'
              ? 'Frame'
              : ''),
    name: options?.name ?? (type === 'frame' ? 'Frame' : undefined),
    imageSrc: options?.imageSrc,
    documentId: options?.documentId,
    points:
      options?.points ??
      (isLineLike
        ? [
            { x: 0, y: 0 },
            { x: width, y: height },
          ]
        : undefined),
    tableData: type === 'table' ? createDefaultTableData(3, 3) : undefined,
    stampId: type === 'stamp' ? (options?.stampId ?? 'check') : undefined,
    style: {
      fill:
        type === 'sticky'
          ? (options?.stickyColor ?? '#fde68a')
          : type === 'frame'
            ? 'rgba(255, 255, 255, 0.72)'
            : type === 'stamp'
              ? (stampMeta?.color ?? '#16a34a')
              : type === 'text'
                ? 'transparent'
                : type === 'ellipse' || type === 'circle'
                  ? '#dbeafe'
                  : type === 'triangle' || type === 'diamond' || type === 'polygon'
                    ? '#e0e7ff'
                    : type === 'star'
                      ? '#fef08a'
                      : '#eff6ff',
      stroke:
        type === 'pencil'
          ? (options?.strokeColor ?? '#1e293b')
          : isLineLike
            ? '#475569'
            : type === 'text' || type === 'sticky' || type === 'stamp'
              ? 'transparent'
              : '#94a3b8',
      strokeWidth:
        type === 'pencil'
          ? (options?.strokeWidth ?? 3)
          : isLineLike
            ? 3
            : type === 'text' || type === 'sticky' || type === 'stamp'
              ? 0
              : 1.5,
      opacity: 1,
      cornerRadius:
        type === 'rounded-rectangle'
          ? 20
          : type === 'sticky' || type === 'frame' || type === 'document'
            ? 12
            : 0,
      fontSize: 16,
      fontFamily: 'Figtree',
      textAlign: type === 'sticky' ? 'center' : 'left',
      verticalAlign: type === 'sticky' ? 'middle' : 'top',
      endArrow: type === 'arrow',
    },
    locked: false,
    visible: true,
    createdAt: now,
    updatedAt: now,
  }
}

export function mutateTableData(
  tableData: CanvasTableData,
  action: 'add-row' | 'remove-row' | 'add-col' | 'remove-col'
): { tableData: CanvasTableData; width: number; height: number } {
  const next: CanvasTableData = {
    rows: tableData.rows,
    cols: tableData.cols,
    colWidths: [...tableData.colWidths],
    rowHeights: [...tableData.rowHeights],
    cells: tableData.cells.map((row) => row.map((cell) => ({ ...cell }))),
  }

  if (action === 'add-row') {
    next.rows += 1
    next.rowHeights.push(40)
    next.cells.push(
      Array.from({ length: next.cols }, () => ({
        text: '',
        fill: '#ffffff',
        textColor: '#1f2937',
        fontWeight: 'normal' as const,
        textAlign: 'left' as const,
      }))
    )
  } else if (action === 'remove-row' && next.rows > 1) {
    next.rows -= 1
    next.rowHeights.pop()
    next.cells.pop()
  } else if (action === 'add-col') {
    next.cols += 1
    next.colWidths.push(120)
    next.cells.forEach((row, rIdx) => {
      row.push({
        text: rIdx === 0 ? `Header ${next.cols}` : '',
        fill: rIdx === 0 ? '#f1f5f9' : '#ffffff',
        textColor: '#1f2937',
        fontWeight: rIdx === 0 ? 'bold' : 'normal',
        textAlign: 'left',
      })
    })
  } else if (action === 'remove-col' && next.cols > 1) {
    next.cols -= 1
    next.colWidths.pop()
    next.cells.forEach((row) => {
      row.pop()
    })
  }

  const width = next.colWidths.reduce((sum, w) => sum + w, 0)
  const height = next.rowHeights.reduce((sum, h) => sum + h, 0)
  return { tableData: next, width, height }
}
