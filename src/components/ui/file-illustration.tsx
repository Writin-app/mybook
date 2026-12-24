import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { MoreHorizontalSquare01Icon } from "@hugeicons/core-free-icons"

import { cn } from "@/lib/utils"

export interface FileIllustrationProps
  extends Omit<React.ComponentProps<"div">, "children"> {
  name?: string
  description?: string
  /** Custom actions node rendered instead of the default more-menu */
  actions?: React.ReactNode
}

/**
 * File illustration card component for grid views.
 */
function FileIllustration({
  name,
  description,
  actions,
  className,
  ...props
}: FileIllustrationProps) {
  return (
    <div
      data-slot="file-illustration"
      className={cn(
        "relative flex h-[140px] w-[156px] shrink-0 items-end justify-end overflow-clip select-none",
        className,
      )}
      {...props}
    >
      <div
        className={cn(
          "relative flex h-full w-[156px] shrink-0 flex-col items-start justify-end",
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

      <img
        src="/icons/file-corner-before.svg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 size-[32px]"
      />
      <img
        src="/icons/file-corner-after.svg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute left-[124px] top-0 size-[32px] rotate-180"
      />
    </div>
  )
}

export { FileIllustration }
