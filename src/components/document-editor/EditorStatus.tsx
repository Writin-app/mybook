import { CloudCheckIcon, Loading03Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'

import { cn } from '../../lib/utils'
import type { EditorSaveStatus } from '../../types/files'
import { Badge } from '../ui/badge'

type EditorStatusWorkspace = 'local' | 'drive'

function editorStatusLabel(status: EditorSaveStatus, workspace: EditorStatusWorkspace, simplified: boolean) {
  if (!simplified) {
    if (status === 'editing' || status === 'saving-locally') return 'Saving…'
    if (workspace === 'local') {
      if (status === 'failed') return "Couldn't save"
      return 'Saved'
    }
    if (status === 'saved-locally' || status === 'pending') return 'Saved locally'
    if (status === 'backing-up') return 'Syncing…'
    if (status === 'backed-up') return 'Synced'
    if (status === 'failed') return 'Saved locally · Sync failed'
    if (status === 'offline') return 'Saved locally · Offline'
    return 'Saved'
  }
  if (status === 'editing' || status === 'saving-locally' || status === 'backing-up') return 'Saving…'
  if (workspace === 'local' && status === 'failed') return "Couldn't save"
  return 'Saved'
}

export function EditorStatus({
  status,
  workspace = 'drive',
  onRetry,
  simplified = false,
}: {
  status: EditorSaveStatus
  workspace?: EditorStatusWorkspace
  onRetry?: () => void
  simplified?: boolean
}) {
  const label = editorStatusLabel(status, workspace, simplified)
  const isSaving = status === 'editing' || status === 'saving-locally' || status === 'backing-up'

  if (status === 'failed' && onRetry) {
    return (
      <Badge
        variant="destructive"
        emphasis="subtle"
        size="md"
        role="status"
        aria-live="polite"
        aria-label={`Editor status: ${label}`}
        leadingIcon={<HugeiconsIcon icon={CloudCheckIcon} strokeWidth={2} />}
      >
        <span className="hidden md:inline">{label}</span>
        <span className="hidden md:inline" aria-hidden="true">·</span>
        <button
          type="button"
          onClick={onRetry}
          className="font-medium underline-offset-4 hover:underline"
        >
          Retry
        </button>
      </Badge>
    )
  }

  return (
    <Badge
      variant="ghost"
      emphasis="subtle"
      size="md"
      role="status"
      aria-live="polite"
      aria-label={`Editor status: ${label}`}
      leadingIcon={
        <HugeiconsIcon
          icon={isSaving ? Loading03Icon : CloudCheckIcon}
          strokeWidth={2}
          className={cn(isSaving && 'animate-spin')}
        />
      }
    >
      <span className="hidden md:inline">{label}</span>
    </Badge>
  )
}
