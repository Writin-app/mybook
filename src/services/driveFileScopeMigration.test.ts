// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { db } from '../database/db'
import { useAuthStore } from '../stores/useAuthStore'
import {
  backupDocumentToDrive,
  createDriveFileInFolder,
  createVisibleFolderInParent,
  importDriveFilesToLocal,
  importPickedDriveFiles,
  permanentlyDeleteDriveFile,
  refreshDriveFileToLocal,
  restoreDriveFile,
  trashDriveFile,
  updateDriveFile,
} from './googleDrive'

describe('drive.file scope migration & import integrity', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    await db.files.clear()
    await db.folders.clear()
    await db.settings.clear()
    await db.syncQueue.clear()
    await db.fileVersions.clear()

    useAuthStore.setState({
      isAuthenticated: true,
      email: 'user@example.com',
      accessToken: 'drive-file-token',
      accessTokenExpiresAt: Date.now() + 3_600_000,
    })

    await db.settings.put({
      key: 'google-drive.mybook-folder-id',
      value: 'writin-root-id',
      updatedAt: new Date().toISOString(),
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('creates folders and documents, reads, updates, trashes, restores, and permanently deletes Writin-created items', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'sub-folder-1', name: 'Notes' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'doc-1', name: 'Hello.mybook.md', webViewLink: 'https://drive.google.com/file/d/doc-1/view' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ parents: ['sub-folder-1'] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'doc-1', name: 'Hello Updated.mybook.md', modifiedTime: '2026-12-30T10:00:00.000Z' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'doc-1', trashed: true }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'doc-1', trashed: false }), { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))

    const folder = await createVisibleFolderInParent('Notes', 'writin-root-id')
    expect(folder.id).toBe('sub-folder-1')

    const created = await createDriveFileInFolder('Hello.mybook.md', '# Hello', 'text/markdown', 'sub-folder-1')
    expect(created.id).toBe('doc-1')

    const updated = await updateDriveFile('doc-1', { name: 'Hello Updated.mybook.md', content: '# Updated', parentId: 'sub-folder-1' })
    expect(updated.name).toBe('Hello Updated.mybook.md')

    await expect(trashDriveFile('doc-1')).resolves.toBeUndefined()
    await expect(restoreDriveFile('doc-1')).resolves.toBeUndefined()
    await expect(permanentlyDeleteDriveFile('doc-1')).resolves.toBeUndefined()
    expect(fetchMock).toHaveBeenCalledTimes(7)
  })

  it('imports Picker-selected files (including plain/markdown) preserving original Drive IDs and preventing duplicates', async () => {
    vi.spyOn(globalThis, 'fetch')
      // First import: metadata + unauthorized external parent (404) + content
      .mockResolvedValueOnce(new Response(JSON.stringify({
        id: 'picked-doc-1',
        name: 'External Note.md',
        mimeType: 'text/markdown',
        parents: ['external-folder'],
        trashed: false,
        modifiedTime: '2026-12-30T10:00:00.000Z',
      }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: { message: 'Not found' } }), { status: 404 }))
      .mockResolvedValueOnce(new Response('# External Content', { status: 200 }))
      // Second import of same Drive ID: metadata + unauthorized external parent (404) + content
      .mockResolvedValueOnce(new Response(JSON.stringify({
        id: 'picked-doc-1',
        name: 'External Note.md',
        mimeType: 'text/markdown',
        parents: ['external-folder'],
        trashed: false,
        modifiedTime: '2026-12-30T11:00:00.000Z',
      }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: { message: 'Not found' } }), { status: 404 }))
      .mockResolvedValueOnce(new Response('# Updated External Content', { status: 200 }))

    const first = await importPickedDriveFiles([{ id: 'picked-doc-1', name: 'External Note.md', mimeType: 'text/markdown' }])
    expect(first.imported).toHaveLength(1)
    expect(first.imported[0]?.driveFileId).toBe('picked-doc-1')
    expect(first.failed).toHaveLength(0)

    const second = await importPickedDriveFiles([{ id: 'picked-doc-1', name: 'External Note.md', mimeType: 'text/markdown' }])
    expect(second.imported).toHaveLength(0)
    expect(second.updated).toHaveLength(1)

    const allFiles = await db.files.toArray()
    expect(allFiles).toHaveLength(1)
    expect(allFiles[0]?.driveFileId).toBe('picked-doc-1')
  })

  it('places Picker-imported files into the matching local subfolder when Drive parent matches', async () => {
    await db.folders.add({
      id: 'local-sub-1',
      driveFolderId: 'drive-sub-1',
      workspaceType: 'drive',
      name: 'Projects',
      parentId: null,
      createdAt: '2026-12-30T09:00:00.000Z',
      updatedAt: '2026-12-30T09:00:00.000Z',
      isDeleted: false,
    })

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({
        id: 'picked-in-sub',
        name: 'Sub Note.md',
        mimeType: 'text/markdown',
        parents: ['drive-sub-1'],
        trashed: false,
        modifiedTime: '2026-12-30T10:00:00.000Z',
      }), { status: 200 }))
      .mockResolvedValueOnce(new Response('# Inside Subfolder', { status: 200 }))

    const result = await importPickedDriveFiles([{ id: 'picked-in-sub', name: 'Sub Note.md', mimeType: 'text/markdown' }])
    expect(result.imported).toHaveLength(1)
    expect(result.imported[0]?.folderId).toBe('local-sub-1')
  })

  it('recreates accessible Drive subfolder hierarchy when importing Picker-selected files', async () => {
    vi.spyOn(globalThis, 'fetch')
      // 1. Picked file metadata
      .mockResolvedValueOnce(new Response(JSON.stringify({
        id: 'picked-nested-file',
        name: 'Nested.md',
        mimeType: 'text/markdown',
        parents: ['drive-inner-folder'],
        trashed: false,
        modifiedTime: '2026-12-30T10:00:00.000Z',
      }), { status: 200 }))
      // 2. Accessible parent folder metadata (child of writin-root-id)
      .mockResolvedValueOnce(new Response(JSON.stringify({
        id: 'drive-inner-folder',
        name: 'Inner Notes',
        mimeType: 'application/vnd.google-apps.folder',
        parents: ['writin-root-id'],
        trashed: false,
      }), { status: 200 }))
      // 3. Picked file content
      .mockResolvedValueOnce(new Response('# Nested Content', { status: 200 }))

    const result = await importPickedDriveFiles([{ id: 'picked-nested-file', name: 'Nested.md', mimeType: 'text/markdown' }])
    expect(result.imported).toHaveLength(1)
    const folderId = result.imported[0]?.folderId
    expect(folderId).toBeTruthy()
    const createdFolder = await db.folders.get(folderId!)
    expect(createdFolder?.name).toBe('Inner Notes')
    expect(createdFolder?.driveFolderId).toBe('drive-inner-folder')
    expect(createdFolder?.parentId).toBeNull()
  })

  it('preserves local documents and surfaces clear error when a Drive file is unauthorized (404/403) during folder sync', async () => {
    await db.files.add({
      id: 'local-1',
      driveFileId: 'unauthorized-drive-id',
      workspaceType: 'drive',
      name: 'My Protected Doc',
      type: 'document',
      folderId: null,
      content: JSON.stringify({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Keep me safe' }] }] }),
      mimeType: 'text/markdown',
      createdAt: '2026-12-30T09:00:00.000Z',
      updatedAt: '2026-12-30T09:00:00.000Z',
      lastSyncedAt: '2026-12-30T09:00:00.000Z',
      syncStatus: 'backed-up',
      isDeleted: false,
    })

    vi.spyOn(globalThis, 'fetch')
      // prepareWritinDriveFolder -> /files/writin-root-id
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'writin-root-id', name: 'Writin', mimeType: 'application/vnd.google-apps.folder', trashed: false }), { status: 200 }))
      // listChildFiles(writin-root-id) -> empty (file is outside root or unauthorized)
      .mockResolvedValueOnce(new Response(JSON.stringify({ files: [] }), { status: 200 }))
      // listChildFolders(writin-root-id) -> empty
      .mockResolvedValueOnce(new Response(JSON.stringify({ files: [] }), { status: 200 }))
      // getDriveFileStatus(unauthorized-drive-id) -> 404
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: { message: 'File not found' } }), { status: 404 }))

    await importDriveFilesToLocal()

    const preserved = await db.files.get('local-1')
    expect(preserved?.isDeleted).toBe(false)
    expect(preserved?.syncStatus).toBe('failed')
    expect(preserved?.syncError).toMatch(/Google Picker|authorized/i)
  })

  it('preserves Picker-authorized files outside the Writin root folder during importDriveFilesToLocal', async () => {
    await db.files.add({
      id: 'picked-local-1',
      driveFileId: 'picked-external-id',
      workspaceType: 'drive',
      name: 'Picked File',
      type: 'document',
      folderId: null,
      content: 'hello',
      mimeType: 'text/markdown',
      createdAt: '2026-12-30T09:00:00.000Z',
      updatedAt: '2026-12-30T09:00:00.000Z',
      lastSyncedAt: '2026-12-30T09:00:00.000Z',
      syncStatus: 'backed-up',
      isDeleted: false,
    })

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'writin-root-id', name: 'Writin', mimeType: 'application/vnd.google-apps.folder', trashed: false }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ files: [] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ files: [] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'picked-external-id', name: 'Picked File.md', mimeType: 'text/markdown', trashed: false }), { status: 200 }))

    await importDriveFilesToLocal()

    const file = await db.files.get('picked-local-1')
    expect(file?.isDeleted).toBe(false)
    expect(file?.syncStatus).toBe('backed-up')
  })

  it('syncs and refreshes a Writin-created file across two simulated sessions/devices', async () => {
    const doc = {
      id: 'cross-device-1',
      driveFileId: null as string | null,
      workspaceType: 'drive' as const,
      name: 'Cross Device Note',
      type: 'document' as const,
      folderId: null,
      content: JSON.stringify({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Device A' }] }] }),
      mimeType: 'text/markdown',
      createdAt: '2026-12-30T09:00:00.000Z',
      updatedAt: '2026-12-30T09:00:00.000Z',
      lastSyncedAt: null,
      syncStatus: 'pending' as const,
      isDeleted: false,
    }
    await db.files.add(doc)

    vi.spyOn(globalThis, 'fetch')
      // Device A backup: ensureMyBookDriveFolder -> createDriveFileInFolder
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'writin-root-id', name: 'Writin', mimeType: 'application/vnd.google-apps.folder', trashed: false }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'drive-cross-1', name: 'Cross Device Note.mybook.md', modifiedTime: '2026-12-30T09:05:00.000Z' }), { status: 200 }))
      // Device B refresh: getDriveFileStatus -> getDriveFileContent
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'drive-cross-1', name: 'Cross Device Note.mybook.md', mimeType: 'text/markdown', trashed: false, modifiedTime: '2026-12-30T09:10:00.000Z' }), { status: 200 }))
      .mockResolvedValueOnce(new Response('Device B updated content', { status: 200 }))

    const backupRes = await backupDocumentToDrive({
      fileId: doc.id,
      title: doc.name,
      content: doc.content,
      folderId: doc.folderId,
    })
    expect(backupRes.success).toBe(true)

    const refreshRes = await refreshDriveFileToLocal('cross-device-1')
    expect(refreshRes.updated).toBe(true)
    const updated = await db.files.get('cross-device-1')
    expect(updated?.content).toContain('Device B updated content')
  })
})
