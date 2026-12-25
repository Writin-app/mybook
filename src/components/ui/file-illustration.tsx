import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { MoreHorizontalSquare01Icon } from "@hugeicons/core-free-icons"

import { cn } from "@/lib/utils"

export type FileIllustrationSize = "lg" | "xxl"

const FILE_ILLUSTRATION_SIZE_CLASSES: Record<FileIllustrationSize, string> = {
  lg: "h-[140px] w-[156px]",
  xxl: "h-[168px] w-[184px]",
}

export interface FileIllustrationProps
  extends Omit<React.ComponentProps<"div">, "children"> {
  size?: FileIllustrationSize
  name?: string
  description?: string
  /** Custom actions node rendered instead of the default more-menu */
  actions?: React.ReactNode
}

/**
 * File illustration card component for grid views.
 */
function FileIllustration({
  size = "lg",
  name,
  description,
  actions,
  className,
  ...props
}: FileIllustrationProps) {
  return (
    <div
      data-slot="file-illustration"
      data-size={size}
      className={cn(
        "relative flex shrink-0 items-end justify-end overflow-clip select-none",
        FILE_ILLUSTRATION_SIZE_CLASSES[size],
        className,
      )}
      {...props}
    >
      <div
        className={cn(
          "relative flex h-full w-full shrink-0 flex-col items-start justify-end",
          "rounded-[var(--token-dimension-radius-16,16px)] border-[1.5px] border-solid",
          "border-[var(--token-colors-border-subtle,#e6e6e6)]",
          "bg-[var(--token-folders-grey-files,white)] dark:bg-card",
          "px-[var(--token-dimension-spacing-12,12px)] py-[var(--token-dimension-spacing-16,16px)]",
        )}
      >
        <div className="flex min-h-px w-full flex-1 flex-col items-start justify-start gap-[var(--token-dimension-spacing-2,2px)] overflow-hidden pr-[var(--token-dimension-spacing-20,20px)]">
          {name && (
            <p className="line-clamp-2 w-full shrink-0 break-words font-[family-name:var(--token-typography-font-family-primary)] text-[14px] font-[number:var(--token-typography-font-weight-medium)] leading-[18px] tracking-[var(--token-typography-letter-spacing-normal,0px)] text-[var(--token-folders-grey-foreground-primary,var(--foreground))] antialiased">
              {name}
            </p>
          )}
          {description && (
            <p className="line-clamp-3 w-full shrink-0 break-words font-[family-name:var(--token-typography-font-family-primary)] text-[12px] font-[number:var(--token-typography-font-weight-regular)] leading-[16px] tracking-[var(--token-typography-letter-spacing-normal,0px)] text-[var(--token-folders-grey-foreground-secondary,var(--muted-foreground))] antialiased">
              {description}
            </p>
          )}
        </div>

        <div className="flex w-full shrink-0 items-start justify-end">
          {actions ?? (
            <button
              type="button"
              aria-label="More options"
              className="flex size-[24px] shrink-0 items-center justify-center rounded-[var(--token-dimension-radius-full,99px)] text-[var(--token-folders-grey-foreground-secondary,var(--muted-foreground))] transition-colors hover:bg-foreground/5"
            >
              <HugeiconsIcon
                icon={MoreHorizontalSquare01Icon}
                size={16}
                strokeWidth={1.5}
              />
            </button>
          )}
        </div>
      </div>

      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 size-[32px]"
      >
        <path
          d="M6.4 0H0L16 16L32 32V25.6C32 16.6392 32 12.1587 30.2561 8.73615C28.7221 5.72556 26.2744 3.27787 23.2638 1.7439C19.8413 0 15.3608 0 6.4 0Z"
          fill="var(--token-colors-background-canvas)"
        />
      </svg>
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 size-[32px] rotate-180"
      >
        <path
          d="M6.4 0H0L16 16L32 32V25.6C32 16.6392 32 12.1587 30.2561 8.73615C28.7221 5.72556 26.2744 3.27787 23.2638 1.7439C19.8413 0 15.3608 0 6.4 0Z"
          fill="var(--token-colors-background-subtle)"
        />
      </svg>
    </div>
  )
}

export { FileIllustration }
