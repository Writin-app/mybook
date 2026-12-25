import { SpeakerWaveIcon } from '@heroicons/react/24/outline'
import {
  ArrowRight01Icon,
  CheckmarkSquare02Icon,
  CodeIcon,
  DatabaseIcon,
  DateTimeIcon,
  File01Icon,
  FileLinkIcon,
  Heading01Icon,
  Heading02Icon,
  Heading03Icon,
  Heading04Icon,
  Image01Icon,
  InsertColumnIcon,
  Layout2ColumnIcon,
  Layout3ColumnIcon,
  LayoutTable01Icon,
  LeftToRightListNumberIcon,
  ListViewIcon,
  ParagraphBulletsPoint02Icon,
  QuoteUpIcon,
  SolidLine01Icon,
  SourceCodeSquareIcon,
  TextIcon,
  TextSquareIcon,
  Video01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import type { Editor } from '@tiptap/react'
import { useEffect, useRef } from 'react'

import { useVisualViewport } from '../../hooks/useVisualViewport'
import { IconWrapper } from '../ui/icon-wrapper'
import { Kbd } from '../ui/kbd'
import { commandMenuTop, filterSlashCommands, groupSlashCommands, type SlashCommand, type SlashMenuState } from './slashCommands'

function formatSentenceCase(text: string): string {
  return text.replace(/\b([A-Z])([a-z]+)\b/g, (match, first: string, rest: string, offset: number) =>
    offset === 0 ? match : `${first.toLowerCase()}${rest}`,
  )
}

const DESKTOP_MENU_HEIGHT = 352
const MOBILE_MENU_HEIGHT = 320
export const commandIcons: Record<string, IconSvgElement> = {
  paragraph: TextIcon,
  h1: Heading01Icon,
  h2: Heading02Icon,
  h3: Heading03Icon,
  h4: Heading04Icon,
  quote: QuoteUpIcon,
  hr: SolidLine01Icon,
  bullet: ParagraphBulletsPoint02Icon,
  numbered: LeftToRightListNumberIcon,
  task: CheckmarkSquare02Icon,
  toggle: ArrowRight01Icon,
  'toggle-h1': ArrowRight01Icon,
  'toggle-h2': ArrowRight01Icon,
  'toggle-h3': ArrowRight01Icon,
  'toggle-h4': ArrowRight01Icon,
  image: Image01Icon,
  video: Video01Icon,
  file: File01Icon,
  'document-link': FileLinkIcon,
  table: LayoutTable01Icon,
  database: DatabaseIcon,
  'date-time': DateTimeIcon,
  callout: TextSquareIcon,
  'columns-2': Layout2ColumnIcon,
  'columns-3': Layout3ColumnIcon,
  'columns-4': InsertColumnIcon,
  'columns-5': InsertColumnIcon,
  toc: ListViewIcon,
  'code-block': SourceCodeSquareIcon,
  'inline-code': CodeIcon,
}

function CommandIcon({ command }: { command: SlashCommand }) {
  if (command.id === 'audio') {
    return (
      <IconWrapper size="20" className="shrink-0">
        <SpeakerWaveIcon aria-hidden="true" />
      </IconWrapper>
    )
  }
  const icon = commandIcons[command.id] ?? TextIcon
  return (
    <IconWrapper size="20" className="shrink-0">
      <HugeiconsIcon icon={icon} strokeWidth={1.75} aria-hidden="true" />
    </IconWrapper>
  )
}

function scrollOptionIntoMenuView(option: HTMLElement | null) {
  if (!option) return
  const scroller = option.closest<HTMLElement>('[data-command-menu-scroller="true"]')
  if (!scroller) return
  const optionRect = option.getBoundingClientRect()
  const scrollerRect = scroller.getBoundingClientRect()
  if (optionRect.top < scrollerRect.top) scroller.scrollTop -= scrollerRect.top - optionRect.top
  else if (optionRect.bottom > scrollerRect.bottom) scroller.scrollTop += optionRect.bottom - scrollerRect.bottom
}

interface SlashCommandMenuProps {
  editor?: Editor
  menu: SlashMenuState
  selectedIndex: number
  onSelectIndex: (index: number) => void
  onRun: (command: SlashCommand) => void
}

export function BlockCommandMenu({
  ariaLabel,
  commands,
  selectedIndex,
  onSelectIndex,
  onRun,
  className = '',
}: {
  ariaLabel: string
  commands: SlashCommand[]
  selectedIndex: number
  onSelectIndex: (index: number) => void
  onRun: (command: SlashCommand) => void
  className?: string
}) {
  const selectedOptionRef = useRef<HTMLButtonElement>(null)
  const lastMouseCoordsRef = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    scrollOptionIntoMenuView(selectedOptionRef.current)
  }, [selectedIndex])

  const handleOptionMouseMove = (event: React.MouseEvent, index: number) => {
    if (
      lastMouseCoordsRef.current &&
      lastMouseCoordsRef.current.x === event.clientX &&
      lastMouseCoordsRef.current.y === event.clientY
    ) {
      return
    }
    lastMouseCoordsRef.current = { x: event.clientX, y: event.clientY }
    onSelectIndex(index)
  }

  return (
    <div role="listbox" aria-label={ariaLabel} className={className}>
      {commands.length ? groupSlashCommands(commands).map((group, groupIndex) => (
        <section key={group.category} aria-label={group.category}>
          {groupIndex > 0 ? <div role="separator" className="my-1.5 h-px w-full bg-[var(--token-colors-border-subtle)]" /> : null}
          <h3 className="px-[var(--token-dimension-spacing-8)] py-[var(--token-dimension-spacing-4)] font-[family-name:var(--token-typography-font-family-primary)] text-[length:var(--token-typography-font-size-12)] leading-[var(--token-typography-line-height-16)] font-medium text-[var(--token-colors-foreground-tertiary)]">
            {formatSentenceCase(group.category)}
          </h3>
          {group.commands.map((command) => {
            const index = commands.indexOf(command)
            const isSelected = index === selectedIndex
            return (
              <button
                key={command.id}
                ref={isSelected ? selectedOptionRef : undefined}
                type="button"
                tabIndex={-1}
                role="option"
                aria-selected={isSelected}
                onMouseMove={(event) => handleOptionMouseMove(event, index)}
                onMouseDown={(event) => {
                  event.preventDefault()
                  onRun(command)
                }}
                className={`flex w-full items-center gap-[var(--token-dimension-spacing-8)] rounded-[var(--token-dimension-radius-8)] px-[var(--token-dimension-spacing-8)] py-[var(--token-dimension-spacing-6)] text-left transition-colors ${
                  isSelected
                    ? 'bg-[var(--token-colors-background-subtle)] text-[var(--token-colors-foreground-primary)]'
                    : 'text-[var(--token-colors-foreground-primary)] hover:bg-[var(--token-colors-background-subtle)]'
                }`}
              >
                <CommandIcon command={command} />
                <span className="min-w-0 flex-1 truncate font-[family-name:var(--token-typography-font-family-primary)] text-[length:var(--token-typography-font-size-14)] leading-[18px] font-normal">
                  {formatSentenceCase(command.title)}
                </span>
                {command.shortcut ? <Kbd className="px-1.5">{command.shortcut}</Kbd> : null}
              </button>
            )
          })}
        </section>
      )) : (
        <p className="px-[var(--token-dimension-spacing-8)] py-[var(--token-dimension-spacing-6)] text-[length:var(--token-typography-font-size-14)] text-[var(--token-colors-foreground-tertiary)]">No matching blocks</p>
      )}
    </div>
  )
}

export function SlashCommandMenu({ editor, menu, selectedIndex, onSelectIndex, onRun }: SlashCommandMenuProps) {
  const commands = filterSlashCommands(menu.query, editor)
  const estimatedHeight = Math.min(DESKTOP_MENU_HEIGHT, Math.max(72, commands.length * 36 + 24))
  const top = commandMenuTop(menu.rect, estimatedHeight, 8)
  const left = Math.max(8, Math.min(menu.rect.left, window.innerWidth - 320 - 8))

  return (
    <div
      className="fixed z-50 max-h-[min(22rem,calc(100dvh-1rem))] w-[min(20rem,calc(100vw-1rem))] overflow-y-auto rounded-[var(--token-dimension-radius-12)] border border-[var(--token-colors-border-subtle)] bg-[var(--token-overlay-background-primary)] p-[var(--token-dimension-spacing-4)] text-[var(--token-overlay-foreground-primary)] shadow-[var(--token-shadow-floating-sm)]"
      data-slash-command-menu="true"
      data-editor-popover="true"
      data-command-menu-scroller="true"
      style={{ top: Math.max(8, top), left }}
    >
      <BlockCommandMenu ariaLabel="Slash command options" commands={commands} selectedIndex={selectedIndex} onSelectIndex={onSelectIndex} onRun={onRun} />
    </div>
  )
}

export function MobileSlashCommandMenu({ editor, menu, selectedIndex, onSelectIndex, onRun }: SlashCommandMenuProps) {
  const commands = filterSlashCommands(menu.query, editor)
  const selectedOptionRef = useRef<HTMLButtonElement>(null)
  const hasRunCommandRef = useRef(false)
  const lastMouseCoordsRef = useRef<{ x: number; y: number } | null>(null)
  const bounds = useVisualViewport(true)
  const estimatedHeight = Math.min(MOBILE_MENU_HEIGHT, Math.max(72, commands.length * 44 + 40))
  // Reserve space for mobile document toolbar (~64px) if present above keyboard
  const availableBottom = Math.max(80, bounds.visibleBottom - 64)
  const top = commandMenuTop(menu.rect, estimatedHeight, 8, 8, availableBottom)
  const menuWidth = Math.min(352, window.innerWidth - 16)
  const left = Math.max(8, Math.min(menu.rect.left, window.innerWidth - menuWidth - 8))
  const maxListHeight = Math.max(120, Math.min(288, availableBottom - top - 48))

  useEffect(() => {
    scrollOptionIntoMenuView(selectedOptionRef.current)
  }, [selectedIndex])

  useEffect(() => {
    hasRunCommandRef.current = false
  }, [menu.range.from, menu.range.to, menu.query])

  const handleOptionMouseMove = (event: React.MouseEvent, index: number) => {
    if (
      lastMouseCoordsRef.current &&
      lastMouseCoordsRef.current.x === event.clientX &&
      lastMouseCoordsRef.current.y === event.clientY
    ) {
      return
    }
    lastMouseCoordsRef.current = { x: event.clientX, y: event.clientY }
    onSelectIndex(index)
  }

  return (
    <div
      className="fixed z-50 w-[min(22rem,calc(100vw-1rem))] rounded-[var(--token-dimension-radius-12)] border border-[var(--token-colors-border-subtle)] bg-[var(--token-overlay-background-primary)] p-[var(--token-dimension-spacing-4)] text-[var(--token-overlay-foreground-primary)] shadow-[var(--token-shadow-floating-sm)] md:hidden"
      data-slash-command-menu="true"
      data-editor-popover="true"
      style={{
        top: Math.max(8, top),
        left,
      }}
      role="presentation"
    >
      <div className="mb-1 px-[var(--token-dimension-spacing-8)] py-[var(--token-dimension-spacing-4)]">
        <p className="font-[family-name:var(--token-typography-font-family-primary)] text-[length:var(--token-typography-font-size-12)] leading-[var(--token-typography-line-height-16)] font-medium text-[var(--token-colors-foreground-tertiary)]">Insert block</p>
      </div>
      <div
        role="listbox"
        aria-label="Slash command menu"
        className="overflow-y-auto overscroll-contain"
        data-command-menu-scroller="true"
        style={{ maxHeight: maxListHeight }}
      >
        {commands.length ? groupSlashCommands(commands).map((group, groupIndex) => (
          <section key={group.category} aria-label={group.category}>
            {groupIndex > 0 ? <div role="separator" className="my-1.5 h-px w-full bg-[var(--token-colors-border-subtle)]" /> : null}
            <h3 className="px-[var(--token-dimension-spacing-8)] py-[var(--token-dimension-spacing-4)] font-[family-name:var(--token-typography-font-family-primary)] text-[length:var(--token-typography-font-size-12)] leading-[var(--token-typography-line-height-16)] font-medium text-[var(--token-colors-foreground-tertiary)]">
              {formatSentenceCase(group.category)}
            </h3>
            {group.commands.map((command) => {
              const index = commands.indexOf(command)
              const isSelected = index === selectedIndex
              const runCommand = () => {
                if (hasRunCommandRef.current) return
                hasRunCommandRef.current = true
                onRun(command)
              }
              return (
                <button
                  key={command.id}
                  ref={isSelected ? selectedOptionRef : undefined}
                  type="button"
                  tabIndex={-1}
                  role="option"
                  aria-selected={isSelected}
                  onMouseMove={(event) => handleOptionMouseMove(event, index)}
                  onPointerDownCapture={(event) => { event.preventDefault(); runCommand() }}
                  onPointerDown={(event) => { event.preventDefault(); runCommand() }}
                  onMouseDownCapture={(event) => { event.preventDefault(); runCommand() }}
                  onMouseDown={(event) => { event.preventDefault(); runCommand() }}
                  onTouchStartCapture={(event) => { event.preventDefault(); runCommand() }}
                  onTouchStart={(event) => { event.preventDefault(); runCommand() }}
                  onClick={runCommand}
                  className={`flex min-h-11 w-full items-center gap-[var(--token-dimension-spacing-8)] rounded-[var(--token-dimension-radius-8)] px-[var(--token-dimension-spacing-8)] py-[var(--token-dimension-spacing-6)] text-left transition-colors ${
                    isSelected
                      ? 'bg-[var(--token-colors-background-subtle)] text-[var(--token-colors-foreground-primary)]'
                      : 'text-[var(--token-colors-foreground-primary)] hover:bg-[var(--token-colors-background-subtle)]'
                  }`}
                >
                  <CommandIcon command={command} />
                  <span className="min-w-0 flex-1 truncate font-[family-name:var(--token-typography-font-family-primary)] text-[length:var(--token-typography-font-size-14)] leading-[18px] font-normal">
                    {formatSentenceCase(command.title)}
                  </span>
                  {command.shortcut ? <Kbd className="px-1.5">{command.shortcut}</Kbd> : null}
                </button>
              )
            })}
          </section>
        )) : (
          <p className="px-[var(--token-dimension-spacing-8)] py-4 text-[length:var(--token-typography-font-size-14)] text-[var(--token-colors-foreground-tertiary)]">No matching blocks</p>
        )}
      </div>
    </div>
  )
}
