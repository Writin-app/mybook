import { Square2StackIcon, TrashIcon } from '@heroicons/react/24/outline'

import type { CanvasObject } from '../../types/canvas'
import { Button } from '../ui/button'

const FILL_SWATCHES = ['#ffffff', '#eff6ff', '#dbeafe', '#fde68a', '#bbf7d0', '#fecdd3', '#ddd6fe']
const STROKE_SWATCHES = ['#1e293b', '#64748b', '#ef4444', '#2563eb', '#16a34a', '#9333ea']

export interface CanvasSelectionBarProps {
  selectedObjects: CanvasObject[]
  position?: { left: number; top: number } | null
  onUpdateStyle: (changes: Partial<CanvasObject['style']>) => void
  onMutateTable: (objectId: string, action: 'add-row' | 'remove-row' | 'add-col' | 'remove-col') => void
  onDuplicate: () => void
  onDelete: () => void
}

export function CanvasSelectionBar({
  selectedObjects,
  position,
  onUpdateStyle,
  onMutateTable,
  onDuplicate,
  onDelete,
}: CanvasSelectionBarProps) {
  if (!selectedObjects.length) return null

  const primary = selectedObjects[0]!
  const isSingle = selectedObjects.length === 1
  const showFill =
    primary.type !== 'pencil' &&
    primary.type !== 'line' &&
    primary.type !== 'arrow' &&
    primary.type !== 'image' &&
    primary.type !== 'table'
  const showStroke =
    primary.type === 'pencil' ||
    primary.type === 'line' ||
    primary.type === 'arrow' ||
    primary.type === 'rectangle' ||
    primary.type === 'rounded-rectangle' ||
    primary.type === 'circle' ||
    primary.type === 'ellipse' ||
    primary.type === 'triangle' ||
    primary.type === 'diamond' ||
    primary.type === 'polygon' ||
    primary.type === 'star' ||
    primary.type === 'frame'
  const showTextControls = isSingle && (primary.type === 'text' || primary.type === 'sticky')
  const showTableControls = isSingle && primary.type === 'table' && Boolean(primary.tableData)

  return (
    <aside
      aria-label="Selection actions"
      onMouseDown={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
      style={
        position
          ? { left: position.left, top: position.top }
          : undefined
      }
      className={
        position
          ? 'absolute z-20 flex -translate-x-1/2 flex-wrap items-center gap-1.5 rounded-[var(--token-dimension-radius-12,12px)] border border-[var(--app-border)] bg-[var(--token-colors-background-canvas)] p-1.5 shadow-[var(--token-shadow-button-secondary)]'
          : 'absolute right-4 top-[4.25rem] z-20 flex flex-wrap items-center gap-1.5 rounded-[var(--token-dimension-radius-12,12px)] border border-[var(--app-border)] bg-[var(--token-colors-background-canvas)] p-1.5 shadow-[var(--token-shadow-button-secondary)]'
      }
    >
      {showFill ? (
        <div className="flex items-center gap-1 border-r border-[var(--app-border)] pr-1.5">
          {FILL_SWATCHES.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={`Fill ${color}`}
              onClick={() => onUpdateStyle({ fill: color })}
              className="size-4 rounded-full border border-black/15 transition-transform hover:scale-110"
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      ) : null}

      {showStroke ? (
        <div className="flex items-center gap-1 border-r border-[var(--app-border)] pr-1.5">
          {STROKE_SWATCHES.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={`Stroke ${color}`}
              onClick={() => onUpdateStyle({ stroke: color })}
              className="size-3.5 rounded-sm border border-black/15 transition-transform hover:scale-110"
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      ) : null}

      {showTextControls ? (
        <div className="flex items-center gap-1 border-r border-[var(--app-border)] pr-1.5">
          <Button
            type="button"
            variant={primary.style.fontWeight === 'bold' ? 'secondary' : 'ghost'}
            size="icon-sm"
            aria-label="Toggle bold"
            onClick={() =>
              onUpdateStyle({ fontWeight: primary.style.fontWeight === 'bold' ? 'normal' : 'bold' })
            }
          >
            <span className="text-xs font-bold">B</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Decrease font size"
            onClick={() =>
              onUpdateStyle({ fontSize: Math.max(10, (primary.style.fontSize ?? 16) - 2) })
            }
          >
            <span className="text-xs">A-</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Increase font size"
            onClick={() =>
              onUpdateStyle({ fontSize: Math.min(72, (primary.style.fontSize ?? 16) + 2) })
            }
          >
            <span className="text-xs">A+</span>
          </Button>
        </div>
      ) : null}

      {showTableControls ? (
        <div className="flex items-center gap-1 border-r border-[var(--app-border)] pr-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onMutateTable(primary.id, 'add-row')}
          >
            +Row
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={(primary.tableData?.rows ?? 1) <= 1}
            onClick={() => onMutateTable(primary.id, 'remove-row')}
          >
            -Row
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onMutateTable(primary.id, 'add-col')}
          >
            +Col
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={(primary.tableData?.cols ?? 1) <= 1}
            onClick={() => onMutateTable(primary.id, 'remove-col')}
          >
            -Col
          </Button>
        </div>
      ) : null}

      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Duplicate"
        title="Duplicate (Ctrl/Cmd+D)"
        onClick={onDuplicate}
      >
        <Square2StackIcon className="size-4" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Delete"
        title="Delete"
        onClick={onDelete}
      >
        <TrashIcon className="size-4" />
      </Button>
    </aside>
  )
}
