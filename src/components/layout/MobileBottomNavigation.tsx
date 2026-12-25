import type { ReactNode } from 'react'
import {
  File01Icon,
  FilterHorizontalIcon,
  LibraryIcon,
  PencilEdit02Icon,
  Search01Icon,
} from '@hugeicons/core-free-icons'
import { NavLink } from 'react-router-dom'

import { Button } from '../ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import { IconWrapper } from '../ui/icon-wrapper'
import { HugeiconsIcon } from '@hugeicons/react'

const navigationItems = [
  { label: 'All files', path: '/home', icon: File01Icon },
  { label: 'Library', path: '/folders', icon: LibraryIcon },
  { label: 'Settings', path: '/settings', icon: FilterHorizontalIcon },
  { label: 'Search', path: '/search', icon: Search01Icon },
]

export function MobileBottomNavigation({
  showCreateAction = false,
  createMenuItems,
}: {
  showCreateAction?: boolean
  createMenuItems?: ReactNode
}) {
  return (
    <nav
      aria-label="Primary navigation"
      className="absolute inset-x-0 bottom-0 z-40 shrink-0 bg-transparent px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-4 md:hidden"
    >
      <div className="mx-auto flex w-full max-w-[22rem] items-center gap-2">
        <div className="grid min-w-0 flex-1 grid-cols-4 gap-0.5 rounded-full border border-[var(--token-colors-border-subtle)] bg-[color-mix(in_srgb,var(--token-colors-background-muted)_15%,var(--token-overlay-backdrop-overlay-backdrop-light))] p-1 shadow-[var(--token-shadow-floating-md)] backdrop-blur-xl backdrop-saturate-150">
          {navigationItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `flex min-h-13 min-w-0 flex-col items-center justify-center gap-0 rounded-full px-[var(--token-dimension-spacing-10)] py-[var(--token-dimension-spacing-8)] text-xs font-medium transition-[background-color,color] ${
                isActive
                  ? 'bg-[var(--token-colors-background-muted)] text-[var(--token-colors-foreground-informative-muted)]'
                  : 'text-[var(--token-colors-foreground-primary)]'
              }`}
            >
              {({ isActive }) => {
                const colorClass = isActive
                  ? 'text-[var(--token-colors-foreground-informative-muted)]'
                  : 'text-[var(--token-colors-foreground-primary)]'
                return (
                  <>
                    <IconWrapper size="20" className={colorClass}>
                      <HugeiconsIcon aria-hidden="true" icon={item.icon} strokeWidth={1.75} />
                    </IconWrapper>
                    <span className={`max-w-full truncate ${colorClass} ${isActive ? 'font-bold' : ''}`}>
                      {item.label}
                    </span>
                  </>
                )
              }}
            </NavLink>
          ))}
        </div>
        {showCreateAction ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="default"
                  size="icon-lg"
                  aria-label="Create or import"
                  className="shrink-0 shadow-[0_4px_8px_-2px_color-mix(in_srgb,var(--token-colors-background-accent)_45%,transparent),0_12px_24px_-4px_color-mix(in_srgb,var(--token-colors-background-accent)_30%,transparent)]"
                >
                  <IconWrapper size="20">
                    <HugeiconsIcon aria-hidden="true" icon={PencilEdit02Icon} strokeWidth={1.75} />
                  </IconWrapper>
                </Button>
              }
            />
            <DropdownMenuContent align="end" bottomSheet showBackdrop>
              {createMenuItems ?? null}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
    </nav>
  )
}
