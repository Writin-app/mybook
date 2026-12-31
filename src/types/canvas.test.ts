import { describe, expect, it } from 'vitest'

import {
  CANVAS_SCHEMA_VERSION,
  createDefaultTableData,
  createEmptyCanvasDocument,
  parseCanvasDocument,
} from './canvas'

describe('Canvas document model', () => {
  it('creates a versioned empty canvas', () => {
    const canvas = createEmptyCanvasDocument('canvas-1', 'Planning')

    expect(canvas.id).toBe('canvas-1')
    expect(canvas.title).toBe('Planning')
    expect(canvas.schemaVersion).toBe(CANVAS_SCHEMA_VERSION)
    expect(canvas.objects).toEqual([])
    expect(canvas.viewport).toEqual({ x: 0, y: 0, scale: 1 })
  })

  it('restores serialized objects and relationships', () => {
    const canvas = createEmptyCanvasDocument('canvas-1')
    canvas.objects.push({
      id: 'object-1',
      type: 'sticky',
      x: 40,
      y: 60,
      width: 180,
      height: 160,
      rotation: 0,
      text: 'Idea',
      style: { fill: '#fde68a' },
      locked: false,
      visible: true,
      createdAt: canvas.createdAt,
      updatedAt: canvas.updatedAt,
    })

    const restored = parseCanvasDocument(JSON.stringify(canvas), 'canvas-1', 'Planning')

    expect(restored.objects).toHaveLength(1)
    expect(restored.objects[0]?.id).toBe('object-1')
    expect(restored.objects[0]?.text).toBe('Idea')
  })

  it('persists and restores pencil, table, and stamp objects', () => {
    const canvas = createEmptyCanvasDocument('canvas-2', 'Rich Canvas')
    const tableData = createDefaultTableData(2, 2)
    tableData.cells[1]![0]!.text = 'Row 1'

    canvas.objects.push(
      {
        id: 'pencil-1',
        type: 'pencil',
        x: 10,
        y: 20,
        width: 100,
        height: 50,
        rotation: 0,
        points: [
          { x: 0, y: 0 },
          { x: 50, y: 25 },
          { x: 100, y: 50 },
        ],
        style: { stroke: '#ef4444', strokeWidth: 4, opacity: 1 },
        locked: false,
        visible: true,
        createdAt: canvas.createdAt,
        updatedAt: canvas.updatedAt,
      },
      {
        id: 'table-1',
        type: 'table',
        x: 150,
        y: 120,
        width: 240,
        height: 80,
        rotation: 0,
        tableData,
        style: { stroke: '#cbd5e1', strokeWidth: 1, opacity: 1 },
        locked: false,
        visible: true,
        createdAt: canvas.createdAt,
        updatedAt: canvas.updatedAt,
      },
      {
        id: 'stamp-1',
        type: 'stamp',
        x: 420,
        y: 80,
        width: 48,
        height: 48,
        rotation: 0,
        stampId: 'check',
        style: { fill: '#16a34a', opacity: 1 },
        locked: false,
        visible: true,
        createdAt: canvas.createdAt,
        updatedAt: canvas.updatedAt,
      }
    )

    const restored = parseCanvasDocument(JSON.stringify(canvas), 'canvas-2', 'Rich Canvas')

    expect(restored.objects).toHaveLength(3)
    expect(restored.objects[0]?.type).toBe('pencil')
    expect(restored.objects[0]?.points).toHaveLength(3)
    expect(restored.objects[1]?.type).toBe('table')
    expect(restored.objects[1]?.tableData?.cells[1]?.[0]?.text).toBe('Row 1')
    expect(restored.objects[2]?.type).toBe('stamp')
    expect(restored.objects[2]?.stampId).toBe('check')
  })

  it('sanitizes invalid viewport values and falls back safely for invalid content', () => {
    expect(parseCanvasDocument('', 'canvas-1', 'Planning').objects).toEqual([])
    expect(parseCanvasDocument('{bad json', 'canvas-1', 'Planning').objects).toEqual([])

    const invalidViewport = JSON.stringify({
      id: 'c1',
      title: 'Test',
      schemaVersion: 1,
      objects: [],
      viewport: { x: 0, y: 0, scale: 0 },
    })
    expect(parseCanvasDocument(invalidViewport, 'c1', 'Test').viewport).toEqual({
      x: 0,
      y: 0,
      scale: 1,
    })
  })
})
