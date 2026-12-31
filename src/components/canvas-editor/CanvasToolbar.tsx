import { useState } from 'react'
import { HandRaisedIcon } from '@heroicons/react/24/outline'
import {
  Cursor01Icon,
  CursorTextIcon,
  FrameIcon,
  GeometricShapes01Icon,
  GridTableIcon,
  Image01Icon,
  PencilEdit01Icon,
  Stamp01Icon,
  StickyNote02Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'

import { cn } from '@/lib/utils'
import type { CanvasShapeKind, CanvasStampId, CanvasTool } from '../../types/canvas'
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip'
import { SHAPE_LABELS, STAMP_OPTIONS, STICKY_COLORS } from './canvasUtils'

const PENCIL_COLORS = ['#1e293b', '#ef4444', '#2563eb', '#16a34a', '#9333ea', '#ea580c']
const PENCIL_WIDTHS = [2, 3, 5, 8]

const SHAPE_LIST: CanvasShapeKind[] = [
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
]

function ShapePreviewIcon({ kind }: { kind: CanvasShapeKind }) {
  return (
    <svg viewBox="0 0 20 20" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6">
      {kind === 'rectangle' && <rect x="3" y="4" width="14" height="12" />}
      {kind === 'rounded-rectangle' && <rect x="3" y="4" width="14" height="12" rx="3.5" />}
      {kind === 'circle' && <circle cx="10" cy="10" r="6.5" />}
      {kind === 'ellipse' && <ellipse cx="10" cy="10" rx="7.5" ry="5" />}
      {kind === 'triangle' && <polygon points="10,3.5 17,16 3,16" />}
      {kind === 'diamond' && <polygon points="10,3 17,10 10,17 3,10" />}
      {kind === 'polygon' && <polygon points="10,3 16.5,6.8 16.5,13.2 10,17 3.5,13.2 3.5,6.8" />}
      {kind === 'star' && <polygon points="10,2.5 12.3,7.3 17.5,8 13.7,11.7 14.6,16.8 10,14.4 5.4,16.8 6.3,11.7 2.5,8 7.7,7.3" />}
      {kind === 'line' && <line x1="4" y1="16" x2="16" y2="4" strokeLinecap="round" />}
      {kind === 'arrow' && (
        <>
          <line x1="4" y1="16" x2="16" y2="4" strokeLinecap="round" />
          <polyline points="9,4 16,4 16,11" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  )
}

function StampPreviewIcon({ stampId, color }: { stampId: CanvasStampId; color: string }) {
  if (stampId.startsWith('number-')) {
    return (
      <span
        className="flex size-5 items-center justify-center rounded-full text-[11px] font-bold text-white"
        style={{ backgroundColor: color }}
      >
        {stampId.replace('number-', '')}
      </span>
    )
  }
  if (stampId === 'question' || stampId === 'exclamation') {
    return (
      <span
        className="flex size-5 items-center justify-center rounded-full text-xs font-bold text-white"
        style={{ backgroundColor: color }}
      >
        {stampId === 'question' ? '?' : '!'}
      </span>
    )
  }
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      {stampId === 'check' && <path d="M5 13l4 4L19 7" />}
      {stampId === 'cross' && <path d="M6 6l12 12M18 6L6 18" />}
      {stampId === 'star' && (
        <polygon
          points="12,3 14.8,8.7 21,9.6 16.5,14 17.6,20.2 12,17.2 6.4,20.2 7.5,14 3,9.6 9.2,8.7"
          fill={color}
        />
      )}
      {stampId === 'heart' && (
        <path
          d="M12 20.5C12 20.5 4 14.8 4 9.5C4 6.7 6.2 4.5 9 4.5C10.7 4.5 11.6 5.3 12 6.2C12.4 5.3 13.3 4.5 15 4.5C17.8 4.5 20 6.7 20 9.5C20 14.8 12 20.5 12 20.5Z"
          fill={color}
        />
      )}
      {stampId === 'flag' && <path d="M5 3v18M5 4h11l-2.5 4L16 12H5" />}
      {stampId === 'pin' && (
        <>
          <path d="M12 21s-6-5.7-6-10.5a6 6 0 1 1 12 0C18 15.3 12 21 12 21Z" />
          <circle cx="12" cy="10.5" r="2" />
        </>
      )}
      {stampId === 'lightbulb' && (
        <>
          <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.7.5 1.2 1.3 1.3 2.1h4.4c.1-.8.6-1.6 1.3-2.1A6 6 0 0 0 12 3Z" />
        </>
      )}
    </svg>
  )
}

export interface CanvasToolbarProps {
  effectiveTool: CanvasTool
  selectedTool: CanvasTool
  activeShape: CanvasShapeKind
  pencilColor: string
  pencilWidth: number
  stickyColor: string
  activeStamp: CanvasStampId
  onSelectTool: (tool: CanvasTool) => void
  onSelectShape: (shape: CanvasShapeKind) => void
  onChangePencilColor: (color: string) => void
  onChangePencilWidth: (width: number) => void
  onChangeStickyColor: (color: string) => void
  onSelectStamp: (stampId: CanvasStampId) => void
  onTriggerImageUpload: () => void
}

function ToolButton({
  label,
  shortcut,
  active,
  onClick,
  children,
}: {
  label: string
  shortcut?: string
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label={label}
            aria-pressed={active}
            onClick={onClick}
            className={cn(
              'flex size-10 shrink-0 items-center justify-center rounded-[10px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--token-colors-border-accent)]',
              active
                ? 'bg-[var(--token-colors-background-accent-subtle,rgba(59,130,246,0.14))] text-[var(--token-colors-foreground-accent,#2563eb)] shadow-xs'
                : 'text-[var(--token-colors-foreground-secondary)] hover:bg-[var(--token-colors-background-subtle,rgba(148,163,184,0.14))] hover:text-[var(--token-colors-foreground-primary)]'
            )}
          >
            {children}
          </button>
        }
      />
      <TooltipContent side="top" sideOffset={10}>
        <span>{label}</span>
        {shortcut ? (
          <kbd
            data-slot="kbd"
            className="ml-1 rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold"
          >
            {shortcut}
          </kbd>
        ) : null}
      </TooltipContent>
    </Tooltip>
  )
}

export function CanvasToolbar({
  effectiveTool,
  activeShape,
  pencilColor,
  pencilWidth,
  stickyColor,
  activeStamp,
  onSelectTool,
  onSelectShape,
  onChangePencilColor,
  onChangePencilWidth,
  onChangeStickyColor,
  onSelectStamp,
  onTriggerImageUpload,
}: CanvasToolbarProps) {
  const [shapesOpen, setShapesOpen] = useState(false)
  const [pencilOpen, setPencilOpen] = useState(false)
  const [stickyOpen, setStickyOpen] = useState(false)
  const [stampOpen, setStampOpen] = useState(false)

  const isShapeActive =
    effectiveTool === 'shapes' || SHAPE_LIST.includes(effectiveTool as CanvasShapeKind)

  return (
    <TooltipProvider delay={300}>
      <aside
        aria-label="Canvas tools"
        onMouseDown={(event) => event.stopPropagation()}
        onPointerDown={(event) => event.stopPropagation()}
        className="fixed bottom-4 left-1/2 z-30 flex max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-[var(--token-dimension-radius-12,12px)] border border-[var(--app-border)] bg-[var(--token-colors-background-canvas)] p-1.5 shadow-[var(--token-shadow-button-secondary)]"
      >
        {/* 1. Select Tool */}
        <ToolButton
          label="Select"
          shortcut="V"
          active={effectiveTool === 'select'}
          onClick={() => onSelectTool('select')}
        >
          <HugeiconsIcon icon={Cursor01Icon} size={20} strokeWidth={1.8} />
        </ToolButton>

        {/* 2. Hand Tool */}
        <ToolButton
          label="Hand (Hold Space)"
          shortcut="H"
          active={effectiveTool === 'hand'}
          onClick={() => onSelectTool('hand')}
        >
          <HandRaisedIcon className="size-5" />
        </ToolButton>

        {/* 3. Pencil / Draw Tool */}
        <Popover open={pencilOpen} onOpenChange={setPencilOpen}>
          <PopoverTrigger
            render={
              <div>
                <ToolButton
                  label="Pencil"
                  shortcut="P"
                  active={effectiveTool === 'pencil'}
                  onClick={() => {
                    onSelectTool('pencil')
                    setPencilOpen((prev) => (effectiveTool === 'pencil' ? !prev : true))
                  }}
                >
                  <HugeiconsIcon icon={PencilEdit01Icon} size={20} strokeWidth={1.8} />
                </ToolButton>
              </div>
            }
          />
          <PopoverContent side="top" sideOffset={12} className="w-56">
            <div className="text-xs font-medium text-muted-foreground">Stroke color</div>
            <div className="flex flex-wrap gap-1.5">
              {PENCIL_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Pencil color ${color}`}
                  onClick={() => {
                    onChangePencilColor(color)
                    onSelectTool('pencil')
                  }}
                  className={cn(
                    'size-6 rounded-full border transition-transform hover:scale-110',
                    pencilColor === color ? 'ring-2 ring-blue-500 ring-offset-1' : 'border-black/15'
                  )}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
            <div className="mt-1 text-xs font-medium text-muted-foreground">Stroke width</div>
            <div className="flex items-center gap-1.5">
              {PENCIL_WIDTHS.map((w) => (
                <button
                  key={w}
                  type="button"
                  aria-label={`Stroke width ${w}px`}
                  onClick={() => {
                    onChangePencilWidth(w)
                    onSelectTool('pencil')
                  }}
                  className={cn(
                    'flex h-7 flex-1 items-center justify-center rounded-md border text-xs font-medium',
                    pencilWidth === w
                      ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                      : 'border-[var(--app-border)] hover:bg-muted'
                  )}
                >
                  {w}px
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        {/* 4. Sticky Note */}
        <Popover open={stickyOpen} onOpenChange={setStickyOpen}>
          <PopoverTrigger
            render={
              <div>
                <ToolButton
                  label="Sticky note"
                  shortcut="N"
                  active={effectiveTool === 'sticky'}
                  onClick={() => {
                    onSelectTool('sticky')
                    setStickyOpen((prev) => (effectiveTool === 'sticky' ? !prev : true))
                  }}
                >
                  <HugeiconsIcon icon={StickyNote02Icon} size={20} strokeWidth={1.8} />
                </ToolButton>
              </div>
            }
          />
          <PopoverContent side="top" sideOffset={12} className="w-48">
            <div className="text-xs font-medium text-muted-foreground">Sticky note color</div>
            <div className="flex items-center gap-2">
              {STICKY_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  aria-label={`Sticky ${c.label}`}
                  onClick={() => {
                    onChangeStickyColor(c.value)
                    onSelectTool('sticky')
                    setStickyOpen(false)
                  }}
                  className={cn(
                    'size-7 rounded-md border transition-transform hover:scale-110',
                    stickyColor === c.value ? 'ring-2 ring-blue-500 ring-offset-1' : 'border-black/15'
                  )}
                  style={{ backgroundColor: c.value }}
                />
              ))}
            </div>
          </PopoverContent>
        </Popover>

        {/* 5. Shapes */}
        <Popover open={shapesOpen} onOpenChange={setShapesOpen}>
          <PopoverTrigger
            render={
              <div>
                <ToolButton
                  label={`Shapes (${SHAPE_LABELS[activeShape]})`}
                  shortcut="S"
                  active={isShapeActive}
                  onClick={() => {
                    onSelectTool('shapes')
                    setShapesOpen((prev) => !prev)
                  }}
                >
                  <HugeiconsIcon icon={GeometricShapes01Icon} size={20} strokeWidth={1.8} />
                </ToolButton>
              </div>
            }
          />
          <PopoverContent side="top" sideOffset={12} className="w-60">
            <div className="text-xs font-medium text-muted-foreground">Shapes</div>
            <div className="grid grid-cols-2 gap-1">
              {SHAPE_LIST.map((shape) => (
                <button
                  key={shape}
                  type="button"
                  onClick={() => {
                    onSelectShape(shape)
                    onSelectTool('shapes')
                    setShapesOpen(false)
                  }}
                  className={cn(
                    'flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs font-medium transition-colors',
                    activeShape === shape && isShapeActive
                      ? 'bg-blue-500/12 text-blue-600 dark:text-blue-400'
                      : 'hover:bg-muted'
                  )}
                >
                  <ShapePreviewIcon kind={shape} />
                  <span className="truncate">{SHAPE_LABELS[shape]}</span>
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        {/* 6. Text */}
        <ToolButton
          label="Text"
          shortcut="T"
          active={effectiveTool === 'text'}
          onClick={() => onSelectTool('text')}
        >
          <HugeiconsIcon icon={CursorTextIcon} size={20} strokeWidth={1.8} />
        </ToolButton>

        {/* 7. Frames */}
        <ToolButton
          label="Frame"
          shortcut="F"
          active={effectiveTool === 'frame'}
          onClick={() => onSelectTool('frame')}
        >
          <HugeiconsIcon icon={FrameIcon} size={20} strokeWidth={1.8} />
        </ToolButton>

        {/* 8. Table */}
        <ToolButton
          label="Table"
          shortcut="G"
          active={effectiveTool === 'table'}
          onClick={() => onSelectTool('table')}
        >
          <HugeiconsIcon icon={GridTableIcon} size={20} strokeWidth={1.8} />
        </ToolButton>

        {/* 9. Image */}
        <ToolButton
          label="Image"
          shortcut="I"
          active={effectiveTool === 'image'}
          onClick={() => onTriggerImageUpload()}
        >
          <HugeiconsIcon icon={Image01Icon} size={20} strokeWidth={1.8} />
        </ToolButton>

        {/* 10. Stamp */}
        <Popover open={stampOpen} onOpenChange={setStampOpen}>
          <PopoverTrigger
            render={
              <div>
                <ToolButton
                  label="Stamp"
                  active={effectiveTool === 'stamp'}
                  onClick={() => {
                    onSelectTool('stamp')
                    setStampOpen((prev) => !prev)
                  }}
                >
                  <HugeiconsIcon icon={Stamp01Icon} size={20} strokeWidth={1.8} />
                </ToolButton>
              </div>
            }
          />
          <PopoverContent side="top" sideOffset={12} className="w-64">
            <div className="text-xs font-medium text-muted-foreground">Stamps</div>
            <div className="grid grid-cols-5 gap-1.5">
              {STAMP_OPTIONS.map((stamp) => (
                <button
                  key={stamp.id}
                  type="button"
                  aria-label={stamp.label}
                  title={stamp.label}
                  onClick={() => {
                    onSelectStamp(stamp.id)
                    onSelectTool('stamp')
                    setStampOpen(false)
                  }}
                  className={cn(
                    'flex size-10 items-center justify-center rounded-lg border transition-colors',
                    activeStamp === stamp.id && effectiveTool === 'stamp'
                      ? 'border-blue-500 bg-blue-500/12'
                      : 'border-transparent hover:bg-muted'
                  )}
                >
                  <StampPreviewIcon stampId={stamp.id} color={stamp.color} />
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>
      </aside>
    </TooltipProvider>
  )
}
