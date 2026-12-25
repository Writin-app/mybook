import { Delete02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from '../ui/alert-dialog'

interface DeleteFileDialogProps {
  isOpen: boolean
  fileName: string
  itemKind?: 'file' | 'folder'
  mode?: 'trash' | 'permanent'
  onClose: () => void
  onConfirm: () => void
}

export function DeleteFileDialog({
  isOpen,
  fileName,
  itemKind = 'file',
  mode = 'trash',
  onClose,
  onConfirm,
}: DeleteFileDialogProps) {
  const isPermanent = mode === 'permanent'

  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-destructive/10 text-destructive">
            <HugeiconsIcon icon={Delete02Icon} strokeWidth={1.75} aria-hidden="true" className="size-6" />
          </AlertDialogMedia>
          <AlertDialogTitle id="delete-file-title">
            {isPermanent ? `Delete "${fileName}" permanently?` : `Move "${fileName}" to Trash?`}
          </AlertDialogTitle>
          <AlertDialogDescription id="delete-file-description">
            {isPermanent
              ? `This ${itemKind} will be permanently deleted and cannot be restored.`
              : `This ${itemKind} will move to Trash, where you can restore it later.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => {
              onConfirm()
              onClose()
            }}
          >
            {isPermanent ? 'Delete permanently' : 'Move to Trash'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
