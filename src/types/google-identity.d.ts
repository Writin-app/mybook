export {}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string
            callback: (response: { credential?: string }) => void
          }) => void
          renderButton: (parent: HTMLElement, options?: Record<string, unknown>) => void
          prompt: (momentListener?: (notification: {
            isNotDisplayed: () => boolean
            isSkippedMoment: () => boolean
            isDisplayed: () => boolean
          }) => void) => void
          disableAutoSelect: () => void
        }
        oauth2: {
          initTokenClient: (config: {
            client_id: string
            scope: string
            hint?: string
            include_granted_scopes?: boolean
            callback: (response: {
              access_token?: string
              expires_in?: number
              scope?: string
              error?: string
              error_description?: string
            }) => void
          }) => {
            requestAccessToken: (overrides?: { prompt?: '' | 'consent' | 'select_account'; hint?: string }) => void
          }
          revoke: (token: string, callback?: () => void) => void
        }
      }
      picker?: {
        Action: {
          PICKED: string
          CANCEL: string
          LOADED: string
          ERROR: string
        }
        Feature: {
          MULTISELECT_ENABLED: string
          NAV_HIDDEN: string
          SUPPORT_DRIVES: string
        }
        ViewId: {
          DOCS: string
          FOLDERS: string
          DOCUMENTS: string
          SPREADSHEETS: string
        }
        Response: {
          ACTION: string
          DOCUMENTS: string
        }
        Document: {
          ID: string
          NAME: string
          MIME_TYPE: string
          PARENT_ID: string
          URL: string
        }
        DocsView: new (viewId?: string) => {
          setIncludeFolders: (include: boolean) => unknown
          setSelectFolderEnabled: (enable: boolean) => unknown
          setMimeTypes: (mimeTypes: string) => unknown
          setParent: (parentId: string) => unknown
          setMode: (mode: string) => unknown
        }
        DocsViewMode?: {
          LIST: string
          GRID: string
        }
        PickerBuilder: new () => {
          addView: (view: unknown) => unknown
          enableFeature: (feature: string) => unknown
          setOAuthToken: (token: string) => unknown
          setDeveloperKey: (key: string) => unknown
          setAppId: (appId: string) => unknown
          setTitle: (title: string) => unknown
          setCallback: (callback: (data: Record<string, unknown>) => void) => unknown
          build: () => { setVisible: (visible: boolean) => void }
        }
      }
    }
    gapi?: {
      load: (apiName: string, options: { callback: () => void; onerror?: (err: unknown) => void }) => void
    }
  }
}
