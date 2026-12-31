import { useEffect, useMemo, useState } from 'react'
import Konva from 'konva'
import { Arrow, Circle, Ellipse, Group, Image as KonvaImage, Line, Path, Rect, Text } from 'react-konva'

import type { CanvasObject, CanvasStampId } from '../../types/canvas'

interface CanvasImageNodeProps {
  imageSrc: string
  width: number
  height: number
}

function CanvasImageNode({ imageSrc, width, height }: CanvasImageNodeProps) {
  const [image, setImage] = useState<HTMLImageElement | null>(null)

  useEffect(() => {
    let cancelled = false
    const img = new window.Image()
    img.onload = () => {
      if (!cancelled) setImage(img)
    }
    img.src = imageSrc
    return () => {
      cancelled = true
    }
  }, [imageSrc])

  if (!image) {
    return <Rect width={width} height={height} fill="#f1f5f9" stroke="#cbd5e1" strokeWidth={1} cornerRadius={8} />
  }

  return <KonvaImage image={image} width={width} height={height} />
}

function buildPolygonPoints(sides: number, width: number, height: number): number[] {
  const cx = width / 2
  const cy = height / 2
  const rx = width / 2
  const ry = height / 2
  const pts: number[] = []
  for (let i = 0; i < sides; i += 1) {
    const angle = (Math.PI * 2 * i) / sides - Math.PI / 2
    pts.push(cx + rx * Math.cos(angle), cy + ry * Math.sin(angle))
  }
  return pts
}

function buildStarPoints(pointsCount: number, width: number, height: number): number[] {
  const cx = width / 2
  const cy = height / 2
  const outerRx = width / 2
  const outerRy = height / 2
  const innerRx = outerRx * 0.42
  const innerRy = outerRy * 0.42
  const pts: number[] = []
  for (let i = 0; i < pointsCount * 2; i += 1) {
    const angle = (Math.PI * i) / pointsCount - Math.PI / 2
    const isOuter = i % 2 === 0
    const rx = isOuter ? outerRx : innerRx
    const ry = isOuter ? outerRy : innerRy
    pts.push(cx + rx * Math.cos(angle), cy + ry * Math.sin(angle))
  }
  return pts
}

function CanvasStampNode({
  stampId,
  width,
  height,
  color,
}: {
  stampId: CanvasStampId
  width: number
  height: number
  color: string
}) {
  const size = Math.min(width, height)
  const scale = size / 24
  const offsetX = (width - size) / 2
  const offsetY = (height - size) / 2

  if (stampId.startsWith('number-')) {
    const num = stampId.replace('number-', '')
    return (
      <Group>
        <Circle x={width / 2} y={height / 2} radius={size / 2 - 2} fill={color} />
        <Text
          text={num}
          width={width}
          height={height}
          align="center"
          verticalAlign="middle"
          fontSize={Math.max(12, size * 0.5)}
          fontStyle="bold"
          fontFamily="Figtree"
          fill="#ffffff"
        />
      </Group>
    )
  }

  if (stampId === 'question' || stampId === 'exclamation') {
    return (
      <Group>
        <Circle x={width / 2} y={height / 2} radius={size / 2 - 2} fill={color} />
        <Text
          text={stampId === 'question' ? '?' : '!'}
          width={width}
          height={height}
          align="center"
          verticalAlign="middle"
          fontSize={Math.max(14, size * 0.56)}
          fontStyle="bold"
          fontFamily="Figtree"
          fill="#ffffff"
        />
      </Group>
    )
  }

  if (stampId === 'star') {
    return <Line points={buildStarPoints(5, width, height)} closed fill={color} stroke={color} strokeWidth={1} />
  }

  const paths: Record<string, string> = {
    check: 'M5 13l4 4L19 7',
    cross: 'M6 6l12 12M18 6L6 18',
    heart: 'M12 20.5C12 20.5 4 14.8 4 9.5C4 6.7 6.2 4.5 9 4.5C10.7 4.5 11.6 5.3 12 6.2C12.4 5.3 13.3 4.5 15 4.5C17.8 4.5 20 6.7 20 9.5C20 14.8 12 20.5 12 20.5Z',
    flag: 'M5 3v18M5 4h11l-2.5 4L16 12H5',
    pin: 'M12 21s-6-5.7-6-10.5a6 6 0 1 1 12 0C18 15.3 12 21 12 21Zm0-8.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
    lightbulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.7.5 1.2 1.3 1.3 2.1h4.4c.1-.8.6-1.6 1.3-2.1A6 6 0 0 0 12 3Z',
  }

  const isFilled = stampId === 'heart'

  return (
    <Group>
      <Circle
        x={width / 2}
        y={height / 2}
        radius={size / 2 - 2}
        fill={isFilled ? '#fff1f2' : '#ffffff'}
        stroke={color}
        strokeWidth={2}
      />
      <Path
        x={offsetX + size * 0.16}
        y={offsetY + size * 0.16}
        scaleX={scale * 0.68}
        scaleY={scale * 0.68}
        data={paths[stampId] ?? paths.check}
        stroke={color}
        fill={isFilled ? color : undefined}
        strokeWidth={2.5}
        lineCap="round"
        lineJoin="round"
      />
    </Group>
  )
}

export interface CanvasObjectRendererProps {
  object: CanvasObject
  isSelected: boolean
  isDraggable: boolean
  onSelect: (objectId: string, shiftKey: boolean) => void
  onDragStart: (object: CanvasObject) => void
  onDragMove: (object: CanvasObject, node: Konva.Node) => void
  onDragEnd: (object: CanvasObject, node: Konva.Node) => void
  onTransformEnd: (object: CanvasObject, node: Konva.Node) => void
  onOpenTextEditor: (object: CanvasObject) => void
  onOpenFrameRename: (object: CanvasObject) => void
  onOpenTableCellEditor: (object: CanvasObject, row: number, col: number, cellX: number, cellY: number, cellW: number, cellH: number) => void
  onOpenDocument: (documentId: string) => void
}

export function CanvasObjectRenderer({
  object,
  isSelected,
  isDraggable,
  onSelect,
  onDragStart,
  onDragMove,
  onDragEnd,
  onTransformEnd,
  onOpenTextEditor,
  onOpenFrameRename,
  onOpenTableCellEditor,
  onOpenDocument,
}: CanvasObjectRendererProps) {
  const flatPoints = useMemo(
    () => (object.points ? object.points.flatMap((p) => [p.x, p.y]) : [0, 0, object.width, object.height]),
    [object.points, object.width, object.height]
  )

  if (!object.visible) return null

  const common = {
    id: object.id,
    x: object.x,
    y: object.y,
    width: object.width,
    height: object.height,
    rotation: object.rotation,
    draggable: isDraggable && !object.locked,
    opacity: object.style.opacity ?? 1,
    onMouseDown: (event: Konva.KonvaEventObject<MouseEvent>) => {
      if (!isDraggable) return
      event.cancelBubble = true
      if (!isSelected && !event.evt.shiftKey) {
        onSelect(object.id, false)
      }
    },
    onTouchStart: (event: Konva.KonvaEventObject<TouchEvent>) => {
      if (!isDraggable) return
      event.cancelBubble = true
      if (!isSelected) {
        onSelect(object.id, false)
      }
    },
    onClick: (event: Konva.KonvaEventObject<MouseEvent>) => {
      if (!isDraggable) return
      event.cancelBubble = true
      if (event.evt.shiftKey || !isSelected) {
        onSelect(object.id, event.evt.shiftKey)
      }
    },
    onTap: (event: Konva.KonvaEventObject<TouchEvent>) => {
      if (!isDraggable) return
      event.cancelBubble = true
      onSelect(object.id, false)
    },
    onDragStart: () => onDragStart(object),
    onDragMove: (event: Konva.KonvaEventObject<DragEvent>) => onDragMove(object, event.target),
    onDragEnd: (event: Konva.KonvaEventObject<DragEvent>) => onDragEnd(object, event.target),
    onTransformEnd: (event: Konva.KonvaEventObject<Event>) => onTransformEnd(object, event.target),
  }

  if (object.type === 'text' || object.type === 'sticky') {
    return (
      <Group
        {...common}
        onDblClick={(event) => {
          event.cancelBubble = true
          onOpenTextEditor(object)
        }}
        onDblTap={(event) => {
          event.cancelBubble = true
          onOpenTextEditor(object)
        }}
      >
        <Rect
          width={object.width}
          height={object.height}
          fill={object.type === 'sticky' ? (object.style.fill ?? '#fde68a') : (object.style.fill ?? 'transparent')}
          stroke={object.style.stroke === 'transparent' ? undefined : object.style.stroke}
          strokeWidth={object.style.strokeWidth ?? 0}
          cornerRadius={object.style.cornerRadius ?? (object.type === 'sticky' ? 12 : 4)}
          shadowColor={object.type === 'sticky' ? 'rgba(15, 23, 42, 0.12)' : undefined}
          shadowBlur={object.type === 'sticky' ? 10 : 0}
          shadowOffsetY={object.type === 'sticky' ? 4 : 0}
        />
        <Text
          text={object.text ?? ''}
          width={object.width}
          height={object.height}
          padding={12}
          fontFamily={object.style.fontFamily ?? 'Figtree'}
          fontSize={object.style.fontSize ?? 16}
          fontStyle={object.style.fontStyle ?? 'normal'}
          fontVariant={object.style.fontWeight === 'bold' ? 'bold' : 'normal'}
          fill="#1f2937"
          align={object.style.textAlign ?? (object.type === 'sticky' ? 'center' : 'left')}
          verticalAlign={object.style.verticalAlign ?? (object.type === 'sticky' ? 'middle' : 'top')}
          wrap="word"
        />
      </Group>
    )
  }

  if (object.type === 'frame') {
    return (
      <Group {...common}>
        <Text
          text={object.name ?? object.text ?? 'Frame'}
          x={2}
          y={-22}
          fontFamily="Figtree"
          fontSize={13}
          fontStyle="bold"
          fill="#64748b"
          onDblClick={(event) => {
            event.cancelBubble = true
            onOpenFrameRename(object)
          }}
        />
        <Rect
          width={object.width}
          height={object.height}
          fill={object.style.fill ?? 'rgba(255, 255, 255, 0.72)'}
          stroke={object.style.stroke ?? '#94a3b8'}
          strokeWidth={object.style.strokeWidth ?? 1.5}
          cornerRadius={object.style.cornerRadius ?? 12}
        />
      </Group>
    )
  }

  if (object.type === 'rectangle' || object.type === 'rounded-rectangle') {
    return (
      <Rect
        {...common}
        fill={object.style.fill ?? '#eff6ff'}
        stroke={object.style.stroke ?? '#94a3b8'}
        strokeWidth={object.style.strokeWidth ?? 1.5}
        cornerRadius={object.type === 'rounded-rectangle' ? (object.style.cornerRadius || 20) : (object.style.cornerRadius ?? 0)}
      />
    )
  }

  if (object.type === 'ellipse' || object.type === 'circle') {
    return (
      <Group {...common}>
        <Ellipse
          x={object.width / 2}
          y={object.height / 2}
          radiusX={Math.max(1, object.width / 2)}
          radiusY={Math.max(1, object.height / 2)}
          fill={object.style.fill ?? '#dbeafe'}
          stroke={object.style.stroke ?? '#94a3b8'}
          strokeWidth={object.style.strokeWidth ?? 1.5}
        />
      </Group>
    )
  }

  if (object.type === 'triangle') {
    return (
      <Group {...common}>
        <Line
          points={[object.width / 2, 0, object.width, object.height, 0, object.height]}
          closed
          fill={object.style.fill ?? '#e0e7ff'}
          stroke={object.style.stroke ?? '#94a3b8'}
          strokeWidth={object.style.strokeWidth ?? 1.5}
          lineJoin="round"
        />
      </Group>
    )
  }

  if (object.type === 'diamond') {
    return (
      <Group {...common}>
        <Line
          points={[
            object.width / 2, 0,
            object.width, object.height / 2,
            object.width / 2, object.height,
            0, object.height / 2,
          ]}
          closed
          fill={object.style.fill ?? '#e0e7ff'}
          stroke={object.style.stroke ?? '#94a3b8'}
          strokeWidth={object.style.strokeWidth ?? 1.5}
          lineJoin="round"
        />
      </Group>
    )
  }

  if (object.type === 'polygon') {
    return (
      <Group {...common}>
        <Line
          points={buildPolygonPoints(6, object.width, object.height)}
          closed
          fill={object.style.fill ?? '#e0e7ff'}
          stroke={object.style.stroke ?? '#94a3b8'}
          strokeWidth={object.style.strokeWidth ?? 1.5}
          lineJoin="round"
        />
      </Group>
    )
  }

  if (object.type === 'star') {
    return (
      <Group {...common}>
        <Line
          points={buildStarPoints(5, object.width, object.height)}
          closed
          fill={object.style.fill ?? '#fef08a'}
          stroke={object.style.stroke ?? '#94a3b8'}
          strokeWidth={object.style.strokeWidth ?? 1.5}
          lineJoin="round"
        />
      </Group>
    )
  }

  if (object.type === 'line') {
    return (
      <Group {...common}>
        <Line
          points={flatPoints}
          stroke={object.style.stroke ?? '#475569'}
          strokeWidth={object.style.strokeWidth ?? 3}
          dash={object.style.lineStyle === 'dashed' ? [10, 8] : undefined}
          hitStrokeWidth={12}
          lineCap="round"
        />
      </Group>
    )
  }

  if (object.type === 'arrow') {
    return (
      <Group {...common}>
        <Arrow
          points={flatPoints}
          pointerLength={12}
          pointerWidth={12}
          stroke={object.style.stroke ?? '#475569'}
          strokeWidth={object.style.strokeWidth ?? 3}
          fill={object.style.stroke ?? '#475569'}
          dash={object.style.lineStyle === 'dashed' ? [10, 8] : undefined}
          hitStrokeWidth={12}
          lineCap="round"
        />
      </Group>
    )
  }

  if (object.type === 'pencil') {
    return (
      <Group {...common}>
        <Line
          points={flatPoints}
          stroke={object.style.stroke ?? '#1e293b'}
          strokeWidth={object.style.strokeWidth ?? 3}
          tension={0.4}
          lineCap="round"
          lineJoin="round"
          hitStrokeWidth={14}
        />
      </Group>
    )
  }

  if (object.type === 'stamp') {
    return (
      <Group {...common}>
        <CanvasStampNode
          stampId={object.stampId ?? 'check'}
          width={object.width}
          height={object.height}
          color={object.style.fill ?? '#16a34a'}
        />
      </Group>
    )
  }

  if (object.type === 'table' && object.tableData) {
    const { colWidths, rowHeights, cells } = object.tableData
    const totalW = colWidths.reduce((s, w) => s + w, 0) || object.width
    const totalH = rowHeights.reduce((s, h) => s + h, 0) || object.height
    const scaleX = object.width / totalW
    const scaleY = object.height / totalH

    let accY = 0
    return (
      <Group {...common}>
        <Rect
          width={object.width}
          height={object.height}
          fill="#ffffff"
          stroke={object.style.stroke ?? '#cbd5e1'}
          strokeWidth={object.style.strokeWidth ?? 1}
          cornerRadius={6}
        />
        {cells.map((row, rIdx) => {
          const rh = (rowHeights[rIdx] ?? 40) * scaleY
          const cellY = accY
          accY += rh
          let accX = 0
          return row.map((cell, cIdx) => {
            const cw = (colWidths[cIdx] ?? 120) * scaleX
            const cellX = accX
            accX += cw
            return (
              <Group
                key={`${rIdx}-${cIdx}`}
                x={cellX}
                y={cellY}
                onDblClick={(event) => {
                  event.cancelBubble = true
                  onOpenTableCellEditor(object, rIdx, cIdx, cellX, cellY, cw, rh)
                }}
              >
                <Rect
                  width={cw}
                  height={rh}
                  fill={cell.fill ?? (rIdx === 0 ? '#f1f5f9' : '#ffffff')}
                  stroke="#cbd5e1"
                  strokeWidth={1}
                />
                <Text
                  text={cell.text}
                  width={cw}
                  height={rh}
                  padding={8}
                  fontFamily="Figtree"
                  fontSize={13}
                  fontStyle={cell.fontWeight === 'bold' ? 'bold' : 'normal'}
                  fill={cell.textColor ?? '#1f2937'}
                  align={cell.textAlign ?? 'left'}
                  verticalAlign="middle"
                  ellipsis
                />
              </Group>
            )
          })
        })}
      </Group>
    )
  }

  if (object.type === 'document') {
    return (
      <Group
        {...common}
        onDblClick={(event) => {
          event.cancelBubble = true
          if (object.documentId) onOpenDocument(object.documentId)
        }}
      >
        <Rect
          width={object.width}
          height={object.height}
          fill={object.style.fill ?? '#ffffff'}
          stroke={object.style.stroke ?? '#cbd5e1'}
          strokeWidth={object.style.strokeWidth ?? 1.5}
          cornerRadius={12}
        />
        <Text text="Writin document" x={14} y={14} width={object.width - 28} fontSize={11} fill="#64748b" />
        <Text
          text={object.name ?? 'Untitled document'}
          x={14}
          y={42}
          width={object.width - 28}
          height={54}
          fontFamily="Figtree"
          fontSize={16}
          fontStyle="bold"
          fill="#1f2937"
          wrap="word"
        />
      </Group>
    )
  }

  if (object.type === 'image' && object.imageSrc) {
    return (
      <Group {...common}>
        <CanvasImageNode imageSrc={object.imageSrc} width={object.width} height={object.height} />
      </Group>
    )
  }

  return null
}
