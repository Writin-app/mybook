import * as React from "react"
import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group"
import { Cancel01Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { IconWrapper } from "@/components/ui/icon-wrapper"
import { toggleVariants } from "@/components/ui/toggle"

const ToggleGroupContext = React.createContext<
  VariantProps<typeof toggleVariants> & {
    spacing?: number
    orientation?: "horizontal" | "vertical"
  }
>({
  size: "md",
  variant: "default",
  selectionStyle: "selected",
  iconOnly: false,
  spacing: 2,
  orientation: "horizontal",
})

function ToggleGroup({
  className,
  variant = "default",
  selectionStyle = "selected",
  size = "md",
  iconOnly = false,
  spacing = 2,
  orientation = "horizontal",
  children,
  ...props
}: ToggleGroupPrimitive.Props &
  VariantProps<typeof toggleVariants> & {
    spacing?: number
    orientation?: "horizontal" | "vertical"
  }) {
  return (
    <ToggleGroupPrimitive
      data-slot="toggle-group"
      data-variant={variant}
      data-selection-style={selectionStyle}
      data-size={size}
      data-spacing={spacing}
      data-orientation={orientation}
      orientation={orientation}
      style={{ "--gap": spacing } as React.CSSProperties}
      className={cn(
        "group/toggle-group flex w-fit flex-row flex-wrap items-center gap-[--spacing(var(--gap))] data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch",
        className
      )}
      {...props}
    >
      <ToggleGroupContext.Provider
        value={{ variant, selectionStyle, size, iconOnly, spacing, orientation }}
      >
        {children}
      </ToggleGroupContext.Provider>
    </ToggleGroupPrimitive>
  )
}

function ToggleGroupItem({
  className,
  children,
  variant,
  selectionStyle,
  size,
  iconOnly,
  showSelectedTick = false,
  count,
  onDismiss,
  ...props
}: TogglePrimitive.Props &
  VariantProps<typeof toggleVariants> & {
    showSelectedTick?: boolean
    count?: number | string
    onDismiss?: () => void
  }) {
  const context = React.useContext(ToggleGroupContext)
  const resolvedVariant = variant ?? context.variant ?? "default"
  const resolvedSelectionStyle = selectionStyle ?? context.selectionStyle ?? "selected"
  const resolvedSize = size ?? context.size ?? "md"
  const resolvedIconOnly = iconOnly ?? context.iconOnly ?? false
  const iconWrapperSize =
    resolvedSize === "xs" ? "16" : resolvedSize === "lg" ? "24" : "20"

  return (
    <TogglePrimitive
      data-slot="toggle-group-item"
      data-variant={resolvedVariant}
      data-selection-style={resolvedSelectionStyle}
      data-size={resolvedSize}
      data-spacing={context.spacing}
      className={cn(
        "group/toggle shrink-0 focus:z-10 focus-visible:z-10",
        "group-data-[spacing=0]/toggle-group:rounded-none",
        "group-data-[orientation=horizontal]/toggle-group:group-data-[spacing=0]/toggle-group:first:rounded-l-[var(--token-dimension-radius-rounded)]",
        "group-data-[orientation=horizontal]/toggle-group:group-data-[spacing=0]/toggle-group:last:rounded-r-[var(--token-dimension-radius-rounded)]",
        "group-data-[orientation=vertical]/toggle-group:group-data-[spacing=0]/toggle-group:first:rounded-t-[var(--token-dimension-radius-16)]",
        "group-data-[orientation=vertical]/toggle-group:group-data-[spacing=0]/toggle-group:last:rounded-b-[var(--token-dimension-radius-16)]",
        "group-data-[orientation=horizontal]/toggle-group:group-data-[spacing=0]/toggle-group:data-[variant=outline]:border-l-0",
        "group-data-[orientation=horizontal]/toggle-group:group-data-[spacing=0]/toggle-group:data-[variant=outline]:first:border-l",
        toggleVariants({
          variant: resolvedVariant,
          selectionStyle: resolvedSelectionStyle,
          size: resolvedSize,
          iconOnly: resolvedIconOnly,
        }),
        className
      )}
      {...props}
    >
      {showSelectedTick && !resolvedIconOnly && (
        <IconWrapper
          size={iconWrapperSize}
          className="hidden group-aria-pressed/toggle:inline-flex group-data-[pressed]/toggle:inline-flex group-data-[state=on]/toggle:inline-flex"
        >
          <HugeiconsIcon aria-hidden="true" icon={Tick02Icon} strokeWidth={2} />
        </IconWrapper>
      )}
      {children}
      {count !== undefined && !resolvedIconOnly && (
        <Badge
          variant="secondary"
          emphasis="strong"
          size={resolvedSize === "xs" ? "sm" : "md"}
          className="group-disabled/toggle:opacity-20"
        >
          {count}
        </Badge>
      )}
      {onDismiss && !resolvedIconOnly && (
        <span
          role="button"
          tabIndex={0}
          aria-label="Remove"
          onClick={(event) => {
            event.stopPropagation()
            onDismiss()
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault()
              event.stopPropagation()
              onDismiss()
            }
          }}
          className="inline-flex items-center justify-center rounded-full opacity-80 hover:opacity-100"
        >
          <IconWrapper size={iconWrapperSize}>
            <HugeiconsIcon aria-hidden="true" icon={Cancel01Icon} strokeWidth={1.75} />
          </IconWrapper>
        </span>
      )}
    </TogglePrimitive>
  )
}

export { ToggleGroup, ToggleGroupItem }
