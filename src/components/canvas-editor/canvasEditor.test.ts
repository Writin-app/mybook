// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { createDefaultTableData } from '../../types/canvas'
import {
  boxesIntersect,
  computeFitViewport,
  computeWheelViewport,
  computeZoomViewport,
  createCanvasObject,
  isObjectInsideFrame,
  MAX_ZOOM,
  MIN_ZOOM,
  mutateTableData,
  normalizePencilPoints,
} from './canvasUtils'
import { useCanvasTools } from './useCanvasTools'

describe('Canvas viewport and zoom math', () => {
  it('keeps the world point under the mouse pointer fixed during repeated zooming', () => {
    const pointer = { x: 420, y: 260 }
    let vp = { x: 100, y: -50, scale: 1 }

    const worldBefore = {
      x: (pointer.x - vp.x) / vp.scale,
      y: (pointer.y - vp.y) / vp.scale,
    }

    for (let i = 0; i < 10; i += 1) {
      vp = computeZoomViewport(vp, pointer, -120)
    }
    for (let i = 0; i < 6; i += 1) {
      vp = computeZoomViewport(vp, pointer, 120)
    }

    const worldAfter = {
      x: (pointer.x - vp.x) / vp.scale,
      y: (pointer.y - vp.y) / vp.scale,
    }

    expect(worldAfter.x).toBeCloseTo(worldBefore.x, 6)
    expect(worldAfter.y).toBeCloseTo(worldBefore.y, 6)
  })

  it('clamps zoom scale within MIN_ZOOM and MAX_ZOOM', () => {
    const pointer = { x: 200, y: 200 }
    let vp = { x: 0, y: 0, scale: 1 }
    for (let i = 0; i < 40; i += 1) {
      vp = computeZoomViewport(vp, pointer, -120)
    }
    expect(vp.scale).toBe(MAX_ZOOM)

    for (let i = 0; i < 80; i += 1) {
      vp = computeZoomViewport(vp, pointer, 120)
    }
    expect(vp.scale).toBe(MIN_ZOOM)
  })

  it('computes fit-to-screen viewport for objects', () => {
    const obj = createCanvasObject('rectangle', { x: 500, y: 400, width: 200, height: 100 })
    const vp = computeFitViewport([obj], 1000, 800)
    expect(vp.scale).toBeGreaterThan(0)
    expect(vp.scale).toBeLessThanOrEqual(2)
  })

  it('pans on two-finger touchpad scroll and zooms on two-finger pinch (ctrlKey)', () => {
    const pointer = { x: 300, y: 200 }
    const start = { x: 50, y: 80, scale: 1 }

    // Two-finger scroll (ctrlKey: false) -> pans without changing scale
    const scrolled = computeWheelViewport(start, pointer, {
      deltaX: 25,
      deltaY: 40,
      ctrlKey: false,
    })
    expect(scrolled).toEqual({ x: 25, y: 40, scale: 1 })

    // Two-finger pinch-out (ctrlKey: true, negative deltaY) -> zooms in around pointer
    const pinched = computeWheelViewport(start, pointer, {
      deltaX: 0,
      deltaY: -20,
      ctrlKey: true,
    })
    expect(pinched.scale).toBeGreaterThan(1)
    const worldBefore = { x: (pointer.x - start.x) / start.scale, y: (pointer.y - start.y) / start.scale }
    const worldAfter = { x: (pointer.x - pinched.x) / pinched.scale, y: (pointer.y - pinched.y) / pinched.scale }
    expect(worldAfter.x).toBeCloseTo(worldBefore.x, 6)
    expect(worldAfter.y).toBeCloseTo(worldBefore.y, 6)
  })
})

describe('Canvas geometry and object helpers', () => {
  it('normalizes freehand pencil points relative to bounding box', () => {
    const normalized = normalizePencilPoints([
      { x: 100, y: 200 },
      { x: 140, y: 230 },
      { x: 180, y: 210 },
    ])
    expect(normalized.x).toBe(100)
    expect(normalized.y).toBe(200)
    expect(normalized.width).toBe(80)
    expect(normalized.height).toBe(30)
    expect(normalized.points[0]).toEqual({ x: 0, y: 0 })
  })

  it('detects marquee intersection and frame containment', () => {
    const frame = createCanvasObject('frame', { x: 100, y: 100, width: 300, height: 200 })
    const inside = createCanvasObject('sticky', { x: 150, y: 150, width: 80, height: 80 })
    const outside = createCanvasObject('sticky', { x: 500, y: 500, width: 80, height: 80 })

    expect(isObjectInsideFrame(inside, frame)).toBe(true)
    expect(isObjectInsideFrame(outside, frame)).toBe(false)
    expect(boxesIntersect({ x: 120, y: 120, width: 50, height: 50 }, inside)).toBe(true)
    expect(boxesIntersect({ x: 0, y: 0, width: 50, height: 50 }, inside)).toBe(false)
  })

  it('mutates table rows and columns cleanly', () => {
    const initial = createDefaultTableData(2, 2)
    const addedRow = mutateTableData(initial, 'add-row')
    expect(addedRow.tableData.rows).toBe(3)
    expect(addedRow.tableData.cells).toHaveLength(3)

    const addedCol = mutateTableData(addedRow.tableData, 'add-col')
    expect(addedCol.tableData.cols).toBe(3)
    expect(addedCol.tableData.cells[0]).toHaveLength(3)

    const removedRow = mutateTableData(addedCol.tableData, 'remove-row')
    expect(removedRow.tableData.rows).toBe(2)

    const removedCol = mutateTableData(removedRow.tableData, 'remove-col')
    expect(removedCol.tableData.cols).toBe(2)
  })
})

describe('useCanvasTools Spacebar Hand Tool behavior', () => {
  it('defaults to select tool and temporarily activates hand tool on Spacebar hold', () => {
    const { result } = renderHook(() => useCanvasTools({ isEditingText: false }))
    expect(result.current.selectedTool).toBe('select')
    expect(result.current.effectiveTool).toBe('select')

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true }))
    })
    expect(result.current.selectedTool).toBe('select')
    expect(result.current.effectiveTool).toBe('hand')

    // Repeated keydown should not break state
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', repeat: true, bubbles: true }))
    })
    expect(result.current.effectiveTool).toBe('hand')

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', bubbles: true }))
    })
    expect(result.current.effectiveTool).toBe('select')
  })

  it('returns to text tool after releasing Spacebar', () => {
    const { result } = renderHook(() => useCanvasTools({ isEditingText: false }))

    act(() => {
      result.current.selectTool('text')
    })
    expect(result.current.effectiveTool).toBe('text')

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true }))
    })
    expect(result.current.effectiveTool).toBe('hand')

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', bubbles: true }))
    })
    expect(result.current.effectiveTool).toBe('text')
  })

  it('keeps manual hand tool active after releasing Spacebar', () => {
    const { result } = renderHook(() => useCanvasTools({ isEditingText: false }))

    act(() => {
      result.current.selectTool('hand')
    })
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true }))
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', bubbles: true }))
    })
    expect(result.current.selectedTool).toBe('hand')
    expect(result.current.effectiveTool).toBe('hand')
  })

  it('resets temporary hand tool on window blur to prevent stuck state', () => {
    const { result } = renderHook(() => useCanvasTools({ isEditingText: false }))

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true }))
    })
    expect(result.current.effectiveTool).toBe('hand')

    act(() => {
      window.dispatchEvent(new Event('blur'))
    })
    expect(result.current.effectiveTool).toBe('select')
  })

  it('does not activate temporary hand tool while editing text or inside inputs', () => {
    const { result } = renderHook(() => useCanvasTools({ isEditingText: true }))

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true }))
    })
    expect(result.current.effectiveTool).toBe('select')

    const input = document.createElement('input')
    document.body.appendChild(input)
    const { result: result2 } = renderHook(() => useCanvasTools({ isEditingText: false }))
    act(() => {
      input.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true }))
    })
    expect(result2.current.effectiveTool).toBe('select')
    input.remove()
  })
})
