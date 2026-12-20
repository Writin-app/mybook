import {
  ArrowPathIcon,
  EllipsisHorizontalIcon,
  PlusIcon,
  TrashIcon,
} from '@heroicons/react/24/outline'
import { useState } from 'react'

import { AppButton } from '../components/common/AppButton'
import { ConfirmationModal } from '../components/common/ConfirmationModal'
import { EmptyState } from '../components/common/EmptyState'
import { ErrorState } from '../components/common/ErrorState'
import { IconButton } from '../components/common/IconButton'
import { LoadingState } from '../components/common/LoadingState'
import { MobileBottomSheet } from '../components/common/MobileBottomSheet'
import { PageHeader } from '../components/common/PageHeader'
import { SearchInput } from '../components/common/SearchInput'
import { SyncStatusBadge } from '../components/common/SyncStatusBadge'
import { FileCard } from '../components/files/FileCard'
import { FolderCard } from '../components/files/FolderCard'

const TYPOGRAPHY_SCALE = [
  { token: 'Display', className: 'text-display font-bold tracking-tight', size: '30px', lineHeight: '38px' },
  { token: 'H1 – Page Heading', className: 'text-h1 font-bold tracking-tight', size: '28px', lineHeight: '36px' },
  { token: 'H2', className: 'text-h2 font-semibold tracking-tight', size: '24px', lineHeight: '32px' },
  { token: 'H3', className: 'text-h3 font-semibold', size: '20px', lineHeight: '28px' },
  { token: 'H4', className: 'text-h4 font-semibold', size: '18px', lineHeight: '26px' },
  { token: 'H5', className: 'text-h5 font-semibold', size: '16px', lineHeight: '24px' },
  { token: 'H6', className: 'text-h6 font-semibold', size: '14px', lineHeight: '20px' },
  { token: 'Body Large', className: 'text-body-large', size: '16px', lineHeight: '26px' },
  { token: 'Body', className: 'text-body', size: '14px', lineHeight: '22px' },
  { token: 'Caption', className: 'text-caption text-muted-foreground', size: '12px', lineHeight: '16px' },
] as const

export function DesignSystemPage() {
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState('')

  return (
    <div className="mx-auto max-w-4xl space-y-10 px-4">
      <PageHeader
        eyebrow="Temporary review page"
        title="Writin design system"
        description="Reusable patterns for a quiet, reading-focused workspace."
        actions={<AppButton variant="primary"><PlusIcon className="size-5" />New file</AppButton>}
      />

      {message ? <p role="status" className="rounded-xl bg-emerald-500/10 px-4 py-3 text-base text-emerald-600-soft-foreground">{message}</p> : null}

      <PreviewSection title="Typography">
        <div className="overflow-hidden rounded-xl border border-border">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs font-semibold text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5">Token</th>
                <th className="px-4 py-2.5 text-right">Size</th>
                <th className="px-4 py-2.5 text-right">Line height</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {TYPOGRAPHY_SCALE.map((item) => (
                <tr key={item.token}>
                  <td className="px-4 py-3">
                    <span className={item.className}>{item.token}</span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">{item.size}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">{item.lineHeight}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </PreviewSection>

      <PreviewSection title="Actions">
        <div className="flex flex-wrap gap-2">
          <AppButton variant="primary">Primary</AppButton>
          <AppButton variant="secondary">Secondary</AppButton>
          <AppButton variant="ghost">Ghost</AppButton>
          <IconButton label="More file actions" variant="ghost"><EllipsisHorizontalIcon className="size-6" /></IconButton>
        </div>
      </PreviewSection>

      <PreviewSection title="Search and status">
        <SearchInput label="Search files" placeholder="Search files and folders" value={query} onChange={setQuery} />
        <div className="flex flex-wrap gap-2">
          <SyncStatusBadge status="backed-up" />
          <SyncStatusBadge status="backing-up" />
          <SyncStatusBadge status="failed" />
        </div>
      </PreviewSection>

      <PreviewSection title="Files and folders">
        <div className="grid gap-3 sm:grid-cols-2">
          <FolderCard name="Project notes" fileCount={8} folderCount={2} />
          <FolderCard name="Reading list" fileCount={1} folderCount={0} />
          <FileCard name="Product brief" meta="Edited 12 minutes ago" action={<IconButton label="More actions for Product brief" variant="ghost"><EllipsisHorizontalIcon className="size-5" /></IconButton>} />
          <FileCard name="Research notes" meta="Document · 3 pages" />
        </div>
      </PreviewSection>

      <PreviewSection title="Feedback states">
        <EmptyState title="No notes yet" description="Create a note to capture your first idea." action={<AppButton variant="primary">Create note</AppButton>} />
        <LoadingState rows={2} />
        <ErrorState message="We could not load your recent files." action={<AppButton variant="secondary"><ArrowPathIcon className="size-5" />Try again</AppButton>} />
      </PreviewSection>

      <PreviewSection title="Overlays">
        <div className="flex flex-wrap gap-2">
          <ConfirmationModal
            trigger={<AppButton variant="danger"><TrashIcon className="size-5" />Delete file</AppButton>}
            title="Delete this file?"
            description="This action cannot be undone. The file will be permanently removed."
            confirmLabel="Delete"
            onConfirm={() => setMessage('File deleted in preview')}
          />
          <MobileBottomSheet
            trigger="Open bottom sheet"
            triggerClassName="button button--secondary px-4"
            title="File actions"
            footer={<AppButton fullWidth variant="primary">Done</AppButton>}
          >
            <p>Move, rename, share, or archive this file. This sheet is optimized for comfortable one-handed use.</p>
          </MobileBottomSheet>
        </div>
      </PreviewSection>
    </div>
  )
}

function PreviewSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`section-${title.toLowerCase().replaceAll(' ', '-')}`} className="space-y-4 border-t border-[var(--app-border)] pt-6">
      <h2 id={`section-${title.toLowerCase().replaceAll(' ', '-')}`} className="text-lg font-semibold leading-7">{title}</h2>
      {children}
    </section>
  )
}
