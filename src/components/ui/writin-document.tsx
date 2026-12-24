import * as React from "react"
import { cn } from "@/lib/utils"

export type WritinDocumentSize = "sm" | "md" | "lg" | "xxl"
export type WritinDocumentVariant = "filled" | "outlined"

const sizePx: Record<WritinDocumentSize, number> = {
  sm:  24,
  md:  32,
  lg:  40,
  xxl: 140,
}

export interface WritinDocumentProps extends React.ComponentProps<"span"> {
  size?: WritinDocumentSize
  variant?: WritinDocumentVariant
}

/**
 * WritinDocument illustration component.
 * Uses /public/icons/writin-document-{sm,md,lg,xxl}.svg for "filled"
 * and /public/icons/writin-doc-icon.svg for "outlined".
 */
function WritinDocument({
  className,
  size = "md",
  variant = "filled",
  style,
  ...props
}: WritinDocumentProps) {
  const px = sizePx[size]
  const strokeWidth = size === "sm" ? 1.2 : size === "md" ? 1.15 : size === "lg" ? 1.1 : 0.7

  return (
    <span
      data-slot="writin-document"
      data-size={size}
      data-variant={variant}
      aria-label="Writin document"
      role="img"
      style={{ display: "inline-flex", width: px, height: px, ...style }}
      className={cn("shrink-0", className)}
      {...props}
    >
      {variant === "outlined" ? (
        <img
          src="/icons/writin-doc-icon.svg"
          alt=""
          aria-hidden="true"
          style={{ width: px, height: px, objectFit: "contain" }}
          draggable={false}
        />
      ) : (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          style={{ width: "100%", height: "100%", display: "block" }}
        >
          <path
            d="M21.213 19.0695C21.3548 16.8098 21.4294 14.4681 21.4294 12.0686C21.4294 11.4442 21.4244 10.8238 21.4143 10.2077C21.3927 8.8709 20.9677 7.56445 20.1474 6.50882C18.9058 4.91125 17.7788 3.78254 16.0758 2.46822C15.5319 2.04839 14.8644 1.82061 14.1774 1.8056C13.4886 1.79054 12.7692 1.7829 12.0008 1.7829C9.67464 1.7829 7.79819 1.85296 5.85633 1.98647C4.20437 2.10006 2.89238 3.41514 2.78865 5.06774C2.64683 7.32746 2.57227 9.66913 2.57227 12.0686C2.57227 14.4681 2.64683 16.8098 2.78865 19.0695C2.89238 20.7221 4.20437 22.0371 5.85633 22.1508C7.79819 22.2843 9.67464 22.3543 12.0008 22.3543C14.327 22.3543 16.2035 22.2843 18.1453 22.1508C19.7972 22.0371 21.1093 20.7221 21.213 19.0695Z"
            fill="var(--token-colors-background-surface, #F5F5F5)"
            stroke="var(--token-colors-border-muted, #A5A5A5)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M13.8261 7.43195V1.93698H14.5385C15.6213 1.93699 16.3006 2.66276 16.3006 2.66276C16.3006 2.66276 17.5184 3.57323 18.6177 4.72688C19.9809 6.15758 20.6389 7.21078 20.9802 7.94207C21.6714 9.42342 21.4221 14.123 21.4221 14.123C21.4221 9.84671 17.9196 9.20478 15.5389 9.13602C14.5925 9.10868 13.8261 8.37872 13.8261 7.43195Z"
            fill="var(--token-colors-background-muted, #D6D6D6)"
            stroke="var(--token-colors-border-muted, #A5A5A5)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </span>
  )
}

export { WritinDocument }
