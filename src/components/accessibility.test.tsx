// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { AppButton } from './common/AppButton'
import { MobileBottomNavigation } from './layout/MobileBottomNavigation'
import { DropdownMenuItem } from './ui/dropdown-menu'

describe('critical accessibility components', () => {
  it('exposes primary mobile navigation as a labelled landmark', () => {
    render(<MemoryRouter initialEntries={['/home']}><MobileBottomNavigation /></MemoryRouter>)
    expect(screen.getByRole('navigation', { name: 'Primary navigation' })).toBeInTheDocument()
    const activeLink = screen.getByRole('link', { name: 'All files' })
    expect(activeLink).toHaveAttribute('aria-current', 'page')
    expect(activeLink).toHaveClass('bg-[var(--token-colors-background-muted)]')
    expect(activeLink).toHaveClass(
      'gap-0',
      'px-[var(--token-dimension-spacing-10)]',
      'py-[var(--token-dimension-spacing-8)]',
      'rounded-full',
    )
    expect(activeLink.querySelector('[data-slot="icon-wrapper"]')).toHaveAttribute('data-size', '20')
    expect(activeLink.querySelector('[data-slot="icon-wrapper"]')).toHaveClass(
      'text-[var(--token-colors-foreground-informative-muted)]',
    )
    expect(activeLink.querySelector('span.max-w-full')).toHaveClass(
      'text-[var(--token-colors-foreground-informative-muted)]',
      'font-bold',
    )
    expect(screen.getByRole('link', { name: 'Library' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Settings' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Search' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Library' })).toHaveClass(
      'text-[var(--token-colors-foreground-primary)]',
    )
    expect(screen.getByRole('link', { name: 'Library' }).querySelector('[data-slot="icon-wrapper"]'))
      .toHaveClass('text-[var(--token-colors-foreground-primary)]')
    expect(screen.getByRole('link', { name: 'Library' }).querySelector('span'))
      .toHaveClass('text-[var(--token-colors-foreground-primary)]')
  })

  it('provides the primary button and existing create menu', () => {
    const { container } = render(
      <MemoryRouter>
        <MobileBottomNavigation
          showCreateAction
          createMenuItems={<DropdownMenuItem>Document</DropdownMenuItem>}
        />
      </MemoryRouter>,
    )

    expect(container.querySelector('nav .grid')).toHaveClass('border-[var(--token-colors-border-subtle)]')
    expect(container.querySelector('nav .grid')).toHaveClass(
      'bg-[color-mix(in_srgb,var(--token-colors-background-muted)_15%,var(--token-overlay-backdrop-overlay-backdrop-light))]',
    )
    expect(container.querySelector('nav .grid')).toHaveClass('shadow-[var(--token-shadow-floating-md)]')
    expect(container.querySelector('nav .grid')).toHaveClass('backdrop-blur-xl', 'backdrop-saturate-150')
    expect(container.querySelector('nav .grid')).not.toHaveClass('shadow-sm')
    const createButton = screen.getByRole('button', { name: 'Create or import' })
    expect(createButton).toHaveClass(
      'shadow-[0_4px_8px_-2px_color-mix(in_srgb,var(--token-colors-background-accent)_45%,transparent),0_12px_24px_-4px_color-mix(in_srgb,var(--token-colors-background-accent)_30%,transparent)]',
    )
    expect(createButton.querySelector('[data-slot="icon-wrapper"]')).toHaveAttribute('data-size', '20')
    fireEvent.click(createButton)
    expect(screen.getByRole('menuitem', { name: 'Document' })).toBeInTheDocument()
  })

  it('renders buttons with a touch-target class and accessible name', () => {
    render(<AppButton>Back up now</AppButton>)
    const button = screen.getByRole('button', { name: 'Back up now' })
    expect(button).toHaveClass('min-h-11')
  })
})
