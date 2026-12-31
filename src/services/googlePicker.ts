import { useAuthStore } from '../stores/useAuthStore'

const GAPI_SCRIPT_SRC = 'https://apis.google.com/js/api.js'

const IMPORTABLE_PICKER_MIME_TYPES = [
  'text/markdown',
  'text/x-markdown',
  'text/plain',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.google-apps.document',
  'application/vnd.google-apps.spreadsheet',
].join(',')

export interface PickedDriveItem {
  id: string
  name: string
  mimeType: string
  parentId?: string
  url?: string
}

export type GooglePickerResult =
  | { cancelled: true; items: [] }
  | { cancelled: false; items: PickedDriveItem[] }

let gapiPickerPromise: Promise<void> | null = null

export function getGooglePickerConfig() {
  const apiKey = import.meta.env.VITE_GOOGLE_PICKER_API_KEY?.trim() ?? ''
  const appId = import.meta.env.VITE_GOOGLE_APP_ID?.trim() ?? ''
  return { apiKey, appId }
}

export function getGooglePickerConfigError(): string | null {
  const { apiKey, appId } = getGooglePickerConfig()
  if (!apiKey && !appId) {
    return 'Google Picker is not configured. Set VITE_GOOGLE_PICKER_API_KEY and VITE_GOOGLE_APP_ID (your Google Cloud project number).'
  }
  if (!apiKey) {
    return 'Google Picker is missing VITE_GOOGLE_PICKER_API_KEY.'
  }
  if (!appId) {
    return 'Google Picker is missing VITE_GOOGLE_APP_ID (your Google Cloud project number).'
  }
  if (!/^\d+$/u.test(appId)) {
    return 'VITE_GOOGLE_APP_ID must be your numeric Google Cloud project number.'
  }
  return null
}

export function loadGooglePickerApi(): Promise<void> {
  if (window.google?.picker) return Promise.resolve()
  if (gapiPickerPromise) return gapiPickerPromise

  gapiPickerPromise = new Promise<void>((resolve, reject) => {
    const loadPickerModule = () => {
      if (!window.gapi?.load) {
        gapiPickerPromise = null
        reject(new Error('Google API loader (gapi) is unavailable.'))
        return
      }
      window.gapi.load('picker', {
        callback: () => {
          if (!window.google?.picker) {
            gapiPickerPromise = null
            reject(new Error('Google Picker library failed to initialize.'))
            return
          }
          resolve()
        },
        onerror: () => {
          gapiPickerPromise = null
          reject(new Error('Could not load Google Picker.'))
        },
      })
    }

    if (window.gapi?.load) {
      loadPickerModule()
      return
    }

    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GAPI_SCRIPT_SRC}"]`)
    if (existing) {
      existing.addEventListener('load', loadPickerModule, { once: true })
      existing.addEventListener('error', () => {
        gapiPickerPromise = null
        reject(new Error('Could not load Google API script.'))
      }, { once: true })
      return
    }

    const script = document.createElement('script')
    script.src = GAPI_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = loadPickerModule
    script.onerror = () => {
      gapiPickerPromise = null
      reject(new Error('Could not load Google API script.'))
    }
    document.head.appendChild(script)
  })

  return gapiPickerPromise
}

function normalizePickedDocuments(docs: unknown, pickerDoc: NonNullable<Window['google']>['picker']): PickedDriveItem[] {
  if (!Array.isArray(docs) || !pickerDoc) return []
  const items: PickedDriveItem[] = []
  for (const raw of docs) {
    if (!raw || typeof raw !== 'object') continue
    const record = raw as Record<string, unknown>
    const id = typeof record[pickerDoc.Document.ID] === 'string'
      ? (record[pickerDoc.Document.ID] as string)
      : typeof record.id === 'string'
        ? record.id
        : ''
    const name = typeof record[pickerDoc.Document.NAME] === 'string'
      ? (record[pickerDoc.Document.NAME] as string)
      : typeof record.name === 'string'
        ? record.name
        : ''
    const mimeType = typeof record[pickerDoc.Document.MIME_TYPE] === 'string'
      ? (record[pickerDoc.Document.MIME_TYPE] as string)
      : typeof record.mimeType === 'string'
        ? record.mimeType
        : ''
    const parentId = typeof record[pickerDoc.Document.PARENT_ID] === 'string'
      ? (record[pickerDoc.Document.PARENT_ID] as string)
      : typeof record.parentId === 'string'
        ? record.parentId
        : undefined
    const url = typeof record[pickerDoc.Document.URL] === 'string'
      ? (record[pickerDoc.Document.URL] as string)
      : typeof record.url === 'string'
        ? record.url
        : undefined
    if (!id) continue
    items.push({ id, name: name || 'Untitled', mimeType, parentId, url })
  }
  return items
}

async function openPicker(mode: 'folder' | 'files', options: { title?: string; multiSelect?: boolean; parentFolderId?: string } = {}): Promise<GooglePickerResult> {
  const configError = getGooglePickerConfigError()
  if (configError) {
    throw new Error(configError)
  }

  const accessToken = await useAuthStore.getState().getAccessToken()
  if (!accessToken) {
    throw new Error('Your Google session expired. Please sign in again before opening Google Picker.')
  }

  await loadGooglePickerApi()
  const pickerApi = window.google?.picker
  if (!pickerApi) {
    throw new Error('Google Picker is unavailable.')
  }

  const { apiKey, appId } = getGooglePickerConfig()

  return await new Promise<GooglePickerResult>((resolve, reject) => {
    const view = mode === 'folder'
      ? new pickerApi.DocsView(pickerApi.ViewId.FOLDERS)
      : new pickerApi.DocsView(pickerApi.ViewId.DOCS)

    const builder = new pickerApi.PickerBuilder()
    if (mode === 'folder') {
      view.setIncludeFolders(true)
      view.setSelectFolderEnabled(true)
      view.setParent(options.parentFolderId ?? 'root')
      builder.addView(view)
    } else {
      // Tab 1: browse by folder starting from the connected vault (or Drive root)
      view.setIncludeFolders(true)
      view.setSelectFolderEnabled(false)
      view.setMimeTypes(IMPORTABLE_PICKER_MIME_TYPES)
      if (options.parentFolderId) {
        view.setParent(options.parentFolderId)
      }
      builder.addView(view)

      // Tab 2: flat view across all inner folders for bulk multi-select
      const flatView = new pickerApi.DocsView(pickerApi.ViewId.DOCS)
      flatView.setIncludeFolders(false)
      flatView.setSelectFolderEnabled(false)
      flatView.setMimeTypes(IMPORTABLE_PICKER_MIME_TYPES)
      builder.addView(flatView)
    }

    builder.setOAuthToken(accessToken)
    builder.setDeveloperKey(apiKey)
    builder.setAppId(appId)
    if (options.title) {
      builder.setTitle(options.title)
    }
    if (mode === 'files' && options.multiSelect !== false) {
      builder.enableFeature(pickerApi.Feature.MULTISELECT_ENABLED)
    }

    builder.setCallback((data: Record<string, unknown>) => {
      const action = data[pickerApi.Response.ACTION] ?? data.action
      if (action === pickerApi.Action.PICKED) {
        const docs = data[pickerApi.Response.DOCUMENTS] ?? data.docs
        resolve({
          cancelled: false,
          items: normalizePickedDocuments(docs, pickerApi),
        })
        return
      }
      if (action === pickerApi.Action.CANCEL) {
        resolve({ cancelled: true, items: [] })
        return
      }
      if (action === pickerApi.Action.ERROR) {
        reject(new Error('Google Picker encountered an error while loading your Drive files.'))
      }
    })

    const picker = builder.build()
    picker.setVisible(true)
  })
}

export async function pickDriveFolder(options?: { title?: string }): Promise<PickedDriveItem | null> {
  const result = await openPicker('folder', {
    title: options?.title ?? 'Select your Writin folder in Google Drive',
    multiSelect: false,
  })
  if (result.cancelled) return null
  return result.items[0] ?? null
}

export async function pickDriveFiles(options?: { title?: string; multiSelect?: boolean; parentFolderId?: string }): Promise<PickedDriveItem[]> {
  const result = await openPicker('files', {
    title: options?.title ?? 'Select files in Google Drive to authorize and import',
    multiSelect: options?.multiSelect ?? true,
    parentFolderId: options?.parentFolderId,
  })
  if (result.cancelled) return []
  return result.items
}
