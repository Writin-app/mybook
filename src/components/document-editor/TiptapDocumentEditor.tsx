import { pastedEmbed } from './embedClipboard'
import { pastedBookmark } from './bookmarkClipboard'
import {
  ArrowLeft01Icon,
  ArrowReloadHorizontalIcon,
  ArrowRight01Icon,
  Copy01Icon,
  Copy02Icon,
  CopyIcon,
  CopyLinkIcon,
  Delete02Icon,
  Doc01Icon,
  Edit02Icon,
  Eraser01Icon,
  FileExportIcon,
  FileImportIcon,
  FitToScreenIcon,
  FolderMoveInIcon,
  Pdf01Icon,
  PrinterIcon,
  Redo03Icon,
  Search01Icon,
  SearchReplaceIcon,
  Tick02Icon,
  Undo03Icon,
  Unlink02Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Dropdown } from '../ui/compat-dropdown'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from '../ui/dropdown-menu'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '../ui/sheet'
import { TableKit } from '@tiptap/extension-table'
import TaskItem from '@tiptap/extension-task-item'
import TaskList from '@tiptap/extension-task-list'
import Underline from '@tiptap/extension-underline'
import { Extension, InputRule } from '@tiptap/core'
import { EditorContent, useEditor } from '@tiptap/react'
import { DOMSerializer, type Node as ProseMirrorNode } from '@tiptap/pm/model'
import { AllSelection, NodeSelection, Plugin, PluginKey, TextSelection } from '@tiptap/pm/state'
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view'
import StarterKit from '@tiptap/starter-kit'
import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useEffect, useMemo, useRef, useState, type Key, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'

import { appFileName, cleanName, fileRepository, folderRepository, nextFileName, uniqueFileName } from '../../database/repositories'
import { db } from '../../database/db'
import { ExclamationCircleIcon } from '@heroicons/react/20/solid'
import { isLocalWorkspace } from '../../stores/useWorkspaceStore'
import { Slider } from '../ui/slider'
import { Switch } from '../ui/switch'
import { useAutosave } from '../../hooks/useAutosave'
import { SyncConflictBanner } from './SyncConflictBanner'
import { applyRemoteVersion, keepLocalVersion, mergeConflictVersions, recordRemoteConflict } from '../../services/syncConflicts'
import { registerUnsavedEditsFlush, registerUnsavedEditsProbe } from '../../services/localEditState'
import { broadcastDocUpdate, subscribeToTabDocUpdates } from '../../services/tabSyncChannel'
import { areDocumentContentsEquivalent, isDocumentPrefix, mergeDocuments, parseJsonDoc } from '../../utils/documentMerge'
import { applyRemoteDocumentPatch } from './remoteEditorPatch'
import { useDriveLiveSync } from '../../hooks/useDriveLiveSync'
import { useYjsDocumentSync } from '../../hooks/useYjsDocumentSync'
import { useAuthStore } from '../../stores/useAuthStore'
import { useLibraryData } from '../../hooks/useLibraryData'
import { useIsMobile } from '../../hooks/use-mobile'
import { getVisualViewportBounds } from '../../hooks/useVisualViewport'
import { computeCaretScrollAdjustment } from './mobileCaretScroll'
import { backupDocumentToDrive, copyDriveFileLink, openDriveFileInBrowser } from '../../services/googleDrive'
import { compressImageFile } from '../../utils/imageCompression'
import { contentToMarkdown, documentToMyBookMarkdown, isMarkdownText, myBookMarkdownToDocument } from '../../utils/mybookMarkdown'
import { EmptyState } from '../common/EmptyState'
import { AppHeader } from '../common/AppHeader'
import { DeleteFileDialog } from '../files/DeleteFileDialog'
import { MoveItemDialog } from '../files/MoveItemDialog'
import { getFolderPath } from '../files/FolderBreadcrumb'
import { ChecklistActionsMenu } from './ChecklistActionsMenu'
import { DocumentToolbar } from './DocumentToolbar'
import { SelectionFormattingToolbar } from './SelectionFormattingToolbar'
import { MobileSelectionAiBar, type MobileSelectionAiBarHandle } from './MobileSelectionAiBar'
import { ENABLE_AI_WRITING_ASSISTANT } from '../../config/features'
import { EditorBlockControls, type BlockTarget } from './EditorBlockControls'
import { useHoverBlockControlsAvailable } from '../../hooks/useHoverBlockControls'
import { EditorStatus } from './EditorStatus'
import { DocumentTextCounts } from './DocumentTextCounts'
import { BookmarkBlock, bookmarkBlockNode } from './extensions/BookmarkBlock'
import { Callout, calloutNode } from './extensions/Callout'
import { CodeBlock } from './extensions/CodeBlock'
import { DatabaseBlock } from './extensions/DatabaseBlock'
import { DateTimeBlock, handleDateTimeBlockAdjacentDelete } from './extensions/DateTimeBlock'
import { FreshBlockToolbarGuard } from './extensions/FreshBlockToolbarGuard'
import { DocumentLink, documentLinkNode } from './extensions/DocumentLink'
import { EmbedBlock, embedBlockNode } from './extensions/EmbedBlock'
import { FileAttachment, fileAttachmentNode } from './extensions/FileAttachment'
import { FileBlockPicker } from './FileBlockPicker'
import { ImageBlock, imageBlockNode } from './extensions/ImageBlock'
import { ImageBlockPicker } from './ImageBlockPicker'
import { VideoBlock, videoBlockNode } from './extensions/VideoBlock'
import { VideoBlockPicker } from './VideoBlockPicker'
import { AudioBlock, audioBlockNode } from './extensions/AudioBlock'
import { AudioBlockPicker } from './AudioBlockPicker'
import { Columns, Column } from './extensions/Columns'
import { TableOfContents } from './extensions/TableOfContents'
import { ToggleBlock, toggleBlockNode } from './extensions/ToggleBlock'
import { FixedTable } from './extensions/FixedTable'
import { TableInteraction } from './extensions/TableInteraction'
import { StyledTableCell, StyledTableHeader } from './extensions/TableCellStyles'
import { CellSelection, deleteCellSelection } from 'prosemirror-tables'
import { getTableSelectionPlainText, isSingleTableCellSelection, unwrapTableCellFragment } from './tableClipboard'
import { InlineHighlight, InlineTextColor } from './extensions/InlineTextColor'
import { EditorKeyboardShortcuts } from './extensions/EditorKeyboardShortcuts'
import { BlockMarkdownShortcuts } from './extensions/BlockMarkdownShortcuts'
import { BlockAutoCapitalize, capitalizeFirstLetter } from './extensions/BlockAutoCapitalize'
import { SearchHighlight } from './extensions/SearchHighlight'
import { InlineAiSuggestion } from '../../features/writing-assistant/InlineAiSuggestion'
import { convertSelectedBlocks, isFormatCommand } from './blockConversion'
import { matchesEditorMenuShortcut, matchesPrintShortcut } from './editorMenuShortcuts'
import { DocumentLinkProvider } from './DocumentLinkContext'
import { documentLinkLocation, documentLinkTargets, pastedDocumentLink } from './documentLinkModel'
import { clearTableSelection, isBlankEditorPoint, isEditorInteractiveTarget, keepEditorFocusedOnBlankClick } from './editorFocus'
import { SlashCommandMenu } from './SlashCommandMenu'
import { analyzePastedUrl, type PasteUrlInfo } from './pasteUrlModel'
import { commandMenuTop, filterMentionCommands, filterSlashCommands, getMentionMenuState, getSlashMenuState, runSlashCommand, type SlashMenuState } from './slashCommands'
import { TableActionsMenu } from './TableActionsMenu'
import { devLog } from '../../utils/safeLog'
import { convertRtfToHtml, documentImportTitle, isSupportedDocumentImport, normalizeInlineFormatting, plainTextToHtml, takeDocumentImport } from '../../services/documentImport'
import { deletedToast } from '../../utils/deleteToast'
import { toast } from '../ui/toast'
import { Button } from '../ui/button'
import { IconWrapper } from '../ui/icon-wrapper'
import { Kbd } from '../ui/kbd'
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip'
import { Input } from '../ui/input'
import { FindReplaceDialog } from './FindReplaceDialog'
import { normalizeLinkUrl } from './linkUrl'
import { ArrowPathIcon } from '@heroicons/react/24/outline'
import { EmptyBlockPlaceholder, emptyBlockPlaceholderKey } from './emptyBlockPlaceholder'
const emptyDocument = { type: 'doc', content: [{ type: 'paragraph' }] }
const emptyDocumentJson = JSON.stringify(emptyDocument)
const documentViewModeStorageKey = 'mybook-document-view-mode'
const listMarkerDepthKey = new PluginKey('listMarkerDepth')
const blankBlockSelectionKey = new PluginKey<{ anchor: number | null; head: number | null }>('blankBlockSelection')
const blankSelectableBlockSelector = ':scope > p, :scope > h1, :scope > h2, :scope > h3, :scope > h4, :scope > blockquote, :scope > pre, :scope > .mybook-toggle, :scope > ul > li, :scope > ol > li, :scope > [data-type="taskItem"]'

const MarkdownLinkShortcut = Extension.create({
  name: 'markdownLinkShortcut',
  addInputRules() {
    return [
      new InputRule({
        find: /!\[([^\]\n]*)\]\((https?:\/\/[^)\s]+)\)$/,
        handler: ({ state, range, match }) => {
          const alt = match[1] ?? ''
          const src = match[2]
          if (!src) return
          const imageNode = state.schema.nodes.imageBlock?.create({ src, alt })
          if (!imageNode) return
          const paragraphNode = state.schema.nodes.paragraph?.create()
          const nodesToInsert = paragraphNode ? [imageNode, paragraphNode] : [imageNode]
          state.tr.replaceWith(range.from, range.to, nodesToInsert)
        },
      }),
      new InputRule({
        find: /(?:^|[^!])\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)$/,
        handler: ({ state, range, match }) => {
          const label = match[1]
          const href = match[2]
          const linkMark = label && href ? state.schema.marks.link?.create({ href }) : null
          if (!linkMark || !label) return
          const fullMatch = match[0]
          const offset = fullMatch.startsWith('[') ? 0 : 1
          state.tr.replaceWith(range.from + offset, range.to, state.schema.text(label, [linkMark]))
        },
      }),
    ]
  },
})
interface PasteAsMenuState {
  urlInfo: PasteUrlInfo
  range: { from: number; to: number }
  position: PickerPosition
  documentTarget?: { id: string; name: string }
}
interface InlineLinkToolbarState {
  href: string
  text: string
  anchor: HTMLAnchorElement | null
  anchorBottom?: number
  startInEdit?: boolean
  range: { from: number; to: number }
  position: { left: number; top: number }
  canEmbed: boolean
  documentTarget?: { id: string; name: string }
}
interface DocumentLinkPickerState {
  query: string
  range: { from: number; to: number }
  position: PickerPosition
  rect?: DOMRect
}
export interface PickerPosition {
  left: number
  top: number
  placement?: 'below' | 'above'
  anchorTop?: number
  anchorBottom?: number
}
interface ImagePickerState {
  range: { from: number; to: number }
  position: PickerPosition
}
interface VideoPickerState {
  range: { from: number; to: number }
  position: PickerPosition
}
interface AudioPickerState {
  range: { from: number; to: number }
  position: PickerPosition
}
interface FilePickerState {
  range: { from: number; to: number }
  position: PickerPosition
}

function blockPosAtPoint(view: EditorView, x: number, y: number) {
  const point = view.posAtCoords({ left: x, top: y })
  if (point) {
    const resolved = view.state.doc.resolve(point.pos)
    for (let depth = resolved.depth; depth > 0; depth -= 1) {
      if (resolved.node(depth).isBlock) return resolved.before(depth)
    }
  }

  const candidates: { pos: number; distance: number; size: number }[] = []
  view.state.doc.descendants((node, pos) => {
    if (!node.isBlock) return
    const element = view.nodeDOM(pos)
    if (!(element instanceof Element)) return
    const rect = element.getBoundingClientRect()
    const distance = y < rect.top ? rect.top - y : y > rect.bottom ? y - rect.bottom : 0
    candidates.push({ pos, distance, size: node.nodeSize })
  })
  return candidates.sort((a, b) => a.distance - b.distance || a.size - b.size)[0]?.pos ?? null
}
function emptyParagraphRangeForPaste(view: EditorView) {
  const { selection } = view.state
  if (!selection.empty || !selection.$from.parent.isTextblock || selection.$from.parent.type.name !== 'paragraph' || selection.$from.parent.content.size !== 0) return null
  const container = selection.$from.depth > 1 ? selection.$from.node(selection.$from.depth - 1) : null
  if (container && ['tableCell', 'tableHeader'].includes(container.type.name)) return null
  return {
    from: selection.$from.before(selection.$from.depth),
    to: selection.$from.after(selection.$from.depth),
  }
}
function linkRangeAtPosition(view: EditorView, position: number, href: string): { from: number; to: number; text: string } | null {
  let range: { from: number; to: number; text: string } | null = null
  view.state.doc.descendants((node, pos) => {
    if (range || !node.isText || !node.text) return
    const mark = node.marks.find((item) => item.type.name === 'link' && item.attrs.href === href)
    if (!mark) return
    const from = pos
    const to = pos + node.nodeSize
    if (position >= from && position <= to) range = { from, to, text: node.text ?? href }
  })
  if (range) return range
  view.state.doc.descendants((node, pos) => {
    if (range || !node.isText || !node.text) return
    const mark = node.marks.find((item) => item.type.name === 'link' && item.attrs.href === href)
    if (mark) range = { from: pos, to: pos + node.nodeSize, text: node.text ?? href }
  })
  return range
}

function documentLinkInsertionRange(editor: NonNullable<ReturnType<typeof useEditor>>, range: { from: number; to: number }) {
  const { doc } = editor.state
  const $from = doc.resolve(range.from)
  const $to = doc.resolve(range.to)
  if ($from.parent === $to.parent && $from.parent.isTextblock) {
    const query = doc.textBetween(range.from, range.to, '\n', '\0')
    if ($from.parent.textContent === query) return { from: $from.before($from.depth), to: $from.after($from.depth) }
  }
  return range
}

function insertDocumentLinkAt(editor: NonNullable<ReturnType<typeof useEditor>>, range: { from: number; to: number }, target: { id: string; name: string }) {
  editor.chain().focus().insertContentAt(range, [documentLinkNode({ targetId: target.id, label: target.name }), { type: 'paragraph' }]).run()
  const link = editor.state.doc.nodeAt(range.from)
  const paragraphPos = range.from + (link?.nodeSize ?? 1)
  const paragraph = editor.state.doc.nodeAt(paragraphPos)
  if (paragraph?.type.name !== 'paragraph') return
  editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, paragraphPos + 1)).scrollIntoView())
  editor.view.focus()
}

function clearBlankBlockHighlight(editor: NonNullable<ReturnType<typeof useEditor>>) {
  editor.view.dom.querySelectorAll('.mybook-blank-block-selected').forEach((element) => element.classList.remove('mybook-blank-block-selected'))
}
function createBlankBlockOverlay(editor: NonNullable<ReturnType<typeof useEditor>>, startY: number, headY: number) {
  const overlay = document.createElement('div')
  overlay.className = 'mybook-blank-block-overlay'
  overlay.setAttribute('aria-hidden', 'true')
  const from = Math.min(startY, headY)
  const to = Math.max(startY, headY)
  const elements = Array.from(editor.view.dom.querySelectorAll(blankSelectableBlockSelector))
  elements.forEach((element) => {
    const rect = element.getBoundingClientRect()
    if (rect.bottom < from - 8 || rect.top > to + 8) return
    const row = document.createElement('div')
    row.className = 'mybook-blank-block-overlay-row'
    row.style.left = `${rect.left}px`
    row.style.top = `${rect.top}px`
    row.style.width = `${rect.width}px`
    row.style.height = `${rect.height}px`
    overlay.append(row)
  })
  document.body.append(overlay)
  return overlay
}
function documentPositionForElement(editor: NonNullable<ReturnType<typeof useEditor>>, element: Element) {
  let position: number | null = null
  editor.state.doc.descendants((node, pos) => {
    if (position !== null) return
    if (editor.view.nodeDOM(pos) === element) position = pos
  })
  return position
}
function blockDocumentRangeBetweenY(editor: NonNullable<ReturnType<typeof useEditor>>, startY: number, headY: number) {
  const fromY = Math.min(startY, headY)
  const toY = Math.max(startY, headY)
  let from = Number.POSITIVE_INFINITY
  let to = 0
  editor.view.dom.querySelectorAll(blankSelectableBlockSelector).forEach((element) => {
    const rect = element.getBoundingClientRect()
    if (rect.bottom < fromY - 8 || rect.top > toY + 8) return
    const pos = documentPositionForElement(editor, element)
    if (pos === null) return
    const node = editor.state.doc.nodeAt(pos)
    if (!node) return
    from = Math.min(from, pos)
    to = Math.max(to, pos + node.nodeSize)
  })
  return Number.isFinite(from) && to > from ? { from, to } : null
}
const ListMarkerDepth = Extension.create({
  name: 'listMarkerDepth',
  addProseMirrorPlugins() {
    return [new Plugin({
      key: listMarkerDepthKey,
      props: {
        decorations(state) {
          const decorations: Decoration[] = []

          state.doc.descendants((node, pos) => {
            if (!['bulletList', 'orderedList', 'taskList'].includes(node.type.name)) return

            const resolved = state.doc.resolve(pos + 1)
            let depth = 0
            for (let level = 0; level <= resolved.depth; level += 1) {
              if (['bulletList', 'orderedList', 'taskList'].includes(resolved.node(level).type.name)) depth += 1
            }
            const marker = node.type.name === 'orderedList'
              ? ['decimal', 'alpha', 'roman'][(depth - 1) % 3]
              : ['disc', 'circle', 'square'][(depth - 1) % 3]
            decorations.push(Decoration.node(pos, pos + node.nodeSize, {
              'data-list-depth': String(depth),
              'data-list-marker': marker,
            }))
          })

          return DecorationSet.create(state.doc, decorations)
        },
      },
    })]
  },
})
const BlankBlockSelection = Extension.create({
  name: 'blankBlockSelection',
  addProseMirrorPlugins() {
    return [new Plugin({
      key: blankBlockSelectionKey,
      state: {
        init: (): { anchor: number | null; head: number | null } => ({ anchor: null, head: null }),
        apply(transaction, value) {
          const meta = transaction.getMeta(blankBlockSelectionKey) as { anchor?: number | null; head?: number | null; clear?: boolean } | undefined
          if (meta?.clear) return { anchor: null, head: null }
          if (meta && ('anchor' in meta || 'head' in meta)) {
            return { anchor: meta.anchor ?? value.anchor, head: meta.head ?? value.head }
          }
          return value
        },
      },
      props: {
        decorations(state) {
          const selection = blankBlockSelectionKey.getState(state)
          if (selection?.anchor === null || selection?.anchor === undefined || selection.head === null || selection.head === undefined) return DecorationSet.empty
          const from = Math.min(selection.anchor, selection.head)
          const to = Math.max(selection.anchor, selection.head)
          const decorations: Decoration[] = []
          state.doc.descendants((node, pos) => {
            if (!node.isBlock || pos > to || pos + node.nodeSize < from) return
            decorations.push(Decoration.node(pos, pos + node.nodeSize, { class: 'mybook-blank-block-selected' }))
          })
          return DecorationSet.create(state.doc, decorations)
        },
        handleDOMEvents: {
          mousedown(view, event) {
            if (event.button !== 0) return false
            if (!event.shiftKey) return false
            const target = event.target
            if (!(target instanceof Element) || target.closest('button, input, textarea, a, [contenteditable="false"]')) return false
            const blockAtPointer = blockPosAtPoint(view, event.clientX, event.clientY)
            if (blockAtPointer === null) return false
            const $position = view.state.doc.resolve(blockAtPointer)
            let blockPos: number | null = null
            let blockNode: ProseMirrorNode | null = null
            for (let depth = $position.depth; depth > 0; depth -= 1) {
              const node = $position.node(depth)
              if (!node.isBlock) continue
              blockPos = $position.before(depth)
              blockNode = node
              if (node.type.name === 'taskItem') break
            }
            if (blockPos === null || !blockNode) blockPos = blockAtPointer
            const blockElement = target.closest('p, h1, h2, h3, h4, li, blockquote, pre, .mybook-callout, .mybook-toggle, .mybook-file-attachment, .mybook-image-block')
            const textRange = blockElement ? document.createRange() : null
            if (textRange && blockElement) textRange.selectNodeContents(blockElement)
            const textRects = textRange ? Array.from(textRange.getClientRects()) : []
            const isInsideText = textRects.some((rect) => event.clientX >= rect.left - 4 && event.clientX <= rect.right + 4 && event.clientY >= rect.top - 4 && event.clientY <= rect.bottom + 4)
            const isBlankArea = !blockElement || !blockElement.textContent?.trim() || !isInsideText
            if (!isBlankArea) {
              if (blankBlockSelectionKey.getState(view.state)?.anchor !== null) {
                view.dispatch(view.state.tr.setMeta(blankBlockSelectionKey, { clear: true }))
              }
              return false
            }

            event.preventDefault()
            const start = blockPos
            const updateHead = (moveEvent: MouseEvent) => {
              const nextBlockAtPointer = blockPosAtPoint(view, moveEvent.clientX, moveEvent.clientY)
              if (nextBlockAtPointer === null) return
              const nextResolved = view.state.doc.resolve(nextBlockAtPointer)
              let nextBlockPos: number | null = null
              for (let depth = nextResolved.depth; depth > 0; depth -= 1) {
                if (!nextResolved.node(depth).isBlock) continue
                nextBlockPos = nextResolved.before(depth)
                if (nextResolved.node(depth).type.name === 'taskItem') break
              }
              if (nextBlockPos === null) nextBlockPos = nextBlockAtPointer
              view.dispatch(view.state.tr.setMeta(blankBlockSelectionKey, { anchor: start, head: nextBlockPos }))
            }
            const finish = () => {
              window.removeEventListener('mousemove', updateHead)
              window.removeEventListener('mouseup', finish)
            }
            window.addEventListener('mousemove', updateHead)
            window.addEventListener('mouseup', finish, { once: true })
            view.dispatch(view.state.tr.setMeta(blankBlockSelectionKey, { anchor: start, head: start }))
            view.focus()
            return true
          },
        },
      },
    })]
  },
})

function parseContent(content: string) {
  if (!content) return emptyDocument
  try { return JSON.parse(content) as object } catch { return { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: content }] }] } }
}

function computePickerPosition(
  coords: { left: number; top: number; bottom: number; right: number },
  popoverHeight = 320,
  popoverWidth = 384,
  gap = 8,
): PickerPosition {
  if (typeof window === 'undefined') {
    return {
      left: coords.left,
      top: coords.bottom + gap,
      placement: 'below',
      anchorTop: coords.top,
      anchorBottom: coords.bottom,
    }
  }
  const bounds = getVisualViewportBounds()
  const visibleBottom = bounds.visibleBottom
  const minTop = bounds.offsetTop + 8
  const hasRoomBelow = coords.bottom + gap + popoverHeight <= visibleBottom - 8
  const top = hasRoomBelow
    ? coords.bottom + gap
    : (coords.top - gap - popoverHeight >= minTop ? coords.top - gap - popoverHeight : Math.max(minTop, visibleBottom - popoverHeight - 8))
  const left = Math.max(8, Math.min(coords.left, window.innerWidth - popoverWidth - 16))
  return {
    left,
    top,
    placement: hasRoomBelow ? 'below' : 'above',
    anchorTop: coords.top,
    anchorBottom: coords.bottom,
  }
}

function cleanPastedHtml(html: string) {
  if (!html || typeof DOMParser === 'undefined') return html
  const doc = new DOMParser().parseFromString(html, 'text/html')

  // Remove unwanted elements
  doc.body.querySelectorAll('meta, style, script, link, xml, noscript').forEach((element) => element.remove())

  // Remove empty ghost images that have neither src nor alt
  doc.body.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src')?.trim()
    const alt = img.getAttribute('alt')?.trim()
    if (!src && !alt) {
      img.remove()
    }
  })

  // Normalize checklists / task items from external rich text and clipboard sources
  doc.body.querySelectorAll('li').forEach((li) => {
    const checkbox = li.querySelector('input[type="checkbox"]')
    const isChecked = checkbox
      ? (checkbox as HTMLInputElement).checked || checkbox.hasAttribute('checked')
      : li.getAttribute('data-checked') === 'true' ||
        li.getAttribute('aria-checked') === 'true' ||
        li.classList.contains('checked') ||
        li.classList.contains('task-list-item-checked')

    const hasCheckbox = Boolean(
      checkbox ||
      li.hasAttribute('data-checked') ||
      li.getAttribute('role') === 'checkbox' ||
      li.classList.contains('task-list-item') ||
      li.classList.contains('to-do-item') ||
      li.closest('.to-do-list, .contains-task-list, [data-type="taskList"]')
    )

    if (hasCheckbox) {
      if (checkbox) checkbox.remove()
      li.setAttribute('data-type', 'taskItem')
      li.setAttribute('data-checked', isChecked ? 'true' : 'false')

      const parent = li.parentElement
      if (parent && (parent.tagName === 'UL' || parent.tagName === 'OL')) {
        parent.setAttribute('data-type', 'taskList')
      }
    }
  })

  // Normalize code blocks: extract language from classes/attributes
  doc.body.querySelectorAll('pre').forEach((pre) => {
    const code = pre.querySelector('code') ?? pre
    const className = `${pre.className} ${code.className}`
    const langMatch = /(?:language-|lang-)(\w+)/i.exec(className) ?? /(?:highlight-source-|source-)(\w+)/i.exec(className)
    const lang = langMatch?.[1] || pre.getAttribute('lang') || code.getAttribute('lang') || ''
    if (lang) {
      pre.setAttribute('data-language', lang)
      code.setAttribute('class', `language-${lang}`)
    }
  })

  // Safe attribute whitelist for rich text formatting
  const allowedAttrs = new Set([
    'href', 'src', 'alt', 'title', 'target', 'rel',
    'colspan', 'rowspan', 'colwidth',
    'data-type', 'data-checked', 'data-language', 'data-level',
    'data-target-id', 'data-label',
  ])

  doc.body.querySelectorAll('*').forEach((element) => {
    if (element.tagName === 'CODE' && element.className.startsWith('language-')) {
      // keep language class
    } else {
      element.removeAttribute('class')
    }

    element.removeAttribute('style')
    element.removeAttribute('id')
    element.removeAttribute('dir')
    element.removeAttribute('face')
    element.removeAttribute('color')
    element.removeAttribute('bgcolor')
    element.removeAttribute('align')

    Array.from(element.attributes).forEach((attr) => {
      const name = attr.name.toLowerCase()
      if (!allowedAttrs.has(name) && !name.startsWith('data-type') && !name.startsWith('data-checked') && !name.startsWith('data-language') && !name.startsWith('data-target-id') && !name.startsWith('data-label')) {
        element.removeAttribute(attr.name)
      }
      if ((name === 'href' || name === 'src') && /^javascript:/i.test(attr.value.trim())) {
        element.removeAttribute(attr.name)
      }
    })
  })

  // Unwrap empty spans
  doc.body.querySelectorAll('span').forEach((span) => {
    if (!span.attributes.length) span.replaceWith(...Array.from(span.childNodes))
  })

  // Ensure the first letter of text in blocks is capitalized
  doc.body.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li, blockquote, td, th').forEach((block) => {
    if (block.closest('pre, code')) return
    const walker = doc.createTreeWalker(block, NodeFilter.SHOW_TEXT)
    let textNode = walker.nextNode()
    while (textNode) {
      if (textNode.parentElement && textNode.parentElement.closest('pre, code')) {
        textNode = walker.nextNode()
        continue
      }
      if (textNode.nodeValue && /\p{L}/u.test(textNode.nodeValue)) {
        textNode.nodeValue = capitalizeFirstLetter(textNode.nodeValue)
        break
      }
      textNode = walker.nextNode()
    }
  })

  return doc.body.innerHTML
}

function cleanPastedText(text: string) {
  return text.replace(/\u00a0/g, ' ').replace(/\r\n?/g, '\n')
}

function clearEditorHistory(editor: NonNullable<ReturnType<typeof useEditor>>) {
  try {
    const historyPlugin = editor.state.plugins.find((p: unknown) => Boolean((p as { key?: string }).key?.startsWith('history$')))
    if (historyPlugin && historyPlugin.spec.state?.init) {
      const emptyHistoryState = historyPlugin.spec.state.init({} as never, editor.state)
      const tr = editor.state.tr.setMeta(historyPlugin, { historyState: emptyHistoryState })
      editor.view.dispatch(tr)
    }
  } catch (err) {
    console.warn('[Editor] Failed to reset history:', err)
  }
}

function isWholeDocumentSelection(editor: NonNullable<ReturnType<typeof useEditor>>) {
  const { doc, selection } = editor.state
  return selection.from <= 1 && selection.to >= doc.content.size
}

function resetEditorToEmptyDocument(editor: NonNullable<ReturnType<typeof useEditor>>) {
  const { tr, doc } = editor.state
  const paragraphType = editor.schema.nodes.paragraph
  if (!paragraphType) return
  const emptyParagraph = paragraphType.create()
  const transaction = tr.replaceWith(0, doc.content.size, emptyParagraph)
  transaction.setSelection(TextSelection.create(transaction.doc, 1)).scrollIntoView()
  editor.view.dispatch(transaction)
  editor.view.focus()
}

function titleInputValue(fileName: string) {
  return /^Untitled(?: Document)?(?: \d+)?$/u.test(fileName.trim()) ? '' : fileName
}

export function DocumentLinkPicker({
  currentFileId,
  files,
  folders,
  onClose,
  onSelect,
  onSelectIndex,
  position,
  rect,
  query,
  selectedIndex,
}: {
  currentFileId: string
  files: NonNullable<ReturnType<typeof useLibraryData>['files']>
  folders: NonNullable<ReturnType<typeof useLibraryData>['folders']>
  onClose: () => void
  onSelectIndex: (index: number) => void
  onSelect: (target: { id: string; name: string }) => void
  position?: { left: number; top: number } | null
  rect?: DOMRect | { left: number; top: number; bottom: number; right: number } | null
  query: string
  selectedIndex: number
}) {
  const pickerRef = useRef<HTMLDivElement>(null)
  const selectedOptionRef = useRef<HTMLButtonElement>(null)

  const documents = useMemo(() => {
    return documentLinkTargets(files, currentFileId, query)
  }, [currentFileId, files, query])
  const groupedTargets = [
    { label: 'Documents', items: documents.filter((item) => item.type === 'document') },
    { label: 'Databases', items: documents.filter((item) => item.type === 'spreadsheet') },
  ].filter((group) => group.items.length)
  const flatTargets = groupedTargets.flatMap((group) => group.items)

  useEffect(() => {
    onSelectIndex(Math.min(selectedIndex, Math.max(0, flatTargets.length - 1)))
  }, [flatTargets.length, onSelectIndex, selectedIndex])

  useEffect(() => {
    const closeOnPointerDown = (event: PointerEvent) => {
      const target = event.target
      if (target instanceof Node && pickerRef.current?.contains(target)) return
      onClose()
    }
    window.addEventListener('pointerdown', closeOnPointerDown)
    return () => window.removeEventListener('pointerdown', closeOnPointerDown)
  }, [onClose])

  useEffect(() => {
    if (!selectedOptionRef.current) return
    const scroller = selectedOptionRef.current.closest<HTMLElement>('[data-command-menu-scroller="true"]')
    if (!scroller) return
    const optionRect = selectedOptionRef.current.getBoundingClientRect()
    const scrollerRect = scroller.getBoundingClientRect()
    if (optionRect.top < scrollerRect.top) scroller.scrollTop -= scrollerRect.top - optionRect.top
    else if (optionRect.bottom > scrollerRect.bottom) scroller.scrollTop += optionRect.bottom - scrollerRect.bottom
  }, [selectedIndex])

  const effectiveRect = useMemo(() => {
    if (rect) {
      if (typeof DOMRect !== 'undefined' && rect instanceof DOMRect) return rect
      return new DOMRect(
        rect.left,
        rect.top,
        Math.max(1, (rect.right ?? rect.left) - rect.left),
        Math.max(1, (rect.bottom ?? rect.top) - rect.top),
      )
    }
    if (position) {
      return new DOMRect(position.left, position.top - 8, 1, 8)
    }
    return null
  }, [rect, position])

  if (!effectiveRect) return null

  const minTop = typeof window !== 'undefined' && window.visualViewport ? window.visualViewport.offsetTop + 8 : 8
  const estimatedHeight = Math.min(352, Math.max(72, flatTargets.length * 40 + groupedTargets.length * 28 + 16))
  const top = commandMenuTop(effectiveRect, estimatedHeight, 8, minTop)
  const left = Math.max(8, Math.min(effectiveRect.left, (typeof window !== 'undefined' ? window.innerWidth : 1024) - 320 - 8))

  return (
    <div
      ref={pickerRef}
      role="listbox"
      aria-label="Link to Page options"
      className="fixed z-50 max-h-[min(22rem,calc(100dvh-1rem))] w-[min(20rem,calc(100vw-1rem))] overflow-y-auto rounded-[var(--token-dimension-radius-12)] border border-[var(--token-colors-border-subtle)] bg-[var(--token-overlay-background-primary)] p-[var(--token-dimension-spacing-4)] text-[var(--token-overlay-foreground-primary)] shadow-[var(--token-shadow-floating-sm)] outline-none"
      data-document-link-picker="true"
      data-editor-popover="true"
      data-command-menu-scroller="true"
      style={{
        top: Math.max(minTop, top),
        left,
      }}
    >
      {groupedTargets.length ? groupedTargets.map((group) => (
          <section key={group.label} aria-label={group.label}>
            <h3 className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{group.label}</h3>
            {group.items.map((item) => {
              const location = documentLinkLocation(item, folders)
              const isSelected = flatTargets[selectedIndex]?.id === item.id
              return (
                <button
                  key={item.id}
                  ref={isSelected ? selectedOptionRef : undefined}
                  type="button"
                  tabIndex={-1}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => onSelectIndex(flatTargets.findIndex((target) => target.id === item.id))}
                  onMouseDown={(event) => {
                    event.preventDefault()
                    onSelect({ id: item.id, name: item.name })
                  }}
                  className={`flex min-h-10 w-full items-center gap-2 rounded-[7px] px-3 py-2 text-left ${isSelected ? 'bg-primary text-primary-foreground' : 'hover:bg-[var(--app-subtle)]'}`}
                  aria-label={`Link to page ${item.name}`}
                >
                  <img src={item.type === 'spreadsheet' ? '/icons/sheet.svg' : '/icons/file.svg'} alt="" aria-hidden="true" className="size-4 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-sm font-medium">{item.name}</span>
                    <span className="block truncate text-xs text-muted-foreground" title={location.isTruncated ? location.fullPath : undefined}>{location.displayPath}</span>
                  </span>
                </button>
              )
            })}
          </section>
        )) : (
          <div className="px-3 py-6 text-center">
            <p className="text-sm font-semibold text-foreground">No pages found</p>
            <p className="mt-1 text-xs text-muted-foreground">Try a different page name.</p>
          </div>
        )}
    </div>
  )
}

function DesktopMenu({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Dropdown>
      <Dropdown.Trigger aria-label={`${label} menu`}>{label}</Dropdown.Trigger>
      <Dropdown.Popover placement="bottom start">{children}</Dropdown.Popover>
    </Dropdown>
  )
}

function MentionSuggestionMenu({ menu, isMobile, selectedIndex, onSelectedIndexChange, onSelect, onClose }: { menu: SlashMenuState; isMobile: boolean; selectedIndex: number; onSelectedIndexChange: (index: number) => void; onSelect: (commandId: string) => void; onClose: () => void }) {
  const matches = filterMentionCommands(menu.query)
  const options = matches.length ? matches.map((command, index) => <button key={command.id} type="button" role="option" aria-selected={index === selectedIndex} aria-label={command.title} onMouseEnter={() => onSelectedIndexChange(index)} onMouseDown={(event) => { event.preventDefault(); onSelect(command.id) }} className={`flex h-8 w-full items-center rounded-md px-2 text-left text-sm ${index === selectedIndex ? 'bg-[var(--app-subtle)]' : ''} hover:bg-[var(--app-subtle)]`}>{command.title}</button>) : <div className="px-2 py-2 text-sm text-muted-foreground">No matching mentions</div>

  if (isMobile) {
    return (
      <Sheet open modal={false} onOpenChange={(open) => { if (!open) onClose() }}>
        <SheetContent side="bottom" className="mybook-bottom-sheet max-h-[40dvh] rounded-t-2xl px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-3">
          <SheetHeader className="sr-only"><SheetTitle>Mention</SheetTitle></SheetHeader>
          <div role="listbox" aria-label="Mention" data-mention-menu="true" className="mx-auto w-full max-w-md">
            <div className="px-2 py-1 text-xs font-semibold text-muted-foreground">Mention</div>
            {options}
          </div>
        </SheetContent>
      </Sheet>
    )
  }

  const bounds = getVisualViewportBounds()
  const minTop = bounds.offsetTop + 8
  const mentionHeight = 132
  const top = commandMenuTop(menu.rect, mentionHeight, 8, minTop, bounds.visibleBottom)
  const left = Math.max(8, Math.min(menu.rect.left, (typeof window !== 'undefined' ? window.innerWidth : 1024) - 232))

  return (
    <div
      role="dialog"
      aria-label="Mention"
      data-mention-menu="true"
      data-editor-popover="true"
      className="fixed z-50 w-56 rounded-[var(--token-dimension-radius-12)] border border-[var(--token-colors-border-subtle)] bg-[var(--token-overlay-background-primary)] p-[var(--token-dimension-spacing-4)] text-[var(--token-overlay-foreground-primary)] shadow-[var(--token-shadow-floating-sm)]"
      style={{ top: Math.max(minTop, top), left }}
    >
      <div className="px-2 py-1 text-xs font-semibold text-muted-foreground">Mention</div>
      {options}
    </div>
  )
}

function PasteAsMenu({
  menu,
  onChoose,
  onClose,
}: {
  menu: PasteAsMenuState
  onChoose: (action: 'link' | 'bookmark' | 'mention' | 'embed' | 'image' | 'document-link') => void
  onClose: () => void
}) {
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (menuRef.current && !menuRef.current.contains(target)) {
        onClose()
      }
    }
    window.addEventListener('pointerdown', handlePointerDown)
    return () => window.removeEventListener('pointerdown', handlePointerDown)
  }, [onClose])

  useEffect(() => {
    const handleScroll = (event: Event) => {
      const target = event.target as Node | null
      if (menuRef.current && menuRef.current.contains(target)) return
      onClose()
    }
    window.addEventListener('scroll', handleScroll, true)
    return () => window.removeEventListener('scroll', handleScroll, true)
  }, [onClose])

  const bounds = getVisualViewportBounds()
  const minTop = bounds.offsetTop + 8
  const left = Math.max(8, Math.min(menu.position.left, (typeof window !== 'undefined' ? window.innerWidth : 1024) - 216))
  const top = Math.max(minTop, menu.position.top)

  return (
    <div
      ref={menuRef}
      data-paste-as-menu="true"
      data-editor-popover="true"
      role="menu"
      aria-label="Paste as"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          onClose()
        }
      }}
      className="fixed z-50 min-w-48 rounded-[var(--token-dimension-radius-12)] border border-[var(--token-colors-border-subtle)] bg-[var(--token-overlay-background-primary)] p-[var(--token-dimension-spacing-4)] text-sm text-[var(--token-overlay-foreground-primary)] shadow-[var(--token-shadow-floating-sm)]"
      style={{
        left,
        top,
      }}
    >
      <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">Paste as</div>
      <button type="button" role="menuitem" className="mybook-paste-as-item" onClick={() => onChoose('link')}>Link</button>
      <button type="button" role="menuitem" className="mybook-paste-as-item" onClick={() => onChoose('bookmark')}>Bookmark</button>
      <button type="button" role="menuitem" className="mybook-paste-as-item" onClick={() => onChoose('mention')}>Mention</button>
      {menu.urlInfo.isImage ? <button type="button" role="menuitem" className="mybook-paste-as-item" onClick={() => onChoose('image')}>Image</button> : null}
      {menu.urlInfo.embedUrl && !menu.urlInfo.isImage ? <button type="button" role="menuitem" className="mybook-paste-as-item" onClick={() => onChoose('embed')}>Embed</button> : null}
      {menu.documentTarget ? <button type="button" role="menuitem" className="mybook-paste-as-item" onClick={() => onChoose('document-link')}>Link to page</button> : null}
    </div>
  )
}

function InlineLinkToolbar({
  toolbar,
  onAction,
  onClose,
}: {
  toolbar: InlineLinkToolbarState
  onAction: (action: 'copy' | 'edit' | 'bookmark' | 'mention' | 'embed' | 'image' | 'page' | 'remove', values?: { href: string; text: string }) => void
  onClose: () => void
}) {
  const [isEditOpen, setIsEditOpen] = useState(Boolean(toolbar.startInEdit))
  const [hrefError, setHrefError] = useState(false)
  const [isChangeOpen, setIsChangeOpen] = useState(false)
  const [href, setHref] = useState(toolbar.href)
  const [text, setText] = useState(toolbar.text)
  const toolbarRef = useRef<HTMLDivElement>(null)
  const editRef = useRef<HTMLFormElement>(null)
  const closeTimerRef = useRef<number | null>(null)
  const cancelScheduledClose = useCallback(() => {
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current)
    closeTimerRef.current = null
  }, [])
  const scheduleClose = useCallback((delay = 100) => {
    cancelScheduledClose()
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null
      onClose()
    }, delay)
  }, [cancelScheduledClose, onClose])
  useEffect(() => {
    const closeOnPointerMove = (event: PointerEvent) => {
      if (isEditOpen || isChangeOpen) {
        cancelScheduledClose()
        return
      }
      const target = event.target
      if (target instanceof Node && (toolbar.anchor?.contains(target) || toolbarRef.current?.contains(target))) {
        cancelScheduledClose()
        return
      }
      scheduleClose()
    }
    const closeOnPointerOut = (event: PointerEvent) => {
      const target = event.target
      const related = event.relatedTarget
      const isInLinkOrToolbar = target instanceof Node && (toolbar.anchor?.contains(target) || toolbarRef.current?.contains(target))
      const isMovingIntoLinkOrToolbar = related instanceof Node && (toolbar.anchor?.contains(related) || toolbarRef.current?.contains(related))
      if (isInLinkOrToolbar && !isMovingIntoLinkOrToolbar && !isEditOpen && !isChangeOpen) {
        cancelScheduledClose()
        const anchorRect = toolbar.anchor?.getBoundingClientRect()
        if (anchorRect && toolbar.anchor?.contains(target) && event.clientY <= anchorRect.top + 4) scheduleClose(300)
        else onClose()
      }
    }
    document.addEventListener('pointermove', closeOnPointerMove)
    document.addEventListener('pointerout', closeOnPointerOut)
    return () => {
      document.removeEventListener('pointermove', closeOnPointerMove)
      document.removeEventListener('pointerout', closeOnPointerOut)
      cancelScheduledClose()
    }
  }, [cancelScheduledClose, isChangeOpen, isEditOpen, onClose, scheduleClose, toolbar.anchor])
  const closeIfOutside = (event: React.PointerEvent) => {
    const related = event.relatedTarget
    if (related instanceof Node && (toolbar.anchor?.contains(related) || toolbarRef.current?.contains(related) || editRef.current?.contains(related))) return
    if (isEditOpen || isChangeOpen) return
    scheduleClose()
  }
  const submitEdit = (event: React.FormEvent) => {
    event.preventDefault()
    const normalizedHref = normalizeLinkUrl(href)
    if (!normalizedHref) {
      setHrefError(true)
      return
    }
    onAction('edit', { href: normalizedHref, text: text.trim() || normalizedHref })
    setIsEditOpen(false)
  }
  const [copiedLink, setCopiedLink] = useState(false)
  useEffect(() => {
    if (!copiedLink) return
    const timer = window.setTimeout(() => setCopiedLink(false), 1400)
    return () => window.clearTimeout(timer)
  }, [copiedLink])
  const compact = Boolean(toolbar.startInEdit)
  const cancelEdit = () => {
    setIsEditOpen(false)
    if (toolbar.startInEdit) onClose()
  }
  useEffect(() => {
    if (!toolbar.startInEdit) return
    const closeOnOutsidePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && editRef.current?.contains(event.target)) return
      onClose()
    }
    document.addEventListener('pointerdown', closeOnOutsidePointerDown)
    return () => document.removeEventListener('pointerdown', closeOnOutsidePointerDown)
  }, [onClose, toolbar.startInEdit])

  const popoverWidth = toolbar.startInEdit
    ? Math.min(288, (typeof window !== 'undefined' ? window.innerWidth : 320) - 16)
    : isEditOpen
      ? Math.min(480, (typeof window !== 'undefined' ? window.innerWidth : 320) - 16)
      : 220
  const maxLeft = typeof window !== 'undefined' ? Math.max(8, window.innerWidth - popoverWidth - 8) : 8

  return (
    <div
      ref={toolbarRef}
      data-editor-popover="true"
      className={toolbar.startInEdit ? 'mybook-inline-link-toolbar mybook-inline-link-toolbar-bare' : 'mybook-inline-link-toolbar'}
      role="toolbar"
      aria-label="Link actions"
      style={{
        left: Math.min(Math.max(8, toolbar.position.left), maxLeft),
        top: Math.max(8, toolbar.position.top),
      }}
      onPointerLeave={closeIfOutside}
      onPointerEnter={cancelScheduledClose}
    >
      {!isEditOpen ? (
        <>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button type="button" variant="ghost" size="icon-sm" aria-label={copiedLink ? 'Copied' : 'Copy link'} onClick={() => { onAction('copy'); setCopiedLink(true) }}><HugeiconsIcon icon={copiedLink ? Tick02Icon : CopyLinkIcon} strokeWidth={2} className="size-4" /></Button>
              }
            />
            <TooltipContent>{copiedLink ? 'Copied' : 'Copy link'}</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button type="button" variant="ghost" size="icon-sm" aria-label="Edit link" onClick={() => { setHref(toolbar.href); setText(toolbar.text); setIsEditOpen((open) => !open); setIsChangeOpen(false) }}><HugeiconsIcon icon={Edit02Icon} strokeWidth={2} className="size-4" /></Button>
              }
            />
            <TooltipContent>Edit link</TooltipContent>
          </Tooltip>
          <DropdownMenu onOpenChange={setIsChangeOpen}>
            <Tooltip>
              <TooltipTrigger
                render={
                  <DropdownMenuTrigger aria-label="Change link to" className="mybook-inline-link-toolbar-trigger" onClick={() => { setIsChangeOpen(true); setIsEditOpen(false) }}>
                    <HugeiconsIcon icon={ArrowReloadHorizontalIcon} strokeWidth={2} className="size-4" />
                  </DropdownMenuTrigger>
                }
              />
              <TooltipContent>Change to</TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="start" className="min-w-40">
              <DropdownMenuItem onClick={() => onAction('bookmark')}>Bookmark</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onAction('mention')}>Mention</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onAction('image')}>Image</DropdownMenuItem>
              <DropdownMenuItem disabled={!toolbar.canEmbed} onClick={() => onAction('embed')}>Embed</DropdownMenuItem>
              {toolbar.documentTarget ? <DropdownMenuItem onClick={() => onAction('page')}>Link to Page</DropdownMenuItem> : null}
            </DropdownMenuContent>
          </DropdownMenu>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button type="button" variant="ghost" size="icon-sm" aria-label="Remove link" onClick={() => onAction('remove')}><HugeiconsIcon icon={Unlink02Icon} strokeWidth={2} className="size-4" /></Button>
              }
            />
            <TooltipContent>Remove link</TooltipContent>
          </Tooltip>
        </>
      ) : null}
      {isEditOpen ? (
        <form
          ref={editRef}
          className="mybook-inline-link-edit-popover"
          data-compact={toolbar.startInEdit ? 'true' : undefined}
          style={toolbar.startInEdit ? { top: 0 } : { top: (toolbar.anchor?.getBoundingClientRect().bottom ?? toolbar.anchorBottom ?? toolbar.position.top + 42) - toolbar.position.top + 8 }}
          onSubmit={submitEdit}
        >
          <label>{compact ? null : 'Page or URL'}<Input placeholder={compact ? 'Paste or type a link' : undefined} aria-label="Page or URL" value={href} aria-invalid={hrefError} onChange={(event) => { setHref(event.target.value); setHrefError(false) }} onKeyDown={(event) => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); cancelEdit() } }} autoFocus /></label>
          {hrefError ? <p role="alert" className="text-xs text-destructive">Enter a valid http, https, mailto or tel link.</p> : null}
          {compact ? null : <label>Link Name<Input value={text} onChange={(event) => setText(event.target.value)} /></label>}
          <div className="mybook-inline-link-edit-actions">
            {toolbar.href ? <Button type="button" variant="destructive" size="sm" className="mybook-inline-link-remove" onClick={() => { onAction('remove'); setIsEditOpen(false) }}>Remove link</Button> : null}
            {compact ? null : <Button type="button" variant="outline" size="sm" onClick={cancelEdit}>Cancel</Button>}
            <Button type="submit" variant="default" size="sm" className="mybook-inline-link-apply">Apply</Button>
          </div>
        </form>
      ) : null}
    </div>
  )
}

export function TiptapDocumentEditor({ fileId }: { fileId: string }) {
  const navigate = useNavigate()
  const isMobile = useIsMobile()
  const isMobileRef = useRef(isMobile)
  isMobileRef.current = isMobile
  const isHoverBlockControlsAvailable = useHoverBlockControlsAvailable()
  const isMacPlatform = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/u.test(navigator.platform)
  const duplicateShortcut = isMacPlatform ? '⌘⇧D' : 'Ctrl+Shift+D'
  const moveShortcut = isMacPlatform ? '⌘⇧M' : 'Ctrl+Shift+M'
  const undoShortcut = isMacPlatform ? '⌘Z' : 'Ctrl+Z'
  const redoShortcut = isMacPlatform ? '⌘⇧Z' : 'Ctrl+Shift+Z'
  const findShortcut = isMacPlatform ? '⌘F' : 'Ctrl+F'
  const printShortcut = isMacPlatform ? '⌘P' : 'Ctrl+P'
  const { files, folders } = useLibraryData()
  const accountEmail = useAuthStore((state) => state.email)
  const collaboration = useYjsDocumentSync(fileId, accountEmail)
  const file = useLiveQuery(async () => (await fileRepository.get(fileId)).data, [fileId])
  const { content, hasUnsavedChanges, hydratedFileId, isHydrated, replaceContent, save, setContent, status, waitForPendingSave } = useAutosave(file)
  const saveRef = useRef(save)
  saveRef.current = save
  const [title, setTitle] = useState('')
  const [titleFileId, setTitleFileId] = useState<string | null>(null)
  const [loadedId, setLoadedId] = useState<string | null>(null)
  const loadedIdRef = useRef<string | null>(null)
  const [docxBlob, setDocxBlob] = useState<Blob | null>(null)
  const [docxMessage, setDocxMessage] = useState('')
  const [copiedMarkdown, setCopiedMarkdown] = useState(false)
  const [slashMenu, setSlashMenu] = useState<SlashMenuState | null>(null)
  const [mentionMenu, setMentionMenu] = useState<SlashMenuState | null>(null)
  const [mentionSelectedIndex, setMentionSelectedIndex] = useState(0)
  const [slashSelectedIndex, setSlashSelectedIndex] = useState(0)
  const [isFullWidth, setIsFullWidth] = useState(() => window.localStorage.getItem(documentViewModeStorageKey) === 'full')
  const [zoom, setZoom] = useState(100)
  const zoomContentRef = useRef<HTMLDivElement>(null)
  const [zoomContentHeight, setZoomContentHeight] = useState(0)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isFindReplaceOpen, setIsFindReplaceOpen] = useState(false)
  const [findFocusTrigger, setFindFocusTrigger] = useState(0)
  const [resolvedConflictVersionId, setResolvedConflictVersionId] = useState<string | null>(null)
  const [isMoveToOpen, setIsMoveToOpen] = useState(false)
  const moreTriggerRef = useRef<HTMLButtonElement>(null)
  const mobileSelectionAiRef = useRef<MobileSelectionAiBarHandle | null>(null)
  const duplicateDocumentRef = useRef<() => Promise<void>>(async () => undefined)
  const handlePrintRef = useRef<() => void>(() => undefined)
  const [documentLinkPicker, setDocumentLinkPicker] = useState<DocumentLinkPickerState | null>(null)
  const [documentLinkSelectedIndex, setDocumentLinkSelectedIndex] = useState<number>(0)
  const [imagePicker, setImagePicker] = useState<ImagePickerState | null>(null)
  const [videoPicker, setVideoPicker] = useState<VideoPickerState | null>(null)
  const [audioPicker, setAudioPicker] = useState<AudioPickerState | null>(null)
  const [filePicker, setFilePicker] = useState<FilePickerState | null>(null)
  const [pasteAsMenu, setPasteAsMenu] = useState<PasteAsMenuState | null>(null)
  const [inlineLinkToolbar, setInlineLinkToolbar] = useState<InlineLinkToolbarState | null>(null)
  const importInputRef = useRef<HTMLInputElement>(null)
  const handledPendingImportRef = useRef<string | null>(null)
  const isImportingRef = useRef(false)
  const lastImportedContentRef = useRef<string | null>(null)
  const importDocumentFileRef = useRef<((selectedFile: File) => Promise<void>) | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const pageTitleRef = useRef<HTMLTextAreaElement>(null)
  const cloudTimerRef = useRef<number | null>(null)
  const cloudFirstPendingTimeRef = useRef<number | null>(null)
  const cloudFlightRef = useRef(false)
  const lastBackedUpContentRef = useRef<string | null>(null)
  const lastBackedUpTitleRef = useRef<string | null>(null)
  const lastBackedUpFileIdRef = useRef<string | null>(null)
  const editorContentRef = useRef('')
  const titleRef = useRef('')
  const lastSavedTitleRef = useRef('')
  const loadedTitleFileIdRef = useRef<string | null>(null)
  const titleAutosaveTimerRef = useRef<number | null>(null)
  const saveTitleRef = useRef<() => Promise<void>>(async () => undefined)
  const slashMenuRef = useRef<SlashMenuState | null>(null)
  const mentionMenuRef = useRef<SlashMenuState | null>(null)
  const mentionSelectedIndexRef = useRef(0)
  const slashMenuDismissedRef = useRef(false)
  const slashSelectedIndexRef = useRef(0)
  const documentLinkPickerRef = useRef<DocumentLinkPickerState | null>(null)
  const documentLinkSelectedIndexRef = useRef(0)
  const imagePickerRef = useRef<ImagePickerState | null>(null)
  const videoPickerRef = useRef<VideoPickerState | null>(null)
  const audioPickerRef = useRef<AudioPickerState | null>(null)
  const filePickerRef = useRef<FilePickerState | null>(null)
  const pasteAsMenuRef = useRef<PasteAsMenuState | null>(null)
  const inlineLinkToolbarRef = useRef<InlineLinkToolbarState | null>(null)
  const filesRef = useRef(files)
  const editorRef = useRef<NonNullable<ReturnType<typeof useEditor>> | null>(null)
  const blankOverlayRef = useRef<HTMLDivElement | null>(null)
  const blankSelectionRangeRef = useRef<{ from: number; to: number } | null>(null)
  const findBarObserverRef = useRef<ResizeObserver | null>(null)
  // Keep the find bar flush with the real header height instead of a fixed offset.
  const findBarAnchorRef = useCallback((anchor: HTMLDivElement | null) => {
    findBarObserverRef.current?.disconnect()
    findBarObserverRef.current = null
    const header = anchor?.previousElementSibling
    if (!anchor || !(header instanceof HTMLElement)) return
    const sync = () => { anchor.style.top = `${header.getBoundingClientRect().height}px` }
    sync()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(sync)
    observer.observe(header)
    findBarObserverRef.current = observer
  }, [])
  useEffect(() => {
    const handleEditorMenuShortcuts = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'f') {
        event.preventDefault()
        event.stopPropagation()
        setIsFindReplaceOpen(true)
        setFindFocusTrigger((c) => c + 1)
        return
      }
      if (matchesPrintShortcut(event, isMacPlatform)) {
        event.preventDefault()
        event.stopPropagation()
        handlePrintRef.current()
        return
      }
      const target = event.target
      const isPageTitle = target === pageTitleRef.current
      if (target instanceof HTMLElement && !isPageTitle && (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || (target.isContentEditable && !target.closest('.tiptap')))) return
      if (matchesEditorMenuShortcut(event, 'd', isMacPlatform)) {
        event.preventDefault()
        event.stopPropagation()
        void duplicateDocumentRef.current()
      } else if (matchesEditorMenuShortcut(event, 'm', isMacPlatform)) {
        event.preventDefault()
        event.stopPropagation()
        setIsMoveToOpen(true)
      }
    }
    window.addEventListener('keydown', handleEditorMenuShortcuts, true)
    return () => window.removeEventListener('keydown', handleEditorMenuShortcuts, true)
  }, [isMacPlatform])

  useEffect(() => {
    if (!copiedMarkdown) return
    const timer = window.setTimeout(() => setCopiedMarkdown(false), 2000)
    return () => window.clearTimeout(timer)
  }, [copiedMarkdown])
  const lastActiveSelectionRef = useRef({ from: 1, to: 1 })
  const contentSyncTimerRef = useRef<number | null>(null)
  const lastTypingTimeRef = useRef<number>(0)
  const pendingRemotePatchRef = useRef<{
    content: string
    baseContent?: string
    timestamp: number
  } | null>(null)
  const pendingRetryTimerRef = useRef<number | null>(null)
  const lastProcessedRemoteContentRef = useRef<string | null>(null)
  const lastTabSyncFileUpdatedAtRef = useRef<string | null>(null)
  const inFlightMergeRef = useRef<Promise<boolean> | null>(null)
  const editorInstanceIdRef = useRef<string>(
    typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `editor-${Math.random()}`
  )
  const localSnapshotsRef = useRef<Set<string>>(new Set())

  const hasUnsavedTitleEdits = useCallback(() => {
    if (!file) return false
    const currentTitle = titleRef.current.trim()
    const currentSaved = file.name.trim()
    const inputSaved = titleInputValue(currentSaved).trim()
    if (!currentTitle) return false
    return currentTitle !== currentSaved && currentTitle !== inputSaved
  }, [file])

  const hasUnsavedTyping = useCallback(() => {
    const isActivelyWriting = Date.now() - lastTypingTimeRef.current < 1200
    return (
      isActivelyWriting ||
      contentSyncTimerRef.current !== null ||
      titleAutosaveTimerRef.current !== null ||
      hasUnsavedChanges() ||
      hasUnsavedTitleEdits() ||
      status === 'editing' ||
      status === 'saving-locally'
    )
  }, [hasUnsavedChanges, hasUnsavedTitleEdits, status])

  const retryPendingPatch = useCallback(async () => {
    if (pendingRetryTimerRef.current !== null) {
      window.clearTimeout(pendingRetryTimerRef.current)
      pendingRetryTimerRef.current = null
    }
    const pending = pendingRemotePatchRef.current
    if (!pending || !file?.id) return
    const currentEditor = editorRef.current
    if (!currentEditor || currentEditor.isDestroyed) return

    const base = pending.baseContent ?? lastProcessedRemoteContentRef.current ?? file.baseContent ?? lastBackedUpContentRef.current
    const merged = mergeDocuments(base, editorContentRef.current, pending.content)
    if (merged.success && !merged.hasConflict) {
      const patchRes = applyRemoteDocumentPatch(currentEditor, merged.content, { ignoreCaretCollision: true })
      if (patchRes.applied) {
        const targetSyncStatus = isLocalWorkspace() ? 'local' : 'pending'
        let flight: Promise<boolean> | null = null
        flight = (async () => {
          try {
            const updateRes = await fileRepository.update(
              file.id,
              {
                content: merged.content,
                baseContent: pending.content,
                syncStatus: targetSyncStatus,
              },
              { expectedUpdatedAt: file.updatedAt }
            )
            if (updateRes.success) {
              lastProcessedRemoteContentRef.current = pending.content
              pendingRemotePatchRef.current = null
              const currentLive = !currentEditor.isDestroyed
                ? JSON.stringify(currentEditor.getJSON())
                : merged.content
              if (currentLive === merged.content) {
                editorContentRef.current = merged.content
                replaceContent(merged.content, targetSyncStatus)
              } else {
                editorContentRef.current = currentLive
                replaceContent(merged.content, targetSyncStatus)
                setContent(currentLive)
              }
              broadcastDocUpdate(file.id, currentLive, titleRef.current, editorInstanceIdRef.current)
              return true
            } else if (updateRes.stale) {
              console.warn('[LiveSync] Concurrent write detected during pending patch merge persistence.')
              return false
            }
            return false
          } catch (err) {
            console.warn('[LiveSync] Error persisting pending patch merged document.', err)
            return false
          } finally {
            if (inFlightMergeRef.current === flight) {
              inFlightMergeRef.current = null
            }
          }
        })()
        inFlightMergeRef.current = flight
        const flightSuccess = await flight
        if (flightSuccess) return
      }
    }

    const isCurrentlyEditing = hasUnsavedTyping()

    if (isCurrentlyEditing) {
      // User is actively editing. Reschedule retry so the update is not permanently lost.
      if (pendingRetryTimerRef.current !== null) {
        window.clearTimeout(pendingRetryTimerRef.current)
      }
      pendingRetryTimerRef.current = window.setTimeout(() => {
        pendingRetryTimerRef.current = null
        void retryPendingPatch()
      }, 1000)
      return
    }

    try {
      await recordRemoteConflict(file.id, pending.content, new Date(pending.timestamp).toISOString())
      if (pendingRemotePatchRef.current?.timestamp === pending.timestamp) {
        pendingRemotePatchRef.current = null
      }
    } catch (err) {
      console.warn('[Sync] Failed to persist conflict record to database; retaining pending in-memory state.', err)
    }
  }, [file?.baseContent, file?.id, file?.updatedAt, hasUnsavedTyping, replaceContent, setContent])

  const queuePendingRemotePatch = useCallback((incomingContent: string, baseContent?: string) => {
    if (!file?.id) return
    const now = Date.now()
    const existing = pendingRemotePatchRef.current

    if (existing) {
      // Incoming content is a newer snapshot from the same remote stream.
      // Retain the original common ancestor base, and supersede the pending target with the newest verified remote version.
      const originalBase = existing.baseContent ?? baseContent ?? file.baseContent ?? lastBackedUpContentRef.current
      pendingRemotePatchRef.current = {
        content: incomingContent,
        baseContent: originalBase ?? undefined,
        timestamp: now,
      }
    } else {
      pendingRemotePatchRef.current = {
        content: incomingContent,
        baseContent,
        timestamp: now,
      }
    }

    if (pendingRetryTimerRef.current !== null) {
      window.clearTimeout(pendingRetryTimerRef.current)
    }
    pendingRetryTimerRef.current = window.setTimeout(() => {
      pendingRetryTimerRef.current = null
      void retryPendingPatch()
    }, 1500)
  }, [file?.baseContent, file?.id, retryPendingPatch])

  useEffect(() => {
    return () => {
      if (pendingRetryTimerRef.current !== null) {
        window.clearTimeout(pendingRetryTimerRef.current)
        pendingRetryTimerRef.current = null
      }
      if (pendingRemotePatchRef.current) {
        pendingRemotePatchRef.current = null
      }
    }
  }, [fileId])

  const flushContentSync = useCallback((currentEditor?: NonNullable<ReturnType<typeof useEditor>> | null) => {
    if (contentSyncTimerRef.current !== null) {
      window.clearTimeout(contentSyncTimerRef.current)
      contentSyncTimerRef.current = null
    }
    const target = currentEditor ?? editorRef.current
    if (!target || target.isDestroyed) return
    const next = JSON.stringify(target.getJSON())
    if (editorContentRef.current !== next) {
      editorContentRef.current = next
      localSnapshotsRef.current.add(next)
      if (localSnapshotsRef.current.size > 30) {
        const oldest = localSnapshotsRef.current.values().next().value
        if (oldest) localSnapshotsRef.current.delete(oldest)
      }
      setContent(next)
      if (file?.id) {
        broadcastDocUpdate(file.id, next, titleRef.current, editorInstanceIdRef.current)
      }
      retryPendingPatch()
    } else if (pendingRemotePatchRef.current) {
      retryPendingPatch()
    }
  }, [file?.id, retryPendingPatch, setContent])

  const flushContentSyncRef = useRef(flushContentSync)
  flushContentSyncRef.current = flushContentSync

  useEffect(() => {
    return () => {
      // Hand pending edits to autosave and persist them before the editor unmounts.
      if (contentSyncTimerRef.current !== null && loadedIdRef.current) {
        window.clearTimeout(contentSyncTimerRef.current)
        contentSyncTimerRef.current = null
        flushContentSyncRef.current()
        void saveRef.current()
      }
    }
  }, [])

  useEffect(() => {
    const handleFlush = () => {
      flushContentSync()
      if (pendingRemotePatchRef.current) {
        retryPendingPatch()
      }
      if (hasUnsavedTitleEdits()) {
        void saveTitleRef.current()
      }
    }
    window.addEventListener('pagehide', handleFlush)
    document.addEventListener('visibilitychange', handleFlush)
    window.addEventListener('offline', handleFlush)
    window.addEventListener('online', handleFlush)
    return () => {
      if (titleAutosaveTimerRef.current !== null) {
        window.clearTimeout(titleAutosaveTimerRef.current)
        titleAutosaveTimerRef.current = null
      }
      window.removeEventListener('pagehide', handleFlush)
      document.removeEventListener('visibilitychange', handleFlush)
      window.removeEventListener('offline', handleFlush)
      window.removeEventListener('online', handleFlush)
    }
  }, [flushContentSync, hasUnsavedTitleEdits, retryPendingPatch])

  useEffect(() => {
    if (!file?.id) return
    const unregisterProbe = registerUnsavedEditsProbe(file.id, () =>
      hasUnsavedTyping() ||
      file?.syncStatus === 'pending' ||
      file?.syncStatus === 'backing-up'
    )
    const unregisterFlush = registerUnsavedEditsFlush(file.id, async () => {
      flushContentSync()
      if (hasUnsavedTitleEdits()) {
        await saveTitleRef.current()
      }
      await save()
    })
    return () => {
      unregisterProbe()
      unregisterFlush()
    }
  }, [file?.id, file?.syncStatus, flushContentSync, hasUnsavedTitleEdits, hasUnsavedTyping, save])

  const restoreLastActiveSelection = useCallback(() => {
    const currentEditor = editorRef.current
    if (!currentEditor) return
    const { doc } = currentEditor.state
    const maxPosition = Math.max(1, doc.content.size - 1)
    const from = Math.min(Math.max(1, lastActiveSelectionRef.current.from), maxPosition)
    const to = Math.min(Math.max(from, lastActiveSelectionRef.current.to), maxPosition)
    currentEditor.view.dispatch(currentEditor.state.tr.setSelection(TextSelection.create(doc, from, to)))
    currentEditor.view.focus()
  }, [])
  const updateTitle = useCallback((nextTitle: string) => {
    titleRef.current = nextTitle
    setTitle(nextTitle)
  }, [])

  useEffect(() => {
    if (!file?.id) return
    return subscribeToTabDocUpdates((msg) => {
      if (msg.fileId !== file.id) return
      if (msg.senderId === editorInstanceIdRef.current) return
      const currentEditor = editorRef.current
      const liveContent = currentEditor && !currentEditor.isDestroyed
        ? JSON.stringify(currentEditor.getJSON())
        : editorContentRef.current
      if (msg.content === liveContent || msg.content === editorContentRef.current || msg.content === lastProcessedRemoteContentRef.current) return
      lastTabSyncFileUpdatedAtRef.current = file.updatedAt ?? null

      if (pendingRemotePatchRef.current) {
        if (!hasUnsavedTyping()) {
          const base = pendingRemotePatchRef.current.baseContent ?? lastProcessedRemoteContentRef.current ?? file.baseContent ?? lastBackedUpContentRef.current
          const merged = mergeDocuments(base, liveContent, msg.content)
          if (merged.success && !merged.hasConflict && currentEditor && !currentEditor.isDestroyed) {
            const patchRes = applyRemoteDocumentPatch(currentEditor, merged.content, { ignoreCaretCollision: true })
            if (patchRes.applied) {
              lastProcessedRemoteContentRef.current = msg.content
              localSnapshotsRef.current.add(msg.content)
              pendingRemotePatchRef.current = null
              editorContentRef.current = merged.content
              replaceContent(merged.content, 'saved-locally')
              return
            }
          }
        }
        queuePendingRemotePatch(msg.content, file.baseContent ?? lastBackedUpContentRef.current ?? undefined)
        return
      }

      const hasLocalChanges =
        hasUnsavedChanges() ||
        contentSyncTimerRef.current !== null ||
        status === 'editing' ||
        status === 'saving-locally'

      if (hasLocalChanges) {
        // A tab's next snapshot is based on the last snapshot we accepted from
        // that tab, not the much older cloud base. Otherwise ordinary typing in
        // one pane looks like overlapping edits in another pane.
        const base = lastProcessedRemoteContentRef.current ?? file.baseContent ?? lastBackedUpContentRef.current
        const merged = mergeDocuments(base, liveContent, msg.content)
        if (merged.success && !merged.hasConflict && merged.content !== liveContent) {
          const currentEditor = editorRef.current
          if (currentEditor && !currentEditor.isDestroyed) {
            const patchRes = applyRemoteDocumentPatch(currentEditor, merged.content, { ignoreCaretCollision: !hasUnsavedTyping() })
            if (patchRes.applied) {
              lastProcessedRemoteContentRef.current = msg.content
              localSnapshotsRef.current.add(msg.content)
              pendingRemotePatchRef.current = null
              editorContentRef.current = merged.content
              // A merged tab update includes local typing that may not have
              // reached autosave yet. Keep it dirty so autosave persists the
              // combined document instead of treating an in-memory patch as saved.
              setContent(merged.content)
            } else if (patchRes.error?.includes('conflicts with active selection/typing') || patchRes.error?.includes('containing the cursor')) {
              queuePendingRemotePatch(msg.content, base ?? undefined)
            } else {
              if (hasUnsavedTyping()) {
                queuePendingRemotePatch(msg.content, base ?? undefined)
              } else {
                console.warn('[TabSync] Clean 3-way merge could not be safely patched into active editor; recording recoverable conflict.', patchRes.error)
                lastProcessedRemoteContentRef.current = msg.content
                void recordRemoteConflict(file.id, msg.content, new Date().toISOString())
              }
            }
          }
        } else if (merged.success && !merged.hasConflict) {
          lastProcessedRemoteContentRef.current = msg.content
          localSnapshotsRef.current.add(msg.content)
        } else if (merged.hasConflict) {
          // Tab snapshots can race the local autosave debounce. Give the
          // latest snapshot time to settle and retry against the live editor
          // before surfacing a conflict; normal typing must not flash a banner.
          queuePendingRemotePatch(msg.content, base ?? undefined)
        }
      } else {
        if (msg.content !== editorContentRef.current) {
          const currentEditor = editorRef.current
          if (currentEditor && !currentEditor.isDestroyed) {
            const patchRes = applyRemoteDocumentPatch(currentEditor, msg.content, { ignoreCaretCollision: !hasUnsavedTyping() })
            if (patchRes.applied) {
              lastProcessedRemoteContentRef.current = msg.content
              localSnapshotsRef.current.add(msg.content)
              pendingRemotePatchRef.current = null
              editorContentRef.current = msg.content
              replaceContent(msg.content, 'saved-locally')
            } else if (patchRes.error?.includes('conflicts with active selection/typing') || patchRes.error?.includes('containing the cursor')) {
              queuePendingRemotePatch(msg.content, undefined)
            } else {
              if (hasUnsavedTyping()) {
                queuePendingRemotePatch(msg.content, undefined)
              } else {
                console.warn('[TabSync] Remote patch could not be safely applied; recording recoverable conflict.', patchRes.error)
                lastProcessedRemoteContentRef.current = msg.content
                void recordRemoteConflict(file.id, msg.content, new Date().toISOString())
              }
            }
          }
        }
      }
      if (msg.title && msg.title !== titleRef.current && !hasUnsavedTitleEdits() && titleAutosaveTimerRef.current === null) {
        updateTitle(msg.title)
      }
    })
  }, [file?.id, file?.updatedAt, file?.baseContent, hasUnsavedChanges, hasUnsavedTitleEdits, hasUnsavedTyping, queuePendingRemotePatch, replaceContent, setContent, status, updateTitle])

  const duplicateTitleFile = useMemo(() => {
    if (!file || titleFileId !== file.id) return null
    const cleanedCurrent = cleanName(title)
    if (!cleanedCurrent) return null
    const normalizedCurrent = appFileName(cleanedCurrent, file.type).toLocaleLowerCase()
    return files.find((candidate) => {
      if (candidate.id === file.id || candidate.isDeleted) return false
      if (candidate.folderId !== file.folderId) return false
      return appFileName(candidate.name, candidate.type).toLocaleLowerCase() === normalizedCurrent
    }) ?? null
  }, [file, files, title, titleFileId])

  const duplicateTitleWarning = duplicateTitleFile
    ? `A document named "${appFileName(duplicateTitleFile.name, duplicateTitleFile.type)}" already exists in this folder.`
    : null
  const closeImagePicker = useCallback(() => {
    const wasOpen = Boolean(imagePickerRef.current)
    imagePickerRef.current = null
    setImagePicker(null)
    const currentEditor = editorRef.current
    if (wasOpen && currentEditor && !currentEditor.isDestroyed) {
      currentEditor.view.dispatch(currentEditor.state.tr.setMeta(emptyBlockPlaceholderKey, { pickerActive: false, pickerType: null, pickerPos: null }))
    }
  }, [])
  const closeVideoPicker = useCallback(() => {
    const wasOpen = Boolean(videoPickerRef.current)
    videoPickerRef.current = null
    setVideoPicker(null)
    const currentEditor = editorRef.current
    if (wasOpen && currentEditor && !currentEditor.isDestroyed) {
      currentEditor.view.dispatch(currentEditor.state.tr.setMeta(emptyBlockPlaceholderKey, { pickerActive: false, pickerType: null, pickerPos: null }))
    }
  }, [])
  const closeAudioPicker = useCallback(() => {
    const wasOpen = Boolean(audioPickerRef.current)
    audioPickerRef.current = null
    setAudioPicker(null)
    const currentEditor = editorRef.current
    if (wasOpen && currentEditor && !currentEditor.isDestroyed) {
      currentEditor.view.dispatch(currentEditor.state.tr.setMeta(emptyBlockPlaceholderKey, { pickerActive: false, pickerType: null, pickerPos: null }))
    }
  }, [])
  const closeFilePicker = useCallback(() => {
    const wasOpen = Boolean(filePickerRef.current)
    filePickerRef.current = null
    setFilePicker(null)
    const currentEditor = editorRef.current
    if (wasOpen && currentEditor && !currentEditor.isDestroyed) {
      currentEditor.view.dispatch(currentEditor.state.tr.setMeta(emptyBlockPlaceholderKey, { pickerActive: false, pickerType: null, pickerPos: null }))
    }
  }, [])
  const updateSlashMenu = useCallback((currentEditor: NonNullable<ReturnType<typeof useEditor>>) => {
    if (isMobileRef.current) {
      slashMenuRef.current = null
      setSlashMenu(null)
      return
    }
    if (slashMenuDismissedRef.current) {
      slashMenuRef.current = null
      setSlashMenu(null)
      return
    }
    if (documentLinkPickerRef.current || imagePickerRef.current || videoPickerRef.current || audioPickerRef.current || filePickerRef.current) {
      slashMenuRef.current = null
      setSlashMenu(null)
      return
    }
    // A restored document that contains "/" must not reopen the menu until the user is typing in it.
    const next = currentEditor.isFocused ? getSlashMenuState(currentEditor) : null
    slashMenuRef.current = next
    setSlashMenu(next)
    if (!next) {
      slashSelectedIndexRef.current = 0
      setSlashSelectedIndex(0)
      return
    }
    const commandCount = filterSlashCommands(next.query).length
    const nextIndex = Math.min(slashSelectedIndexRef.current, Math.max(0, commandCount - 1))
    slashSelectedIndexRef.current = nextIndex
    setSlashSelectedIndex(nextIndex)
  }, [])
  const updateMentionMenu = useCallback((currentEditor: NonNullable<ReturnType<typeof useEditor>>) => {
    const next = getMentionMenuState(currentEditor)
    const previous = mentionMenuRef.current
    if (next && (!previous || next.query !== previous.query)) {
      mentionSelectedIndexRef.current = 0
      setMentionSelectedIndex(0)
    }
    mentionMenuRef.current = next
    setMentionMenu(next)
  }, [])
  const closePasteAsMenu = useCallback(() => {
    pasteAsMenuRef.current = null
    setPasteAsMenu(null)
  }, [])
  const updatePasteAsMenu = useCallback((currentEditor: NonNullable<ReturnType<typeof useEditor>>) => {
    const menu = pasteAsMenuRef.current
    if (!menu) return
    const { selection, doc } = currentEditor.state
    if (doc.content.size < menu.range.from) {
      closePasteAsMenu()
      return
    }
    const $start = doc.resolve(Math.min(menu.range.from, doc.content.size))
    const currentText = $start.parent.isTextblock
      ? $start.parent.textBetween(0, $start.parent.content.size, '\n', '\0')
      : ''
    if (!currentText || (currentText !== menu.urlInfo.url && currentText !== menu.urlInfo.url.replace(/\/$/, ''))) {
      closePasteAsMenu()
      return
    }
    const $cursor = doc.resolve(selection.from)
    if (!$cursor.parent.isTextblock || $start.start() !== $cursor.start()) {
      closePasteAsMenu()
    }
  }, [closePasteAsMenu])
  const closeInlineLinkToolbar = useCallback(() => {
    inlineLinkToolbarRef.current = null
    setInlineLinkToolbar(null)
  }, [])
  const closeDocumentLinkPicker = useCallback(() => {
    const wasOpen = Boolean(documentLinkPickerRef.current)
    documentLinkPickerRef.current = null
    setDocumentLinkPicker(null)
    documentLinkSelectedIndexRef.current = 0
    setDocumentLinkSelectedIndex(0)
    const currentEditor = editorRef.current
    if (wasOpen && currentEditor && !currentEditor.isDestroyed) {
      currentEditor.view.dispatch(currentEditor.state.tr.setMeta(emptyBlockPlaceholderKey, { pickerActive: false, pickerType: null, pickerPos: null }))
    }
  }, [])
  const updateDocumentLinkPicker = useCallback((currentEditor: NonNullable<ReturnType<typeof useEditor>>) => {
    const picker = documentLinkPickerRef.current
    if (!picker) return
    const { selection, doc } = currentEditor.state
    if (!selection.empty || picker.range.from < 0 || picker.range.from > doc.content.size || selection.from < picker.range.from || selection.from > doc.content.size) {
      closeDocumentLinkPicker()
      return
    }
    const $start = doc.resolve(picker.range.from)
    const $cursor = doc.resolve(selection.from)
    if (!$cursor.parent.isTextblock || $start.start() !== $cursor.start()) {
      closeDocumentLinkPicker()
      return
    }
    const query = doc.textBetween(picker.range.from, selection.from, '\n', '\0')
    let coords: { left: number; top: number; right: number; bottom: number } | null = null
    try {
      coords = currentEditor.view.coordsAtPos(selection.from)
    } catch {
      closeDocumentLinkPicker()
      return
    }
    const rect = new DOMRect(coords.left, coords.top, Math.max(1, coords.right - coords.left), Math.max(1, coords.bottom - coords.top))
    const next: DocumentLinkPickerState = {
      query,
      range: { from: picker.range.from, to: selection.from },
      rect,
      position: { left: coords.left, top: coords.bottom + 8 },
    }
    documentLinkPickerRef.current = next
    setDocumentLinkPicker(next)
    const resultCount = documentLinkTargets(filesRef.current, fileId, query).length
    const nextIndex = Math.min(documentLinkSelectedIndexRef.current, Math.max(0, resultCount - 1))
    documentLinkSelectedIndexRef.current = nextIndex
    setDocumentLinkSelectedIndex(nextIndex)
  }, [closeDocumentLinkPicker, fileId])
  const showInlineLinkToolbar = useCallback((anchor: HTMLAnchorElement) => {
    const currentEditor = editorRef.current
    const href = anchor.getAttribute('href') ?? ''
    if (!currentEditor || !href) return
    const domPosition = currentEditor.view.posAtDOM(anchor.firstChild ?? anchor, 0)
    const range = linkRangeAtPosition(currentEditor.view, domPosition, href)
    if (!range) return
    const rect = anchor.getBoundingClientRect()
    const info = analyzePastedUrl(href)
    const documentTarget = info?.documentId
      ? filesRef.current.find((candidate) => candidate.id === info.documentId && !candidate.isDeleted)
      : undefined
    const nextToolbar = {
      href,
      text: range.text,
      anchor,
      range: { from: range.from, to: range.to },
      position: { left: rect.left, top: rect.top - 42 >= 8 ? rect.top - 42 : rect.bottom + 8 },
      canEmbed: Boolean(info?.embedUrl),
      documentTarget: documentTarget ? { id: documentTarget.id, name: documentTarget.name } : undefined,
    }
    inlineLinkToolbarRef.current = nextToolbar
    setInlineLinkToolbar(nextToolbar)
  }, [])
  const scrollCaretRafRef = useRef<number | null>(null)
  const keepCaretVisibleAboveToolbar = useCallback((currentEditor: NonNullable<ReturnType<typeof useEditor>>) => {
    if (scrollCaretRafRef.current !== null) {
      window.cancelAnimationFrame(scrollCaretRafRef.current)
      scrollCaretRafRef.current = null
    }

    // Do not scroll during text selection ranges or IME composition to prevent
    // Android native selection handles, magnifier, and keyboard from flickering/flashing.
    if (!currentEditor.state.selection.empty || currentEditor.view.composing) {
      return
    }

    scrollCaretRafRef.current = window.requestAnimationFrame(() => {
      scrollCaretRafRef.current = null
      if (currentEditor.isDestroyed || !currentEditor.isFocused || !currentEditor.state.selection.empty || currentEditor.view.composing) {
        return
      }

      const toolbarElement = document.querySelector<HTMLElement>('.mybook-mobile-document-toolbar')
      const overlap = computeCaretScrollAdjustment({
        editor: currentEditor,
        toolbarElement,
      })

      if (overlap > 0) {
        const scrollContainer = document.querySelector('main')
        if (scrollContainer) {
          scrollContainer.scrollTop += overlap
        }
      }
    })
  }, [])

  useEffect(() => {
    return () => {
      if (scrollCaretRafRef.current !== null) {
        window.cancelAnimationFrame(scrollCaretRafRef.current)
      }
    }
  }, [])
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        codeBlock: false,
        underline: false,
        undoRedo: collaboration.enabled ? false : undefined,
        link: {
          openOnClick: true,
          autolink: true,
          HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer' },
        },
        heading: { levels: [1, 2, 3, 4] },
      }),
      MarkdownLinkShortcut,
      CodeBlock,
      TaskList,
      TaskItem.configure({ nested: true }),
      TableKit.configure({ table: false, tableCell: false, tableHeader: false }),
      FixedTable.configure({ resizable: true, cellMinWidth: 96, handleWidth: 6 }),
      StyledTableCell,
      StyledTableHeader,
      TableInteraction,
      Underline,
      InlineTextColor,
      InlineHighlight,
      Callout,
      Columns,
      Column,
      BookmarkBlock,
      EmbedBlock,
      FileAttachment,
      ImageBlock,
      VideoBlock,
      AudioBlock,
      ToggleBlock,
      DatabaseBlock,
      DateTimeBlock,
      FreshBlockToolbarGuard,
      TableOfContents,
      DocumentLink,
      EmptyBlockPlaceholder,
      ListMarkerDepth,
      BlankBlockSelection,
      EditorKeyboardShortcuts,
      BlockMarkdownShortcuts,
      BlockAutoCapitalize,
      SearchHighlight,
      InlineAiSuggestion,
      ...(collaboration.extension ? [collaboration.extension] : []),
    ],
    content: collaboration.enabled ? undefined : emptyDocument,
    editorProps: {
      attributes: {
        class: 'tiptap min-h-[65vh] outline-none',
        'aria-label': 'Document content',
        autocorrect: 'off',
        autocapitalize: 'sentences',
        spellcheck: 'true',
      },
      transformPastedHTML: cleanPastedHtml,
      transformPastedText: cleanPastedText,
      handlePaste: (view, event) => {
        const target = event.target
        if (
          target instanceof HTMLInputElement ||
          target instanceof HTMLTextAreaElement ||
          (target instanceof HTMLElement && target.isContentEditable === false)
        ) {
          return true
        }

        const clipboardImage = event.clipboardData?.files?.[0]
        if (clipboardImage && clipboardImage.type.startsWith('image/')) {
          event.preventDefault()
          void (async () => {
            try {
              const src = await compressImageFile(clipboardImage)
              const alt = clipboardImage.name ? clipboardImage.name.replace(/\.[^.]+$/u, '') : 'Image'
              editorRef.current?.chain().focus().insertContent([imageBlockNode(src, alt), { type: 'paragraph' }]).run()
            } catch (err) {
              devLog('error', 'Could not paste image.', err)
            }
          })()
          closePasteAsMenu()
          closeInlineLinkToolbar()
          return true
        }

        const html = event.clipboardData?.getData('text/html') ?? ''
        const text = event.clipboardData?.getData('text/plain') ?? ''

        const copiedEmbed = pastedEmbed(html)
        if (copiedEmbed) {
          event.preventDefault()
          editorRef.current?.commands.insertContent(copiedEmbed)
          closePasteAsMenu()
          closeInlineLinkToolbar()
          return true
        }
        const copiedBookmark = pastedBookmark(html)
        if (copiedBookmark) {
          event.preventDefault()
          editorRef.current?.commands.insertContent(copiedBookmark)
          closePasteAsMenu()
          closeInlineLinkToolbar()
          return true
        }
        const copiedDocumentLink = pastedDocumentLink(html)
        if (copiedDocumentLink) {
          event.preventDefault()
          editorRef.current?.commands.insertContent([copiedDocumentLink, { type: 'paragraph' }])
          closePasteAsMenu()
          closeInlineLinkToolbar()
          return true
        }
        const rawUrl = text.trim()
        const urlInfo = analyzePastedUrl(rawUrl)
        if (urlInfo && !view.state.selection.empty && /^https?:\/\//i.test(rawUrl)) {
          event.preventDefault()
          editorRef.current?.chain().focus().setLink({ href: urlInfo.url }).run()
          closePasteAsMenu()
          closeInlineLinkToolbar()
          return true
        }

        // Detect Markdown text when pasted without semantic HTML or from raw sources
        const hasRichHtml = Boolean(html && /<(?:h[1-6]|table|ul|ol|blockquote|img|a\s+href)/i.test(html))
        if (!hasRichHtml && text && isMarkdownText(text)) {
          event.preventDefault()
          const parsedDoc = myBookMarkdownToDocument(text)
          if (parsedDoc.content && parsedDoc.content.length > 0) {
            editorRef.current?.commands.insertContent(parsedDoc.content)
            closePasteAsMenu()
            closeInlineLinkToolbar()
            return true
          }
        }

        const emptyRange = urlInfo ? emptyParagraphRangeForPaste(view) : null
        if (!urlInfo || !emptyRange) {
          closePasteAsMenu()
          return false
        }

        window.requestAnimationFrame(() => {
          const currentEditor = editorRef.current
          if (!currentEditor) return
          const pastedNode = currentEditor.state.doc.nodeAt(emptyRange.from)
          if (!pastedNode) return
          const nextRange = { from: emptyRange.from, to: emptyRange.from + pastedNode.nodeSize }
          const coords = currentEditor.view.coordsAtPos(Math.min(nextRange.to - 1, currentEditor.state.doc.content.size))
          const documentTarget = urlInfo.documentId
            ? filesRef.current.find((candidate) => candidate.id === urlInfo.documentId && candidate.type === 'document' && !candidate.isDeleted)
            : undefined
          const nextPasteMenu = {
            urlInfo,
            range: nextRange,
            position: computePickerPosition(coords, 210, 216),
            documentTarget: documentTarget ? { id: documentTarget.id, name: documentTarget.name } : undefined,
          }
          pasteAsMenuRef.current = nextPasteMenu
          setPasteAsMenu(nextPasteMenu)
        })
        return false
      },
      handleTextInput: (view, from, to, text) => {
        slashMenuDismissedRef.current = false
        if (text === '[' && from === to) {
          const $from = view.state.doc.resolve(from)
          const textBeforeCursor = $from.parent.textBetween(0, $from.parentOffset, '\n', '\0')
          if (textBeforeCursor.endsWith('[')) {
            const shortcutFrom = Math.max($from.start(), from - 1)
            const transaction = view.state.tr.delete(shortcutFrom, from)
            transaction.setSelection(TextSelection.create(transaction.doc, shortcutFrom))
            view.dispatch(transaction)
            const coords = view.coordsAtPos(shortcutFrom)
            const rect = new DOMRect(coords.left, coords.top, Math.max(1, coords.right - coords.left), Math.max(1, coords.bottom - coords.top))
            const nextPicker: DocumentLinkPickerState = {
              query: '',
              range: { from: shortcutFrom, to: shortcutFrom },
              rect,
              position: { left: coords.left, top: coords.bottom + 8 },
            }
            documentLinkPickerRef.current = nextPicker
            setDocumentLinkPicker(nextPicker)
            documentLinkSelectedIndexRef.current = 0
            setDocumentLinkSelectedIndex(0)
            slashMenuRef.current = null
            setSlashMenu(null)
            return true
          }
        }
        blankOverlayRef.current?.remove()
        blankOverlayRef.current = null
        blankSelectionRangeRef.current = null
        closePasteAsMenu()
        return false
      },
      handleDOMEvents: {
        copy: (_view, event) => {
          const currentEditor = editorRef.current
          if (!currentEditor || currentEditor.state.selection.empty || !event.clipboardData) return false
          const { state } = currentEditor
          const { selection } = state

          const tableText = getTableSelectionPlainText(selection, state.doc)
          if (tableText !== null) {
            const slice = selection.content()
            const fragment = isSingleTableCellSelection(selection)
              ? unwrapTableCellFragment(slice)
              : slice.content
            const div = document.createElement('div')
            const dom = DOMSerializer.fromSchema(state.schema).serializeFragment(fragment)
            div.appendChild(dom)
            event.clipboardData.setData('text/html', div.innerHTML)
            event.clipboardData.setData('text/plain', tableText)
            event.preventDefault()
            return true
          }

          const slice = selection.content()
          const jsonSlice = slice.content.toJSON() as ProseMirrorNode['content'] extends infer T ? T extends { toJSON(): infer R } ? R : unknown : unknown
          const markdown = contentToMarkdown(jsonSlice as never)
          if (!markdown) return false

          const div = document.createElement('div')
          const dom = DOMSerializer.fromSchema(state.schema).serializeFragment(slice.content)
          div.appendChild(dom)
          event.clipboardData.setData('text/html', div.innerHTML)
          event.clipboardData.setData('text/plain', markdown)
          event.preventDefault()
          return true
        },
        cut: (_view, event) => {
          const currentEditor = editorRef.current
          if (!currentEditor || currentEditor.state.selection.empty || !event.clipboardData) return false
          const { state } = currentEditor
          const { selection } = state

          const tableText = getTableSelectionPlainText(selection, state.doc)
          if (tableText !== null) {
            const slice = selection.content()
            const fragment = isSingleTableCellSelection(selection)
              ? unwrapTableCellFragment(slice)
              : slice.content
            const div = document.createElement('div')
            const dom = DOMSerializer.fromSchema(state.schema).serializeFragment(fragment)
            div.appendChild(dom)
            event.clipboardData.setData('text/html', div.innerHTML)
            event.clipboardData.setData('text/plain', tableText)
            if (selection instanceof CellSelection) {
              deleteCellSelection(state, (tr) => currentEditor.view.dispatch(tr.scrollIntoView()))
            } else {
              currentEditor.commands.deleteSelection()
            }
            event.preventDefault()
            return true
          }

          const slice = selection.content()
          const jsonSlice = slice.content.toJSON() as ProseMirrorNode['content'] extends infer T ? T extends { toJSON(): infer R } ? R : unknown : unknown
          const markdown = contentToMarkdown(jsonSlice as never)
          if (!markdown) return false

          const div = document.createElement('div')
          const dom = DOMSerializer.fromSchema(state.schema).serializeFragment(slice.content)
          div.appendChild(dom)
          event.clipboardData.setData('text/html', div.innerHTML)
          event.clipboardData.setData('text/plain', markdown)
          currentEditor.commands.deleteSelection()
          event.preventDefault()
          return true
        },
        mouseover: (_view, event) => {
          const target = event.target
          const anchor = target instanceof Element ? target.closest('a[href]') : null
          if (anchor instanceof HTMLAnchorElement && editorRef.current?.view.dom.contains(anchor)) showInlineLinkToolbar(anchor)
          return false
        },
        focusin: (_view, event) => {
          const target = event.target
          const anchor = target instanceof Element ? target.closest('a[href]') : null
          if (anchor instanceof HTMLAnchorElement && editorRef.current?.view.dom.contains(anchor)) showInlineLinkToolbar(anchor)
          return false
        },
        mousedown: (view, event) => {
          if (event.target !== view.dom) return false
          const lastNode = view.state.doc.lastChild
          if (lastNode?.type.name === 'table') {
            const lastPos = view.state.doc.content.size - lastNode.nodeSize
            const lastElement = view.nodeDOM(lastPos)
            if (lastElement instanceof Element && event.clientY > lastElement.getBoundingClientRect().bottom) {
              const insertPos = lastPos + lastNode.nodeSize
              const paragraphType = view.state.schema.nodes.paragraph
              if (!paragraphType) return false
              const paragraph = paragraphType.create()
              const transaction = view.state.tr.insert(insertPos, paragraph)
              transaction
                .setSelection(TextSelection.create(transaction.doc, insertPos + 1))
                .setMeta(emptyBlockPlaceholderKey, { focused: true })
                .scrollIntoView()
              view.dispatch(transaction)
              view.focus()
              return true
            }
          }
          event.preventDefault()
          if (view.state.selection instanceof NodeSelection) {
            view.dispatch(view.state.tr.setSelection(TextSelection.near(view.state.doc.resolve(view.state.selection.to))))
            view.focus()
            return true
          }
          restoreLastActiveSelection()
          return true
        },
        blur: () => {
          flushContentSync()
          if (!slashMenuRef.current) return false
          slashMenuDismissedRef.current = true
          slashMenuRef.current = null
          setSlashMenu(null)
          slashSelectedIndexRef.current = 0
          setSlashSelectedIndex(0)
          return false
        },
        drop: (view, event) => {
          const droppedFile = event.dataTransfer?.files?.[0]
          if (droppedFile && droppedFile.type.startsWith('image/')) {
            event.preventDefault()
            const coords = view.posAtCoords({ left: event.clientX, top: event.clientY })
            const pos = coords?.pos
            void (async () => {
              try {
                const src = await compressImageFile(droppedFile)
                const alt = droppedFile.name ? droppedFile.name.replace(/\.[^.]+$/u, '') : 'Image'
                if (pos !== undefined && editorRef.current) {
                  editorRef.current.chain().focus().insertContentAt(pos, [imageBlockNode(src, alt), { type: 'paragraph' }]).run()
                } else if (editorRef.current) {
                  editorRef.current.chain().focus().insertContent([imageBlockNode(src, alt), { type: 'paragraph' }]).run()
                }
              } catch (err) {
                devLog('error', 'Could not drop image.', err)
              }
            })()
            return true
          }
          return false
        },
      },
      handleKeyDown: (_view, event) => {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'f' && editorRef.current) {
          event.preventDefault()
          setIsFindReplaceOpen(true)
          setFindFocusTrigger((c) => c + 1)
          return true
        }

        if (editorRef.current && handleDateTimeBlockAdjacentDelete(editorRef.current.view, event.key)) {
          event.preventDefault()
          return true
        }

        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' && editorRef.current) {
          event.preventDefault()
          const currentEditor = editorRef.current
          const current = currentEditor.getAttributes('link').href as string | undefined
          const url = window.prompt('Link URL. Markdown shortcut: [text](https://example.com)', current ?? 'https://')
          if (url === null) return true
          if (!url.trim()) currentEditor.chain().focus().extendMarkRange('link').unsetLink().run()
          else currentEditor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run()
          return true
        }

        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'a' && editorRef.current) {
          event.preventDefault()
          const editor = editorRef.current
          editor.view.dispatch(editor.state.tr.setSelection(new AllSelection(editor.state.doc)))
          return true
        }

        if (editorRef.current && !editorRef.current.state.selection.empty) {
          blankOverlayRef.current?.remove()
          blankOverlayRef.current = null
          blankSelectionRangeRef.current = null
          return false
        }

        if ((event.key === 'Backspace' || event.key === 'Delete') && blankSelectionRangeRef.current && editorRef.current) {
          event.preventDefault()
          const range = blankSelectionRangeRef.current
          blankSelectionRangeRef.current = null
          blankOverlayRef.current?.remove()
          blankOverlayRef.current = null
          editorRef.current.chain().focus().deleteRange(range).run()
          return true
        }

        if (event.key === 'Backspace' && editorRef.current && editorRef.current.state.selection.empty) {
          const { state } = editorRef.current
          const { selection, doc } = state
          if (selection.from === 1 && doc.firstChild && doc.firstChild.isTextblock && doc.firstChild.content.size === 0) {
            if (doc.childCount > 1) {
              event.preventDefault()
              const firstNodeSize = doc.firstChild.nodeSize
              const tr = state.tr.delete(0, firstNodeSize)
              const newSelection = TextSelection.create(tr.doc, 1)
              tr.setSelection(newSelection)
              editorRef.current.view.dispatch(tr)
              editorRef.current.view.focus()
              return true
            } else {
              event.preventDefault()
              editorRef.current.view.focus()
              return true
            }
          }
        }

        if (event.key === 'Escape' && pasteAsMenuRef.current) {
          event.preventDefault()
          closePasteAsMenu()
          return true
        }

        if (event.key === 'Escape' && imagePickerRef.current) {
          event.preventDefault()
          closeImagePicker()
          return true
        }

        if (event.key === 'Escape' && videoPickerRef.current) {
          event.preventDefault()
          closeVideoPicker()
          return true
        }

        if (event.key === 'Escape' && audioPickerRef.current) {
          event.preventDefault()
          closeAudioPicker()
          return true
        }

        if (event.key === 'Escape' && filePickerRef.current) {
          event.preventDefault()
          closeFilePicker()
          return true
        }

        const documentPicker = documentLinkPickerRef.current
        if (documentPicker) {
          const targets = documentLinkTargets(filesRef.current, fileId, documentPicker.query)
          if (event.key === 'Escape') {
            event.preventDefault()
            closeDocumentLinkPicker()
            return true
          }
          if (event.key === 'ArrowDown') {
            event.preventDefault()
            const next = targets.length ? (documentLinkSelectedIndexRef.current + 1) % targets.length : 0
            documentLinkSelectedIndexRef.current = next
            setDocumentLinkSelectedIndex(next)
            return true
          }
          if (event.key === 'ArrowUp') {
            event.preventDefault()
            const next = targets.length ? (documentLinkSelectedIndexRef.current - 1 + targets.length) % targets.length : 0
            documentLinkSelectedIndexRef.current = next
            setDocumentLinkSelectedIndex(next)
            return true
          }
          if (event.key === 'Enter') {
            event.preventDefault()
            const selected = targets[documentLinkSelectedIndexRef.current] ?? targets[0]
            const currentEditor = editorRef.current
            if (!selected || !currentEditor) return true
            const insertRange = documentLinkInsertionRange(currentEditor, documentPicker.range)
            closeDocumentLinkPicker()
            insertDocumentLinkAt(currentEditor, insertRange, { id: selected.id, name: selected.name })
            return true
          }
        }

        if ((event.key === 'Backspace' || event.key === 'Delete') && editorRef.current && isWholeDocumentSelection(editorRef.current)) {
          event.preventDefault()
          slashMenuRef.current = null
          setSlashMenu(null)
          resetEditorToEmptyDocument(editorRef.current)
          return true
        }

        const menu = slashMenuRef.current
        const mentionMenu = mentionMenuRef.current
        if (mentionMenu) {
          const commands = filterMentionCommands(mentionMenu.query)
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            const next = commands.length
              ? (mentionSelectedIndexRef.current + (event.key === 'ArrowDown' ? 1 : -1) + commands.length) % commands.length
              : 0
            mentionSelectedIndexRef.current = next
            setMentionSelectedIndex(next)
            return true
          }
          if (event.key === 'Escape') {
            event.preventDefault()
            mentionMenuRef.current = null
            setMentionMenu(null)
            return true
          }
          if ((event.key === 'Enter' || event.key === 'Tab') && commands.length && editorRef.current) {
            event.preventDefault()
            const selectedCommand = commands[mentionSelectedIndexRef.current] ?? commands[0]!
            runSlashCommand(editorRef.current, selectedCommand.id, mentionMenu.range)
            mentionMenuRef.current = null
            setMentionMenu(null)
            return true
          }
        }
        if (!menu) return false
        const commands = filterSlashCommands(menu.query, editorRef.current ?? undefined)
        if (event.key === 'Escape') {
          event.preventDefault()
          slashMenuRef.current = null
          setSlashMenu(null)
          return true
        }
        if (event.key === 'ArrowDown') {
          event.preventDefault()
          const next = commands.length ? (slashSelectedIndexRef.current + 1) % commands.length : 0
          slashSelectedIndexRef.current = next
          setSlashSelectedIndex(next)
          return true
        }
        if (event.key === 'ArrowUp') {
          event.preventDefault()
          const next = commands.length ? (slashSelectedIndexRef.current - 1 + commands.length) % commands.length : 0
          slashSelectedIndexRef.current = next
          setSlashSelectedIndex(next)
          return true
        }
        if (event.key === 'Enter' || event.key === 'Tab') {
          if (!commands.length || !editorRef.current) return false
          event.preventDefault()
          const selectedCommand = commands[slashSelectedIndexRef.current] ?? commands[0]!
          runSlashCommand(editorRef.current, selectedCommand.id, menu.range)
          slashMenuRef.current = null
          setSlashMenu(null)
          return true
        }
        return false
      },
    },
    onUpdate: ({ editor: currentEditor, transaction }) => {
      updateDocumentLinkPicker(currentEditor)
      updateSlashMenu(currentEditor)
      updateMentionMenu(currentEditor)
      updatePasteAsMenu(currentEditor)
      if (isMobileRef.current && currentEditor.isFocused && currentEditor.state.selection.empty && !currentEditor.view.composing) {
        keepCaretVisibleAboveToolbar(currentEditor)
      }

      // Remote patches are already reflected in editorContentRef and the local
      // save state by their caller. Treating them as user edits schedules a
      // delayed echo that can race the next keystroke from the other pane.
      if (transaction.getMeta('remoteUpdate')) return

      // Suppress content sync scheduling until the document has been fully loaded
      // into the editor. The editor initialises with an empty placeholder document;
      // any transactions that fire before the hydration effect sets the real content
      // (loadedIdRef.current !== null) must not be treated as user edits. Without
      // this guard the 100 ms debounce can fire while editorContentRef still holds
      // the initial empty-paragraph JSON, causing that empty state to be persisted
      // over the already-loaded document content in IndexedDB.
      if (loadedIdRef.current === null) return

      lastTypingTimeRef.current = Date.now()

      if (contentSyncTimerRef.current !== null) {
        window.clearTimeout(contentSyncTimerRef.current)
      }
      contentSyncTimerRef.current = window.setTimeout(() => {
        contentSyncTimerRef.current = null
        flushContentSync(currentEditor)
      }, 100)
    },
    onSelectionUpdate: ({ editor: currentEditor }) => {
      if (!currentEditor.state.selection.empty) {
        blankOverlayRef.current?.remove()
        blankOverlayRef.current = null
        blankSelectionRangeRef.current = null
      }
      lastActiveSelectionRef.current = {
        from: currentEditor.state.selection.from,
        to: currentEditor.state.selection.to,
      }
      updateDocumentLinkPicker(currentEditor)
      updateSlashMenu(currentEditor)
      updateMentionMenu(currentEditor)
      updatePasteAsMenu(currentEditor)
      if (isMobileRef.current && currentEditor.isFocused && currentEditor.state.selection.empty && !currentEditor.view.composing) {
        keepCaretVisibleAboveToolbar(currentEditor)
      }
    },
  }, [collaboration.extension])

  useEffect(() => {
    editorRef.current = editor
  }, [editor])

  // CSS scale does not change layout size, so measure the content to give the zoomed frame a real, scrollable size.
  useEffect(() => {
    const content = zoomContentRef.current
    if (!content || zoom <= 100 || typeof ResizeObserver === 'undefined') return
    const measure = () => setZoomContentHeight(content.offsetHeight)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(content)
    return () => observer.disconnect()
  }, [zoom, file?.id])

  const isPageLocked = Boolean(file?.isLocked)
  const [mobileMoreSubmenu, setMobileMoreSubmenu] = useState<'main' | 'export'>('main')
  useEffect(() => {
    if (!editor) return
    editor.setEditable(!isPageLocked)
  }, [editor, isPageLocked])

  useEffect(() => {
    filesRef.current = files
  }, [files])

  useEffect(() => {
    if (!slashMenu) return
    const closeOnScroll = (event: Event) => {
      const scrollTarget = event.target as Node | null
      if (scrollTarget instanceof Element && scrollTarget.closest('[data-slash-command-menu="true"]')) return
      slashMenuRef.current = null
      setSlashMenu(null)
      slashSelectedIndexRef.current = 0
      setSlashSelectedIndex(0)
    }
    window.addEventListener('scroll', closeOnScroll, true)
    return () => window.removeEventListener('scroll', closeOnScroll, true)
  }, [slashMenu])

  useEffect(() => {
    if (!slashMenu) return
    const closeOnOutsidePointerDown = (event: PointerEvent) => {
      const target = event.target
      if (target instanceof Element && target.closest('[data-slash-command-menu="true"]')) return
      slashMenuDismissedRef.current = true
      slashMenuRef.current = null
      setSlashMenu(null)
      slashSelectedIndexRef.current = 0
      setSlashSelectedIndex(0)
    }
    window.addEventListener('pointerdown', closeOnOutsidePointerDown)
    return () => window.removeEventListener('pointerdown', closeOnOutsidePointerDown)
  }, [slashMenu])

  useEffect(() => {
    if (!documentLinkPicker) return
    const closeOnScroll = (event: Event) => {
      const scrollTarget = event.target as Node | null
      if (scrollTarget instanceof Element && scrollTarget.closest('[data-document-link-picker="true"]')) return
      closeDocumentLinkPicker()
    }
    window.addEventListener('scroll', closeOnScroll, true)
    return () => window.removeEventListener('scroll', closeOnScroll, true)
  }, [documentLinkPicker, closeDocumentLinkPicker])

  useEffect(() => {
    if (!imagePicker && !videoPicker && !audioPicker && !filePicker) return
    const closePickersOnScroll = (event: Event) => {
      const scrollTarget = event.target as Node | null
      if (
        scrollTarget instanceof Element &&
        scrollTarget.closest('[data-image-picker="true"], [data-video-picker="true"], [data-audio-picker="true"], [data-file-picker="true"]')
      ) {
        return
      }
      if (imagePickerRef.current) closeImagePicker()
      if (videoPickerRef.current) closeVideoPicker()
      if (audioPickerRef.current) closeAudioPicker()
      if (filePickerRef.current) closeFilePicker()
    }
    window.addEventListener('scroll', closePickersOnScroll, true)
    return () => window.removeEventListener('scroll', closePickersOnScroll, true)
  }, [imagePicker, videoPicker, audioPicker, filePicker, closeImagePicker, closeVideoPicker, closeAudioPicker, closeFilePicker])

  const openImagePicker = useCallback(() => {
    const currentEditor = editorRef.current
    if (!currentEditor) return
    closeDocumentLinkPicker()
    closeVideoPicker()
    closeAudioPicker()
    closeFilePicker()
    closePasteAsMenu()
    const { selection } = currentEditor.state
    const coords = currentEditor.view.coordsAtPos(selection.from)
    const nextPicker: ImagePickerState = {
      range: { from: selection.from, to: selection.to },
      position: computePickerPosition(coords, 320, 384),
    }
    imagePickerRef.current = nextPicker
    setImagePicker(nextPicker)
    currentEditor.view.dispatch(currentEditor.state.tr.setMeta(emptyBlockPlaceholderKey, { pickerActive: true, pickerType: 'image', pickerPos: selection.from }))
    slashMenuRef.current = null
    setSlashMenu(null)
  }, [closeDocumentLinkPicker, closeVideoPicker, closeAudioPicker, closeFilePicker, closePasteAsMenu])

  const handleInsertImage = useCallback((src: string, alt: string) => {
    const currentEditor = editorRef.current
    if (!currentEditor) return
    const picker = imagePickerRef.current
    closeImagePicker()
    if (picker?.range) {
      const maxPos = currentEditor.state.doc.content.size
      const range = {
        from: Math.min(picker.range.from, maxPos),
        to: Math.min(picker.range.to, maxPos),
      }
      currentEditor.chain().focus().insertContentAt(range, [imageBlockNode(src, alt), { type: 'paragraph' }]).run()
    } else {
      currentEditor.chain().focus().insertContent([imageBlockNode(src, alt), { type: 'paragraph' }]).run()
    }
  }, [closeImagePicker])

  const openVideoPicker = useCallback(() => {
    const currentEditor = editorRef.current
    if (!currentEditor) return
    closeDocumentLinkPicker()
    closeImagePicker()
    closeAudioPicker()
    closeFilePicker()
    closePasteAsMenu()
    const { selection } = currentEditor.state
    const coords = currentEditor.view.coordsAtPos(selection.from)
    const nextPicker: VideoPickerState = {
      range: { from: selection.from, to: selection.to },
      position: computePickerPosition(coords, 320, 384),
    }
    videoPickerRef.current = nextPicker
    setVideoPicker(nextPicker)
    currentEditor.view.dispatch(currentEditor.state.tr.setMeta(emptyBlockPlaceholderKey, { pickerActive: true, pickerType: 'video', pickerPos: selection.from }))
    slashMenuRef.current = null
    setSlashMenu(null)
  }, [closeDocumentLinkPicker, closeImagePicker, closeAudioPicker, closeFilePicker, closePasteAsMenu])

  const handleInsertVideo = useCallback((src: string, alt: string, provider?: 'html5' | 'youtube' | 'vimeo' | 'embed') => {
    const currentEditor = editorRef.current
    if (!currentEditor) return
    const picker = videoPickerRef.current
    closeVideoPicker()
    if (picker?.range) {
      const maxPos = currentEditor.state.doc.content.size
      const range = {
        from: Math.min(picker.range.from, maxPos),
        to: Math.min(picker.range.to, maxPos),
      }
      currentEditor.chain().focus().insertContentAt(range, [videoBlockNode(src, alt, '100%', 'left', '', true, '', provider ?? 'html5'), { type: 'paragraph' }]).run()
    } else {
      currentEditor.chain().focus().insertContent([videoBlockNode(src, alt, '100%', 'left', '', true, '', provider ?? 'html5'), { type: 'paragraph' }]).run()
    }
  }, [closeVideoPicker])

  const openAudioPicker = useCallback(() => {
    const currentEditor = editorRef.current
    if (!currentEditor) return
    closeDocumentLinkPicker()
    closeImagePicker()
    closeVideoPicker()
    closeFilePicker()
    closePasteAsMenu()
    const { selection } = currentEditor.state
    const coords = currentEditor.view.coordsAtPos(selection.from)
    const nextPicker: AudioPickerState = {
      range: { from: selection.from, to: selection.to },
      position: computePickerPosition(coords, 320, 384),
    }
    audioPickerRef.current = nextPicker
    setAudioPicker(nextPicker)
    currentEditor.view.dispatch(currentEditor.state.tr.setMeta(emptyBlockPlaceholderKey, { pickerActive: true, pickerType: 'audio', pickerPos: selection.from }))
    slashMenuRef.current = null
    setSlashMenu(null)
  }, [closeDocumentLinkPicker, closeImagePicker, closeVideoPicker, closeFilePicker, closePasteAsMenu])

  const handleInsertAudio = useCallback((src: string, title: string, provider?: 'html5' | 'embed') => {
    const currentEditor = editorRef.current
    if (!currentEditor) return
    const picker = audioPickerRef.current
    closeAudioPicker()
    if (picker?.range) {
      const maxPos = currentEditor.state.doc.content.size
      const range = {
        from: Math.min(picker.range.from, maxPos),
        to: Math.min(picker.range.to, maxPos),
      }
      currentEditor.chain().focus().insertContentAt(range, [audioBlockNode(src, title, '100%', 'left', '', '', true, provider ?? 'html5'), { type: 'paragraph' }]).run()
    } else {
      currentEditor.chain().focus().insertContent([audioBlockNode(src, title, '100%', 'left', '', '', true, provider ?? 'html5'), { type: 'paragraph' }]).run()
    }
  }, [closeAudioPicker])

  const openFilePicker = useCallback(() => {
    const currentEditor = editorRef.current
    if (!currentEditor) return
    closeDocumentLinkPicker()
    closeImagePicker()
    closeVideoPicker()
    closeAudioPicker()
    closePasteAsMenu()
    const { selection } = currentEditor.state
    const coords = currentEditor.view.coordsAtPos(selection.from)
    const nextPicker: FilePickerState = {
      range: { from: selection.from, to: selection.to },
      position: computePickerPosition(coords, 320, 384),
    }
    filePickerRef.current = nextPicker
    setFilePicker(nextPicker)
    currentEditor.view.dispatch(currentEditor.state.tr.setMeta(emptyBlockPlaceholderKey, { pickerActive: true, pickerType: 'file', pickerPos: selection.from }))
    slashMenuRef.current = null
    setSlashMenu(null)
  }, [closeDocumentLinkPicker, closeImagePicker, closeVideoPicker, closeAudioPicker, closePasteAsMenu])

  const handleInsertFile = useCallback((src: string, name: string, mimeType = '', size = 0, pdfPreview = false) => {
    const currentEditor = editorRef.current
    if (!currentEditor) return
    const picker = filePickerRef.current
    closeFilePicker()
    const node = fileAttachmentNode(src, name, mimeType, size, null, pdfPreview)
    if (picker?.range) {
      const maxPos = currentEditor.state.doc.content.size
      const range = {
        from: Math.min(picker.range.from, maxPos),
        to: Math.min(picker.range.to, maxPos),
      }
      currentEditor.chain().focus().insertContentAt(range, [node, { type: 'paragraph' }]).run()
    } else {
      currentEditor.chain().focus().insertContent([node, { type: 'paragraph' }]).run()
    }
  }, [closeFilePicker])

  const handleEmbedContent = useCallback((contentHtml: string) => {
    const currentEditor = editorRef.current
    if (!currentEditor) return
    const picker = filePickerRef.current
    closeFilePicker()
    const cleaned = cleanPastedHtml(contentHtml)
    if (picker?.range) {
      const maxPos = currentEditor.state.doc.content.size
      const range = {
        from: Math.min(picker.range.from, maxPos),
        to: Math.min(picker.range.to, maxPos),
      }
      currentEditor.chain().focus().insertContentAt(range, cleaned).run()
    } else {
      currentEditor.chain().focus().insertContent(cleaned).run()
    }
  }, [closeFilePicker])

  useEffect(() => {
    window.addEventListener('mybook:insert-image', openImagePicker)
    return () => window.removeEventListener('mybook:insert-image', openImagePicker)
  }, [openImagePicker])

  useEffect(() => {
    window.addEventListener('mybook:insert-video', openVideoPicker)
    return () => window.removeEventListener('mybook:insert-video', openVideoPicker)
  }, [openVideoPicker])

  useEffect(() => {
    window.addEventListener('mybook:insert-audio', openAudioPicker)
    return () => window.removeEventListener('mybook:insert-audio', openAudioPicker)
  }, [openAudioPicker])

  useEffect(() => {
    window.addEventListener('mybook:insert-file', openFilePicker)
    return () => window.removeEventListener('mybook:insert-file', openFilePicker)
  }, [openFilePicker])

  const openDocumentLinkPicker = useCallback(() => {
    const currentEditor = editorRef.current
    if (!currentEditor) return
    closeImagePicker()
    closeVideoPicker()
    closeAudioPicker()
    closeFilePicker()
    closePasteAsMenu()
    const { selection } = currentEditor.state
    const coords = currentEditor.view.coordsAtPos(selection.from)
    const rect = new DOMRect(coords.left, coords.top, Math.max(1, coords.right - coords.left), Math.max(1, coords.bottom - coords.top))
    const nextPicker: DocumentLinkPickerState = {
      query: '',
      range: { from: selection.from, to: selection.from },
      rect,
      position: computePickerPosition(coords, 320, 320),
    }
    documentLinkPickerRef.current = nextPicker
    setDocumentLinkPicker(nextPicker)
    currentEditor.view.dispatch(currentEditor.state.tr.setMeta(emptyBlockPlaceholderKey, { pickerActive: true, pickerType: 'document-link', pickerPos: selection.from }))
    documentLinkSelectedIndexRef.current = 0
    setDocumentLinkSelectedIndex(0)
    slashMenuRef.current = null
    setSlashMenu(null)
  }, [closeImagePicker, closeVideoPicker, closeAudioPicker, closeFilePicker, closePasteAsMenu])

  useEffect(() => {
    window.addEventListener('mybook:insert-document-link', openDocumentLinkPicker)
    return () => window.removeEventListener('mybook:insert-document-link', openDocumentLinkPicker)
  }, [openDocumentLinkPicker])

  useEffect(() => {
    if (!file) return
    if (loadedTitleFileIdRef.current !== file.id) {
      loadedTitleFileIdRef.current = file.id
      lastSavedTitleRef.current = file.name
      updateTitle(titleInputValue(file.name))
      setTitleFileId(file.id)
      return
    }
    if (file.name === lastSavedTitleRef.current) return
    if (hasUnsavedTitleEdits() || titleAutosaveTimerRef.current !== null) return
    if (titleRef.current === titleInputValue(lastSavedTitleRef.current)) {
      lastSavedTitleRef.current = file.name
      updateTitle(titleInputValue(file.name))
    }
  }, [file, hasUnsavedTitleEdits, updateTitle])
  useEffect(() => {
    if (!editor || !file || !isHydrated || hydratedFileId !== file.id || isImportingRef.current) return
    const incomingContent = file.content ?? ''
    if (loadedId === file.id && lastTabSyncFileUpdatedAtRef.current !== null) {
      if (file.updatedAt === lastTabSyncFileUpdatedAtRef.current &&
        areDocumentContentsEquivalent(incomingContent, file.baseContent ?? '') &&
        !areDocumentContentsEquivalent(incomingContent, lastProcessedRemoteContentRef.current ?? '')) {
        // A sibling tab update arrives before its debounced IndexedDB write.
        // Ignore the unchanged base snapshot until that write advances updatedAt.
        return
      }
      if (file.updatedAt !== lastTabSyncFileUpdatedAtRef.current) {
        lastTabSyncFileUpdatedAtRef.current = null
      }
    }
    if (collaboration.enabled) {
      if (loadedId !== file.id) { loadedIdRef.current = file.id; setLoadedId(file.id) }
      if (!collaboration.isSynced) return
      const liveContent = JSON.stringify(editor.getJSON())
      const liveIsBlank = editor.state.doc.textContent.trim() === '' && editor.state.doc.childCount <= 1
      const storedIsBlank = !incomingContent || incomingContent === emptyDocumentJson
      if (liveIsBlank && !storedIsBlank) {
        const initial = parseContent(incomingContent)
        editor.commands.setContent(initial, { emitUpdate: false })
        editorContentRef.current = incomingContent
      } else if (liveContent !== incomingContent && !areDocumentContentsEquivalent(liveContent, incomingContent)) {
        editorContentRef.current = liveContent
        replaceContent(liveContent, isLocalWorkspace() ? 'local' : 'saved-locally')
      }
      return
    }
    const hasActiveEdits = hasUnsavedTyping()
    if (loadedId === file.id && (incomingContent === editorContentRef.current || areDocumentContentsEquivalent(incomingContent, editorContentRef.current))) return
    if (loadedId === file.id && incomingContent === content) return
    if (loadedId === file.id && localSnapshotsRef.current.has(incomingContent)) {
      // incomingContent was authored and saved by this tab.
      return
    }
    if (loadedId === file.id && lastProcessedRemoteContentRef.current && (incomingContent === lastProcessedRemoteContentRef.current || areDocumentContentsEquivalent(incomingContent, lastProcessedRemoteContentRef.current))) {
      // incomingContent was already processed via cross-tab broadcast.
      return
    }
    if (loadedId === file.id && (!incomingContent || incomingContent === emptyDocumentJson) && editorContentRef.current && editorContentRef.current !== emptyDocumentJson) return
    if (loadedId === file.id && lastImportedContentRef.current && editorContentRef.current === lastImportedContentRef.current && incomingContent !== editorContentRef.current) return
    if (loadedId === file.id && hasActiveEdits) {
      const incomingDoc = parseJsonDoc(incomingContent)
      const currentDoc = parseJsonDoc(editorContentRef.current)
      if (incomingDoc && currentDoc && isDocumentPrefix(incomingDoc, currentDoc)) {
        // incomingContent is an earlier local save catching up in storage while user continues typing.
        return
      }
    }
    if (loadedId === file.id) {
      if (pendingRemotePatchRef.current) {
        queuePendingRemotePatch(incomingContent, file.baseContent ?? lastBackedUpContentRef.current ?? undefined)
        return
      }

      if (hasActiveEdits) {
        const liveContent = JSON.stringify(editor.getJSON())
        editorContentRef.current = liveContent
        if (contentSyncTimerRef.current !== null) {
          window.clearTimeout(contentSyncTimerRef.current)
          contentSyncTimerRef.current = null
        }
        const base = lastProcessedRemoteContentRef.current ?? file.baseContent ?? lastBackedUpContentRef.current
        const merged = mergeDocuments(base, liveContent, incomingContent)
        if (merged.success && !merged.hasConflict && merged.content !== liveContent) {
          const patchRes = applyRemoteDocumentPatch(editor, merged.content, { ignoreCaretCollision: !hasUnsavedTyping() })
          if (patchRes.applied) {
            const targetSyncStatus = isLocalWorkspace() ? 'local' : 'pending'
            let flight: Promise<boolean> | null = null
        flight = (async () => {
              try {
                const updateRes = await fileRepository.update(
                  file.id,
                  {
                    content: merged.content,
                    baseContent: incomingContent,
                    syncStatus: targetSyncStatus,
                  },
                  { expectedUpdatedAt: file.updatedAt }
                )
                if (updateRes.success) {
                  lastProcessedRemoteContentRef.current = incomingContent
                  pendingRemotePatchRef.current = null
                  const currentEditor = editorRef.current
                  const currentLive = currentEditor && !currentEditor.isDestroyed
                    ? JSON.stringify(currentEditor.getJSON())
                    : merged.content
                  if (currentLive === merged.content) {
                    editorContentRef.current = merged.content
                    replaceContent(merged.content, targetSyncStatus)
                  } else {
                    editorContentRef.current = currentLive
                    replaceContent(merged.content, targetSyncStatus)
                    setContent(currentLive)
                  }
                  lastImportedContentRef.current = null
                  return true
                } else if (updateRes.stale) {
                  console.warn('[LiveSync] Concurrent update during merge persistence; next effect run will reconcile.')
                  return false
                } else {
                  console.warn('[LiveSync] Failed to persist merged document to repository.', updateRes.error)
                  return false
                }
              } catch (err) {
                console.warn('[LiveSync] Error persisting merged document.', err)
                return false
              } finally {
                if (inFlightMergeRef.current === flight) {
                  inFlightMergeRef.current = null
                }
              }
            })()
            inFlightMergeRef.current = flight
            return
          } else if (patchRes.error?.includes('conflicts with active selection/typing') || patchRes.error?.includes('containing the cursor')) {
            queuePendingRemotePatch(incomingContent, base ?? undefined)
            return
          } else {
            if (hasUnsavedTyping()) {
              queuePendingRemotePatch(incomingContent, base ?? undefined)
              return
            }
            console.warn('[LiveSync] Clean 3-way merge could not be safely patched into active editor; recording recoverable conflict.', patchRes.error)
            lastProcessedRemoteContentRef.current = incomingContent
            void recordRemoteConflict(file.id, incomingContent, file.lastSyncedAt ?? new Date().toISOString())
            return
          }
        } else if (merged.hasConflict) {
          if (hasUnsavedTyping()) {
            queuePendingRemotePatch(incomingContent, base ?? undefined)
            return
          }
          console.warn('[LiveSync] Three-way merge identified concurrent conflict; recording recoverable conflict.')
          lastProcessedRemoteContentRef.current = incomingContent
          void recordRemoteConflict(file.id, incomingContent, file.lastSyncedAt ?? new Date().toISOString())
          return
        }
        return
      }

      const patchRes = applyRemoteDocumentPatch(editor, incomingContent, { ignoreCaretCollision: !hasUnsavedTyping() })
      if (patchRes.applied) {
        lastProcessedRemoteContentRef.current = incomingContent
        pendingRemotePatchRef.current = null
        editorContentRef.current = incomingContent
        const nextStatus = isLocalWorkspace() ? 'local' : (file.syncStatus ?? 'backed-up')
        replaceContent(incomingContent, nextStatus)
        lastImportedContentRef.current = null
      } else if (patchRes.error?.includes('conflicts with active selection/typing') || patchRes.error?.includes('containing the cursor')) {
        queuePendingRemotePatch(incomingContent, file.baseContent ?? lastBackedUpContentRef.current ?? undefined)
      } else {
        if (hasUnsavedTyping()) {
          queuePendingRemotePatch(incomingContent, file.baseContent ?? lastBackedUpContentRef.current ?? undefined)
          return
        }
        console.warn('[LiveSync] Background repository update could not be safely patched into active editor; recording recoverable conflict.', patchRes.error)
        lastProcessedRemoteContentRef.current = incomingContent
        void recordRemoteConflict(file.id, incomingContent, file.lastSyncedAt ?? new Date().toISOString())
      }
    } else {
      const isFocused = editor.isFocused
      const { from, to } = editor.state.selection
      const initialContent = incomingContent || content
      editor.commands.setContent(parseContent(initialContent), { emitUpdate: false })
      clearEditorHistory(editor)
      if (isFocused) {
        const maxPos = editor.state.doc.content.size
        if (maxPos > 0) {
          editor.commands.setTextSelection({
            from: Math.min(from, maxPos),
            to: Math.min(to, maxPos),
          })
        }
      }
      editorContentRef.current = initialContent
      lastImportedContentRef.current = null
      loadedIdRef.current = file.id
      setLoadedId(file.id)
    }
  }, [collaboration.enabled, collaboration.isSynced, content, editor, file, hasUnsavedChanges, hasUnsavedTyping, hydratedFileId, isHydrated, loadedId, queuePendingRemotePatch, replaceContent, setContent, status])

  useEffect(() => {
    if (!editor || !file || !isHydrated || loadedId !== file.id || handledPendingImportRef.current === file.id) return
    const pendingFile = takeDocumentImport(file.id)
    if (!pendingFile) return
    handledPendingImportRef.current = file.id
    void importDocumentFileRef.current?.(pendingFile)
  }, [editor, file, isHydrated, loadedId])

  useEffect(() => {
    const titleElement = pageTitleRef.current
    if (!titleElement) return
    titleElement.style.height = '0px'
    titleElement.style.height = `${titleElement.scrollHeight}px`
  }, [title])
  if (file && lastBackedUpFileIdRef.current !== file.id) {
    lastBackedUpFileIdRef.current = file.id
    lastTabSyncFileUpdatedAtRef.current = null
    // Remote merge history belongs to one document only. Seed it from this
    // file's actual sync baseline instead of carrying a previous document's
    // accepted snapshot into the newly opened document.
    lastProcessedRemoteContentRef.current = file.baseContent ?? null
    if (file.syncStatus === 'backed-up') {
      lastBackedUpContentRef.current = file.content
      lastBackedUpTitleRef.current = file.name
    } else {
      lastBackedUpContentRef.current = null
      lastBackedUpTitleRef.current = null
    }
  }

  useEffect(() => {
    if (!file) return
    if (file.syncStatus === 'backed-up') {
      lastBackedUpContentRef.current = file.content
      lastBackedUpTitleRef.current = file.name
      lastProcessedRemoteContentRef.current = file.baseContent ?? file.content
    }
  }, [file])

  useDriveLiveSync(file?.id, file?.driveFileId, {
    enabled: Boolean(file && !file.isDeleted && !isLocalWorkspace() && !collaboration.enabled),
    intervalMs: 2500,
    isEditing:
      hasUnsavedTyping() ||
      file?.syncStatus === 'pending' ||
      file?.syncStatus === 'backing-up',
  })
  const saveTitle = useCallback(async () => {
    if (titleAutosaveTimerRef.current !== null) {
      window.clearTimeout(titleAutosaveTimerRef.current)
      titleAutosaveTimerRef.current = null
    }
    const nextTitle = titleRef.current.trim()
    if (!file || !nextTitle || nextTitle === file.name) return
    const cleanedNext = cleanName(nextTitle)
    const normalizedNext = appFileName(cleanedNext, file.type).toLocaleLowerCase()
    const isDuplicate = filesRef.current.some((candidate) =>
      candidate.id !== file.id &&
      !candidate.isDeleted &&
      candidate.folderId === file.folderId &&
      appFileName(candidate.name, candidate.type).toLocaleLowerCase() === normalizedNext
    )
    if (isDuplicate) return
    const result = await fileRepository.update(file.id, { name: nextTitle, syncStatus: isLocalWorkspace() ? 'local' : 'pending' })
    if (result.success) {
      lastSavedTitleRef.current = nextTitle
      if (file.id) {
        broadcastDocUpdate(file.id, editorContentRef.current, nextTitle)
      }
    }
  }, [file])
  saveTitleRef.current = saveTitle

  useEffect(() => {
    if (!file) return
    const currentTitle = title.trim()
    const currentSaved = file.name.trim()
    const inputSaved = titleInputValue(currentSaved).trim()
    if (!currentTitle || currentTitle === currentSaved || currentTitle === inputSaved) {
      if (titleAutosaveTimerRef.current !== null) {
        window.clearTimeout(titleAutosaveTimerRef.current)
        titleAutosaveTimerRef.current = null
      }
      return
    }
    if (titleAutosaveTimerRef.current !== null) {
      window.clearTimeout(titleAutosaveTimerRef.current)
    }
    titleAutosaveTimerRef.current = window.setTimeout(() => {
      titleAutosaveTimerRef.current = null
      void saveTitle()
    }, 400)
    return () => {
      if (titleAutosaveTimerRef.current !== null) {
        window.clearTimeout(titleAutosaveTimerRef.current)
        titleAutosaveTimerRef.current = null
      }
    }
  }, [file, saveTitle, title])
  useEffect(() => {
    if (!file || file.isDeleted || file.workspaceType === 'local' || file.syncStatus === 'local') return
    if (cloudTimerRef.current !== null) window.clearTimeout(cloudTimerRef.current)

    const trimmedTitle = titleRef.current.trim() || file.name || 'Untitled'
    const hasUnsyncedChanges =
      file.syncStatus === 'pending' ||
      status === 'saved-locally' ||
      content !== (lastBackedUpContentRef.current ?? '') ||
      trimmedTitle !== (lastBackedUpTitleRef.current ?? '')

    if (!hasUnsyncedChanges || file.syncStatus === 'backed-up') {
      cloudFirstPendingTimeRef.current = null
      return
    }

    const now = Date.now()
    if (cloudFirstPendingTimeRef.current === null) {
      cloudFirstPendingTimeRef.current = now
    }
    const elapsed = now - cloudFirstPendingTimeRef.current
    const delay = Math.max(200, Math.min(1200, 2500 - elapsed))

    cloudTimerRef.current = window.setTimeout(() => {
      cloudFirstPendingTimeRef.current = null
      if (cloudFlightRef.current || !file || file.isDeleted || file.type !== 'document') return
      cloudFlightRef.current = true
      void (async () => {
        try {
          const [savedContent] = await Promise.all([save(), saveTitle()])
          if (!savedContent) return
          const latest = (await fileRepository.get(file.id)).data
          if (!latest) return
          const latestTitle = latest.name.trim() || 'Untitled'
          const result = await backupDocumentToDrive({ fileId: latest.id, title: latestTitle, content: latest.content, folderId: latest.folderId })
          if (result.success) {
            lastBackedUpContentRef.current = latest.content
            lastBackedUpTitleRef.current = latestTitle
            // The uploaded snapshot is now the common ancestor for later
            // edits. Without advancing this ref, a later Drive echo can be
            // diffed against an older pre-sync snapshot and look conflicting.
            lastProcessedRemoteContentRef.current = latest.content
          } else {
            toast.add({ title: "Couldn't sync", description: result.error, type: 'error', priority: 'low' })
          }
        } finally {
          cloudFlightRef.current = false
        }
      })()
    }, delay)
    return () => {
      if (cloudTimerRef.current !== null) window.clearTimeout(cloudTimerRef.current)
      cloudTimerRef.current = null
    }
  }, [content, file, save, saveTitle, status, title])

  if (file === undefined || !editor) return <div role="status" className="p-4 text-muted-foreground">Loading editor…</div>
  if (!file || file.isDeleted) return <EmptyState title="Document not found" description="This document may have been moved to Trash or deleted." />

  const saveAll = async () => {
    flushContentSync()
    if (titleAutosaveTimerRef.current !== null) {
      window.clearTimeout(titleAutosaveTimerRef.current)
      titleAutosaveTimerRef.current = null
    }
    await Promise.all([save(), saveTitle()])
  }
  const backupNow = async () => {
    if (!file) return
    await saveAll()
    const latest = (await fileRepository.get(file.id)).data
    if (!latest) return
    const latestTitle = latest.name.trim() || 'Untitled'
    const result = await backupDocumentToDrive({ fileId: latest.id, title: latestTitle, content: latest.content, folderId: latest.folderId })
    if (result.success) {
      lastBackedUpContentRef.current = latest.content
      lastBackedUpTitleRef.current = latestTitle
      lastProcessedRemoteContentRef.current = latest.content
    } else {
      toast.add({ title: "Couldn't sync", description: result.error ?? 'Sync failed.', type: 'error', priority: 'low' })
    }
  }
  const copyDriveLink = async () => {
    if (!file.driveFileId) return
    const result = await copyDriveFileLink(file.driveFileId)
    toast.add({
      title: result.success ? 'Backup link copied' : 'Could not copy the backup link',
      description: result.success ? undefined : result.error,
      type: result.success ? 'success' : 'error',
      priority: 'low',
    })
  }
  const navigateBack = () => {
    if (typeof window !== 'undefined' && window.history.state && typeof window.history.state.idx === 'number' && window.history.state.idx > 0) {
      navigate(-1)
    } else {
      navigate(file.folderId ? `/folders/${file.folderId}` : '/home')
    }
  }
  const close = async () => { await saveAll(); navigateBack() }
  const deleteDocument = async () => {
    await saveAll()
    const result = await fileRepository.delete(file.id)
    if (!result.success) return
    navigate(file.folderId ? `/folders/${file.folderId}` : '/home')
    toast.add(deletedToast({
      itemName: documentTitle,
      onUndo: () => { void fileRepository.restore(file.id) },
    }))
  }
  const duplicateDocument = async () => {
    await saveAll()
    const result = await fileRepository.duplicate(file.id)
    if (result.data) navigate(`/document/${result.data.id}`)
  }
  duplicateDocumentRef.current = duplicateDocument

  const setPageLocked = async (locked: boolean) => {
    const result = await fileRepository.update(file.id, { isLocked: locked })
    if (!result.success) {
      toast.add({ title: 'Could not update page lock', description: result.error, type: 'error', priority: 'low' })
      return
    }
    editor.setEditable(!locked)
    toast.add({ title: locked ? 'Page locked' : 'Page unlocked', type: 'success', priority: 'low' })
  }

  const copyDocumentContent = async () => {
    try {
      const container = document.createElement('div')
      container.append(DOMSerializer.fromSchema(editor.schema).serializeFragment(editor.state.doc.content))
      const text = editor.getText({ blockSeparator: '\n\n' })
      if (navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({
          'text/html': new Blob([container.innerHTML], { type: 'text/html' }),
          'text/plain': new Blob([text], { type: 'text/plain' }),
        })])
      } else {
        await navigator.clipboard.writeText(text)
      }
      toast.add({ title: 'Document content copied', type: 'success', priority: 'low' })
    } catch (error) {
      devLog('error', 'Could not copy document content.', error)
      toast.add({ title: 'Could not copy document content', description: 'Clipboard access is unavailable.', type: 'error', priority: 'low' })
    }
  }

  const moveDocument = async (folderId: string | null) => {
    const result = await fileRepository.update(file.id, { folderId })
    if (result.success) toast.add({ title: 'Document moved', type: 'success', priority: 'low' })
    return result
  }

  const insertDocumentLink = (target: { id: string; name: string }) => {
    const picker = documentLinkPickerRef.current
    const insertRange = picker ? documentLinkInsertionRange(editor, picker.range) : undefined
    closeDocumentLinkPicker()
    if (insertRange) insertDocumentLinkAt(editor, insertRange, target)
    else insertDocumentLinkAt(editor, { from: editor.state.selection.from, to: editor.state.selection.to }, target)
  }

  const replacePasteAsBlock = (node: object) => {
    if (!pasteAsMenu) return
    editor.commands.insertContentAt(pasteAsMenu.range, [node, { type: 'paragraph' }])
    editor.chain().focus().run()
    closePasteAsMenu()
  }

  const choosePasteAs = (action: 'link' | 'bookmark' | 'mention' | 'embed' | 'image' | 'document-link') => {
    if (!pasteAsMenu) return
    if (action === 'link') {
      closePasteAsMenu()
      editor.chain().focus().run()
      return
    }
    if (action === 'image') {
      replacePasteAsBlock(imageBlockNode(pasteAsMenu.urlInfo.url, pasteAsMenu.urlInfo.title))
      return
    }
    if (action === 'bookmark' || action === 'mention') {
      replacePasteAsBlock(bookmarkBlockNode({
        appearance: action,
        href: pasteAsMenu.urlInfo.url,
        title: pasteAsMenu.urlInfo.title,
        domain: pasteAsMenu.urlInfo.domain,
      }))
      return
    }
    if (action === 'embed' && pasteAsMenu.urlInfo.embedUrl && pasteAsMenu.urlInfo.embedProvider) {
      replacePasteAsBlock(embedBlockNode({
        provider: pasteAsMenu.urlInfo.embedProvider,
        url: pasteAsMenu.urlInfo.url,
        embedUrl: pasteAsMenu.urlInfo.embedUrl,
        title: pasteAsMenu.urlInfo.title,
      }))
      return
    }
    if (action === 'document-link' && pasteAsMenu.documentTarget) {
      replacePasteAsBlock(documentLinkNode({
        targetId: pasteAsMenu.documentTarget.id,
        label: pasteAsMenu.documentTarget.name,
      }))
    }
  }

  const runInlineLinkAction = (action: 'copy' | 'edit' | 'bookmark' | 'mention' | 'embed' | 'image' | 'page' | 'remove', values?: { href: string; text: string }) => {
    const toolbar = inlineLinkToolbarRef.current
    if (!toolbar) return
    if (action === 'copy') {
      void navigator.clipboard?.writeText(toolbar.href)
      return
    }
    if (action === 'edit') {
      const url = values?.href.trim() ?? toolbar.href
      const text = values?.text.trim() || toolbar.text
      if (url && text === toolbar.text) {
        editor.chain().focus().setTextSelection(toolbar.range).setLink({ href: url }).setTextSelection(toolbar.range.to).run()
      } else if (url) {
        editor.chain().focus().insertContentAt(toolbar.range, {
          type: 'text',
          text,
          marks: [{ type: 'link', attrs: { href: url } }],
        }).run()
      }
      closeInlineLinkToolbar()
      return
    }
    if (action === 'remove') {
      editor.chain().focus().setTextSelection(toolbar.range).unsetLink().run()
      closeInlineLinkToolbar()
      return
    }
    if (action === 'image') {
      const info = analyzePastedUrl(toolbar.href)
      editor.commands.insertContentAt(toolbar.range, imageBlockNode(
        toolbar.href,
        toolbar.text || info?.title || ''
      ))
      closeInlineLinkToolbar()
      return
    }
    if (action === 'bookmark' || action === 'mention') {
      const info = analyzePastedUrl(toolbar.href)
      editor.commands.insertContentAt(toolbar.range, bookmarkBlockNode({
        appearance: action,
        href: toolbar.href,
        title: toolbar.text || info?.title || toolbar.href,
        domain: info?.domain ?? '',
      }))
      closeInlineLinkToolbar()
      return
    }
    if (action === 'embed') {
      const info = analyzePastedUrl(toolbar.href)
      if (info?.embedUrl && info.embedProvider) {
        editor.commands.insertContentAt(toolbar.range, embedBlockNode({
          provider: info.embedProvider,
          url: info.url,
          embedUrl: info.embedUrl,
          title: toolbar.text || info.title,
        }))
      }
      closeInlineLinkToolbar()
      return
    }
    if (action === 'page' && toolbar.documentTarget) {
      editor.commands.insertContentAt(toolbar.range, documentLinkNode({
        targetId: toolbar.documentTarget.id,
        label: toolbar.documentTarget.name,
      }))
      closeInlineLinkToolbar()
    }
  }

  const openSelectionLinkEditor = () => {
    const { from, to, empty } = editor.state.selection
    if (empty) return
    const existingHref = editor.getAttributes('link').href as string | undefined
    const existing = existingHref ? linkRangeAtPosition(editor.view, from, existingHref) : null
    const range = existing ?? { from, to }
    const start = editor.view.coordsAtPos(range.from)
    const end = editor.view.coordsAtPos(range.to)
    const selectionToolbarRect = document.querySelector('[aria-label="Selected text formatting"]')?.getBoundingClientRect()
    let position: { left: number; top: number }
    if (selectionToolbarRect) {
      position = { left: selectionToolbarRect.left, top: selectionToolbarRect.bottom + 4 }
    } else {
      const bounds = getVisualViewportBounds()
      const availableBottom = Math.max(80, bounds.visibleBottom - 64)
      const selectionBottom = Math.max(start.bottom, end.bottom)
      const selectionTop = Math.min(start.top, end.top)
      const popoverHeight = 56
      const gap = 8

      if (selectionBottom + gap + popoverHeight <= availableBottom) {
        position = { left: start.left, top: selectionBottom + gap }
      } else if (selectionTop - gap - popoverHeight >= bounds.offsetTop + 8) {
        position = { left: start.left, top: selectionTop - gap - popoverHeight }
      } else {
        position = { left: start.left, top: Math.max(bounds.offsetTop + 8, availableBottom - popoverHeight) }
      }
    }
    const nextToolbar: InlineLinkToolbarState = {
      href: existingHref ?? '',
      text: existing?.text ?? editor.state.doc.textBetween(range.from, range.to, ' '),
      anchor: null,
      anchorBottom: Math.max(start.bottom, end.bottom),
      startInEdit: true,
      range: { from: range.from, to: range.to },
      position,
      canEmbed: false,
    }
    inlineLinkToolbarRef.current = nextToolbar
    setInlineLinkToolbar(nextToolbar)
  }

  const setEditorLink = () => {
    const current = editor.getAttributes('link').href as string | undefined
    const url = window.prompt('Link URL', current ?? 'https://')
    if (url === null) return
    if (!url.trim()) editor.chain().focus().extendMarkRange('link').unsetLink().run()
    else editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run()
  }

  const exportDocx = async (download: boolean) => {
    try {
      const { createDocxBlob, downloadDocx } = await import('../../utils/docx')
      const blob = await createDocxBlob(documentTitle, editor.getJSON())
      setDocxBlob(blob)
      setDocxMessage(download ? 'DOCX downloaded.' : 'DOCX ready for backup.')
      if (download) downloadDocx(blob, documentTitle)
    } catch (error) {
      devLog('error', 'Could not export DOCX.', error)
      setDocxMessage('DOCX export failed.')
    }
  }

  const copyAsMarkdown = async () => {
    try {
      const markdown = documentToMyBookMarkdown(documentTitle, editor.getJSON(), { documentId: file.id })
      await navigator.clipboard?.writeText(markdown)
      setCopiedMarkdown(true)
      setDocxMessage('Markdown copied to clipboard.')
    } catch (error) {
      devLog('error', 'Could not copy Markdown.', error)
      setDocxMessage('Markdown copy failed.')
    }
  }

  const importDocumentFile = async (selectedFile: File) => {
    if (!isSupportedDocumentImport(selectedFile)) {
      setDocxMessage('Choose a supported Markdown, text, Word, HTML, or Rich Text file.')
      return
    }
    isImportingRef.current = true
    try {
      let statusMessage = ''
      if (/\.(?:md|markdown)$/i.test(selectedFile.name)) {
        const parsed = myBookMarkdownToDocument(await selectedFile.text())
        editor.commands.setContent(parsed)
        statusMessage = 'Markdown imported.'
      } else if (/\.txt$/i.test(selectedFile.name)) {
        editor.commands.setContent(cleanPastedHtml(plainTextToHtml(await selectedFile.text())))
        statusMessage = 'Text file imported.'
      } else if (/\.html?$/i.test(selectedFile.name)) {
        editor.commands.setContent(cleanPastedHtml(normalizeInlineFormatting(await selectedFile.text())))
        statusMessage = 'HTML imported.'
      } else if (/\.rtf$/i.test(selectedFile.name)) {
        const html = await convertRtfToHtml(await selectedFile.arrayBuffer())
        editor.commands.setContent(cleanPastedHtml(normalizeInlineFormatting(html)))
        statusMessage = 'Rich Text file imported.'
      } else {
        const mammoth = (await import('mammoth')).default
        const result = await mammoth.convertToHtml(
          { arrayBuffer: await selectedFile.arrayBuffer() },
          {
            convertImage: mammoth.images.imgElement(async (image: { contentType: string; read: (format: string) => Promise<string> }) => {
              const cleanType = ((image.contentType || '').trim().toLowerCase().split(';')[0] || '').trim()
              const isWebCompatible = Boolean(cleanType && /^(?:image\/(?:png|x-png|jpeg|pjpeg|jpg|gif|webp|svg\+xml|avif|bmp|ico|vnd\.microsoft\.icon))$/i.test(cleanType))
              if (!isWebCompatible) {
                return {
                  src: '',
                  alt: `[Unsupported format: ${cleanType.replace('image/', '') || 'vector drawing'}]`,
                }
              }
              try {
                const base64 = await image.read('base64')
                return {
                  src: `data:${cleanType};base64,${base64}`,
                }
              } catch {
                return {
                  src: '',
                  alt: '[Could not read embedded image]',
                }
              }
            }),
          }
        )
        editor.commands.setContent(cleanPastedHtml(normalizeInlineFormatting(result.value)))
        statusMessage = result.messages.length ? 'Word document imported with some formatting simplified.' : 'Word document imported.'
      }

      if (contentSyncTimerRef.current !== null) {
        window.clearTimeout(contentSyncTimerRef.current)
        contentSyncTimerRef.current = null
      }

      const nextJson = JSON.stringify(editor.getJSON())
      const targetId = file?.id ?? fileId
      const importedTitle = documentImportTitle(selectedFile.name)
      const folderId = file?.folderId ?? null
      const isUnique = await uniqueFileName(importedTitle, folderId, targetId)
      const finalTitle = isUnique ? importedTitle : await nextFileName(importedTitle, folderId)

      let savedTitle = finalTitle
      let updateResult = await fileRepository.update(targetId, {
        name: finalTitle,
        content: nextJson,
        syncStatus: isLocalWorkspace() ? 'local' : 'pending',
      })

      if (!updateResult.success) {
        updateResult = await fileRepository.update(targetId, {
          content: nextJson,
          syncStatus: isLocalWorkspace() ? 'local' : 'pending',
        })
        if (updateResult.success) {
          savedTitle = file?.name ?? title
        }
      }

      if (updateResult.success) {
        editorContentRef.current = nextJson
        lastImportedContentRef.current = nextJson
        replaceContent(nextJson, 'saved-locally')
        lastSavedTitleRef.current = savedTitle
        updateTitle(savedTitle)
        broadcastDocUpdate(targetId, nextJson, savedTitle)
      } else {
        setContent(nextJson)
        devLog('error', 'Could not save imported content to repository:', updateResult.error)
        statusMessage = `Content imported, but could not be saved to library: ${updateResult.error ?? 'Unknown error'}`
      }
      setDocxMessage(statusMessage)
    } catch (error) {
      devLog('error', 'Could not import document.', error)
      setDocxMessage('Document import failed.')
    } finally {
      isImportingRef.current = false
    }
  }
  importDocumentFileRef.current = importDocumentFile

  const insertImageFile = async (selectedFile: File) => {
    try {
      if (!selectedFile.type.startsWith('image/')) {
        setDocxMessage('Please choose an image file.')
        return
      }
      if (selectedFile.size > 5 * 1024 * 1024) {
        setDocxMessage('Image is too large. Choose an image under 5 MB.')
        return
      }
      const src = await compressImageFile(selectedFile)
      editor.chain().focus().insertContent([imageBlockNode(src, selectedFile.name.replace(/\.[^.]+$/u, '')), { type: 'paragraph' }]).run()
      setDocxMessage('Image inserted.')
    } catch (error) {
      devLog('error', 'Could not insert image.', error)
      setDocxMessage('Image insert failed.')
    }
  }

  const insertAttachmentFile = async (selectedFile: File) => {
    try {
      if (selectedFile.size > 10 * 1024 * 1024) {
        setDocxMessage('File is too large. Choose a file under 10 MB.')
        return
      }
      const src = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result ?? ''))
        reader.onerror = () => reject(reader.error ?? new Error('File read failed.'))
        reader.readAsDataURL(selectedFile)
      })
      editor.chain().focus().insertContent([fileAttachmentNode(src, selectedFile.name, selectedFile.type, selectedFile.size), { type: 'paragraph' }]).run()
      setDocxMessage('File attached.')
    } catch (error) {
      devLog('error', 'Could not attach file.', error)
      setDocxMessage('File attachment failed.')
    }
  }

  const handleDocumentAction = (key: Key) => {
    const action = String(key)
    if (action === 'save') void saveAll()
    else if (action === 'backup') void backupNow()
    else if (action === 'copy-link') void copyDriveLink()
    else if (action === 'print') handlePrintRef.current()
    else if (action === 'export-pdf') void exportPdf()
    else if (action === 'export-markdown') void copyAsMarkdown()
    else if (action === 'download-docx') void exportDocx(true)
    else if (action === 'prepare-docx') void exportDocx(false)
    else if (action === 'open-drive' && file.driveFileId) void openDriveFileInBrowser(file.driveFileId)
    else if (action === 'import') importInputRef.current?.click()
    else if (action === 'duplicate') void duplicateDocument()
    else if (action === 'undo') {
      try {
        editor.chain().focus().undo().run()
      } catch (err) {
        console.warn('[Editor] Intercepted undo error:', err)
      }
    }
    else if (action === 'redo') editor.chain().focus().redo().run()
    else if (action === 'clear') editor.chain().focus().unsetAllMarks().clearNodes().run()
    else if (action === 'link') setEditorLink()
    else if (action === 'callout') editor.chain().focus().insertContent(calloutNode()).run()
    else if (action === 'toggle') editor.chain().focus().insertContent(toggleBlockNode()).run()
    else if (action === 'image') openImagePicker()
    else if (action === 'file') openFilePicker()
    else if (action === 'table') editor.chain().focus().insertTable({ rows: 2, cols: 2, withHeaderRow: false }).run()
    else if (action === 'hr') editor.chain().focus().setHorizontalRule().insertContent({ type: 'paragraph' }).run()
    else if (action === 'paragraph') editor.chain().focus().setParagraph().run()
    else if (action === 'h1') editor.chain().focus().setHeading({ level: 1 }).run()
    else if (action === 'h2') editor.chain().focus().setHeading({ level: 2 }).run()
    else if (action === 'h3') editor.chain().focus().setHeading({ level: 3 }).run()
      else if (action === 'h4') editor.chain().focus().setHeading({ level: 4 }).run()
    else if (action === 'bold') editor.chain().focus().toggleBold().run()
    else if (action === 'italic') editor.chain().focus().toggleItalic().run()
    else if (action === 'underline') editor.chain().focus().toggleUnderline().run()
    else if (action === 'strike') editor.chain().focus().toggleStrike().run()
    else if (action === 'code') editor.chain().focus().toggleCode().run()
    else if (action === 'code-block') {
      const { from, to } = editor.state.selection
      runSlashCommand(editor, 'code-block', { from, to })
    }
    else if (action === 'quote') {
      const { from, to } = editor.state.selection
      runSlashCommand(editor, 'quote', { from, to })
    }
    else if (action === 'bullet') editor.chain().focus().toggleBulletList().run()
    else if (action === 'numbered') editor.chain().focus().toggleOrderedList().run()
    else if (action === 'task') editor.chain().focus().toggleTaskList().run()
    else if (action === 'page-width') setDocumentViewMode(false)
    else if (action === 'full-width') setDocumentViewMode(true)
    else if (action.startsWith('zoom-')) setZoom(Number(action.replace('zoom-', '')))
    else if (action === 'delete') setIsDeleteDialogOpen(true)
    else void close()
  }

  const runSelectedSlashCommand = (commandId: string, menu: SlashMenuState) => {
    runSlashCommand(editor, commandId, menu.range)
    slashMenuRef.current = null
    setSlashMenu(null)
  }

  const insertBlock = (commandId: string, blockTarget?: BlockTarget | null) => {
    const focusAndScrollActiveBlock = () => {
      window.requestAnimationFrame(() => {
        if (!editor.isDestroyed) {
          editor.commands.focus()
          try {
            const coords = editor.view.coordsAtPos(editor.state.selection.from)
            const toolbarEl = document.querySelector('.mybook-mobile-document-toolbar')
            const toolbarTop = toolbarEl instanceof HTMLElement
              ? toolbarEl.getBoundingClientRect().top
              : (window.innerHeight - 70)
            const overlap = coords.bottom - (toolbarTop - 24)
            if (overlap > 0) {
              window.scrollBy({ top: overlap, behavior: 'smooth' })
            }
          } catch {
            editor.commands.scrollIntoView()
          }
        }
      })
    }

    const activeSlashMenu = slashMenuRef.current
    if (activeSlashMenu) {
      runSelectedSlashCommand(commandId, activeSlashMenu)
      if (!commandId.startsWith('toggle')) {
        focusAndScrollActiveBlock()
      }
      return
    }

    const { selection } = editor.state
    const hasSelection = !selection.empty

    if (commandId === 'inline-code') {
      editor.chain().focus().toggleCode().run()
      return
    }

    if (isFormatCommand(commandId)) {
      if (hasSelection) {
        convertSelectedBlocks(editor, commandId)
        if (!commandId.startsWith('toggle')) {
          focusAndScrollActiveBlock()
        }
        return
      }
      if (blockTarget) {
        convertSelectedBlocks(editor, commandId, blockTarget)
        if (!commandId.startsWith('toggle')) {
          focusAndScrollActiveBlock()
        }
        return
      }
      convertSelectedBlocks(editor, commandId)
      if (!commandId.startsWith('toggle')) {
        focusAndScrollActiveBlock()
      }
      return
    }

    if (blockTarget && !hasSelection) {
      const doc = editor.state.doc
      const targetNode = doc.nodeAt(blockTarget.pos) ?? blockTarget.node
      const targetPos = blockTarget.pos
      const isEmpty = targetNode.isTextblock && targetNode.content.size === 0

      if (commandId === 'date-time' && targetNode.isTextblock) {
        const insertPos = targetPos + targetNode.nodeSize - 1
        // The menu click moves DOM focus away from ProseMirror. Focus first so
        // the following selection dispatch becomes the editor's active caret.
        editor.view.focus()
        editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, insertPos)))
        runSlashCommand(editor, commandId, { from: insertPos, to: insertPos })
        focusAndScrollActiveBlock()
        return
      }

      if (['image', 'video', 'audio', 'file', 'document-link'].includes(commandId)) {
        if (isEmpty) {
          editor.chain().focus().setTextSelection(targetPos + 1).run()
          runSlashCommand(editor, commandId, { from: targetPos + 1, to: targetPos + 1 })
        } else {
          const insertPos = targetPos + targetNode.nodeSize
          editor.chain().focus().insertContentAt(insertPos, { type: 'paragraph' }).setTextSelection(insertPos + 1).run()
          runSlashCommand(editor, commandId, { from: insertPos + 1, to: insertPos + 1 })
        }
        return
      }

      if (isEmpty) {
        const nodeEnd = targetPos + targetNode.nodeSize
        editor.chain().focus().deleteRange({ from: targetPos, to: nodeEnd }).run()
        runSlashCommand(editor, commandId, { from: targetPos, to: targetPos })
        if (!commandId.startsWith('toggle')) {
          focusAndScrollActiveBlock()
        }
        return
      }

      const insertPos = targetPos + targetNode.nodeSize
      editor.chain().focus().setTextSelection(Math.min(insertPos, editor.state.doc.content.size)).run()
      runSlashCommand(editor, commandId, { from: insertPos, to: insertPos })
      if (!commandId.startsWith('toggle')) {
        focusAndScrollActiveBlock()
      }
      return
    }

    const { from, to } = editor.state.selection
    runSlashCommand(editor, commandId, { from, to })
    if (!commandId.startsWith('toggle')) {
      focusAndScrollActiveBlock()
    }
  }

  const pageScale = zoom / 100
  const zoomedIn = pageScale > 1
  const desktopPageWidth = '100%'
  const documentSurfaceClass = 'bg-[var(--app-surface)]'
  const documentPageClass = `mybook-document-page ${isFullWidth ? '' : 'mybook-document-page--continuous '}mx-auto min-h-[calc(100dvh-13rem)] w-full bg-[var(--app-surface)] px-6 pb-[55vh] pt-6 shadow-none sm:px-10 md:px-20 lg:px-28 md:pb-[55vh] md:pt-7`
  const placeholderTitle = 'Untitled'
  const validSavedTitle = file.name ? (titleInputValue(file.name) || placeholderTitle) : placeholderTitle
  const documentTitle = duplicateTitleFile ? validSavedTitle : (title.trim() || placeholderTitle)
  const localSaveStatusActive = status === 'editing' || status === 'saving-locally' || status === 'saved-locally'
  const editorStatus = localSaveStatusActive ? status : file.syncStatus
  const editorStatusWorkspace = file.workspaceType === 'local' || file.syncStatus === 'local' ? 'local' : 'drive'
  const setDocumentViewMode = (fullWidth: boolean) => {
    setIsFullWidth(fullWidth)
    window.localStorage.setItem(documentViewModeStorageKey, fullWidth ? 'full' : 'page')
  }
  const toggleDocumentFavorite = async () => {
    const result = await fileRepository.setFavorite(file.id, !file.isFavorite)
    if (!result.success) toast.add({ title: 'Could not update favorite', description: result.error, type: 'error', priority: 'low' })
  }

  const handlePrint = () => {
    const originalTitle = document.title
    const printTitle = documentTitle.trim() || 'Untitled'
    document.title = printTitle
    const restoreTitle = () => {
      document.title = originalTitle
      window.removeEventListener('afterprint', restoreTitle)
    }
    window.addEventListener('afterprint', restoreTitle)
    setTimeout(restoreTitle, 2000)
    window.print()
  }

  const exportPdf = async () => {
    try {
      const { createPdfBlob, downloadPdf } = await import('../../utils/pdf')
      const blob = await createPdfBlob(documentTitle, editor.view.dom)
      setDocxMessage('PDF downloaded.')
      downloadPdf(blob, documentTitle)
    } catch (error) {
      devLog('error', 'Could not export PDF.', error)
      setDocxMessage('PDF export failed.')
    }
  }

  handlePrintRef.current = handlePrint

  const folderPath = file.folderId ? getFolderPath(file.folderId, folders) : []
  const editorBreadcrumbs = [
    { label: 'Library', onPress: () => navigate('/folders') },
    ...folderPath.map((f) => ({ label: f.name, onPress: () => navigate(`/folders/${f.id}`) })),
    { label: documentTitle },
  ]

  return (
    <section className={`mybook-document-editor relative min-h-dvh w-full pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:pb-0 ${documentSurfaceClass}`}>
      <AppHeader
        className="print:hidden"
        leadingAction="sidebar"
        onBack={navigateBack}
        breadcrumbs={editorBreadcrumbs}
        hideBreadcrumbsOnMobile
        title={documentTitle}
        titleRef={pageTitleRef}
        onRename={true}
        onBreadcrumbRename={updateTitle}
        status={<EditorStatus status={editorStatus} workspace={editorStatusWorkspace} simplified />}
        addNewAction={false}
        shareAction={false}
        favoriteAction={true}
        isFavorite={file.isFavorite}
        onFavorite={() => void toggleDocumentFavorite()}
        lockAction={true}
        isLocked={isPageLocked}
        onLockToggle={() => void setPageLocked(!file.isLocked)}
        moreAction={true}
        moreTriggerRef={moreTriggerRef}
        moreMenuClassName="min-w-72"
        onMoreOpenChange={(open) => {
          if (!open) setMobileMoreSubmenu('main')
        }}
        moreContent={
          mobileMoreSubmenu === 'export' ? (
            <div className="flex flex-col animate-in fade-in slide-in-from-right-4 duration-150">
              <div className="mb-1 flex items-center gap-2 border-b border-[var(--app-border)] px-2 py-1.5">
                <button
                  type="button"
                  aria-label="Back to more options"
                  onClick={(e) => {
                    e.stopPropagation()
                    setMobileMoreSubmenu('main')
                  }}
                  className="flex size-7 items-center justify-center rounded-lg text-foreground transition hover:bg-[var(--app-subtle)]"
                >
                  <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} className="size-4" />
                </button>
                <span className="text-sm font-semibold text-foreground">Export to</span>
              </div>
              <DropdownMenuItem
                leadingIcon={<HugeiconsIcon icon={Pdf01Icon} strokeWidth={1.75} />}
                onClick={() => { void exportPdf(); setMobileMoreSubmenu('main') }}
              >
                PDF (.pdf)
              </DropdownMenuItem>
              <DropdownMenuItem
                closeOnClick={false}
                leadingIcon={<HugeiconsIcon icon={Copy02Icon} strokeWidth={1.75} />}
                trailingContent={
                  copiedMarkdown ? (
                    <HugeiconsIcon icon={Tick02Icon} strokeWidth={2} className="size-4 text-primary shrink-0" />
                  ) : null
                }
                onSelect={(event) => {
                  event.preventDefault()
                  void copyAsMarkdown()
                }}
                onClick={() => void copyAsMarkdown()}
                className="cursor-pointer"
              >
                {copiedMarkdown ? 'Copied' : 'Copy as Markdown'}
              </DropdownMenuItem>
              <DropdownMenuItem
                leadingIcon={<HugeiconsIcon icon={Doc01Icon} strokeWidth={1.75} />}
                onClick={() => { void exportDocx(true); setMobileMoreSubmenu('main') }}
              >
                Word (.docx)
              </DropdownMenuItem>
            </div>
          ) : (
            <>
              <DropdownMenuItem
                closeOnClick={false}
                leadingIcon={<HugeiconsIcon icon={FitToScreenIcon} strokeWidth={1.75} />}
                trailingContent={
                  <Switch aria-label="Full width" checked={isFullWidth} onClick={(e) => e.stopPropagation()} onCheckedChange={setDocumentViewMode} />
                }
                onSelect={(event) => event.preventDefault()}
                onClick={() => setDocumentViewMode(!isFullWidth)}
                className="hidden md:flex cursor-pointer"
              >
                Full width
              </DropdownMenuItem>
              <DropdownMenuItem
                closeOnClick={false}
                onSelect={(event) => event.preventDefault()}
                className="hidden md:flex items-center gap-2 cursor-default focus:bg-transparent"
              >
                <IconWrapper size="20" className="shrink-0">
                  <HugeiconsIcon icon={Search01Icon} strokeWidth={1.75} />
                </IconWrapper>
                <span className="shrink-0">Zoom</span>
                <Slider
                  size="sm"
                  aria-label="Zoom"
                  min={75}
                  max={150}
                  step={5}
                  value={[zoom]}
                  showValueTooltip={false}
                  onValueChange={(next) => setZoom(Array.isArray(next) ? (next[0] ?? 100) : next)}
                  className="flex-1"
                />
                <div className="flex shrink-0 items-center gap-1">
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          aria-label="Reset zoom to 100%"
                          disabled={zoom === 100}
                          onClick={(event) => {
                            event.stopPropagation()
                            setZoom(100)
                          }}
                        >
                          <HugeiconsIcon icon={ArrowReloadHorizontalIcon} strokeWidth={1.75} className="size-3.5" />
                        </Button>
                      }
                    />
                    <TooltipContent>Reset to 100%</TooltipContent>
                  </Tooltip>
                  <span className="w-9 text-right text-xs tabular-nums text-muted-foreground">{zoom}%</span>
                </div>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={isPageLocked}
                leadingIcon={<HugeiconsIcon icon={SearchReplaceIcon} strokeWidth={1.75} />}
                trailingContent={<Kbd className="hidden px-1.5 md:inline-flex group-data-disabled/dropdown-menu-item:opacity-50">{findShortcut}</Kbd>}
                onClick={() => setIsFindReplaceOpen(true)}
              >
                Find and replace
              </DropdownMenuItem>
              <DropdownMenuSeparator className="hidden md:block" />
              <DropdownMenuItem
                leadingIcon={<HugeiconsIcon icon={Copy01Icon} strokeWidth={1.75} />}
                trailingContent={<Kbd className="hidden px-1.5 md:inline-flex group-data-disabled/dropdown-menu-item:opacity-50">{duplicateShortcut}</Kbd>}
                onClick={() => void duplicateDocument()}
              >
                Duplicate
              </DropdownMenuItem>
              <DropdownMenuItem
                leadingIcon={<HugeiconsIcon icon={CopyIcon} strokeWidth={1.75} />}
                onClick={() => void copyDocumentContent()}
              >
                Copy content
              </DropdownMenuItem>
              <DropdownMenuItem
                leadingIcon={<HugeiconsIcon icon={FolderMoveInIcon} strokeWidth={1.75} />}
                trailingContent={<Kbd className="hidden px-1.5 md:inline-flex group-data-disabled/dropdown-menu-item:opacity-50">{moveShortcut}</Kbd>}
                onClick={() => setIsMoveToOpen(true)}
              >
                Move…
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={isPageLocked || !editor.can().chain().focus().undo().run()}
                leadingIcon={<HugeiconsIcon icon={Undo03Icon} strokeWidth={1.75} />}
                trailingContent={<Kbd className="hidden px-1.5 md:inline-flex group-data-disabled/dropdown-menu-item:opacity-50">{undoShortcut}</Kbd>}
                onClick={() => editor.chain().focus().undo().run()}
              >
                Undo
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={isPageLocked || !editor.can().chain().focus().redo().run()}
                leadingIcon={<HugeiconsIcon icon={Redo03Icon} strokeWidth={1.75} />}
                trailingContent={<Kbd className="hidden px-1.5 md:inline-flex group-data-disabled/dropdown-menu-item:opacity-50">{redoShortcut}</Kbd>}
                onClick={() => editor.chain().focus().redo().run()}
              >
                Redo
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={isPageLocked}
                leadingIcon={<HugeiconsIcon icon={Eraser01Icon} strokeWidth={1.75} />}
                onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
              >
                Clear formatting
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                leadingIcon={<HugeiconsIcon icon={PrinterIcon} strokeWidth={1.75} />}
                trailingContent={<Kbd className="hidden px-1.5 md:inline-flex group-data-disabled/dropdown-menu-item:opacity-50">{printShortcut}</Kbd>}
                onClick={handlePrint}
              >
                Print
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={isPageLocked}
                leadingIcon={<HugeiconsIcon icon={FileImportIcon} strokeWidth={1.75} />}
                onClick={() => importInputRef.current?.click()}
              >
                Import document
              </DropdownMenuItem>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger
                  leadingIcon={<HugeiconsIcon icon={FileExportIcon} strokeWidth={1.75} />}
                  className="hidden md:flex"
                >
                  Export to
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuItem
                    leadingIcon={<HugeiconsIcon icon={Pdf01Icon} strokeWidth={1.75} />}
                    onClick={() => void exportPdf()}
                  >
                    PDF (.pdf)
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    closeOnClick={false}
                    leadingIcon={<HugeiconsIcon icon={Copy02Icon} strokeWidth={1.75} />}
                    trailingContent={
                      copiedMarkdown ? (
                        <HugeiconsIcon icon={Tick02Icon} strokeWidth={2} className="size-4 text-primary shrink-0" />
                      ) : null
                    }
                    onSelect={(event) => {
                      event.preventDefault()
                      void copyAsMarkdown()
                    }}
                    onClick={() => void copyAsMarkdown()}
                    className="cursor-pointer"
                  >
                    {copiedMarkdown ? 'Copied' : 'Copy as Markdown'}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    leadingIcon={<HugeiconsIcon icon={Doc01Icon} strokeWidth={1.75} />}
                    onClick={() => void exportDocx(true)}
                  >
                    Word (.docx)
                  </DropdownMenuItem>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuItem
                closeOnClick={false}
                leadingIcon={<HugeiconsIcon icon={FileExportIcon} strokeWidth={1.75} />}
                trailingContent={<HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-4 text-muted-foreground" />}
                onSelect={(event) => {
                  event.preventDefault()
                  setMobileMoreSubmenu('export')
                }}
                onClick={() => setMobileMoreSubmenu('export')}
                className="md:hidden cursor-pointer"
              >
                Export to
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                leadingIcon={<HugeiconsIcon icon={Delete02Icon} strokeWidth={1.75} />}
                onClick={() => setIsDeleteDialogOpen(true)}
              >
                Delete
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {file.workspaceType === 'local' || file.syncStatus === 'local' ? <div className="px-2 py-1.5 text-xs text-muted-foreground">Local</div> : <div className="flex items-center justify-between px-2 py-1.5 text-xs text-muted-foreground"><span>{file.syncStatus === 'backing-up' ? 'Syncing…' : file.syncStatus === 'backed-up' ? 'Synced with cloud' : file.syncStatus === 'failed' ? 'Sync failed' : file.syncStatus === 'offline' ? 'Offline · saved locally' : 'Waiting to sync'}</span><button type="button" aria-label="Sync now" title="Sync now" disabled={file.syncStatus === 'backing-up'} onClick={() => void backupNow()} className="rounded p-1 text-foreground hover:bg-accent disabled:opacity-50"><ArrowPathIcon className={`size-4 ${file.syncStatus === 'backing-up' ? 'animate-spin' : ''}`} /></button></div>}
              <div className="px-2 pb-1 text-xs text-muted-foreground">
                <span>Created {new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(file.createdAt))}</span>
              </div>
              <DocumentTextCounts editor={editor} />
            </>
          )
        }
      />
      <div ref={findBarAnchorRef} className="sticky top-[57px] md:top-[65px] z-50 h-0 overflow-visible">
        <FindReplaceDialog editor={editor} open={isFindReplaceOpen} onOpenChange={setIsFindReplaceOpen} focusTrigger={findFocusTrigger} />
      </div>
      <nav aria-label="Desktop document commands" className="hidden">
        <DesktopMenu label="Document">
          <Dropdown.Menu aria-label="Document menu" onAction={handleDocumentAction}>
            <Dropdown.Item id="save">Save now</Dropdown.Item>
            <Dropdown.Item id="backup">Sync now</Dropdown.Item>
            <Dropdown.Item id="print">Print</Dropdown.Item>
            <Dropdown.Item id="import">Import document</Dropdown.Item>
            <Dropdown.Item id="duplicate">Duplicate</Dropdown.Item>
            <Dropdown.Item id="export-pdf">Export PDF</Dropdown.Item>
            <Dropdown.Item id="export-markdown">Copy as Markdown</Dropdown.Item>
            <Dropdown.Item id="download-docx">Download DOCX</Dropdown.Item>
            <Dropdown.Item id="prepare-docx">Prepare DOCX</Dropdown.Item>
            <Dropdown.Item id="delete" variant="danger">Move to Trash</Dropdown.Item>
            <Dropdown.Item id="close">Close document</Dropdown.Item>
          </Dropdown.Menu>
        </DesktopMenu>
        <DesktopMenu label="Edit">
          <Dropdown.Menu aria-label="Edit menu" onAction={handleDocumentAction}>
            <Dropdown.Item id="undo" isDisabled={!editor.can().chain().focus().undo().run()}>Undo</Dropdown.Item>
            <Dropdown.Item id="redo" isDisabled={!editor.can().chain().focus().redo().run()}>Redo</Dropdown.Item>
            <Dropdown.Item id="clear" isDisabled={!editor.can().chain().focus().unsetAllMarks().clearNodes().run()}>Clear formatting</Dropdown.Item>
          </Dropdown.Menu>
        </DesktopMenu>
        <DesktopMenu label="View">
          <Dropdown.Menu aria-label="View menu" onAction={handleDocumentAction}>
            <Dropdown.Item id="page-width">Page width</Dropdown.Item>
            <Dropdown.Item id="full-width">Full width</Dropdown.Item>
            <Dropdown.Item id="zoom-75">Zoom 75%</Dropdown.Item>
            <Dropdown.Item id="zoom-100">Zoom 100%</Dropdown.Item>
            <Dropdown.Item id="zoom-125">Zoom 125%</Dropdown.Item>
            <Dropdown.Item id="zoom-150">Zoom 150%</Dropdown.Item>
            <Dropdown.Item id="open-drive" isDisabled={!file.driveFileId}>Open backup in Drive</Dropdown.Item>
            <Dropdown.Item id="copy-link" isDisabled={!file.driveFileId}>Copy backup link</Dropdown.Item>
          </Dropdown.Menu>
        </DesktopMenu>
        <DesktopMenu label="Insert">
          <Dropdown.Menu aria-label="Insert menu" onAction={handleDocumentAction}>
            <Dropdown.Item id="link">Link</Dropdown.Item>
            <Dropdown.Item id="callout">Callout</Dropdown.Item>
            <Dropdown.Item id="toggle">Toggle</Dropdown.Item>
            <Dropdown.Item id="image">Image</Dropdown.Item>
            <Dropdown.Item id="file">File attachment</Dropdown.Item>
            <Dropdown.Item id="table" isDisabled={!editor.can().chain().focus().insertTable({ rows: 2, cols: 2, withHeaderRow: false }).run()}>Basic Table</Dropdown.Item>
            <Dropdown.Item id="hr" isDisabled={!editor.can().chain().focus().setHorizontalRule().run()}>Horizontal rule</Dropdown.Item>
          </Dropdown.Menu>
        </DesktopMenu>
        <DesktopMenu label="Format">
          <Dropdown.Menu aria-label="Format menu" onAction={handleDocumentAction}>
            <Dropdown.Item id="paragraph">Paragraph</Dropdown.Item>
            <Dropdown.Item id="h1">Heading 1</Dropdown.Item>
            <Dropdown.Item id="h2">Heading 2</Dropdown.Item>
            <Dropdown.Item id="h3">Heading 3</Dropdown.Item>
            <Dropdown.Item id="h4">Heading 4</Dropdown.Item>
            <Dropdown.Item id="bold">Bold</Dropdown.Item>
            <Dropdown.Item id="italic">Italic</Dropdown.Item>
            <Dropdown.Item id="underline">Underline</Dropdown.Item>
            <Dropdown.Item id="strike">Strikethrough</Dropdown.Item>
            <Dropdown.Item id="code">Inline code</Dropdown.Item>
            <Dropdown.Item id="code-block">Code block</Dropdown.Item>
            <Dropdown.Item id="quote">Quote</Dropdown.Item>
            <Dropdown.Item id="bullet">Bulleted list</Dropdown.Item>
            <Dropdown.Item id="numbered">Numbered list</Dropdown.Item>
            <Dropdown.Item id="task">To-do list</Dropdown.Item>
          </Dropdown.Menu>
        </DesktopMenu>
        <div className="ml-auto hidden items-center gap-2 text-sm text-muted-foreground lg:flex" role="group" aria-label="Document view controls">
          <button
            type="button"
            aria-pressed={!isFullWidth}
            onClick={() => setDocumentViewMode(false)}
            className={`h-8 rounded-[8px] px-3 font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${!isFullWidth ? 'bg-primary text-primary-foreground' : 'hover:bg-[var(--app-subtle)] hover:text-foreground'}`}
          >
            Page
          </button>
          <button
            type="button"
            aria-pressed={isFullWidth}
            onClick={() => setDocumentViewMode(true)}
            className={`h-8 rounded-[8px] px-3 font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${isFullWidth ? 'bg-primary text-primary-foreground' : 'hover:bg-[var(--app-subtle)] hover:text-foreground'}`}
          >
            Full
          </button>
          <label className="sr-only" htmlFor="document-zoom">Document zoom</label>
          <select
            id="document-zoom"
            aria-label="Document zoom"
            value={zoom}
            onChange={(event) => setZoom(Number(event.target.value))}
            className="h-8 rounded-[8px] border border-[var(--app-border)] bg-[var(--app-surface)] px-2 text-sm font-medium text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <option value={75}>75%</option>
            <option value={100}>100%</option>
            <option value={125}>125%</option>
            <option value={150}>150%</option>
          </select>
        </div>
      </nav>
      <div className="hidden"><DocumentToolbar editor={editor} onInsertFile={openFilePicker} onInsertImage={openImagePicker} onInsertBlock={insertBlock} variant="desktop" /></div>
      <input ref={importInputRef} type="file" accept=".md,.markdown,.mybook.md,.txt,.docx,.html,.htm,.rtf,text/markdown,text/plain,text/html,application/rtf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="sr-only" aria-label="Import document file" onChange={(event) => { const selectedFile = event.target.files?.[0]; if (selectedFile) void importDocumentFile(selectedFile); event.target.value = '' }} />
      <input ref={fileInputRef} type="file" className="sr-only" aria-label="Attach file" onChange={(event) => { const selectedFile = event.target.files?.[0]; if (selectedFile) void insertAttachmentFile(selectedFile); event.target.value = '' }} />
      <input ref={imageInputRef} type="file" accept="image/*" className="sr-only" aria-label="Insert image" onChange={(event) => { const selectedFile = event.target.files?.[0]; if (selectedFile) void insertImageFile(selectedFile); event.target.value = '' }} />
      {docxMessage ? <p role="status" className="print:hidden mx-auto mt-3 max-w-3xl px-4 text-sm text-muted-foreground sm:px-6">{docxMessage}<span className="sr-only">{docxBlob ? ` Export size ${docxBlob.size} bytes.` : ''}</span></p> : null}
      <div
        className={`mybook-document-canvas w-full ${zoomedIn ? '' : 'overflow-x-clip'} px-0 py-0`}
        onMouseDownCapture={(event) => {
          const target = event.target
          if (!(target instanceof Element)) return
          if (isEditorInteractiveTarget(target) || (target.closest('[contenteditable="true"]') && !editor.view.dom.contains(target))) {
            blankOverlayRef.current?.remove()
            blankOverlayRef.current = null
            blankSelectionRangeRef.current = null
            return
          }
          if (!target.closest('.tableWrapper')) clearTableSelection(editor)
          const isInsideEditor = editor.view.dom.contains(target)
          if (isInsideEditor && !isBlankEditorPoint(editor, target)) {
            blankOverlayRef.current?.remove()
            blankOverlayRef.current = null
            blankSelectionRangeRef.current = null
            clearBlankBlockHighlight(editor)
            return
          }
          keepEditorFocusedOnBlankClick(editor, event.nativeEvent)
          blankOverlayRef.current?.remove()
          blankOverlayRef.current = null
          blankSelectionRangeRef.current = null
          const startY = event.clientY
          let overlay: HTMLDivElement | null = null
          let isDraggingBlankArea = false
          const updateHead = (moveEvent: MouseEvent) => {
            if (!isDraggingBlankArea && Math.hypot(moveEvent.clientX - event.clientX, moveEvent.clientY - event.clientY) < 4) return
            if (!isDraggingBlankArea) {
              isDraggingBlankArea = true
              moveEvent.preventDefault()
              document.getSelection()?.removeAllRanges()
              editor.view.focus()
            }
            overlay?.remove()
            overlay = createBlankBlockOverlay(editor, startY, moveEvent.clientY)
            blankOverlayRef.current = overlay
            blankSelectionRangeRef.current = blockDocumentRangeBetweenY(editor, startY, moveEvent.clientY)
          }
          const finish = () => {
            window.removeEventListener('mousemove', updateHead)
            window.removeEventListener('mouseup', finish)
          }
          window.addEventListener('mousemove', updateHead)
          window.addEventListener('mouseup', finish, { once: true })
          return
        }}
      >
        <div
          className={documentPageClass}
          style={{
            maxWidth: isFullWidth ? '100%' : '900px',
            width: desktopPageWidth,
          }}
        >
          <div
            className="mybook-document-zoom-frame"
            data-zoomed={zoomedIn ? 'true' : undefined}
            style={zoomedIn ? { width: `${pageScale * 100}%`, height: zoomContentHeight ? zoomContentHeight * pageScale : undefined } : undefined}
          >
          <div
            ref={zoomContentRef}
            className="mybook-document-scale min-w-0 origin-top"
            style={{
              maxWidth: 'none',
              transform: `scale(${pageScale})`,
              transformOrigin: zoomedIn ? 'top left' : 'top center',
              width: zoomedIn ? `${100 / pageScale}%` : '100%',
            }}
          >
            <DocumentLinkProvider
              currentFileId={file.id}
              files={files}
              openDocument={(targetId) => {
                const target = files.find((item) => item.id === targetId)
                navigate(target?.type === 'spreadsheet' ? `/spreadsheet/${targetId}` : `/document/${targetId}`)
              }}
            >
              {file.syncConflict && file.syncConflict.versionId !== resolvedConflictVersionId ? (
                <SyncConflictBanner
                  file={file}
                  conflictVersionId={file.syncConflict.versionId}
                  localContent={editorContentRef.current ?? file.content}
                  remoteModifiedTime={file.syncConflict.remoteModifiedTime}
                  isUnsaved={contentSyncTimerRef.current !== null}
                  onKeepMine={async () => {
                    const conflictVersionId = file.syncConflict?.versionId
                    const remoteModifiedTime = file.syncConflict?.remoteModifiedTime
                    const remoteVersion = conflictVersionId ? await db.fileVersions.get(conflictVersionId) : null
                    const remoteContent = remoteVersion?.content
                    if (pendingRetryTimerRef.current !== null) {
                      window.clearTimeout(pendingRetryTimerRef.current)
                      pendingRetryTimerRef.current = null
                    }
                    pendingRemotePatchRef.current = null
                    flushContentSync()
                    await waitForPendingSave()
                    const kept = await keepLocalVersion(file.id, conflictVersionId, editorContentRef.current, remoteModifiedTime)
                    if (kept) {
                      if (remoteContent) {
                        lastProcessedRemoteContentRef.current = remoteContent
                      }
                      const resolvedId = file.syncConflict?.versionId ?? conflictVersionId
                      if (resolvedId) {
                        setResolvedConflictVersionId(resolvedId)
                        broadcastDocUpdate(file.id, editorContentRef.current, titleRef.current)
                      }
                    }
                    return kept
                  }}
                  onUseRemote={async () => {
                    const conflictVersionId = file.syncConflict?.versionId
                    const remoteModifiedTime = file.syncConflict?.remoteModifiedTime
                    if (pendingRetryTimerRef.current !== null) {
                      window.clearTimeout(pendingRetryTimerRef.current)
                      pendingRetryTimerRef.current = null
                    }
                    pendingRemotePatchRef.current = null
                    flushContentSync()
                    await waitForPendingSave()
                    const applied = await applyRemoteVersion(file.id, conflictVersionId, remoteModifiedTime)
                    if (applied) {
                      const resolvedId = file.syncConflict?.versionId ?? conflictVersionId
                      if (resolvedId) {
                        setResolvedConflictVersionId(resolvedId)
                      }
                      const updated = await fileRepository.get(file.id)
                      if (updated.data) {
                        lastProcessedRemoteContentRef.current = updated.data.content
                        replaceContent(updated.data.content, 'backed-up')
                        const currentEditor = editorRef.current
                        if (currentEditor && !currentEditor.isDestroyed) {
                          const patchRes = applyRemoteDocumentPatch(currentEditor, updated.data.content)
                          if (!patchRes.applied) {
                            currentEditor.commands.setContent(parseContent(updated.data.content), { emitUpdate: false })
                          }
                        }
                        editorContentRef.current = updated.data.content
                        broadcastDocUpdate(file.id, updated.data.content, titleRef.current)
                      }
                    }
                    return applied
                  }}
                  onMerge={async (mergedContent: string) => {
                    const conflictVersionId = file.syncConflict?.versionId
                    const remoteModifiedTime = file.syncConflict?.remoteModifiedTime
                    if (pendingRetryTimerRef.current !== null) {
                      window.clearTimeout(pendingRetryTimerRef.current)
                      pendingRetryTimerRef.current = null
                    }
                    pendingRemotePatchRef.current = null
                    flushContentSync()
                    await waitForPendingSave()
                    const merged = await mergeConflictVersions(file.id, mergedContent, conflictVersionId, remoteModifiedTime)
                    if (merged) {
                      lastProcessedRemoteContentRef.current = mergedContent
                      const resolvedId = file.syncConflict?.versionId ?? conflictVersionId
                      if (resolvedId) {
                        setResolvedConflictVersionId(resolvedId)
                      }
                      replaceContent(mergedContent, 'saved-locally')
                      const currentEditor = editorRef.current
                      if (currentEditor && !currentEditor.isDestroyed) {
                        const patchRes = applyRemoteDocumentPatch(currentEditor, mergedContent)
                        if (!patchRes.applied) {
                          currentEditor.commands.setContent(parseContent(mergedContent), { emitUpdate: false })
                        }
                      }
                      editorContentRef.current = mergedContent
                      broadcastDocUpdate(file.id, mergedContent, titleRef.current)
                    }
                    return merged
                  }}
                />
              ) : null}
              <div className="relative mb-5">
                {duplicateTitleWarning ? (
                  <p
                    role="alert"
                    id="page-document-title-duplicate-error"
                    className="absolute bottom-full left-0 z-10 mb-1.5 flex max-w-full items-center gap-1.5 text-xs font-medium text-destructive pointer-events-none"
                  >
                    <ExclamationCircleIcon className="size-4 shrink-0 text-destructive" aria-hidden="true" />
                    <span className="truncate">{duplicateTitleWarning}</span>
                  </p>
                ) : null}
                <label htmlFor="page-document-title" className="sr-only">Page title</label>
                <h1 className="hidden print:block text-[34px] font-extrabold leading-[40px] text-black mb-4">
                  {title.trim() || placeholderTitle}
                </h1>
                <textarea
                  ref={pageTitleRef}
                  id="page-document-title"
                  value={title}
                  rows={1}
                  placeholder={placeholderTitle}
                  aria-invalid={Boolean(duplicateTitleWarning)}
                  aria-describedby={duplicateTitleWarning ? 'page-document-title-duplicate-error' : undefined}
                  onFocus={(event) => {
                    const titleElement = event.currentTarget
                    window.requestAnimationFrame(() => titleElement.setSelectionRange(0, 0))
                  }}
                  onChange={(event) => updateTitle(event.target.value.replace(/\r?\n/g, ' '))}
                  onBlur={() => void saveTitle()}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter') return
                    event.preventDefault()
                    const firstNode = editor.state.doc.firstChild
                    const isFirstNodeEmptyParagraph = firstNode?.type.name === 'paragraph' && firstNode.content.size === 0
                    if (isFirstNodeEmptyParagraph) {
                      editor.chain().focus('start').run()
                    } else {
                      editor.chain().focus().insertContentAt(0, { type: 'paragraph' }).setTextSelection(1).run()
                    }
                  }}
                  className={`block print:hidden min-h-[36px] sm:min-h-[40px] w-full resize-none overflow-hidden border-0 bg-transparent p-0 text-[28px] font-extrabold leading-[36px] tracking-normal outline-none placeholder:text-muted-foreground placeholder:opacity-60 focus-visible:ring-0 sm:text-[34px] sm:leading-[40px] ${duplicateTitleWarning ? 'text-destructive' : 'text-foreground'}`}
                  aria-label="Page title"
                />
              </div>
              <EditorContent editor={editor} />
            </DocumentLinkProvider>
          </div>
          </div>
        </div>
      </div>
      {slashMenu && !isMobile ? (
        <SlashCommandMenu
          editor={editor}
          menu={slashMenu}
          selectedIndex={slashSelectedIndex}
          onSelectIndex={(index) => {
            slashSelectedIndexRef.current = index
            setSlashSelectedIndex(index)
          }}
          onRun={(command) => runSelectedSlashCommand(command.id, slashMenu)}
        />
      ) : null}
      {mentionMenu ? <MentionSuggestionMenu menu={mentionMenu} isMobile={isMobile} selectedIndex={mentionSelectedIndex} onSelectedIndexChange={(index) => {
        mentionSelectedIndexRef.current = index
        setMentionSelectedIndex(index)
      }} onSelect={(commandId) => {
        runSlashCommand(editor, commandId, mentionMenu.range)
        mentionMenuRef.current = null
        setMentionMenu(null)
      }} onClose={() => {
        mentionMenuRef.current = null
        setMentionMenu(null)
      }} /> : null}
      {pasteAsMenu ? <PasteAsMenu menu={pasteAsMenu} onChoose={choosePasteAs} onClose={closePasteAsMenu} /> : null}
      <MoveItemDialog
        isOpen={isMoveToOpen}
        itemKind="file"
        itemName={file.name}
        folders={folders}
        disabledFolderIds={file.folderId === null ? ['root'] : [file.folderId]}
        onClose={() => setIsMoveToOpen(false)}
        onMove={moveDocument}
        onCreateFolder={(name, parentId) => folderRepository.create(name, parentId)}
      />
      {inlineLinkToolbar ? <InlineLinkToolbar key={`${inlineLinkToolbar.range.from}-${inlineLinkToolbar.range.to}-${inlineLinkToolbar.startInEdit ? 'edit' : 'hover'}`} toolbar={inlineLinkToolbar} onAction={runInlineLinkAction} onClose={closeInlineLinkToolbar} /> : null}
      {!isPageLocked && !isMobile ? (
        <SelectionFormattingToolbar
          editor={editor}
          onInsertBlock={(commandId) => insertBlock(commandId)}
          onEditLink={openSelectionLinkEditor}
          linkEditorOpen={Boolean(inlineLinkToolbar?.startInEdit)}
          fileId={file.id}
          languageId={file.writingLanguage}
        />
      ) : null}
      {!isPageLocked && isMobile && ENABLE_AI_WRITING_ASSISTANT ? (
        <MobileSelectionAiBar
          ref={mobileSelectionAiRef}
          editor={editor}
          fileId={file.id}
          languageId={file.writingLanguage}
        />
      ) : null}
      {!isPageLocked && isHoverBlockControlsAvailable ? <EditorBlockControls editor={editor} onInsertBlock={insertBlock} /> : null}
      {!isPageLocked ? <TableActionsMenu editor={editor} /> : null}
      {!isPageLocked ? <ChecklistActionsMenu editor={editor} /> : null}
      {documentLinkPicker ? (
        <DocumentLinkPicker
          currentFileId={file.id}
          files={files}
          folders={folders}
          position={documentLinkPicker.position}
          rect={documentLinkPicker.rect}
          query={documentLinkPicker.query}
          selectedIndex={documentLinkSelectedIndex}
          onSelectIndex={(index) => {
            documentLinkSelectedIndexRef.current = index
            setDocumentLinkSelectedIndex(index)
          }}
          onClose={closeDocumentLinkPicker}
          onSelect={insertDocumentLink}
        />
      ) : null}
      {imagePicker ? (
        <ImageBlockPicker
          position={imagePicker.position}
          onClose={closeImagePicker}
          onInsert={handleInsertImage}
        />
      ) : null}
      {videoPicker ? (
        <VideoBlockPicker
          position={videoPicker.position}
          onClose={closeVideoPicker}
          onInsert={handleInsertVideo}
        />
      ) : null}
      {audioPicker ? (
        <AudioBlockPicker
          position={audioPicker.position}
          onClose={closeAudioPicker}
          onInsert={handleInsertAudio}
        />
      ) : null}
      {filePicker ? (
        <FileBlockPicker
          position={filePicker.position}
          onClose={closeFilePicker}
          onInsert={handleInsertFile}
          onEmbedContent={handleEmbedContent}
        />
      ) : null}
      {!isPageLocked ? <DocumentToolbar editor={editor} onInsertFile={openFilePicker} onInsertImage={openImagePicker} onInsertBlock={insertBlock} onEditLink={openSelectionLinkEditor} onOpenAiActions={() => mobileSelectionAiRef.current?.open()} variant="mobile" /> : null}
      <DeleteFileDialog
        isOpen={isDeleteDialogOpen}
        fileName={documentTitle}
        onClose={() => setIsDeleteDialogOpen(false)}
        onConfirm={() => { void deleteDocument() }}
      />
    </section>
  )
}
