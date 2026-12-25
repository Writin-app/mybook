// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { MouseEvent } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { FolderManagerView } from './FolderManagerView'
import { fileRepository, folderRepository } from '../../database/repositories'
import { toast } from '../ui/toast'
import type { MyBookFile, MyBookFolder } from '../../types/files'

const mockNavigate = vi.hoisted(() => vi.fn())
const mockLibraryData = vi.hoisted((): { files: MyBookFile[]; folders: MyBookFolder[]; isLoading: boolean } => ({
  files: [],
  folders: [],
  isLoading: false,
}))

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  }
})

vi.mock('../../hooks/useLibraryData', () => ({
  useLibraryData: () => mockLibraryData,
}))

vi.mock('../../database/repositories', () => ({
  fileRepository: {
    delete: vi.fn(),
    duplicate: vi.fn(),
    restore: vi.fn(),
    update: vi.fn(),
  },
  folderRepository: {
    create: vi.fn(),
    delete: vi.fn(),
    restore: vi.fn(),
    update: vi.fn(),
  },
}))

vi.mock('../ui/toast', () => ({
  toast: {
    add: vi.fn(),
  },
}))

vi.mock('./FileActionsMenu', () => ({
  FileActionsMenu: ({ fileName, onDelete }: { fileName: string; onDelete: () => void }) => (
    <button type="button" onClick={onDelete}>Delete file {fileName}</button>
  ),
}))

vi.mock('./FolderActionsMenu', () => ({
  FolderActionsMenu: ({ folderName, onDelete }: { folderName: string; onDelete: () => void }) => (
    <button type="button" onClick={onDelete}>Delete folder {folderName}</button>
  ),
}))

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function showModal(this: HTMLDialogElement) {
    this.open = true
  })
  HTMLDialogElement.prototype.close = vi.fn(function close(this: HTMLDialogElement) {
    this.open = false
  })
})

afterEach(() => {
  cleanup()
})

describe('FolderManagerView folder creation', () => {
  beforeEach(() => {
    mockNavigate.mockClear()
    mockLibraryData.files = []
    mockLibraryData.folders = []
    mockLibraryData.isLoading = false
    vi.mocked(folderRepository.create).mockReset()
    vi.mocked(folderRepository.delete).mockReset()
    vi.mocked(folderRepository.restore).mockReset()
    vi.mocked(fileRepository.delete).mockReset()
    vi.mocked(fileRepository.restore).mockReset()
    vi.mocked(fileRepository.delete).mockResolvedValue({ success: true })
    vi.mocked(folderRepository.delete).mockResolvedValue({ success: true })
    vi.mocked(toast.add).mockReset()
  })

  it('renders child files and folders without a duplicate breadcrumb', () => {
    mockLibraryData.folders = [
      {
        id: 'folder-1',
        driveFolderId: null,
        name: 'Sharu',
        parentId: null,
        createdAt: '2026-08-29T00:00:00.000Z',
        updatedAt: '2026-08-29T00:00:00.000Z',
        isDeleted: false,
      },
      {
        id: 'folder-2',
        driveFolderId: null,
        name: 'Inside sharu',
        parentId: 'folder-1',
        createdAt: '2026-08-29T00:00:00.000Z',
        updatedAt: '2026-08-29T00:00:00.000Z',
        isDeleted: false,
      },
    ]

    render(<MemoryRouter><FolderManagerView folderId="folder-2" /></MemoryRouter>)

    expect(screen.queryByRole('navigation', { name: 'Folder path' })).not.toBeInTheDocument()
  })

  it('keeps the Folders/Favorites row in flow and sticky below the header', () => {
    render(<MemoryRouter><FolderManagerView folderId={null} /></MemoryRouter>)

    const filterRow = screen.getByRole('group', { name: 'Library filter' }).parentElement
    expect(filterRow).toHaveClass('top-14')
  })

  it('requires confirmation before deleting a file inside a folder', async () => {
    mockLibraryData.folders = [{
      id: 'folder-1',
      driveFolderId: null,
      name: 'Projects',
      parentId: null,
      createdAt: '2026-08-29T00:00:00.000Z',
      updatedAt: '2026-08-29T00:00:00.000Z',
      isDeleted: false,
    }]
    mockLibraryData.files = [{
      id: 'file-1',
      driveFileId: null,
      name: 'Notes',
      type: 'document',
      folderId: 'folder-1',
      content: '',
      mimeType: 'application/x-mybook-document',
      createdAt: '2026-08-29T00:00:00.000Z',
      updatedAt: '2026-08-29T00:00:00.000Z',
      lastSyncedAt: null,
      syncStatus: 'pending',
      isDeleted: false,
    }]

    render(<MemoryRouter><FolderManagerView folderId="folder-1" /></MemoryRouter>)

    fireEvent.click(screen.getByRole('button', { name: 'Delete file Notes' }))

    expect(fileRepository.delete).not.toHaveBeenCalled()
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Move "Notes" to Trash?')

    fireEvent.click(screen.getByRole('button', { name: 'Move to Trash' }))

    await waitFor(() => expect(fileRepository.delete).toHaveBeenCalledWith('file-1'))
    expect(toast.add).toHaveBeenCalledWith(expect.objectContaining({
      title: '"Notes" deleted',
      type: 'success',
      priority: 'low',
    }))

    const toastArg = vi.mocked(toast.add).mock.calls.at(-1)?.[0]
    toastArg?.actionProps?.onClick?.({} as MouseEvent<HTMLButtonElement>)
    expect(fileRepository.restore).toHaveBeenCalledWith('file-1')
  })

  it('requires confirmation before deleting an empty folder', async () => {
    mockLibraryData.folders = [{
      id: 'folder-1',
      driveFolderId: null,
      name: 'Projects',
      parentId: null,
      createdAt: '2026-08-29T00:00:00.000Z',
      updatedAt: '2026-08-29T00:00:00.000Z',
      isDeleted: false,
    }]

    render(<MemoryRouter><FolderManagerView folderId={null} /></MemoryRouter>)

    const [deleteButton] = screen.getAllByRole('button', { name: 'Delete folder Projects' })
    expect(deleteButton).toBeDefined()
    fireEvent.click(deleteButton!)

    expect(folderRepository.delete).not.toHaveBeenCalled()
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Move "Projects" to Trash?')

    fireEvent.click(screen.getByRole('button', { name: 'Move to Trash' }))

    await waitFor(() => expect(folderRepository.delete).toHaveBeenCalledWith('folder-1'))
    expect(toast.add).toHaveBeenCalledWith(expect.objectContaining({
      title: '"Projects" deleted',
      type: 'success',
      priority: 'low',
    }))

    const toastArg = vi.mocked(toast.add).mock.calls.at(-1)?.[0]
    toastArg?.actionProps?.onClick?.({} as MouseEvent<HTMLButtonElement>)
    expect(folderRepository.restore).toHaveBeenCalledWith('folder-1')
  })

  it('does not render EmptyState while loading', () => {
    mockLibraryData.isLoading = true
    mockLibraryData.files = []
    mockLibraryData.folders = []

    render(<MemoryRouter><FolderManagerView folderId={null} /></MemoryRouter>)
    expect(screen.queryByText('No folders or files')).not.toBeInTheDocument()
  })

  it('persists the selected list or grid view mode in localStorage', () => {
    window.localStorage.removeItem('writin:library-view-mode')
    mockLibraryData.folders = [{
      id: 'folder-1',
      driveFolderId: null,
      name: 'Projects',
      parentId: null,
      createdAt: '2026-09-01T00:00:00.000Z',
      updatedAt: '2026-09-01T00:00:00.000Z',
      isDeleted: false,
    }]

    const { unmount } = render(<MemoryRouter><FolderManagerView folderId={null} /></MemoryRouter>)
    expect(document.querySelector('[data-slot="folder-illustration"][data-size="xxl"]')).not.toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Grid view'))
    expect(document.querySelector('[data-slot="folder-illustration"][data-size="xxl"]')).toBeInTheDocument()
    expect(window.localStorage.getItem('writin:library-view-mode')).toBe('grid')

    unmount()
    render(<MemoryRouter><FolderManagerView folderId={null} /></MemoryRouter>)
    expect(document.querySelector('[data-slot="folder-illustration"][data-size="xxl"]')).toBeInTheDocument()
  })
})

