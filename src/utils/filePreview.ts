import type { MyBookFile } from '../types/files'

interface TiptapNode {
  text?: unknown
  content?: unknown
}

function extractNodeText(node: unknown): string {
  if (!node || typeof node !== 'object') return ''
  const { text, content } = node as TiptapNode
  if (typeof text === 'string') return text
  if (!Array.isArray(content)) return ''
  return content.map(extractNodeText).join('')
}

function firstNonEmptyBlockText(node: unknown): string {
  if (!node || typeof node !== 'object') return ''
  const { text, content } = node as TiptapNode
  if (typeof text === 'string') return text.trim()
  if (!Array.isArray(content)) return ''

  for (const child of content) {
    const childText = extractNodeText(child).trim()
    if (childText) return childText
  }
  return ''
}

/**
 * Extracts the first non-empty line/block from a file for grid card previews,
 * falling back to "Empty" when the document has no text.
 */
export function getFilePreviewText(file: Pick<MyBookFile, 'content' | 'type'>): string {
  const raw = file.content?.trim()
  if (!raw) return 'Empty'

  if (file.type === 'spreadsheet') {
    return 'Spreadsheet'
  }

  try {
    const parsed = JSON.parse(raw) as unknown
    const text = firstNonEmptyBlockText(parsed)
    return text || 'Empty'
  } catch {
    const firstLine = raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find(Boolean)
    return firstLine || 'Empty'
  }
}
