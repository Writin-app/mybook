import { Delete02Icon, Edit02Icon, FolderMoveInIcon, MoreHorizontalIcon, PaintBoardIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useState } from 'react'
import { useIsMobile } from '../../hooks/use-mobile'
import { Button } from '../ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import type { FolderStyle, FolderVariant } from '../ui/folder-illustration'
import { IconWrapper } from '../ui/icon-wrapper'
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip'
import { MoveItemDialog } from './MoveItemDialog'

import type { MyBookFolder } from '../../types/files'
import type { RepositoryResult } from '../../database/repositories'

const BASE_FOLDER_COLORS: { style: FolderStyle; label: string }[] = [
  { style: 'grey', label: 'Grey' },
  { style: 'yellow', label: 'Yellow' },
  { style: 'green', label: 'Green' },
  { style: 'violet', label: 'Violet' },
  { style: 'blue', label: 'Blue' },
  { style: 'orange', label: 'Orange' },
  { style: 'pink', label: 'Pink' },
  { style: 'red', label: 'Red' },
]

const FOLDER_COLORS: { value: string; style: FolderStyle; variant: FolderVariant; label: string }[] = [
  ...BASE_FOLDER_COLORS.map(({ style, label }) => ({
    value: `${style}:subtle`,
    style,
    variant: 'subtle' as const,
    label,
  })),
  ...BASE_FOLDER_COLORS.map(({ style, label }) => ({
    value: `${style}:strong`,
    style,
    variant: 'strong' as const,
    label: `Dark ${label.toLowerCase()}`,
  })),
]

interface FolderActionsMenuProps {
  folderName: string
  folders: MyBookFolder[]
  folderId: string
  currentParentId: string | null
  folderColor?: FolderStyle
  folderVariant?: FolderVariant
  isFavorite?: boolean
  onRename: () => void
  onMove: (folderId: string | null) => Promise<RepositoryResult>
  onCreateFolder: (name: string, parentId: string | null) => Promise<RepositoryResult<MyBookFolder>>
  onToggleFavorite?: () => void
  onChangeColor?: (color: FolderStyle, variant: FolderVariant) => void
  onDelete: () => void
}

interface FolderMenuItemsProps {
  folderColor?: FolderStyle
  folderVariant?: FolderVariant
  isFavorite?: boolean
  canMove?: boolean
  onRename: () => void
  onMove: () => void
  onToggleFavorite?: () => void
  onChangeColor?: (color: FolderStyle, variant: FolderVariant) => void
  onDelete: () => void
}

export function FolderMenuItems({
  folderColor = 'grey',
  folderVariant = 'subtle',
  canMove = true,
  onRename,
  onMove,
  onChangeColor,
  onDelete,
}: FolderMenuItemsProps) {
  return (
    <>
      <DropdownMenuItem
        leadingIcon={<HugeiconsIcon icon={Edit02Icon} strokeWidth={1.75} className="size-4" />}
        onClick={onRename}
      >
        Rename
      </DropdownMenuItem>
      {canMove ? (
        <DropdownMenuItem
          leadingIcon={<HugeiconsIcon icon={FolderMoveInIcon} strokeWidth={1.75} className="size-4" />}
          onClick={onMove}
        >
          Move…
        </DropdownMenuItem>
      ) : null}
      {onChangeColor ? (
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <IconWrapper size="20" className="shrink-0">
              <HugeiconsIcon icon={PaintBoardIcon} strokeWidth={1.75} className="size-4" />
            </IconWrapper>
            <span className="min-w-0 flex-1 truncate">Folder color</span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="min-w-[176px]">
            <DropdownMenuRadioGroup
              value={`${folderColor}:${folderVariant}`}
              onValueChange={(value) => {
                const [style, variant] = value.split(':') as [FolderStyle, FolderVariant]
                onChangeColor(style, variant)
              }}
            >
              {FOLDER_COLORS.map((color) => {
                const suffix = color.variant === 'strong' ? '-inverse' : ''
                return (
                  <DropdownMenuRadioItem
                    key={color.value}
                    value={color.value}
                    leadingIcon={
                      <span
                        aria-hidden="true"
                        className="size-3.5 rounded-full border"
                        style={{
                          backgroundColor: `var(--token-folders-${color.style}-inner${suffix})`,
                          borderColor: `var(--token-folders-${color.style}-outline${suffix})`,
                        }}
                      />
                    }
                  >
                    {color.label}
                  </DropdownMenuRadioItem>
                )
              })}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      ) : null}
      <DropdownMenuSeparator />
      <DropdownMenuItem
        variant="destructive"
        leadingIcon={<HugeiconsIcon icon={Delete02Icon} strokeWidth={1.75} className="size-4" />}
        onClick={onDelete}
      >
        Delete
      </DropdownMenuItem>
    </>
  )
}

export function FolderActionsMenu({ folderName, folders, folderId, currentParentId, folderColor = 'grey', folderVariant = 'subtle', isFavorite = false, onRename, onMove, onCreateFolder, onToggleFavorite, onChangeColor, onDelete }: FolderActionsMenuProps) {
  const isMobile = useIsMobile()
  const [isMoveOpen, setIsMoveOpen] = useState(false)
  const descendants = new Set<string>()
  let changed = true
  while (changed) {
    changed = false
    for (const folder of folders) {
      if ((folder.parentId === folderId || (folder.parentId && descendants.has(folder.parentId))) && !descendants.has(folder.id)) {
        descendants.add(folder.id)
        changed = true
      }
    }
  }
  const disabledFolderIds = [
    folderId,
    ...descendants,
    ...(currentParentId ? [currentParentId] : ['root']),
  ]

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
                    aria-label={`Actions for ${folderName}`}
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
          <FolderMenuItems
            folderColor={folderColor}
            folderVariant={folderVariant}
            isFavorite={isFavorite}
            onRename={onRename}
            onMove={() => setIsMoveOpen(true)}
            onToggleFavorite={onToggleFavorite}
            onChangeColor={onChangeColor}
            onDelete={onDelete}
          />
        </DropdownMenuContent>
      </DropdownMenu>
      <MoveItemDialog
        isOpen={isMoveOpen}
        itemKind="folder"
        itemName={folderName}
        folders={folders}
        disabledFolderIds={disabledFolderIds}
        onClose={() => setIsMoveOpen(false)}
        onMove={onMove}
        onCreateFolder={onCreateFolder}
      />
    </>
  )
}
