import { useState } from 'react'
import { File01Icon, Folder01Icon, GridViewIcon, LeftToRightListDashIcon, StarIcon, Table01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useNavigate } from 'react-router-dom'

import { cn } from '@/lib/utils'
import { EmptyState } from '../components/common/EmptyState'
import { DeleteFileDialog } from '../components/files/DeleteFileDialog'
import { FileActionsMenu } from '../components/files/FileActionsMenu'
import { FileCard } from '../components/files/FileCard'
import { FileNameDialog } from '../components/files/FileNameDialog'
import { FolderActionsMenu } from '../components/files/FolderActionsMenu'
import { FolderCard } from '../components/files/FolderCard'
import { FolderNameDialog } from '../components/files/FolderNameDialog'
import { Button } from '../components/ui/button'
import { SegmentedControl, SegmentedControlButton } from '../components/ui/segmented-control'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table'
import { toast } from '../components/ui/toast'
import { fileRepository, folderRepository } from '../database/repositories'
import { useLibraryData } from '../hooks/useLibraryData'
import type { MyBookFile, MyBookFolder } from '../types/files'
import { formatUpdatedAt } from '../utils/dateFormat'
import { deletedToast } from '../utils/deleteToast'
import { activeFavoriteItems } from '../utils/favorites'

type HomeTab = 'recent' | 'favorites' | 'all'
type ViewMode = 'list' | 'grid'

interface HomePageProps {
  initialTab?: HomeTab
}

export function HomePage({ initialTab = 'recent' }: HomePageProps) {
  const navigate = useNavigate()
  const { files, folders, isLoading } = useLibraryData()
  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const [renameTarget, setRenameTarget] = useState<MyBookFile | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<MyBookFile | null>(null)
  const [folderRenameTarget, setFolderRenameTarget] = useState<MyBookFolder | null>(null)
  const [folderDeleteTarget, setFolderDeleteTarget] = useState<MyBookFolder | null>(null)
  const isFavoritesPage = initialTab === 'favorites'
  const recentFiles = [...files].sort(compareFilesByUpdatedAt)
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
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-h6 font-semibold text-foreground">
          {isFavoritesPage ? 'Favorites' : initialTab === 'all' ? 'All files' : 'Recent'}
        </h2>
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
      </div>

      {hasItems ? (
        viewMode === 'list' ? (
          <Table>
            <TableHeader>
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
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
            <HugeiconsIcon
              icon={file.type === 'spreadsheet' ? Table01Icon : File01Icon}
              strokeWidth={1.75}
              className="size-5 shrink-0 text-muted-foreground"
            />
            <span className="truncate text-body font-medium text-foreground">{file.name}</span>
          </div>
        </TableCell>
        <TableCell className="hidden px-2 text-body text-muted-foreground sm:table-cell">
          Updated {formatUpdatedAt(file.updatedAt)}
        </TableCell>
        <TableCell className="px-2 text-right" onClick={(event) => event.stopPropagation()}>
          <div className="inline-flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={isFav ? `Remove from favorites file ${file.name}` : `Add to favorites file ${file.name}`}
              title={isFav ? 'Remove from favorites' : 'Add to favorites'}
              aria-pressed={isFav}
              onClick={() => void fileRepository.setFavorite(file.id, !isFav)}
              className="rounded-lg"
            >
              <HugeiconsIcon
                icon={StarIcon}
                strokeWidth={2}
                className={cn('size-4', isFav && 'fill-current text-amber-500')}
              />
            </Button>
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
        <TableCell className="hidden px-2 text-body text-muted-foreground sm:table-cell">
          Updated {formatUpdatedAt(folder.updatedAt)}
        </TableCell>
        <TableCell className="px-2 text-right" onClick={(event) => event.stopPropagation()}>
          <div className="inline-flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={isFav ? `Remove from favorites folder ${folder.name}` : `Add to favorites folder ${folder.name}`}
              title={isFav ? 'Remove from favorites' : 'Add to favorites'}
              aria-pressed={isFav}
              onClick={() => void folderRepository.setFavorite(folder.id, !isFav)}
              className="rounded-lg"
            >
              <HugeiconsIcon
                icon={StarIcon}
                strokeWidth={2}
                className={cn('size-4', isFav && 'fill-current text-amber-500')}
              />
            </Button>
            <FolderActionsMenu
              folderName={folder.name}
              folders={folders}
              folderId={folder.id}
              currentParentId={folder.parentId}
              isFavorite={isFav}
              onRename={() => setFolderRenameTarget(folder)}
              onMove={(destination) => folderRepository.update(folder.id, { parentId: destination })}
              onCreateFolder={(name, parentId) => folderRepository.create(name, parentId)}
              onToggleFavorite={() => void folderRepository.setFavorite(folder.id, !isFav)}
              onDelete={() => setFolderDeleteTarget(folder)}
            />
          </div>
        </TableCell>
      </TableRow>
    )
  }

  function renderFileCard(file: MyBookFile) {
    return (
      <FileCard
        key={`file:${file.id}`}
        name={file.name}
        meta={`Updated ${formatUpdatedAt(file.updatedAt)}`}
        type={file.type}
        syncStatus={file.syncStatus}
        folderName={folders.find((folder) => folder.id === file.folderId)?.name ?? 'Writin'}
        onOpen={() => navigate(`/${file.type}/${file.id}`)}
        action={
          <FileActionsMenu
            fileName={file.name}
            folders={folders}
            currentFolderId={file.folderId}
            isFavorite={Boolean(file.isFavorite)}
            onRename={() => setRenameTarget(file)}
            onDuplicate={() => void fileRepository.duplicate(file.id)}
            onMove={(folderId) => fileRepository.update(file.id, { folderId })}
            onCreateFolder={(name, parentId) => folderRepository.create(name, parentId)}
            onToggleFavorite={() => void fileRepository.setFavorite(file.id, !file.isFavorite)}
            onDelete={() => setDeleteTarget(file)}
          />
        }
      />
    )
  }

  function renderFolderCard(folder: MyBookFolder) {
    return (
      <FolderCard
        key={`folder:${folder.id}`}
        name={folder.name}
        fileCount={fileCount(folder.id)}
        folderCount={folderCount(folder.id)}
        onOpen={() => navigate(`/folders/${folder.id}`)}
        action={
          <FolderActionsMenu
            folderName={folder.name}
            folders={folders}
            folderId={folder.id}
            currentParentId={folder.parentId}
            isFavorite={Boolean(folder.isFavorite)}
            onRename={() => setFolderRenameTarget(folder)}
            onMove={(destination) => folderRepository.update(folder.id, { parentId: destination })}
            onCreateFolder={(name, parentId) => folderRepository.create(name, parentId)}
            onToggleFavorite={() => void folderRepository.setFavorite(folder.id, !folder.isFavorite)}
            onDelete={() => setFolderDeleteTarget(folder)}
          />
        }
      />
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
