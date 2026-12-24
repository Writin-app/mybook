import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { Cancel01Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { IconWrapper } from "@/components/ui/icon-wrapper"

export type ToggleVariant = "default" | "outline" | "ghost"
export type ToggleSize = "xs" | "sm" | "md" | "default" | "lg"
export type ToggleSelectionStyle = "selected" | "pressed"

const toggleVariants = cva(
  [
    "group/toggle inline-flex shrink-0 cursor-pointer items-center justify-center",
    "gap-[var(--token-dimension-spacing-4)] rounded-[var(--token-dimension-radius-rounded)]",
    "font-[family-name:var(--token-typography-font-family-primary)] font-[number:var(--token-typography-font-weight-medium)] tracking-[var(--token-typography-letter-spacing-normal)] whitespace-nowrap antialiased",
    "transition-all outline-none",
    "focus-visible:shadow-[0_0_0_2px_var(--token-colors-background-canvas),0_0_0_4px_var(--token-colors-background-accent)]",
    "aria-invalid:border-[var(--token-colors-border-destructive-strong)] aria-invalid:ring-2 aria-invalid:ring-[var(--token-focus-ring-destructive)]",
    "disabled:pointer-events-none",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        default: [
          "bg-[var(--token-actions-secondary-background)] text-[var(--token-actions-secondary-foreground)]",
          "hover:bg-[var(--token-actions-secondary-background-hover)]",
          "active:bg-[var(--token-actions-secondary-background-pressed)] active:text-[var(--token-actions-secondary-foreground-pressed)]",
          "disabled:bg-[var(--token-actions-disabled-background)] disabled:text-[var(--token-actions-disabled-foreground)]",
        ].join(" "),
        outline: [
          "border border-solid border-[var(--token-actions-outline-border)] bg-transparent text-[var(--token-actions-outline-foreground)]",
          "hover:bg-[var(--token-actions-outline-background-hover)]",
          "active:bg-[var(--token-actions-outline-background-pressed)] active:text-[var(--token-actions-outline-foreground-pressed)]",
          "disabled:border-[var(--token-actions-disabled-border)] disabled:bg-[var(--token-actions-disabled-background)] disabled:text-[var(--token-actions-disabled-foreground)]",
        ].join(" "),
        ghost: [
          "bg-transparent text-[var(--token-actions-ghost-foreground)]",
          "hover:bg-[var(--token-actions-ghost-background-hover)]",
          "active:bg-[var(--token-actions-ghost-background-pressed)] active:text-[var(--token-actions-ghost-foreground-pressed)]",
          "disabled:bg-transparent disabled:text-[var(--token-actions-disabled-foreground)]",
        ].join(" "),
      },
      selectionStyle: {
        selected: "",
        pressed: "",
      },
      size: {
        xs: "h-[var(--token-dimension-size-24)] px-[var(--token-dimension-spacing-8)] py-[var(--token-dimension-spacing-4)] text-[length:var(--token-typography-font-size-12)] leading-[var(--token-typography-line-height-16)] [&_svg:not([class*='size-'])]:size-3",
        sm: "h-[var(--token-dimension-size-32)] px-[var(--token-dimension-spacing-10)] py-[var(--token-dimension-spacing-4)] text-[length:var(--token-typography-font-size-14)] leading-[18px] [&_svg:not([class*='size-'])]:size-4",
        md: "h-[var(--token-dimension-size-40)] px-[var(--token-dimension-spacing-12)] py-[var(--token-dimension-spacing-6)] text-[length:var(--token-typography-font-size-16)] leading-[var(--token-typography-line-height-20)] [&_svg:not([class*='size-'])]:size-4",
        default:
          "h-[var(--token-dimension-size-40)] px-[var(--token-dimension-spacing-12)] py-[var(--token-dimension-spacing-6)] text-[length:var(--token-typography-font-size-16)] leading-[var(--token-typography-line-height-20)] [&_svg:not([class*='size-'])]:size-4",
        lg: "h-[var(--token-dimension-size-48)] px-[var(--token-dimension-spacing-16)] py-[var(--token-dimension-spacing-8)] text-[length:var(--token-typography-font-size-16)] leading-[var(--token-typography-line-height-20)] [&_svg:not([class*='size-'])]:size-5",
      },
      iconOnly: {
        true: "px-0",
        false: "",
      },
    },
    compoundVariants: [
      {
        variant: "default",
        selectionStyle: "selected",
        className:
          "aria-pressed:bg-[var(--token-actions-secondary-background-selected)] aria-pressed:text-[var(--token-actions-secondary-foreground-selected)] data-[pressed]:bg-[var(--token-actions-secondary-background-selected)] data-[pressed]:text-[var(--token-actions-secondary-foreground-selected)] data-[state=on]:bg-[var(--token-actions-secondary-background-selected)] data-[state=on]:text-[var(--token-actions-secondary-foreground-selected)]",
      },
      {
        variant: "outline",
        selectionStyle: "selected",
        className:
          "aria-pressed:border-[var(--token-actions-outline-border)] aria-pressed:bg-[var(--token-actions-secondary-background-selected)] aria-pressed:text-[var(--token-actions-outline-foreground-active)] data-[pressed]:border-[var(--token-actions-outline-border)] data-[pressed]:bg-[var(--token-actions-secondary-background-selected)] data-[pressed]:text-[var(--token-actions-outline-foreground-active)] data-[state=on]:border-[var(--token-actions-outline-border)] data-[state=on]:bg-[var(--token-actions-secondary-background-selected)] data-[state=on]:text-[var(--token-actions-outline-foreground-active)]",
      },
      {
        variant: "ghost",
        selectionStyle: "selected",
        className:
          "aria-pressed:bg-[var(--token-actions-secondary-background-selected)] aria-pressed:text-[var(--token-actions-ghost-foreground-active)] data-[pressed]:bg-[var(--token-actions-secondary-background-selected)] data-[pressed]:text-[var(--token-actions-ghost-foreground-active)] data-[state=on]:bg-[var(--token-actions-secondary-background-selected)] data-[state=on]:text-[var(--token-actions-ghost-foreground-active)]",
      },
      {
        variant: "default",
        selectionStyle: "pressed",
        className:
          "aria-pressed:bg-[var(--token-actions-secondary-background-pressed)] aria-pressed:text-[var(--token-actions-secondary-foreground-pressed)] data-[pressed]:bg-[var(--token-actions-secondary-background-pressed)] data-[pressed]:text-[var(--token-actions-secondary-foreground-pressed)] data-[state=on]:bg-[var(--token-actions-secondary-background-pressed)] data-[state=on]:text-[var(--token-actions-secondary-foreground-pressed)]",
      },
      {
        variant: "outline",
        selectionStyle: "pressed",
        className:
          "aria-pressed:border-[var(--token-actions-outline-border)] aria-pressed:bg-[var(--token-actions-outline-background-pressed)] aria-pressed:text-[var(--token-actions-outline-foreground-pressed)] data-[pressed]:border-[var(--token-actions-outline-border)] data-[pressed]:bg-[var(--token-actions-outline-background-pressed)] data-[pressed]:text-[var(--token-actions-outline-foreground-pressed)] data-[state=on]:border-[var(--token-actions-outline-border)] data-[state=on]:bg-[var(--token-actions-outline-background-pressed)] data-[state=on]:text-[var(--token-actions-outline-foreground-pressed)]",
      },
      {
        variant: "ghost",
        selectionStyle: "pressed",
        className:
          "aria-pressed:bg-[var(--token-actions-ghost-background-pressed)] aria-pressed:text-[var(--token-actions-ghost-foreground-pressed)] data-[pressed]:bg-[var(--token-actions-ghost-background-pressed)] data-[pressed]:text-[var(--token-actions-ghost-foreground-pressed)] data-[state=on]:bg-[var(--token-actions-ghost-background-pressed)] data-[state=on]:text-[var(--token-actions-ghost-foreground-pressed)]",
      },
      { size: "xs", iconOnly: true, className: "size-[var(--token-dimension-size-24)]" },
      { size: "sm", iconOnly: true, className: "size-[var(--token-dimension-size-32)]" },
      { size: "md", iconOnly: true, className: "size-[var(--token-dimension-size-40)]" },
      { size: "default", iconOnly: true, className: "size-[var(--token-dimension-size-40)]" },
      { size: "lg", iconOnly: true, className: "size-[var(--token-dimension-size-48)]" },
    ],
    defaultVariants: {
      variant: "default",
      selectionStyle: "selected",
      size: "md",
      iconOnly: false,
    },
  }
)

export interface ToggleProps
  extends TogglePrimitive.Props,
    VariantProps<typeof toggleVariants> {
  showSelectedTick?: boolean
  count?: number | string
  onDismiss?: () => void
}

function Toggle({
  className,
  variant = "default",
  selectionStyle = "selected",
  size = "md",
  iconOnly = false,
  showSelectedTick = false,
  count,
  onDismiss,
  children,
  ...props
}: ToggleProps) {
  const iconWrapperSize = size === "xs" ? "16" : size === "lg" ? "24" : "20"

  return (
    <TogglePrimitive
      data-slot="toggle"
      className={cn(toggleVariants({ variant, selectionStyle, size, iconOnly }), className)}
      {...props}
    >
      {showSelectedTick && !iconOnly && (
        <IconWrapper
          size={iconWrapperSize}
          className="hidden group-aria-pressed/toggle:inline-flex group-data-[pressed]/toggle:inline-flex group-data-[state=on]/toggle:inline-flex"
        >
          <HugeiconsIcon aria-hidden="true" icon={Tick02Icon} strokeWidth={2} />
        </IconWrapper>
      )}
      {children}
      {count !== undefined && !iconOnly && (
        <Badge
          variant="secondary"
          emphasis="strong"
          size={size === "xs" ? "sm" : "md"}
          className="group-disabled/toggle:opacity-20"
        >
          {count}
        </Badge>
      )}
      {onDismiss && !iconOnly && (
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

export { Toggle, toggleVariants }
