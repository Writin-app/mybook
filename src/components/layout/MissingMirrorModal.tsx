import { useState } from 'react'
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline'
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
import { toast } from '../ui/toast'
import {
  forgetDeviceDirectoryHandle,
  pickLocalWorkspaceDirectory,
} from '../../services/localWorkspace'
import { mirrorCurrentCloudWorkspaceToLocal } from '../../services/workspaceManager'
import { useWorkspaceStore } from '../../stores/useWorkspaceStore'

export function MissingMirrorModal() {
  const { isMirrorFolderMissing, setMirrorFolderMissing, bumpWorkspaceRevision } = useWorkspaceStore()
  const [isProcessing, setIsProcessing] = useState(false)

  if (!isMirrorFolderMissing) return null

  const handleKeepCloudOnly = async () => {
    setIsProcessing(true)
    try {
      await forgetDeviceDirectoryHandle()
      setMirrorFolderMissing(false)
      bumpWorkspaceRevision()
      toast.add({
        title: 'Switched to cloud-only mode',
        description: 'Your Google Drive files remain completely safe.',
        type: 'info',
        priority: 'low',
      })
    } catch {
      toast.add({
        title: 'Failed to update workspace settings',
        type: 'error',
        priority: 'high',
      })
    } finally {
      setIsProcessing(false)
    }
  }

  const handleChooseNewFolder = async () => {
    setIsProcessing(true)
    try {
      const picked = await pickLocalWorkspaceDirectory()
      if (picked) {
        await mirrorCurrentCloudWorkspaceToLocal(picked.handle)
        setMirrorFolderMissing(false)
        bumpWorkspaceRevision()
        toast.add({
          title: `Mirrored to "${picked.name}" successfully`,
          type: 'success',
          priority: 'low',
        })
      }
    } catch {
      toast.add({
        title: 'Could not select a new mirror folder',
        type: 'error',
        priority: 'high',
      })
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <AlertDialog open={isMirrorFolderMissing} onOpenChange={(open) => !open && handleKeepCloudOnly()}>
      <AlertDialogContent align="center">
        <AlertDialogHeader align="center">
          <AlertDialogMedia className="rounded-full bg-amber-500/10 text-amber-500">
            <ExclamationTriangleIcon className="h-6 w-6" />
          </AlertDialogMedia>
          <AlertDialogTitle>
            Mirrored Local Folder Not Found
          </AlertDialogTitle>
          <AlertDialogDescription>
            The local folder linked to this workspace was moved, renamed, or deleted on your computer.
            Your notes and files in Google Drive are completely safe.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel onClick={handleKeepCloudOnly} disabled={isProcessing}>
            Keep in Cloud Only
          </AlertDialogCancel>
          <AlertDialogAction onClick={handleChooseNewFolder} disabled={isProcessing}>
            Choose New Folder
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
