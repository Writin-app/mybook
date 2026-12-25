// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { MobileBottomSheet } from './MobileBottomSheet'

afterEach(() => cleanup())

describe('MobileBottomSheet', () => {
  it('renders content with safe-area padding when footer is absent', () => {
    render(
      <MobileBottomSheet
        isOpen
        trigger={<span>Open Sheet</span>}
        triggerLabel="Open Sheet"
        title="Actions Sheet"
      >
        <p>Sheet body content</p>
      </MobileBottomSheet>,
    )

    expect(screen.getByText('Sheet body content')).toBeInTheDocument()

    // Find the scrollable container
    const bodyText = screen.getByText('Sheet body content')
    const container = bodyText.closest('div')
    expect(container).toHaveClass('overflow-y-auto')
    expect(container).toHaveClass('pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]')
    expect(container).toHaveClass('max-h-[calc(90dvh-4rem)]')
  })

  it('renders footer with safe-area padding and reduces body bottom padding', () => {
    render(
      <MobileBottomSheet
        isOpen
        trigger={<span>Open Sheet</span>}
        triggerLabel="Open Sheet"
        title="Sheet with Footer"
        footer={<button type="button">Done</button>}
      >
        <p>Sheet body with footer</p>
      </MobileBottomSheet>,
    )

    const footerButton = screen.getByRole('button', { name: 'Done' })
    expect(footerButton).toBeInTheDocument()

    const footer = footerButton.closest('div[data-slot="sheet-footer"]')
    expect(footer).toBeInTheDocument()
    expect(footer).toHaveClass('pb-[calc(1rem+env(safe-area-inset-bottom,0px))]')

    const bodyText = screen.getByText('Sheet body with footer')
    const container = bodyText.closest('div')
    expect(container).toHaveClass('pb-3')
    expect(container).not.toHaveClass('pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]')
  })

  it('renders bottom sheets at full width without a blurred backdrop', () => {
    render(
      <MobileBottomSheet
        isOpen
        trigger={<span>Open Sheet</span>}
        triggerLabel="Open Sheet"
        title="Full-width Sheet"
      >
        <p>Full-width sheet content</p>
      </MobileBottomSheet>,
    )

    const sheet = document.querySelector('[data-slot="sheet-content"]')
    const backdrop = document.querySelector('[data-slot="sheet-overlay"]')

    expect(sheet).toHaveClass('data-[side=bottom]:w-full')
    expect(sheet).toHaveClass('data-[side=bottom]:max-w-none')
    expect(sheet).toHaveClass('data-[side=bottom]:data-starting-style:translate-y-full')
    expect(sheet).toHaveClass('data-[side=bottom]:data-ending-style:translate-y-full')
    expect(backdrop).not.toHaveClass('backdrop-blur-xs')
  })

  it('closes the sheet when dragged down past the dismissal threshold', () => {
    const onOpenChange = vi.fn()
    render(
      <MobileBottomSheet
        isOpen
        onOpenChange={onOpenChange}
        trigger={<span>Open Sheet</span>}
        triggerLabel="Open Sheet"
        title="Dismissible Sheet"
      >
        <p>Dismissible sheet content</p>
      </MobileBottomSheet>,
    )

    const dragHandle = document.querySelector<HTMLElement>('[data-drag-handle]')
    if (!dragHandle) throw new Error('Expected the bottom sheet drag handle')

    fireEvent.touchStart(dragHandle, { touches: [{ clientY: 100 }] })
    fireEvent.touchMove(dragHandle, { touches: [{ clientY: 180 }] })
    fireEvent.touchEnd(dragHandle, { changedTouches: [{ clientY: 180 }] })

    expect(onOpenChange.mock.calls[0]?.[0]).toBe(false)
  })

  it('returns to its starting position when a downward drag is too short to dismiss', () => {
    const onOpenChange = vi.fn()
    render(
      <MobileBottomSheet
        isOpen
        onOpenChange={onOpenChange}
        trigger={<span>Open Sheet</span>}
        triggerLabel="Open Sheet"
        title="Undismissed Sheet"
      >
        <p>Undismissed sheet content</p>
      </MobileBottomSheet>,
    )

    const dragHandle = document.querySelector<HTMLElement>('[data-drag-handle]')
    if (!dragHandle) throw new Error('Expected the bottom sheet drag handle')

    fireEvent.touchStart(dragHandle, { touches: [{ clientY: 100 }] })
    fireEvent.touchMove(dragHandle, { touches: [{ clientY: 140 }] })
    fireEvent.touchEnd(dragHandle, { changedTouches: [{ clientY: 140 }] })

    expect(onOpenChange).not.toHaveBeenCalledWith(false)
  })
})
