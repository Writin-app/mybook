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

interface DeleteFolderDialogProps {
  isOpen: boolean
  folderName: string
  hasContents?: boolean
  onClose: () => void
  onConfirm: () => void
}

export function DeleteFolderDialog({
  isOpen,
  folderName,
  hasContents = false,
  onClose,
  onConfirm,
}: DeleteFolderDialogProps) {
  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-destructive/10 text-destructive">
            <HugeiconsIcon icon={Delete02Icon} strokeWidth={1.75} aria-hidden="true" className="size-6" />
          </AlertDialogMedia>
          <AlertDialogTitle id="delete-folder-title">
            Move "{folderName}" to Trash?
          </AlertDialogTitle>
          <AlertDialogDescription id="delete-folder-description">
            {hasContents
              ? 'This folder is not empty. Its files and nested folders will also be moved to Trash.'
              : 'This folder will move to Trash. You can restore it later from Trash.'}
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
            Move to Trash
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
