import * as React from "react"

import { cn } from "@/lib/utils"

function Table({
  className,
  containerClassName,
  ...props
}: React.ComponentProps<"table"> & { containerClassName?: string }) {
  return (
    <div
      data-slot="table-container"
      className={cn("relative w-full overflow-x-auto", containerClassName)}
    >
      <table
        data-slot="table"
        className={cn("w-full caption-bottom text-sm", className)}
        {...props}
      />
    </div>
  )
}

function TableHeader({
  className,
  sticky = false,
  ...props
}: React.ComponentProps<"thead"> & { sticky?: boolean }) {
  return (
    <thead
      data-slot="table-header"
      className={cn(
        "[&_tr]:border-b [&_tr]:border-[var(--token-colors-border-subtle)]",
        sticky &&
          "sticky top-0 z-10 bg-background [&_th]:shadow-[inset_0_-1px_0_0_var(--token-colors-border-subtle)]",
        className
      )}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&_tr:last-child]:border-0", className)}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
        className
      )}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "border-b border-[var(--token-colors-border-subtle)] transition-colors hover:bg-[var(--token-colors-background-subtle)]/50 has-aria-expanded:bg-[var(--token-colors-background-subtle)]/50 data-[state=selected]:bg-[var(--token-colors-background-informative-surface)]",
        className
      )}
      {...props}
    />
  )
}

function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "h-[var(--token-dimension-size-40)] px-[var(--token-dimension-spacing-10)] py-[var(--token-dimension-spacing-8)] text-left align-middle font-[family-name:var(--token-typography-font-family-primary)] font-[number:var(--token-typography-font-weight-semibold)] text-[length:var(--token-typography-font-size-14)] leading-[18px] tracking-[var(--token-typography-letter-spacing-normal)] whitespace-nowrap text-[var(--token-colors-foreground-tertiary)] antialiased [&:has([role=checkbox])]:pr-0",
        className
      )}
      {...props}
    />
  )
}

function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "h-[var(--token-dimension-size-40)] px-[var(--token-dimension-spacing-10)] py-[var(--token-dimension-spacing-8)] align-middle font-[family-name:var(--token-typography-font-family-primary)] font-[number:var(--token-typography-font-weight-medium)] text-[length:var(--token-typography-font-size-14)] leading-[18px] tracking-[var(--token-typography-letter-spacing-normal)] whitespace-nowrap text-[var(--token-colors-foreground-primary)] antialiased [&:has([role=checkbox])]:pr-0",
        className
      )}
      {...props}
    />
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
}
