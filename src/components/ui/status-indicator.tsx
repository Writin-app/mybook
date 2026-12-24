import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const statusIndicatorVariants = cva(
  [
    "relative inline-flex shrink-0 items-center justify-center rounded-full",
    "ring-[1.5px] ring-[var(--token-colors-background-canvas)]",
  ],
  {
    variants: {
      size: {
        xs: "size-[6px]",
        sm: "size-[8px]",
        md: "size-[10px]",
        lg: "size-[12px] [&_svg]:size-[10px]",
        xl: "size-[14px] [&_svg]:size-[10px]",
        "2xl": "size-[16px] [&_svg]:size-[12px]",
      },
      status: {
        offline:
          "bg-[var(--token-feedback-neutral-status)] text-[var(--token-colors-foreground-primary)]",
        online:
          "bg-[var(--token-feedback-positive-status)] text-[var(--token-colors-foreground-primary-inverse)]",
        away:
          "bg-[var(--token-feedback-attention-status)] text-[var(--token-colors-foreground-primary)]",
        busy:
          "bg-[var(--token-feedback-destructive-status)] text-[var(--token-colors-foreground-primary-inverse)]",
      },
    },
    defaultVariants: {
      size: "md",
      status: "offline",
    },
  }
)

export type StatusIndicatorSize   = "xs" | "sm" | "md" | "lg" | "xl" | "2xl"
export type StatusIndicatorStatus = "offline" | "online" | "away" | "busy"

export interface StatusIndicatorProps
  extends React.ComponentProps<"span">,
    VariantProps<typeof statusIndicatorVariants> {
  size?:     StatusIndicatorSize
  status?:   StatusIndicatorStatus
  withIcon?: boolean
}

function StatusIndicator({
  className,
  size = "md",
  status = "offline",
  withIcon = false,
  children,
  ...props
}: StatusIndicatorProps) {
  const showIcon = withIcon && (size === "lg" || size === "xl" || size === "2xl")

  return (
    <span
      data-slot="status-indicator"
      data-size={size}
      data-status={status}
      aria-label={status}
      role="img"
      className={cn(statusIndicatorVariants({ size, status }), className)}
      {...props}
    >
      {showIcon && children}
    </span>
  )
}

export { StatusIndicator, statusIndicatorVariants }
