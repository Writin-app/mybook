import { Fragment, useRef, useState } from 'react'
import { Folder01Icon, GridViewIcon, LeftToRightListDashIcon, StarIcon, Table01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useNavigate } from 'react-router-dom'

import { cn } from '@/lib/utils'
import { EmptyState } from '../components/common/EmptyState'
import { DeleteFileDialog } from '../components/files/DeleteFileDialog'
import { FileActionsMenu } from '../components/files/FileActionsMenu'
import { FileNameDialog } from '../components/files/FileNameDialog'
import { FolderActionsMenu } from '../components/files/FolderActionsMenu'
import { FolderNameDialog } from '../components/files/FolderNameDialog'
import { Button } from '../components/ui/button'
import { FileIllustration } from '../components/ui/file-illustration'
import { FolderIllustration } from '../components/ui/folder-illustration'
import { ListItem } from '../components/ui/list-item'
import { SegmentedControl, SegmentedControlButton } from '../components/ui/segmented-control'
import { Separator } from '../components/ui/separator'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table'
import { ToggleGroup, ToggleGroupItem } from '../components/ui/toggle-group'
import { Tooltip, TooltipContent, TooltipTrigger } from '../components/ui/tooltip'
import { toast } from '../components/ui/toast'
import { WritinDocument } from '../components/ui/writin-document'
import { fileRepository, folderRepository } from '../database/repositories'
import { useLibraryData } from '../hooks/useLibraryData'
import { useIsMobile } from '../hooks/use-mobile'
import { useIsScrolled } from '../hooks/useIsScrolled'
import { useViewModePreference } from '../hooks/useViewModePreference'
import type { MyBookFile, MyBookFolder } from '../types/files'
import { formatUpdatedAt } from '../utils/dateFormat'
import { deletedToast } from '../utils/deleteToast'
import { activeFavoriteItems } from '../utils/favorites'
import { formatFolderContents } from '../utils/folderFormat'

type HomeTab = 'recent' | 'favorites' | 'all'
type HomeFilter = 'recent' | 'frequent'

interface HomePageProps {
  initialTab?: HomeTab
}

export function HomePage({ initialTab = 'recent' }: HomePageProps) {
  const navigate = useNavigate()
  const isMobile = useIsMobile()
  const filterBarRef = useRef<HTMLDivElement>(null)
  const isScrolled = useIsScrolled(filterBarRef)
  const { files, folders, isLoading } = useLibraryData()
  const [viewMode, setViewMode] = useViewModePreference('writin:home-view-mode')
  const [activeFilter, setActiveFilter] = useState<HomeFilter>('recent')
  const [renameTarget, setRenameTarget] = useState<MyBookFile | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<MyBookFile | null>(null)
  const [folderRenameTarget, setFolderRenameTarget] = useState<MyBookFolder | null>(null)
  const [folderDeleteTarget, setFolderDeleteTarget] = useState<MyBookFolder | null>(null)
  const isFavoritesPage = initialTab === 'favorites'
  const recentFiles = [...files].sort(
    activeFilter === 'frequent' ? compareFilesByFrequent : compareFilesByUpdatedAt,
  )
  const favoriteItems = isFavoritesPage ? activeFavoriteItems(files, folders) : []
  const emptyState = emptyHomeState(initialTab)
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

  const hasItems = isFavoritesPage ? favoriteItems.length > 0 : recentFiles.length > 0

  return (
    <div className={cn(hasItems ? 'flex flex-col gap-4' : 'space-y-4')}>
      <div
        ref={filterBarRef}
        className={cn(
          'sticky top-14 z-20 -mx-4 flex items-center justify-between gap-4 px-4 py-2 transition-colors duration-150 md:-mx-6 md:px-6',
          isScrolled &&
            'bg-background/75 backdrop-blur-xl shadow-[0_1px_0_0_var(--token-colors-border-subtle)]',
        )}
      >
        {!isFavoritesPage ? (
          <ToggleGroup
            aria-label="File filter"
            variant="default"
            size="sm"
            spacing={2}
            value={[activeFilter]}
            onValueChange={(values) => {
              const next = values[0]
              if (next === 'recent' || next === 'frequent') {
                setActiveFilter(next)
              }
            }}
          >
            <ToggleGroupItem value="recent">Recent</ToggleGroupItem>
            <ToggleGroupItem value="frequent">Frequent</ToggleGroupItem>
          </ToggleGroup>
        ) : (
          <div />
        )}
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

      {hasItems ? (
        viewMode === 'list' ? (
          isMobile ? (
            <div className="flex flex-col">
              {isFavoritesPage
                ? favoriteItems.map((favorite, index) => (
                    <Fragment key={`${favorite.kind}:${favorite.item.id}`}>
                      {index > 0 ? <Separator className="bg-[var(--token-colors-border-subtle)]" /> : null}
                      {favorite.kind === 'folder'
                        ? renderFolderListItem(favorite.item)
                        : renderFileListItem(favorite.item)}
                    </Fragment>
                  ))
                : recentFiles.map((file, index) => (
                    <Fragment key={`file:${file.id}`}>
                      {index > 0 ? <Separator className="bg-[var(--token-colors-border-subtle)]" /> : null}
                      {renderFileListItem(file)}
                    </Fragment>
                  ))}
            </div>
          ) : (
            <Table>
              <TableHeader sticky>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="px-2 text-caption font-medium text-muted-foreground">Name</TableHead>
                  <TableHead className="hidden px-2 text-caption font-medium text-muted-foreground sm:table-cell">Last updated</TableHead>
                  <TableHead className="w-[92px] px-2 text-right text-caption font-medium text-muted-foreground">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isFavoritesPage
                  ? favoriteItems.map((favorite) =>
                      favorite.kind === 'folder'
                        ? renderFolderRow(favorite.item)
                        : renderFileRow(favorite.item)
                    )
                  : recentFiles.map((file) => renderFileRow(file))}
              </TableBody>
            </Table>
          )
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] content-start gap-6">
            {isFavoritesPage
              ? favoriteItems.map((favorite) =>
                  favorite.kind === 'folder'
                    ? renderFolderCard(favorite.item)
                    : renderFileCard(favorite.item)
                )
              : recentFiles.map((file) => renderFileCard(file))}
          </div>
        )
      ) : !isLoading ? (
        <div className="pt-12">
          <EmptyState
            title={emptyState.title}
            description={emptyState.description}
          />
        </div>
      ) : null}

      <FileNameDialog
        fileName={renameTarget?.name ?? ''}
        isOpen={Boolean(renameTarget)}
        existingFileNames={files
          .filter((file) => file.folderId === renameTarget?.folderId && file.id !== renameTarget?.id)
          .map((file) => file.name)}
        onClose={() => setRenameTarget(null)}
        onSubmit={(name) => renameTarget
          ? fileRepository.update(renameTarget.id, { name })
          : Promise.resolve({ success: false })}
      />
      <FolderNameDialog
        isOpen={Boolean(folderRenameTarget)}
        title="Rename folder"
        submitLabel="Save"
        initialName={folderRenameTarget?.name}
        onClose={() => setFolderRenameTarget(null)}
        existingFolderNames={folders
          .filter((folder) => folder.parentId === folderRenameTarget?.parentId && folder.id !== folderRenameTarget?.id)
          .map((folder) => folder.name)}
        onSubmit={(name) => folderRenameTarget ? folderRepository.update(folderRenameTarget.id, { name }) : Promise.resolve({ success: false })}
      />
      <DeleteFileDialog
        isOpen={Boolean(deleteTarget)}
        fileName={deleteTarget?.name ?? ''}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return
          deleteFile(deleteTarget)
        }}
      />
      <DeleteFileDialog
        isOpen={Boolean(folderDeleteTarget)}
        itemKind="folder"
        fileName={folderDeleteTarget?.name ?? ''}
        onClose={() => setFolderDeleteTarget(null)}
        onConfirm={() => {
          if (!folderDeleteTarget) return
          void folderRepository.delete(folderDeleteTarget.id).then((result) => {
            if (!result.success) return
            toast.add(deletedToast({
              itemName: folderDeleteTarget.name,
              onUndo: () => { void folderRepository.restore(folderDeleteTarget.id) },
            }))
          })
        }}
      />
    </div>
  )

  function renderFileListItem(file: MyBookFile) {
    const isFav = Boolean(file.isFavorite)
    return (
      <ListItem
        key={`file:${file.id}`}
        size="md"
        onClick={() => navigate(`/${file.type}/${file.id}`)}
        media={
          file.type === 'spreadsheet' ? (
            <HugeiconsIcon
              icon={Table01Icon}
              strokeWidth={1.75}
              className="size-6 shrink-0 text-muted-foreground"
            />
          ) : file.type === 'canvas' ? (
            <span aria-hidden="true" className="size-6 shrink-0 rounded-[5px] border-2 border-muted-foreground" />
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
              onRename={() => setRenameTarget(file)}
              onDuplicate={() => void fileRepository.duplicate(file.id)}
              onMove={(folderId) => fileRepository.update(file.id, { folderId })}
              onCreateFolder={(name, parentId) => folderRepository.create(name, parentId)}
              onToggleFavorite={() => void fileRepository.setFavorite(file.id, !isFav)}
              onDelete={() => setDeleteTarget(file)}
            />
          </div>
        }
      />
    )
  }

  function renderFolderListItem(folder: MyBookFolder) {
    const isFav = Boolean(folder.isFavorite)
    return (
      <ListItem
        key={`folder:${folder.id}`}
        size="md"
        onClick={() => navigate(`/folders/${folder.id}`)}
        media={
          <HugeiconsIcon
            icon={Folder01Icon}
            strokeWidth={1.75}
            className="size-5 shrink-0 text-muted-foreground"
          />
        }
        title={folder.name}
        description={`Updated ${formatUpdatedAt(folder.updatedAt)}`}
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
              onRename={() => setFolderRenameTarget(folder)}
              onMove={(destination) => folderRepository.update(folder.id, { parentId: destination })}
              onCreateFolder={(name, parentId) => folderRepository.create(name, parentId)}
              onToggleFavorite={() => void folderRepository.setFavorite(folder.id, !isFav)}
              onChangeColor={(color, colorVariant) => void folderRepository.update(folder.id, { color, colorVariant })}
              onDelete={() => setFolderDeleteTarget(folder)}
            />
          </div>
        }
      />
    )
  }

  function renderFileRow(file: MyBookFile) {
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
            ) : file.type === 'canvas' ? (
              <span aria-hidden="true" className="size-6 shrink-0 rounded-[5px] border-2 border-muted-foreground" />
            ) : (
              <WritinDocument size="sm" />
            )}
            <span className="truncate text-body font-medium text-foreground">{file.name}</span>
          </div>
        </TableCell>
        <TableCell className="hidden px-2 sm:table-cell">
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
              onRename={() => setRenameTarget(file)}
              onDuplicate={() => void fileRepository.duplicate(file.id)}
              onMove={(folderId) => fileRepository.update(file.id, { folderId })}
              onCreateFolder={(name, parentId) => folderRepository.create(name, parentId)}
              onToggleFavorite={() => void fileRepository.setFavorite(file.id, !isFav)}
              onDelete={() => setDeleteTarget(file)}
            />
          </div>
        </TableCell>
      </TableRow>
    )
  }

  function renderFolderRow(folder: MyBookFolder) {
    const isFav = Boolean(folder.isFavorite)
    return (
      <TableRow
        key={`folder:${folder.id}`}
        className="h-14 cursor-pointer"
        onClick={() => navigate(`/folders/${folder.id}`)}
      >
        <TableCell className="max-w-[240px] px-2 sm:max-w-none">
          <div className="flex items-center gap-3">
            <HugeiconsIcon
              icon={Folder01Icon}
              strokeWidth={1.75}
              className="size-5 shrink-0 text-muted-foreground"
            />
            <span className="truncate text-body font-medium text-foreground">{folder.name}</span>
          </div>
        </TableCell>
        <TableCell className="hidden px-2 sm:table-cell">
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
              onRename={() => setFolderRenameTarget(folder)}
              onMove={(destination) => folderRepository.update(folder.id, { parentId: destination })}
              onCreateFolder={(name, parentId) => folderRepository.create(name, parentId)}
              onToggleFavorite={() => void folderRepository.setFavorite(folder.id, !isFav)}
              onChangeColor={(color, colorVariant) => void folderRepository.update(folder.id, { color, colorVariant })}
              onDelete={() => setFolderDeleteTarget(folder)}
            />
          </div>
        </TableCell>
      </TableRow>
    )
  }

  function renderFileCard(file: MyBookFile) {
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
                onRename={() => setRenameTarget(file)}
                onDuplicate={() => void fileRepository.duplicate(file.id)}
                onMove={(folderId) => fileRepository.update(file.id, { folderId })}
                onCreateFolder={(name, parentId) => folderRepository.create(name, parentId)}
                onToggleFavorite={() => void fileRepository.setFavorite(file.id, !isFav)}
                onDelete={() => setDeleteTarget(file)}
              />
            </div>
          }
        />
      </div>
    )
  }

  function renderFolderCard(folder: MyBookFolder) {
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
                onRename={() => setFolderRenameTarget(folder)}
                onMove={(destination) => folderRepository.update(folder.id, { parentId: destination })}
                onCreateFolder={(name, parentId) => folderRepository.create(name, parentId)}
                onToggleFavorite={() => void folderRepository.setFavorite(folder.id, !isFav)}
                onChangeColor={(color, colorVariant) => void folderRepository.update(folder.id, { color, colorVariant })}
                onDelete={() => setFolderDeleteTarget(folder)}
              />
            </div>
          }
        />
      </div>
    )
  }
}

function emptyHomeState(activeTab: HomeTab) {
  if (activeTab === 'recent') {
    return {
      title: 'No recent files',
      description: 'Files you open or edit will appear here.',
    }
  }
  if (activeTab === 'favorites') {
    return {
      title: 'No favorite files yet',
      description: 'Favorite files and folders will appear here.',
    }
  }
  return {
    title: 'No files yet',
    description: 'Create a document or spreadsheet to get started.',
  }
}

function compareFilesByUpdatedAt(a: MyBookFile, b: MyBookFile) {
  const updated = b.updatedAt.localeCompare(a.updatedAt)
  if (updated !== 0) return updated
  const name = a.name.localeCompare(b.name, 'en-US', { sensitivity: 'base' })
  if (name !== 0) return name
  return a.id.localeCompare(b.id)
}

function compareFilesByFrequent(a: MyBookFile, b: MyBookFile) {
  const favDiff = Number(Boolean(b.isFavorite)) - Number(Boolean(a.isFavorite))
  if (favDiff !== 0) return favDiff
  return compareFilesByUpdatedAt(a, b)
}
