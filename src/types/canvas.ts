export const CANVAS_SCHEMA_VERSION = 1

export type CanvasShapeKind =
  | 'rectangle'
  | 'rounded-rectangle'
  | 'circle'
  | 'ellipse'
  | 'triangle'
  | 'diamond'
  | 'polygon'
  | 'star'
  | 'line'
  | 'arrow'

export type CanvasStampId =
  | 'check'
  | 'cross'
  | 'star'
  | 'question'
  | 'exclamation'
  | 'lightbulb'
  | 'heart'
  | 'flag'
  | 'pin'
  | 'number-1'
  | 'number-2'
  | 'number-3'
  | 'number-4'
  | 'number-5'

export type CanvasTool =
  | 'select'
  | 'hand'
  | 'pencil'
  | 'sticky'
  | 'shapes'
  | 'text'
  | 'frame'
  | 'table'
  | 'image'
  | 'stamp'
  | 'document'
  | CanvasShapeKind

export type CanvasObjectType =
  | 'text'
  | 'sticky'
  | 'pencil'
  | 'image'
  | 'document'
  | 'frame'
  | 'table'
  | 'stamp'
  | CanvasShapeKind

export interface CanvasPoint {
  x: number
  y: number
}

export interface CanvasTableCell {
  text: string
  fill?: string
  textColor?: string
  fontWeight?: 'normal' | 'bold'
  textAlign?: 'left' | 'center' | 'right'
}

export interface CanvasTableData {
  rows: number
  cols: number
  colWidths: number[]
  rowHeights: number[]
  cells: CanvasTableCell[][]
}

export interface CanvasStyle {
  fill?: string
  stroke?: string
  strokeWidth?: number
  opacity?: number
  cornerRadius?: number
  fontFamily?: string
  fontSize?: number
  fontWeight?: 'normal' | 'bold'
  fontStyle?: 'normal' | 'italic'
  textAlign?: 'left' | 'center' | 'right'
  verticalAlign?: 'top' | 'middle' | 'bottom'
  lineStyle?: 'solid' | 'dashed'
  startArrow?: boolean
  endArrow?: boolean
  curve?: number
}

export interface CanvasObject {
  id: string
  type: CanvasObjectType
  x: number
  y: number
  width: number
  height: number
  rotation: number
  text?: string
  documentId?: string
  imageSrc?: string
  name?: string
  points?: CanvasPoint[]
  tableData?: CanvasTableData
  stampId?: CanvasStampId
  from?: { objectId: string; point: 'top' | 'right' | 'bottom' | 'left' | 'center' }
  to?: { objectId: string; point: 'top' | 'right' | 'bottom' | 'left' | 'center' }
  style: CanvasStyle
  locked: boolean
  visible: boolean
  createdAt: string
  updatedAt: string
}

export interface CanvasViewport {
  x: number
  y: number
  scale: number
}

export interface CanvasDocument {
  id: string
  title: string
  schemaVersion: number
  objects: CanvasObject[]
  viewport: CanvasViewport
  settings: {
    gridVisible: boolean
  }
  createdAt: string
  updatedAt: string
}

export function createDefaultTableData(rows = 3, cols = 3, colWidth = 120, rowHeight = 40): CanvasTableData {
  const safeRows = Math.max(1, rows)
  const safeCols = Math.max(1, cols)
  return {
    rows: safeRows,
    cols: safeCols,
    colWidths: Array.from({ length: safeCols }, () => colWidth),
    rowHeights: Array.from({ length: safeRows }, () => rowHeight),
    cells: Array.from({ length: safeRows }, (_, r) =>
      Array.from({ length: safeCols }, (_, c) => ({
        text: r === 0 ? `Header ${c + 1}` : '',
        fill: r === 0 ? '#f1f5f9' : '#ffffff',
        textColor: '#1f2937',
        fontWeight: r === 0 ? 'bold' : 'normal',
        textAlign: 'left',
      }))
    ),
  }
}

export function createEmptyCanvasDocument(id: string = crypto.randomUUID(), title = 'Untitled Canvas'): CanvasDocument {
  const now = new Date().toISOString()
  return {
    id,
    title,
    schemaVersion: CANVAS_SCHEMA_VERSION,
    objects: [],
    viewport: { x: 0, y: 0, scale: 1 },
    settings: { gridVisible: true },
    createdAt: now,
    updatedAt: now,
  }
}

export function parseCanvasDocument(content: string, id: string, title: string): CanvasDocument {
  if (!content) return createEmptyCanvasDocument(id, title)
  try {
    const parsed = JSON.parse(content) as Partial<CanvasDocument>
    if (!Array.isArray(parsed.objects) || typeof parsed.schemaVersion !== 'number') {
      return createEmptyCanvasDocument(id, title)
    }
    const viewport =
      parsed.viewport &&
      typeof parsed.viewport.x === 'number' &&
      typeof parsed.viewport.y === 'number' &&
      typeof parsed.viewport.scale === 'number' &&
      Number.isFinite(parsed.viewport.scale) &&
      parsed.viewport.scale > 0
        ? parsed.viewport
        : { x: 0, y: 0, scale: 1 }

    return {
      ...createEmptyCanvasDocument(id, title),
      ...parsed,
      id: typeof parsed.id === 'string' ? parsed.id : id,
      title: typeof parsed.title === 'string' ? parsed.title : title,
      objects: parsed.objects,
      viewport,
      settings: parsed.settings ?? { gridVisible: true },
    }
  } catch {
    return createEmptyCanvasDocument(id, title)
  }
}
