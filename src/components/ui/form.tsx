import * as React from "react"

import { cn } from "@/lib/utils"

function Form({ className, ...props }: React.ComponentProps<"form">) {
  return (
    <form
      data-slot="form"
      className={cn(
        "flex w-full flex-col gap-[var(--token-dimension-spacing-20)] bg-[var(--token-colors-background-canvas)] font-[family-name:var(--token-typography-font-family-primary)] antialiased",
        className
      )}
      {...props}
    />
  )
}

function FormHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="form-header"
      className={cn(
        "flex w-full flex-col gap-[var(--token-dimension-spacing-8)]",
        className
      )}
      {...props}
    />
  )
}

function FormTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return (
    <h2
      data-slot="form-title"
      className={cn(
        "font-[family-name:var(--token-typography-font-family-primary)] font-[number:var(--token-typography-font-weight-semibold)] text-[length:var(--token-typography-font-size-20)] leading-[var(--token-typography-line-height-28)] tracking-[var(--token-typography-letter-spacing-normal)] text-[var(--token-colors-foreground-primary)] antialiased",
        className
      )}
      {...props}
    />
  )
}

function FormDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="form-description"
      className={cn(
        "font-[family-name:var(--token-typography-font-family-primary)] font-[number:var(--token-typography-font-weight-regular)] text-[length:var(--token-typography-font-size-14)] leading-[18px] tracking-[var(--token-typography-letter-spacing-normal)] text-[var(--token-colors-foreground-secondary)] antialiased",
        className
      )}
      {...props}
    />
  )
}

function FormActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="form-actions"
      className={cn(
        "flex w-full items-center justify-end gap-[var(--token-dimension-spacing-8)]",
        className
      )}
      {...props}
    />
  )
}

export { Form, FormActions, FormDescription, FormHeader, FormTitle }
