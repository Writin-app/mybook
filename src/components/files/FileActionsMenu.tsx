import { Copy01Icon, Delete02Icon, Edit02Icon, FolderMoveToIcon, MoreHorizontalIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useState } from 'react'
import { useIsMobile } from '../../hooks/use-mobile'
import { Button } from '../ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '../ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip'
import { MoveItemDialog } from './MoveItemDialog'

import type { MyBookFolder } from '../../types/files'
import type { RepositoryResult } from '../../database/repositories'

interface FileActionsMenuProps {
  fileName: string
  folders: MyBookFolder[]
  currentFolderId: string | null
  isFavorite?: boolean
  onRename: () => void
  onDuplicate: () => void
  onMove: (folderId: string | null) => Promise<RepositoryResult>
  onCreateFolder: (name: string, parentId: string | null) => Promise<RepositoryResult<MyBookFolder>>
  onToggleFavorite?: () => void
  onDelete: () => void
}

export function FileActionsMenu({ fileName, folders, currentFolderId, onRename, onDuplicate, onMove, onCreateFolder, onDelete }: FileActionsMenuProps) {
  const isMobile = useIsMobile()
  const [isMoveOpen, setIsMoveOpen] = useState(false)

  return (
    <>
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger
            render={
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`More actions for ${fileName}`}
                  />
                }
              >
                <HugeiconsIcon icon={MoreHorizontalIcon} strokeWidth={1.75} className="size-5" />
              </DropdownMenuTrigger>
            }
          />
          <TooltipContent>More actions</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end" bottomSheet={isMobile} showBackdrop={isMobile}>
          <DropdownMenuItem
            leadingIcon={<HugeiconsIcon icon={Edit02Icon} strokeWidth={1.75} className="size-4" />}
            onClick={onRename}
          >
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem
            leadingIcon={<HugeiconsIcon icon={Copy01Icon} strokeWidth={1.75} className="size-4" />}
            onClick={onDuplicate}
          >
            Duplicate
          </DropdownMenuItem>
          <DropdownMenuItem
            leadingIcon={<HugeiconsIcon icon={FolderMoveToIcon} strokeWidth={1.75} className="size-4" />}
            onClick={() => setIsMoveOpen(true)}
          >
            Move…
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            leadingIcon={<HugeiconsIcon icon={Delete02Icon} strokeWidth={1.75} className="size-4" />}
            onClick={onDelete}
          >
            Move to Trash
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <MoveItemDialog
        isOpen={isMoveOpen}
        itemKind="file"
        itemName={fileName}
        folders={folders}
        disabledFolderIds={currentFolderId === null ? ['root'] : [currentFolderId]}
        onClose={() => setIsMoveOpen(false)}
        onMove={onMove}
        onCreateFolder={onCreateFolder}
      />
    </>
  )
}
