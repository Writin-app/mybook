import { Fragment, useEffect, useRef, useState } from 'react'
import {
  ArrowDown01Icon,
  Folder01Icon,
  GridViewIcon,
  LeftToRightListDashIcon,
  StarIcon,
  Table01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import { cn } from '@/lib/utils'
import { fileRepository, folderRepository } from '../../database/repositories'
import { useLibraryData } from '../../hooks/useLibraryData'
import { useIsMobile } from '../../hooks/use-mobile'
import { useIsScrolled } from '../../hooks/useIsScrolled'
import { useViewModePreference } from '../../hooks/useViewModePreference'
import type { MyBookFile, MyBookFolder } from '../../types/files'
import { formatUpdatedAt } from '../../utils/dateFormat'
import { deletedToast } from '../../utils/deleteToast'
import { formatFolderContents } from '../../utils/folderFormat'
import { AppButton } from '../common/AppButton'
import { EmptyState } from '../common/EmptyState'
import { Button } from '../ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import { FileIllustration } from '../ui/file-illustration'
import { FolderIllustration } from '../ui/folder-illustration'
import { IconWrapper } from '../ui/icon-wrapper'
import { ListItem } from '../ui/list-item'
import { SegmentedControl, SegmentedControlButton } from '../ui/segmented-control'
import { Separator } from '../ui/separator'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table'
import { ToggleGroup, ToggleGroupItem } from '../ui/toggle-group'
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip'
import { toast } from '../ui/toast'
import { WritinDocument } from '../ui/writin-document'
import { DeleteFileDialog } from './DeleteFileDialog'
import { DeleteFolderDialog } from './DeleteFolderDialog'
import { FileActionsMenu } from './FileActionsMenu'
import { FileNameDialog } from './FileNameDialog'
import { FolderActionsMenu } from './FolderActionsMenu'
import { FolderNameDialog } from './FolderNameDialog'

type LibraryFilter = 'folders' | 'favorites'
type LibrarySort = 'newest' | 'oldest' | 'name-asc' | 'name-desc'

const SORT_LABELS: Record<LibrarySort, string> = {
  newest: 'Newest',
  oldest: 'Oldest',
  'name-asc': 'Name A–Z',
  'name-desc': 'Name Z–A',
}

interface FolderManagerViewProps {
  folderId: string | null
}

export function FolderManagerView({ folderId }: FolderManagerViewProps) {
  const navigate = useNavigate()
  const isMobile = useIsMobile()
  const filterBarRef = useRef<HTMLDivElement>(null)
  const isScrolled = useIsScrolled(filterBarRef)
  const [searchParams, setSearchParams] = useSearchParams()
  const { files, folders, isLoading } = useLibraryData()
  const tabParam = searchParams.get('tab')
  const [activeFilter, setActiveFilter] = useState<LibraryFilter>(
    tabParam === 'favorites' ? 'favorites' : 'folders',
  )

  useEffect(() => {
    setActiveFilter(tabParam === 'favorites' ? 'favorites' : 'folders')
  }, [tabParam])

  const selectFilter = (filter: LibraryFilter) => {
    setActiveFilter(filter)
    setSearchParams(filter === 'favorites' ? { tab: 'favorites' } : {}, { replace: true })
  }
  const [sortBy, setSortBy] = useState<LibrarySort>('newest')
  const [viewMode, setViewMode] = useViewModePreference('writin:library-view-mode')
  const [renameTarget, setRenameTarget] = useState<MyBookFolder | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<MyBookFolder | null>(null)
  const [fileRenameTarget, setFileRenameTarget] = useState<MyBookFile | null>(null)
  const [fileDeleteTarget, setFileDeleteTarget] = useState<MyBookFile | null>(null)
  const currentFolder = folderId ? folders.find((folder) => folder.id === folderId) : null

  if (folderId && !currentFolder) {
    if (isLoading) return null
    return (
      <EmptyState
        title="Folder not found"
        description="This folder may have been deleted."
        action={<AppButton variant="primary" onPress={() => navigate('/folders')}>Back to folders</AppButton>}
      />
    )
  }

  const matchesFilter = (item: { name: string; isFavorite?: boolean }) => {
    if (!folderId && activeFilter === 'favorites' && !item.isFavorite) return false
    return true
  }

  const childFolders = folders
    .filter((folder) => folder.parentId === folderId)
    .filter(matchesFilter)
    .sort((a, b) => compareBySort(a, b, sortBy))

  const childFiles = files
    .filter((file) => file.folderId === folderId)
    .filter(matchesFilter)
    .sort((a, b) => compareBySort(a, b, sortBy))

  const itemCount = (targetId: string) =>
    folders.filter((folder) => folder.parentId === targetId).length +
    files.filter((file) => file.folderId === targetId).length
  const folderCount = (targetId: string) => folders.filter((folder) => folder.parentId === targetId).length
  const fileCount = (targetId: string) => files.filter((file) => file.folderId === targetId).length

  const deleteFile = (file: MyBookFile) => {
    void fileRepository.delete(file.id).then((result) => {
      if (!result.success) return
      toast.add(deletedToast({
        itemName: file.name,
        onUndo: () => { void fileRepository.restore(file.id) },
      }))
    })
  }

  const deleteFolder = (folder: MyBookFolder) => {
    void folderRepository.delete(folder.id).then((result) => {
      if (!result.success) return
      toast.add(deletedToast({
        itemName: folder.name,
        onUndo: () => { void folderRepository.restore(folder.id) },
      }))
    })
  }

  const hasItems = childFolders.length > 0 || childFiles.length > 0

  return (
    <div className={cn(hasItems ? 'flex flex-col gap-4' : 'space-y-4')}>
      <div
        ref={filterBarRef}
        className={cn(
          'sticky top-14 z-20 -mx-4 flex flex-wrap items-center justify-between gap-3 px-4 py-2 transition-colors duration-150 md:-mx-6 md:px-6',
          isScrolled &&
            'bg-background/75 backdrop-blur-xl shadow-[0_1px_0_0_var(--token-colors-border-subtle)]',
        )}
      >
        {!folderId ? (
          <ToggleGroup
            aria-label="Library filter"
            variant="default"
            size="sm"
            spacing={2}
            value={[activeFilter]}
            onValueChange={(values) => {
              const next = values[0]
              if (next === 'folders' || next === 'favorites') {
                selectFilter(next)
              }
            }}
          >
            <ToggleGroupItem value="folders">
              <IconWrapper size="20">
                <HugeiconsIcon icon={Folder01Icon} strokeWidth={1.75} className="size-4" />
              </IconWrapper>
              Folders &amp; files
            </ToggleGroupItem>
            <ToggleGroupItem value="favorites">
              <IconWrapper size="20">
                <HugeiconsIcon icon={StarIcon} strokeWidth={1.75} className="size-4" />
              </IconWrapper>
              Favorites
            </ToggleGroupItem>
          </ToggleGroup>
        ) : (
          <div />
        )}

        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  trailingIcon={<HugeiconsIcon icon={ArrowDown01Icon} strokeWidth={1.75} className="size-4" />}
                  className="rounded-full"
                />
              }
            >
              {SORT_LABELS[sortBy]}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuRadioGroup
                value={sortBy}
                onValueChange={(value) => {
                  if (value === 'newest' || value === 'oldest' || value === 'name-asc' || value === 'name-desc') {
                    setSortBy(value)
                  }
                }}
              >
                <DropdownMenuRadioItem value="newest">Newest</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="oldest">Oldest</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="name-asc">Name A–Z</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="name-desc">Name Z–A</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          {!isMobile ? (
            <SegmentedControl
              aria-label="View mode"
              size="sm"
              iconOnly
              value={viewMode}
              onValueChange={(value) => {
                if (value === 'list' || value === 'grid') setViewMode(value)
              }}
            >
              <SegmentedControlButton value="list" aria-label="List view" title="List view">
                <HugeiconsIcon icon={LeftToRightListDashIcon} strokeWidth={2} />
              </SegmentedControlButton>
              <SegmentedControlButton value="grid" aria-label="Grid view" title="Grid view">
                <HugeiconsIcon icon={GridViewIcon} strokeWidth={2} />
              </SegmentedControlButton>
            </SegmentedControl>
          ) : null}
        </div>
      </div>

      {hasItems ? (
        viewMode === 'list' ? (
          isMobile ? (
            <div className="flex flex-col">
              {childFolders.map((folder, index) => {
                const fCount = fileCount(folder.id)
                const dCount = folderCount(folder.id)
                const isFav = Boolean(folder.isFavorite)
                return (
                  <Fragment key={`folder:${folder.id}`}>
                    {index > 0 ? <Separator className="bg-[var(--token-colors-border-subtle)]" /> : null}
                    <ListItem
                      size="md"
                      onClick={() => navigate(`/folders/${folder.id}`)}
                      media={
                        <FolderIllustration
                          size="xs"
                          folderStyle={folder.color ?? 'grey'}
                          variant={folder.colorVariant ?? 'subtle'}
                          type={fCount + dCount > 0 ? 'filled' : 'empty'}
                        />
                      }
                      title={folder.name}
                      description={formatFolderContents(fCount, dCount)}
                      actions={
                        <div className="inline-flex items-center gap-1" onClick={(event) => event.stopPropagation()}>
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={isFav ? `Remove from favorites folder ${folder.name}` : `Add to favorites folder ${folder.name}`}
                                  aria-pressed={isFav}
                                  onClick={() => void folderRepository.setFavorite(folder.id, !isFav)}
                                  className="aria-pressed:bg-transparent aria-pressed:text-[var(--token-actions-ghost-foreground)] hover:aria-pressed:bg-[var(--token-actions-ghost-background-hover)]"
                                >
                                  <HugeiconsIcon
                                    icon={StarIcon}
                                    strokeWidth={1.75}
                                    className={cn('size-5', isFav && 'fill-current [&_path]:fill-current')}
                                  />
                                </Button>
                              }
                            />
                            <TooltipContent>{isFav ? 'Remove from favorites' : 'Add to favorites'}</TooltipContent>
                          </Tooltip>
                          <FolderActionsMenu
                            folderName={folder.name}
                            folders={folders}
                            folderId={folder.id}
                            currentParentId={folder.parentId}
                            folderColor={folder.color}
                            folderVariant={folder.colorVariant}
                            isFavorite={isFav}
                            onRename={() => setRenameTarget(folder)}
                            onMove={(destination) => folderRepository.update(folder.id, { parentId: destination })}
                            onCreateFolder={(name, parentId) => folderRepository.create(name, parentId)}
                            onToggleFavorite={() => void folderRepository.setFavorite(folder.id, !isFav)}
                            onChangeColor={(color, colorVariant) => void folderRepository.update(folder.id, { color, colorVariant })}
                            onDelete={() => setDeleteTarget(folder)}
                          />
                        </div>
                      }
                    />
                  </Fragment>
                )
              })}
              {childFiles.map((file, index) => {
                const isFav = Boolean(file.isFavorite)
                return (
                  <Fragment key={`file:${file.id}`}>
                    {childFolders.length > 0 || index > 0 ? <Separator className="bg-[var(--token-colors-border-subtle)]" /> : null}
                    <ListItem
                      size="md"
                      onClick={() => navigate(`/${file.type}/${file.id}`)}
                      media={
                        file.type === 'spreadsheet' ? (
                          <HugeiconsIcon
                            icon={Table01Icon}
                            strokeWidth={1.75}
                            className="size-6 shrink-0 text-muted-foreground"
                          />
                        ) : (
                          <WritinDocument size="sm" />
                        )
                      }
                      title={file.name}
                      description={`Updated ${formatUpdatedAt(file.updatedAt)}`}
                      actions={
                        <div className="inline-flex items-center gap-1" onClick={(event) => event.stopPropagation()}>
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={isFav ? `Remove from favorites file ${file.name}` : `Add to favorites file ${file.name}`}
                                  aria-pressed={isFav}
                                  onClick={() => void fileRepository.setFavorite(file.id, !isFav)}
                                  className="aria-pressed:bg-transparent aria-pressed:text-[var(--token-actions-ghost-foreground)] hover:aria-pressed:bg-[var(--token-actions-ghost-background-hover)]"
                                >
                                  <HugeiconsIcon
                                    icon={StarIcon}
                                    strokeWidth={1.75}
                                    className={cn('size-5', isFav && 'fill-current [&_path]:fill-current')}
                                  />
                                </Button>
                              }
                            />
                            <TooltipContent>{isFav ? 'Remove from favorites' : 'Add to favorites'}</TooltipContent>
                          </Tooltip>
                          <FileActionsMenu
                            fileName={file.name}
                            folders={folders}
                            currentFolderId={file.folderId}
                            isFavorite={isFav}
                            onRename={() => setFileRenameTarget(file)}
                            onDuplicate={() => void fileRepository.duplicate(file.id)}
                            onMove={(destination) => fileRepository.update(file.id, { folderId: destination })}
                            onCreateFolder={(name, parentId) => folderRepository.create(name, parentId)}
                            onToggleFavorite={() => void fileRepository.setFavorite(file.id, !isFav)}
                            onDelete={() => setFileDeleteTarget(file)}
                          />
                        </div>
                      }
                    />
                  </Fragment>
                )
              })}
            </div>
          ) : (
            <Table>
            <TableHeader sticky>
              <TableRow className="hover:bg-transparent">
                <TableHead className="px-2 text-caption font-medium text-muted-foreground">Name</TableHead>
                <TableHead className="hidden px-2 text-caption font-medium text-muted-foreground sm:table-cell">Files</TableHead>
                <TableHead className="hidden px-2 text-caption font-medium text-muted-foreground md:table-cell">Last updated</TableHead>
                <TableHead className="w-[92px] px-2 text-right text-caption font-medium text-muted-foreground">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {childFolders.map((folder) => {
                const fCount = fileCount(folder.id)
                const dCount = folderCount(folder.id)
                const isFav = Boolean(folder.isFavorite)
                return (
                  <TableRow
                    key={`folder:${folder.id}`}
                    className="h-14 cursor-pointer"
                    onClick={() => navigate(`/folders/${folder.id}`)}
                  >
                    <TableCell className="max-w-[240px] px-2 sm:max-w-none">
                      <div className="flex items-center gap-3">
                        <FolderIllustration
                          size="xs"
                          folderStyle={folder.color ?? 'grey'}
                          variant={folder.colorVariant ?? 'subtle'}
                          type={fCount + dCount > 0 ? 'filled' : 'empty'}
                        />
                        <span className="truncate text-body font-medium text-foreground">{folder.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden px-2 sm:table-cell">
                      <span className="text-[length:var(--token-typography-font-size-12,12px)] font-normal leading-[var(--token-typography-line-height-16,16px)] text-muted-foreground">
                        {formatFolderContents(fCount, dCount)}
                      </span>
                    </TableCell>
                    <TableCell className="hidden px-2 md:table-cell">
                      <span className="text-[length:var(--token-typography-font-size-12,12px)] font-normal leading-[var(--token-typography-line-height-16,16px)] text-muted-foreground">
                        Updated {formatUpdatedAt(folder.updatedAt)}
                      </span>
                    </TableCell>
                    <TableCell className="px-2 text-right" onClick={(event) => event.stopPropagation()}>
                      <div className="inline-flex items-center justify-end gap-2">
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label={isFav ? `Remove from favorites folder ${folder.name}` : `Add to favorites folder ${folder.name}`}
                                aria-pressed={isFav}
                                onClick={() => void folderRepository.setFavorite(folder.id, !isFav)}
                                className="aria-pressed:bg-transparent aria-pressed:text-[var(--token-actions-ghost-foreground)] hover:aria-pressed:bg-[var(--token-actions-ghost-background-hover)]"
                              >
                                <HugeiconsIcon
                                  icon={StarIcon}
                                  strokeWidth={1.75}
                                  className={cn('size-5', isFav && 'fill-current [&_path]:fill-current')}
                                />
                              </Button>
                            }
                          />
                          <TooltipContent>{isFav ? 'Remove from favorites' : 'Add to favorites'}</TooltipContent>
                        </Tooltip>
                        <FolderActionsMenu
                          folderName={folder.name}
                          folders={folders}
                          folderId={folder.id}
                          currentParentId={folder.parentId}
                          folderColor={folder.color}
                          folderVariant={folder.colorVariant}
                          isFavorite={isFav}
                          onRename={() => setRenameTarget(folder)}
                          onMove={(destination) => folderRepository.update(folder.id, { parentId: destination })}
                          onCreateFolder={(name, parentId) => folderRepository.create(name, parentId)}
                          onToggleFavorite={() => void folderRepository.setFavorite(folder.id, !isFav)}
                          onChangeColor={(color, colorVariant) => void folderRepository.update(folder.id, { color, colorVariant })}
                          onDelete={() => setDeleteTarget(folder)}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
              {childFiles.map((file) => {
                const isFav = Boolean(file.isFavorite)
                return (
                  <TableRow
                    key={`file:${file.id}`}
                    className="h-14 cursor-pointer"
                    onClick={() => navigate(`/${file.type}/${file.id}`)}
                  >
                    <TableCell className="max-w-[240px] px-2 sm:max-w-none">
                      <div className="flex items-center gap-3">
                        {file.type === 'spreadsheet' ? (
                          <HugeiconsIcon
                            icon={Table01Icon}
                            strokeWidth={1.75}
                            className="size-6 shrink-0 text-muted-foreground"
                          />
                        ) : (
                          <WritinDocument size="sm" />
                        )}
                        <span className="truncate text-body font-medium text-foreground">{file.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden px-2 sm:table-cell">
                      <span className="text-[length:var(--token-typography-font-size-12,12px)] font-normal leading-[var(--token-typography-line-height-16,16px)] text-muted-foreground">
                        -
                      </span>
                    </TableCell>
                    <TableCell className="hidden px-2 md:table-cell">
                      <span className="text-[length:var(--token-typography-font-size-12,12px)] font-normal leading-[var(--token-typography-line-height-16,16px)] text-muted-foreground">
                        Updated {formatUpdatedAt(file.updatedAt)}
                      </span>
                    </TableCell>
                    <TableCell className="px-2 text-right" onClick={(event) => event.stopPropagation()}>
                      <div className="inline-flex items-center justify-end gap-2">
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label={isFav ? `Remove from favorites file ${file.name}` : `Add to favorites file ${file.name}`}
                                aria-pressed={isFav}
                                onClick={() => void fileRepository.setFavorite(file.id, !isFav)}
                                className="aria-pressed:bg-transparent aria-pressed:text-[var(--token-actions-ghost-foreground)] hover:aria-pressed:bg-[var(--token-actions-ghost-background-hover)]"
                              >
                                <HugeiconsIcon
                                  icon={StarIcon}
                                  strokeWidth={1.75}
                                  className={cn('size-5', isFav && 'fill-current [&_path]:fill-current')}
                                />
                              </Button>
                            }
                          />
                          <TooltipContent>{isFav ? 'Remove from favorites' : 'Add to favorites'}</TooltipContent>
                        </Tooltip>
                        <FileActionsMenu
                          fileName={file.name}
                          folders={folders}
                          currentFolderId={file.folderId}
                          isFavorite={isFav}
                          onRename={() => setFileRenameTarget(file)}
                          onDuplicate={() => void fileRepository.duplicate(file.id)}
                          onMove={(destination) => fileRepository.update(file.id, { folderId: destination })}
                          onCreateFolder={(name, parentId) => folderRepository.create(name, parentId)}
                          onToggleFavorite={() => void fileRepository.setFavorite(file.id, !isFav)}
                          onDelete={() => setFileDeleteTarget(file)}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          )
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] content-start gap-6">
            {childFolders.map((folder) => {
              const fCount = fileCount(folder.id)
              const dCount = folderCount(folder.id)
              const isFav = Boolean(folder.isFavorite)
              return (
                <div
                  key={`folder:${folder.id}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(`/folders/${folder.id}`)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      navigate(`/folders/${folder.id}`)
                    }
                  }}
                  className="cursor-pointer rounded-[16px] focus-visible:outline-none focus-visible:shadow-[0_0_0_2px_var(--token-focus-ring-default-inner),0_0_1px_3px_var(--token-focus-ring-default-outer)]"
                >
                  <FolderIllustration
                    size="xxl"
                    className="w-full"
                    folderStyle={folder.color ?? 'grey'}
                    variant={folder.colorVariant ?? 'subtle'}
                    type={fCount + dCount > 0 ? 'filled' : 'empty'}
                    name={folder.name}
                    description={formatFolderContents(fCount, dCount)}
                    actions={
                      <div className="inline-flex items-center gap-1" onClick={(event) => event.stopPropagation()}>
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label={isFav ? `Remove from favorites folder ${folder.name}` : `Add to favorites folder ${folder.name}`}
                                aria-pressed={isFav}
                                onClick={() => void folderRepository.setFavorite(folder.id, !isFav)}
                                className="aria-pressed:bg-transparent aria-pressed:text-[var(--token-actions-ghost-foreground)] hover:aria-pressed:bg-[var(--token-actions-ghost-background-hover)]"
                              >
                                <HugeiconsIcon
                                  icon={StarIcon}
                                  strokeWidth={1.75}
                                  className={cn('size-5', isFav && 'fill-current [&_path]:fill-current')}
                                />
                              </Button>
                            }
                          />
                          <TooltipContent>{isFav ? 'Remove from favorites' : 'Add to favorites'}</TooltipContent>
                        </Tooltip>
                        <FolderActionsMenu
                          folderName={folder.name}
                          folders={folders}
                          folderId={folder.id}
                          currentParentId={folder.parentId}
                          folderColor={folder.color}
                          folderVariant={folder.colorVariant}
                          isFavorite={isFav}
                          onRename={() => setRenameTarget(folder)}
                          onMove={(destination) => folderRepository.update(folder.id, { parentId: destination })}
                          onCreateFolder={(name, parentId) => folderRepository.create(name, parentId)}
                          onToggleFavorite={() => void folderRepository.setFavorite(folder.id, !isFav)}
                          onChangeColor={(color, colorVariant) => void folderRepository.update(folder.id, { color, colorVariant })}
                          onDelete={() => setDeleteTarget(folder)}
                        />
                      </div>
                    }
                  />
                </div>
              )
            })}
            {childFiles.map((file) => {
              const isFav = Boolean(file.isFavorite)
              return (
              <div
                key={`file:${file.id}`}
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/${file.type}/${file.id}`)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    navigate(`/${file.type}/${file.id}`)
                  }
                }}
                className="cursor-pointer rounded-[16px] focus-visible:outline-none focus-visible:shadow-[0_0_0_2px_var(--token-focus-ring-default-inner),0_0_1px_3px_var(--token-focus-ring-default-outer)]"
              >
                <FileIllustration
                  size="xxl"
                  className="w-full"
                  name={file.name}
                  description={`Updated ${formatUpdatedAt(file.updatedAt)}`}
                  actions={
                    <div className="inline-flex items-center gap-1" onClick={(event) => event.stopPropagation()}>
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={isFav ? `Remove from favorites file ${file.name}` : `Add to favorites file ${file.name}`}
                              aria-pressed={isFav}
                              onClick={() => void fileRepository.setFavorite(file.id, !isFav)}
                              className="aria-pressed:bg-transparent aria-pressed:text-[var(--token-actions-ghost-foreground)] hover:aria-pressed:bg-[var(--token-actions-ghost-background-hover)]"
                            >
                              <HugeiconsIcon
                                icon={StarIcon}
                                strokeWidth={1.75}
                                className={cn('size-5', isFav && 'fill-current [&_path]:fill-current')}
                              />
                            </Button>
                          }
                        />
                        <TooltipContent>{isFav ? 'Remove from favorites' : 'Add to favorites'}</TooltipContent>
                      </Tooltip>
                      <FileActionsMenu
                        fileName={file.name}
                        folders={folders}
                        currentFolderId={file.folderId}
                        isFavorite={isFav}
                        onRename={() => setFileRenameTarget(file)}
                        onDuplicate={() => void fileRepository.duplicate(file.id)}
                        onMove={(destination) => fileRepository.update(file.id, { folderId: destination })}
                        onCreateFolder={(name, parentId) => folderRepository.create(name, parentId)}
                        onToggleFavorite={() => void fileRepository.setFavorite(file.id, !isFav)}
                        onDelete={() => setFileDeleteTarget(file)}
                      />
                    </div>
                  }
                />
              </div>
              )
            })}
          </div>
        )
      ) : !isLoading ? (
        <div className="pt-12">
          <EmptyState
            title={
              activeFilter === 'favorites'
                ? 'No favorite items here'
                : folderId
                  ? 'This folder is empty'
                  : 'No folders or files'
            }
            description={
              activeFilter === 'favorites'
                ? 'Star a folder or file to see it here.'
                : 'Create a folder or move a file here to get started.'
            }
          />
        </div>
      ) : null}

      <FolderNameDialog
        isOpen={Boolean(renameTarget)}
        title="Rename folder"
        submitLabel="Save"
        initialName={renameTarget?.name}
        onClose={() => setRenameTarget(null)}
        existingFolderNames={folders
          .filter((folder) => folder.parentId === renameTarget?.parentId && folder.id !== renameTarget?.id)
          .map((folder) => folder.name)}
        onSubmit={(name) => renameTarget ? folderRepository.update(renameTarget.id, { name }) : Promise.resolve({ success: false })}
      />
      <DeleteFolderDialog
        isOpen={Boolean(deleteTarget)}
        folderName={deleteTarget?.name ?? ''}
        hasContents={deleteTarget ? itemCount(deleteTarget.id) > 0 : false}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return
          const deletingCurrent = deleteTarget.id === folderId
          const destination = deleteTarget.parentId
          deleteFolder(deleteTarget)
          if (deletingCurrent) navigate(destination ? `/folders/${destination}` : '/folders')
        }}
      />
      <DeleteFileDialog
        isOpen={Boolean(fileDeleteTarget)}
        fileName={fileDeleteTarget?.name ?? ''}
        onClose={() => setFileDeleteTarget(null)}
        onConfirm={() => {
          if (!fileDeleteTarget) return
          deleteFile(fileDeleteTarget)
        }}
      />
      <FileNameDialog
        fileName={fileRenameTarget?.name ?? ''}
        isOpen={Boolean(fileRenameTarget)}
        existingFileNames={files
          .filter((file) => file.folderId === fileRenameTarget?.folderId && file.id !== fileRenameTarget?.id)
          .map((file) => file.name)}
        onClose={() => setFileRenameTarget(null)}
        onSubmit={(name) => fileRenameTarget ? fileRepository.update(fileRenameTarget.id, { name }) : Promise.resolve({ success: false })}
      />
    </div>
  )
}

function compareBySort(
  a: { name: string; updatedAt: string; id: string },
  b: { name: string; updatedAt: string; id: string },
  sortBy: LibrarySort,
) {
  if (sortBy === 'oldest') {
    const updated = a.updatedAt.localeCompare(b.updatedAt)
    if (updated !== 0) return updated
  } else if (sortBy === 'name-asc') {
    const name = a.name.localeCompare(b.name, 'en-US', { sensitivity: 'base' })
    if (name !== 0) return name
  } else if (sortBy === 'name-desc') {
    const name = b.name.localeCompare(a.name, 'en-US', { sensitivity: 'base' })
    if (name !== 0) return name
  } else {
    const updated = b.updatedAt.localeCompare(a.updatedAt)
    if (updated !== 0) return updated
  }
  const name = a.name.localeCompare(b.name, 'en-US', { sensitivity: 'base' })
  if (name !== 0) return name
  return a.id.localeCompare(b.id)
}
