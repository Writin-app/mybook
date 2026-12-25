import * as React from "react"
import { Dialog as SheetPrimitive } from "@base-ui/react/dialog"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { HugeiconsIcon } from "@hugeicons/react"
import { Cancel01Icon } from "@hugeicons/core-free-icons"

function Sheet({ ...props }: SheetPrimitive.Root.Props) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({ ...props }: SheetPrimitive.Trigger.Props) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({ ...props }: SheetPrimitive.Close.Props) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({ ...props }: SheetPrimitive.Portal.Props) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function SheetOverlay({ className, ...props }: SheetPrimitive.Backdrop.Props) {
  return (
    <SheetPrimitive.Backdrop
      data-slot="sheet-overlay"
      className={cn(
        "fixed inset-0 z-50 bg-[var(--token-overlay-backdrop-overlay-backdrop-2,#0F10144d)] transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0",
        className
      )}
      {...props}
    />
  )
}

function useSheetBottomDragToDismiss(enabled: boolean) {
  const popupRef = React.useRef<HTMLDivElement>(null)
  const closeRef = React.useRef<HTMLButtonElement>(null)
  const dragRef = React.useRef<{
    startY: number
    deltaY: number
    scrollContainer: HTMLElement | null
  } | null>(null)
  const resetTimerRef = React.useRef<number | undefined>(undefined)

  const findScrollContainer = (
    target: EventTarget | null,
    popup: HTMLElement
  ) => {
    let element = target instanceof Element ? target : null
    while (element && element !== popup) {
      if (element instanceof HTMLElement) {
        const { overflowY } = window.getComputedStyle(element)
        if (
          (overflowY === "auto" || overflowY === "scroll") &&
          element.scrollHeight > element.clientHeight
        ) {
          return element
        }
      }
      element = element.parentElement
    }
    return null
  }

  const resetDragStyles = (popup: HTMLElement) => {
    popup.style.translate = ""
    popup.style.transition = ""
  }

  const onTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (!enabled || event.touches.length !== 1) return
    const touch = event.touches[0]
    const popup = event.currentTarget
    if (!touch) return

    const target = event.target instanceof Element ? event.target : null
    const isHandle = Boolean(target?.closest("[data-drag-handle]"))
    const scrollContainer = findScrollContainer(event.target, popup)
    if (!isHandle && scrollContainer && scrollContainer.scrollTop > 0) return

    if (resetTimerRef.current !== undefined) {
      window.clearTimeout(resetTimerRef.current)
    }
    dragRef.current = {
      startY: touch.clientY,
      deltaY: 0,
      scrollContainer,
    }
  }

  const onTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    const touch = event.touches[0]
    if (!drag || !touch) return

    const deltaY = touch.clientY - drag.startY
    if (deltaY < 0 || (drag.scrollContainer && drag.scrollContainer.scrollTop > 0)) {
      dragRef.current = null
      resetDragStyles(event.currentTarget)
      return
    }

    drag.deltaY = deltaY
    event.currentTarget.style.transition = "none"
    event.currentTarget.style.translate = `0 ${deltaY}px`
    if (event.cancelable) event.preventDefault()
  }

  const settleDrag = (popup: HTMLElement) => {
    popup.style.transition = "translate 180ms ease-out"
    popup.style.translate = "0 0"
    resetTimerRef.current = window.setTimeout(() => {
      resetDragStyles(popup)
      resetTimerRef.current = undefined
    }, 180)
  }

  const onTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag) return
    dragRef.current = null

    if (drag.deltaY > 75) {
      resetDragStyles(event.currentTarget)
      closeRef.current?.click()
      return
    }

    settleDrag(event.currentTarget)
  }

  const onTouchCancel = (event: React.TouchEvent<HTMLDivElement>) => {
    if (!dragRef.current) return
    dragRef.current = null
    settleDrag(event.currentTarget)
  }

  React.useEffect(() => () => {
    if (resetTimerRef.current !== undefined) {
      window.clearTimeout(resetTimerRef.current)
    }
    if (popupRef.current) resetDragStyles(popupRef.current)
  }, [])

  return { popupRef, closeRef, onTouchStart, onTouchMove, onTouchEnd, onTouchCancel }
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  hasOverlay = true,
  onTouchStart: onTouchStartProp,
  onTouchMove: onTouchMoveProp,
  onTouchEnd: onTouchEndProp,
  onTouchCancel: onTouchCancelProp,
  ...props
}: SheetPrimitive.Popup.Props & {
  side?: "top" | "right" | "bottom" | "left"
  showCloseButton?: boolean
  hasOverlay?: boolean
}) {
  const isBottom = side === "bottom"
  const {
    popupRef,
    closeRef,
    onTouchStart,
    onTouchMove,
    onTouchEnd,
    onTouchCancel,
  } = useSheetBottomDragToDismiss(isBottom)

  return (
    <SheetPortal>
      {hasOverlay ? <SheetOverlay /> : null}
      <SheetPrimitive.Popup
        ref={popupRef}
        data-slot="sheet-content"
        data-side={side}
        onTouchStart={(event) => {
          onTouchStartProp?.(event)
          if (!event.defaultPrevented) onTouchStart(event)
        }}
        onTouchMove={(event) => {
          onTouchMoveProp?.(event)
          if (!event.defaultPrevented) onTouchMove(event)
        }}
        onTouchEnd={(event) => {
          onTouchEndProp?.(event)
          if (!event.defaultPrevented) onTouchEnd(event)
        }}
        onTouchCancel={(event) => {
          onTouchCancelProp?.(event)
          if (!event.defaultPrevented) onTouchCancel(event)
        }}
        className={cn(
          "fixed z-50 flex flex-col gap-4 bg-popover bg-clip-padding text-sm text-popover-foreground shadow-lg transition duration-200 ease-in-out data-ending-style:opacity-0 data-starting-style:opacity-0 data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:w-full data-[side=bottom]:max-w-none data-[side=bottom]:min-h-auto data-[side=bottom]:max-h-[90dvh] data-[side=bottom]:h-auto data-[side=bottom]:border-t data-[side=bottom]:data-ending-style:translate-y-full data-[side=bottom]:data-starting-style:translate-y-full data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=left]:border-r data-[side=left]:data-ending-style:translate-x-[-2.5rem] data-[side=left]:data-starting-style:translate-x-[-2.5rem] data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=right]:border-l data-[side=right]:data-ending-style:translate-x-[2.5rem] data-[side=right]:data-starting-style:translate-x-[2.5rem] data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:h-auto data-[side=top]:border-b data-[side=top]:data-ending-style:translate-y-[-2.5rem] data-[side=top]:data-starting-style:translate-y-[-2.5rem] data-[side=left]:sm:max-w-sm data-[side=right]:sm:max-w-sm",
          className
        )}
        {...props}
      >
        {isBottom ? (
          <div data-drag-handle="true" className="mx-auto mt-2 flex h-4 w-full cursor-grab items-center justify-center touch-none select-none active:cursor-grabbing">
            <div className="h-1.5 w-10 shrink-0 rounded-full bg-muted-foreground/30" aria-hidden="true" />
          </div>
        ) : null}
        {children}
        {isBottom ? (
          <SheetPrimitive.Close
            ref={closeRef}
            data-slot="sheet-drag-close"
            aria-hidden="true"
            tabIndex={-1}
            className="hidden"
          />
        ) : null}
        {showCloseButton && (
          <SheetPrimitive.Close
            data-slot="sheet-close"
            render={
              <Button
                variant="ghost"
                className="absolute top-3 right-3"
                size="icon-sm"
              />
            }
          >
            <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
            <span className="sr-only">Close</span>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Popup>
    </SheetPortal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex flex-col gap-0.5 p-4", className)}
      {...props}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("mt-auto flex flex-col gap-2 p-4", className)}
      {...props}
    />
  )
}

function SheetTitle({ className, ...props }: SheetPrimitive.Title.Props) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn(
        "cn-font-heading text-base font-medium text-foreground",
        className
      )}
      {...props}
    />
  )
}

function SheetDescription({
  className,
  ...props
}: SheetPrimitive.Description.Props) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
