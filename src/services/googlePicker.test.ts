// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useAuthStore } from '../stores/useAuthStore'
import { getGooglePickerConfigError, pickDriveFiles, pickDriveFolder } from './googlePicker'

describe('googlePicker service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.unstubAllEnvs()
    useAuthStore.setState({
      isAuthenticated: true,
      email: 'user@example.com',
      accessToken: 'valid-drive-file-token',
      accessTokenExpiresAt: Date.now() + 3_600_000,
    })
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('reports clear configuration errors when API key or App ID is missing or invalid', () => {
    vi.stubEnv('VITE_GOOGLE_PICKER_API_KEY', '')
    vi.stubEnv('VITE_GOOGLE_APP_ID', '')
    expect(getGooglePickerConfigError()).toMatch(/VITE_GOOGLE_PICKER_API_KEY.*VITE_GOOGLE_APP_ID/i)

    vi.stubEnv('VITE_GOOGLE_PICKER_API_KEY', 'test-api-key')
    vi.stubEnv('VITE_GOOGLE_APP_ID', 'not-a-number')
    expect(getGooglePickerConfigError()).toMatch(/numeric Google Cloud project number/i)

    vi.stubEnv('VITE_GOOGLE_APP_ID', '123456789012')
    expect(getGooglePickerConfigError()).toBeNull()
  })

  it('configures PickerBuilder with developerKey, numeric appId, and OAuth token for folder selection', async () => {
    vi.stubEnv('VITE_GOOGLE_PICKER_API_KEY', 'restricted-browser-key')
    vi.stubEnv('VITE_GOOGLE_APP_ID', '9876543210')

    const setDeveloperKey = vi.fn()
    const setAppId = vi.fn()
    const setOAuthToken = vi.fn()
    const setVisible = vi.fn()
    const setParent = vi.fn()
    let registeredCallback: ((data: Record<string, unknown>) => void) | null = null

    window.gapi = {
      load: vi.fn((_name, opts) => opts.callback()),
    }
    window.google = {
      accounts: window.google?.accounts as NonNullable<Window['google']>['accounts'],
      picker: {
        Action: { PICKED: 'picked', CANCEL: 'cancel', LOADED: 'loaded', ERROR: 'error' },
        Feature: { MULTISELECT_ENABLED: 'multiselect', NAV_HIDDEN: 'navhidden', SUPPORT_DRIVES: 'supportdrives' },
        ViewId: { DOCS: 'docs', FOLDERS: 'folders', DOCUMENTS: 'documents', SPREADSHEETS: 'spreadsheets' },
        Response: { ACTION: 'action', DOCUMENTS: 'docs' },
        Document: { ID: 'id', NAME: 'name', MIME_TYPE: 'mimeType', PARENT_ID: 'parentId', URL: 'url' },
        DocsView: class {
          setIncludeFolders = vi.fn()
          setSelectFolderEnabled = vi.fn()
          setMimeTypes = vi.fn()
          setParent = setParent
          setMode = vi.fn()
        },
        PickerBuilder: class {
          addView = vi.fn()
          enableFeature = vi.fn()
          setOAuthToken = setOAuthToken
          setDeveloperKey = setDeveloperKey
          setAppId = setAppId
          setTitle = vi.fn()
          setCallback = vi.fn((cb) => {
            registeredCallback = cb
          })
          build = vi.fn(() => ({ setVisible }))
        },
      },
    }

    const promise = pickDriveFolder()
    await vi.waitFor(() => expect(setVisible).toHaveBeenCalledWith(true))

    expect(setParent).toHaveBeenCalledWith('root')
    expect(setDeveloperKey).toHaveBeenCalledWith('restricted-browser-key')
    expect(setAppId).toHaveBeenCalledWith('9876543210')
    expect(setOAuthToken).toHaveBeenCalledWith('valid-drive-file-token')

    registeredCallback!({
      action: 'picked',
      docs: [{ id: 'folder-123', name: 'Writin', mimeType: 'application/vnd.google-apps.folder' }],
    })

    await expect(promise).resolves.toEqual({
      id: 'folder-123',
      name: 'Writin',
      mimeType: 'application/vnd.google-apps.folder',
      parentId: undefined,
      url: undefined,
    })
  })

  it('supports multi-file selection and cancellation in pickDriveFiles', async () => {
    vi.stubEnv('VITE_GOOGLE_PICKER_API_KEY', 'restricted-browser-key')
    vi.stubEnv('VITE_GOOGLE_APP_ID', '9876543210')

    const enableFeature = vi.fn()
    let registeredCallback: ((data: Record<string, unknown>) => void) | null = null

    window.gapi = { load: vi.fn((_name, opts) => opts.callback()) }
    window.google = {
      accounts: window.google?.accounts as NonNullable<Window['google']>['accounts'],
      picker: {
        Action: { PICKED: 'picked', CANCEL: 'cancel', LOADED: 'loaded', ERROR: 'error' },
        Feature: { MULTISELECT_ENABLED: 'multiselect', NAV_HIDDEN: 'navhidden', SUPPORT_DRIVES: 'supportdrives' },
        ViewId: { DOCS: 'docs', FOLDERS: 'folders', DOCUMENTS: 'documents', SPREADSHEETS: 'spreadsheets' },
        Response: { ACTION: 'action', DOCUMENTS: 'docs' },
        Document: { ID: 'id', NAME: 'name', MIME_TYPE: 'mimeType', PARENT_ID: 'parentId', URL: 'url' },
        DocsView: class {
          setIncludeFolders = vi.fn()
          setSelectFolderEnabled = vi.fn()
          setMimeTypes = vi.fn()
          setParent = vi.fn()
          setMode = vi.fn()
        },
        PickerBuilder: class {
          addView = vi.fn()
          enableFeature = enableFeature
          setOAuthToken = vi.fn()
          setDeveloperKey = vi.fn()
          setAppId = vi.fn()
          setTitle = vi.fn()
          setCallback = vi.fn((cb) => {
            registeredCallback = cb
          })
          build = vi.fn(() => ({ setVisible: vi.fn() }))
        },
      },
    }

    const cancelPromise = pickDriveFiles()
    await vi.waitFor(() => expect(registeredCallback).not.toBeNull())
    expect(enableFeature).toHaveBeenCalledWith('multiselect')
    registeredCallback!({ action: 'cancel' })
    await expect(cancelPromise).resolves.toEqual([])
  })
})
