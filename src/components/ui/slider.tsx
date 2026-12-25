import { Slider as SliderPrimitive } from "@base-ui/react/slider"
import * as React from "react"

import { cn } from "@/lib/utils"

type SliderSize = "sm" | "md" | "lg"

type SliderProps = SliderPrimitive.Root.Props & {
  size?: SliderSize | "default"
  showTicks?: boolean
  ticks?: number[]
  showIndicator?: boolean
  showThumb?: boolean
  showValueTooltip?: boolean
  formatValue?: (value: number) => React.ReactNode
}

function getTickPercentages(min: number, max: number, step: number, ticks?: number[]) {
  const span = max - min
  if (span <= 0) return []
  if (ticks?.length) {
    return ticks
      .filter((t) => t >= min && t <= max)
      .map((t) => ((t - min) / span) * 100)
  }
  if (step <= 0) return []
  const count = Math.round(span / step)
  if (count < 1 || count > 25) return []
  return Array.from({ length: count + 1 }, (_, i) => ((i * step) / span) * 100)
}

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  step = 1,
  size = "default",
  showTicks = false,
  ticks,
  showIndicator = true,
  showThumb = true,
  showValueTooltip = true,
  formatValue = (v) => v,
  onValueChange,
  ...props
}: SliderProps) {
  const normalizedSize: SliderSize = size === "default" ? "md" : size
  const [uncontrolledValue, setUncontrolledValue] = React.useState<number | readonly number[]>(
    () => defaultValue ?? [min]
  )

  const currentRaw = value ?? uncontrolledValue
  const resolvedValues = Array.isArray(currentRaw) ? currentRaw : [currentRaw]

  const tickPercentages = React.useMemo(
    () => (showTicks ? getTickPercentages(min, max, step, ticks) : []),
    [showTicks, min, max, step, ticks]
  )

  const handleValueChange: SliderPrimitive.Root.Props["onValueChange"] = (nextValue, details) => {
    if (value === undefined) {
      setUncontrolledValue(nextValue)
    }
    onValueChange?.(nextValue, details)
  }

  return (
    <SliderPrimitive.Root
      className={cn("group/slider data-horizontal:w-full data-vertical:h-full", className)}
      data-slot="slider"
      data-size={normalizedSize}
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      step={step}
      thumbAlignment="edge"
      onValueChange={handleValueChange}
      {...props}
    >
      <SliderPrimitive.Control className="relative flex w-full touch-none items-center py-2 select-none data-disabled:opacity-50 data-vertical:h-full data-vertical:min-h-40 data-vertical:w-auto data-vertical:flex-col data-vertical:px-2 data-vertical:py-0">
        <SliderPrimitive.Track
          data-slot="slider-track"
          className="relative grow overflow-hidden rounded-[var(--token-dimension-radius-rounded,99px)] bg-[var(--token-colors-background-muted)] select-none data-horizontal:h-1.5 data-horizontal:w-full data-vertical:h-full data-vertical:w-1.5 group-data-[size=sm]/slider:data-horizontal:h-1 group-data-[size=md]/slider:data-horizontal:h-1.5 group-data-[size=lg]/slider:data-horizontal:h-2 group-data-[size=sm]/slider:data-vertical:w-1 group-data-[size=md]/slider:data-vertical:w-1.5 group-data-[size=lg]/slider:data-vertical:w-2"
        >
          {showIndicator ? (
            <SliderPrimitive.Indicator
              data-slot="slider-range"
              className="rounded-[var(--token-dimension-radius-rounded,99px)] bg-[var(--token-actions-primary-background)] select-none data-horizontal:h-full data-vertical:w-full"
            />
          ) : null}
          {tickPercentages.length > 0 ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 inset-x-[4px] group-data-[orientation=vertical]/slider:inset-x-0 group-data-[orientation=vertical]/slider:inset-y-[4px]"
            >
              {tickPercentages.map((pct, index) => (
                <span
                  key={index}
                  style={{ left: `${pct}%` }}
                  className="absolute top-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--token-colors-foreground-tertiary)]"
                />
              ))}
            </div>
          ) : null}
        </SliderPrimitive.Track>
        {Array.from({ length: resolvedValues.length }, (_, index) => (
          <SliderPrimitive.Thumb
            data-slot="slider-thumb"
            key={index}
            index={index}
            className={cn(
              "group/thumb relative block shrink-0 rounded-[var(--token-dimension-radius-rounded,99px)] select-none after:absolute after:-inset-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50",
              showThumb
                ? "cursor-grab bg-[var(--token-actions-primary-foreground)] shadow-[0_2px_6px_rgba(0,0,0,0.18),0_0_1px_rgba(0,0,0,0.12)] transition-[transform,box-shadow,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03] focus-visible:shadow-[0_0_0_2px_var(--token-colors-background-canvas),0_0_0_4px_var(--token-colors-background-accent)] active:scale-[1.1] active:cursor-grabbing data-dragging:scale-[1.12] data-dragging:bg-white/85 data-dragging:backdrop-blur-md data-dragging:ring-1 data-dragging:ring-white/80 group-data-[size=sm]/slider:h-[14px] group-data-[size=sm]/slider:w-[20px] group-data-[size=md]/slider:h-[18px] group-data-[size=md]/slider:w-[26px] group-data-[size=lg]/slider:h-[22px] group-data-[size=lg]/slider:w-[32px] group-data-[size=sm]/slider:data-vertical:h-[20px] group-data-[size=sm]/slider:data-vertical:w-[14px] group-data-[size=md]/slider:data-vertical:h-[26px] group-data-[size=md]/slider:data-vertical:w-[18px] group-data-[size=lg]/slider:data-vertical:h-[32px] group-data-[size=lg]/slider:data-vertical:w-[22px]"
                : "size-3 opacity-0"
            )}
          >
            {showThumb && showValueTooltip ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 scale-90 rounded-full bg-[var(--token-actions-primary-background)] px-2 py-0.5 text-xs font-medium whitespace-nowrap text-[var(--token-actions-primary-foreground)] opacity-0 shadow-sm transition-[opacity,transform] duration-150 group-data-[dragging]/thumb:scale-100 group-data-[dragging]/thumb:opacity-100 group-focus-visible/thumb:scale-100 group-focus-visible/thumb:opacity-100"
              >
                {formatValue(resolvedValues[index] ?? min)}
              </span>
            ) : null}
          </SliderPrimitive.Thumb>
        ))}
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  )
}

export { Slider }
export type { SliderProps, SliderSize }
