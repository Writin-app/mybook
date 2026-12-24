import { Separator as SeparatorPrimitive } from "@base-ui/react/separator"

import { cn } from "@/lib/utils"

function Separator({
  className,
  orientation = "horizontal",
  ...props
}: SeparatorPrimitive.Props) {
  return (
    <SeparatorPrimitive
      data-slot="separator"
      orientation={orientation}
      className={cn(
        "shrink-0 bg-[var(--token-colors-border-default)] data-horizontal:h-px data-horizontal:w-full data-vertical:w-px data-vertical:self-stretch",
        className
      )}
      {...props}
    />
  )
}

function SeparatorX({ className, ...props }: Omit<SeparatorPrimitive.Props, "orientation">) {
  return (
    <div className={cn("flex w-full items-center py-[var(--token-dimension-spacing-8)]", className)}>
      <Separator orientation="horizontal" {...props} />
    </div>
  )
}

function SeparatorY({ className, ...props }: Omit<SeparatorPrimitive.Props, "orientation">) {
  return (
    <div className={cn("flex h-full items-center px-[var(--token-dimension-spacing-4)]", className)}>
      <Separator orientation="vertical" {...props} />
    </div>
  )
}

export { Separator, SeparatorX, SeparatorY }
