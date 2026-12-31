import {
  CloudArrowUpIcon,
  ExclamationCircleIcon,
  FolderOpenIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { Button } from '../components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../components/ui/dialog'

import { authApiUrl, getAuthConfigError, isBackendAuthEnabled, useAuthStore } from '../stores/useAuthStore'
import {
  type DriveVaultSummary,
  ensureVaultManifest,
  findDriveRootFolderByName,
  getDriveDiscoveryErrorKind,
  inspectDriveVaultFolder,
  listExistingDriveVaults,
  selectExistingDriveVault,
  setDriveVaultRootName,
} from '../services/googleDrive'
import { getGooglePickerConfigError, pickDriveFolder } from '../services/googlePicker'
import {
  canPickDeviceDirectory,
  initializeLocalWorkspace,
  pickLocalWorkspaceDirectory,
  type LocalWorkspaceStoragePreference,
  type PickedLocalWorkspaceDirectory,
} from '../services/localWorkspace'
import { useWorkspaceStore } from '../stores/useWorkspaceStore'
import { loadGoogleIdentity } from '../utils/googleIdentity'
import { getSafeReturnPath } from '../utils/navigation'

interface LoginLocationState {
  from?: string
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const googleButtonRef = useRef<HTMLDivElement>(null)
  const [isLocalSetupOpen, setIsLocalSetupOpen] = useState(false)
  const [isCloudSetupOpen, setIsCloudSetupOpen] = useState(false)
  const [cloudVaultName, setCloudVaultName] = useState('Writin')
  const [isCreatingCloudWorkspace, setIsCreatingCloudWorkspace] = useState(false)
  const [existingVaults, setExistingVaults] = useState<DriveVaultSummary[]>([])
  const [isLoadingExistingVaults, setIsLoadingExistingVaults] = useState(false)
  const [vaultDiscoveryError, setVaultDiscoveryError] = useState<{
    kind: 'auth' | 'permission' | 'network' | 'incomplete' | 'unknown'
    message: string
  } | null>(null)
  const [pendingUnrecognizedFolder, setPendingUnrecognizedFolder] = useState<{ id: string; name: string } | null>(null)
  const [isInspectingPickedFolder, setIsInspectingPickedFolder] = useState(false)
  const [isCheckingVaultName, setIsCheckingVaultName] = useState(false)
  const [checkedVaultName, setCheckedVaultName] = useState('')
  const [vaultNameConflict, setVaultNameConflict] = useState<string | null>(null)
  const [vaultNameCheckError, setVaultNameCheckError] = useState<string | null>(null)
  const [cloudSetupError, setCloudSetupError] = useState<string | null>(null)
  const [vaultChoiceMode, setVaultChoiceMode] = useState<'select' | 'create'>('select')
  const [selectedVaultId, setSelectedVaultId] = useState<string | null>(null)
  const [selectedVaultName, setSelectedVaultName] = useState<string>('Writin')

  const supportsDeviceFolder = useMemo(() => canPickDeviceDirectory(), [])
  const isAppleMobile = useMemo(() => typeof navigator !== 'undefined' && /iPad|iPhone|iPod/i.test(navigator.userAgent), [])

  const [workspaceName, setWorkspaceName] = useState('Writin')
  const [storagePreference, setStoragePreference] = useState<LocalWorkspaceStoragePreference>(supportsDeviceFolder ? 'file-system' : 'private')
  const [selectedDirectory, setSelectedDirectory] = useState<PickedLocalWorkspaceDirectory | null>(null)
  const [localSetupError, setLocalSetupError] = useState<string | null>(null)
  const [isPickingDirectory, setIsPickingDirectory] = useState(false)
  const [isCreatingLocalWorkspace, setIsCreatingLocalWorkspace] = useState(false)
  const { clearError, error, isLoading, completeLogin, reconnect } = useAuthStore()
  const { createLocalWorkspace, selectGoogleWorkspace } = useWorkspaceStore()
  const searchParams = new URLSearchParams(location.search)
  const setupAfterBackendLogin = searchParams.get('setup') === 'google'
  const destination = getSafeReturnPath(setupAfterBackendLogin
    ? searchParams.get('returnTo')
    : (location.state as LoginLocationState | null)?.from)
  const queryError = searchParams.get('error')
  const configError = getAuthConfigError()
  const normalizedCloudVaultName = cloudVaultName.trim().toLocaleLowerCase()
  const shouldCheckCloudVaultName = isCloudSetupOpen && !isLoadingExistingVaults && !vaultDiscoveryError && vaultChoiceMode === 'create'
  const isCloudVaultNameValid = Boolean(normalizedCloudVaultName) &&
    checkedVaultName === normalizedCloudVaultName &&
    !vaultNameConflict &&
    !vaultNameCheckError &&
    !isCheckingVaultName

  useEffect(() => {
    if (!shouldCheckCloudVaultName) {
      setIsCheckingVaultName(false)
      return
    }

    if (!normalizedCloudVaultName) {
      setCheckedVaultName('')
      setVaultNameConflict(null)
      setVaultNameCheckError(null)
      setIsCheckingVaultName(false)
      return
    }

    let cancelled = false
    setCheckedVaultName('')
    setVaultNameConflict(null)
    setVaultNameCheckError(null)
    setIsCheckingVaultName(true)
    const timeout = window.setTimeout(() => {
      void findDriveRootFolderByName(cloudVaultName.trim()).then((folder) => {
        if (cancelled) return
        setVaultNameConflict(folder?.name ?? null)
        setCheckedVaultName(normalizedCloudVaultName)
      }).catch(() => {
        if (cancelled) return
        setVaultNameCheckError('Could not check Google Drive for an existing root folder. Try again.')
        setCheckedVaultName(normalizedCloudVaultName)
      }).finally(() => {
        if (!cancelled) setIsCheckingVaultName(false)
      })
    }, 300)

    return () => {
      cancelled = true
      window.clearTimeout(timeout)
    }
  }, [cloudVaultName, normalizedCloudVaultName, shouldCheckCloudVaultName])

  useEffect(() => {
    clearError()
  }, [clearError])

  const handleGoogleLoginSuccess = useCallback(async () => {
    setIsCloudSetupOpen(true)
    setIsLoadingExistingVaults(true)
    setVaultDiscoveryError(null)
    setCloudSetupError(null)
    setPendingUnrecognizedFolder(null)
    try {
      const vaults = await listExistingDriveVaults()
      setExistingVaults(vaults)
      const first = vaults[0]
      if (first) {
        setVaultChoiceMode('select')
        setSelectedVaultId(first.id)
        setSelectedVaultName(first.name)
      } else {
        setVaultChoiceMode('create')
        setSelectedVaultId(null)
        setCloudVaultName('Writin')
      }
    } catch (err) {
      const kind = getDriveDiscoveryErrorKind(err)
      const fallback = kind === 'auth'
        ? 'Your Google session expired or is unauthorized. Reconnect and retry.'
        : kind === 'permission'
          ? 'Google Drive permission was denied. Reconnect to grant Drive access and retry.'
          : kind === 'network'
            ? 'Could not reach Google Drive. Check your connection and retry.'
            : kind === 'incomplete'
              ? 'Google Drive folder search was incomplete. Please retry.'
              : 'Could not check your Google Drive for existing vaults. Please retry.'
      setVaultDiscoveryError({
        kind,
        message: err instanceof Error && err.message ? err.message : fallback,
      })
    } finally {
      setIsLoadingExistingVaults(false)
    }
  }, [])

  const applyConnectedPickedVault = useCallback((id: string, name: string) => {
    setVaultDiscoveryError(null)
    setPendingUnrecognizedFolder(null)
    setExistingVaults((prev) => (prev.some((v) => v.id === id) ? prev : [{ id, name }, ...prev]))
    setVaultChoiceMode('select')
    setSelectedVaultId(id)
    setSelectedVaultName(name)
  }, [])

  const handlePickExistingFolder = useCallback(async () => {
    setCloudSetupError(null)
    setPendingUnrecognizedFolder(null)
    setIsInspectingPickedFolder(true)
    try {
      const picked = await pickDriveFolder()
      if (!picked) return
      const inspection = await inspectDriveVaultFolder(picked.id, picked.name)
      if (inspection.status === 'verified-manifest') {
        await selectExistingDriveVault(inspection.folderId, inspection.folderName, inspection.manifestFileId)
        applyConnectedPickedVault(inspection.folderId, inspection.folderName)
        return
      }
      if (inspection.status === 'legacy-vault') {
        const ensured = await ensureVaultManifest(inspection.folderId).catch(() => null)
        await selectExistingDriveVault(inspection.folderId, inspection.folderName, ensured?.manifestFileId)
        applyConnectedPickedVault(inspection.folderId, inspection.folderName)
        return
      }
      setPendingUnrecognizedFolder({ id: inspection.folderId, name: inspection.folderName })
    } catch (err) {
      setCloudSetupError(err instanceof Error ? err.message : 'Could not open Google Picker.')
    } finally {
      setIsInspectingPickedFolder(false)
    }
  }, [applyConnectedPickedVault])

  const handleConfirmInitializeUnrecognizedFolder = useCallback(async () => {
    if (!pendingUnrecognizedFolder) return
    setCloudSetupError(null)
    setIsInspectingPickedFolder(true)
    try {
      const ensured = await ensureVaultManifest(pendingUnrecognizedFolder.id)
      await selectExistingDriveVault(pendingUnrecognizedFolder.id, pendingUnrecognizedFolder.name, ensured.manifestFileId)
      applyConnectedPickedVault(pendingUnrecognizedFolder.id, pendingUnrecognizedFolder.name)
    } catch (err) {
      setCloudSetupError(err instanceof Error ? err.message : 'Could not initialize the selected folder as a Writin vault.')
    } finally {
      setIsInspectingPickedFolder(false)
    }
  }, [applyConnectedPickedVault, pendingUnrecognizedFolder])

  useEffect(() => {
    if (setupAfterBackendLogin && !isCloudSetupOpen && !isLoadingExistingVaults) {
      void handleGoogleLoginSuccess()
    }
  }, [handleGoogleLoginSuccess, isCloudSetupOpen, isLoadingExistingVaults, setupAfterBackendLogin])

  useEffect(() => {
    let active = true
    const render = async () => {
      try {
        if (configError || isBackendAuthEnabled) return
        await loadGoogleIdentity()
        const google = window.google
        if (!active || !google?.accounts?.id || !googleButtonRef.current) return

        google.accounts.id.initialize({
          client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() ?? '',
          callback: (response) => {
            if (!response.credential) {
              return
            }
            void completeLogin(response.credential, '').then((succeeded) => {
              if (succeeded) {
                void handleGoogleLoginSuccess()
              }
            })
          },
        })

        googleButtonRef.current.innerHTML = ''
        google.accounts.id.renderButton(googleButtonRef.current, {
          theme: 'outline',
          size: 'large',
          type: 'standard',
          text: 'signin_with',
          shape: 'rectangular',
          width: 280,
        })
      } catch {
        // The visible error state already explains missing config or auth issues.
      }
    }

    void render()
    return () => {
      active = false
    }
  }, [completeLogin, configError, handleGoogleLoginSuccess])

  const startBackendLogin = () => {
    const setupReturnTo = `/login?setup=google&returnTo=${encodeURIComponent(destination)}`
    window.location.assign(`${authApiUrl('/google/start')}?returnTo=${encodeURIComponent(setupReturnTo)}`)
  }

  useEffect(() => {
    setStoragePreference(supportsDeviceFolder ? 'file-system' : 'private')
  }, [supportsDeviceFolder])

  const openLocalSetup = () => {
    setLocalSetupError(null)
    setIsLocalSetupOpen(true)
  }

  const browseLocalFolder = async () => {
    setStoragePreference('file-system')
    setLocalSetupError(null)
    setIsPickingDirectory(true)
    try {
      const directory = await pickLocalWorkspaceDirectory()
      if (!directory) {
        setLocalSetupError('Choose a folder to create a device-folder workspace.')
        return
      }
      setSelectedDirectory(directory)
      setWorkspaceName(directory.name)
    } finally {
      setIsPickingDirectory(false)
    }
  }

  const startLocalWorkspace = async () => {
    const defaultName = 'Writin'
    const name = workspaceName.trim() || selectedDirectory?.name || defaultName
    if (storagePreference === 'file-system' && !selectedDirectory) {
      setLocalSetupError('Choose a folder before creating this workspace, or use private device storage.')
      return
    }
    setIsCreatingLocalWorkspace(true)
    setLocalSetupError(null)
    const result = await initializeLocalWorkspace({
      name,
      storagePreference,
      allowPrivateFallback: storagePreference !== 'file-system',
      directoryHandle: selectedDirectory?.handle,
    })
    if ('cancelled' in result && result.cancelled) {
      setLocalSetupError('Choose a folder to create a device-folder workspace, or switch to private device storage.')
      setIsCreatingLocalWorkspace(false)
      return
    }
    createLocalWorkspace()
    navigate('/home', { replace: true })
  }

  const startCloudWorkspace = async () => {
    setIsCreatingCloudWorkspace(true)
    setCloudSetupError(null)
    try {
      if (vaultChoiceMode === 'select' && selectedVaultId) {
        await selectExistingDriveVault(selectedVaultId, selectedVaultName)
      } else {
        const name = cloudVaultName.trim() || 'Writin'
        const existingFolder = await findDriveRootFolderByName(name)
        if (existingFolder) {
          setVaultNameConflict(existingFolder.name)
          setCheckedVaultName(name.toLocaleLowerCase())
          return
        }
        await setDriveVaultRootName(name)
      }
      selectGoogleWorkspace()
      navigate(destination, { replace: true })
    } catch (setupError) {
      setCloudSetupError(setupError instanceof Error ? setupError.message : 'Could not check or set up this Google Drive vault.')
    } finally {
      setIsCreatingCloudWorkspace(false)
    }
  }

  const vaultNameStatus = vaultNameConflict
    ? <p id="cloud-vault-name-status" role="alert" className="mt-2 text-sm text-destructive">A Drive root folder named “{vaultNameConflict}” already exists. Choose another name or select the existing vault.</p>
    : vaultNameCheckError
      ? <p id="cloud-vault-name-status" role="alert" className="mt-2 text-sm text-destructive">{vaultNameCheckError}</p>
      : isCheckingVaultName
        ? <p id="cloud-vault-name-status" role="status" className="mt-2 text-xs text-muted-foreground">Checking Drive root for this name…</p>
        : null
  const isSelectingExistingVault = vaultChoiceMode === 'select'
  const isCloudSetupActionDisabled = isCreatingCloudWorkspace || isLoadingExistingVaults || isInspectingPickedFolder ||
    Boolean(vaultDiscoveryError) || Boolean(pendingUnrecognizedFolder) ||
    (isSelectingExistingVault ? !selectedVaultId : !isCloudVaultNameValid)

  return (
    <main className="flex h-full min-h-0 items-center justify-center overflow-y-auto overscroll-contain bg-background px-4 pb-[calc(2.5rem+env(safe-area-inset-bottom))] pt-[calc(2.5rem+env(safe-area-inset-top))] text-foreground sm:px-6">
      <section className="w-full max-w-sm" aria-labelledby="login-title">
        <div className="mb-6 flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <img src="/pwa-192.svg" alt="" className="size-12 rounded-xl" />
        </div>
        <h1 id="login-title" className="text-2xl font-semibold leading-8">
          Writin
        </h1>
        <p className="mt-2 text-base leading-7 text-muted-foreground">
          Your private documents and spreadsheets, on this device or backed up to your Drive.
        </p>

        {error || queryError ? (
          <div role="alert" className="mt-6 flex gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm leading-5 text-destructive">
            <ExclamationCircleIcon aria-hidden="true" className="size-5 shrink-0" />
            <span>{error ?? queryError}</span>
          </div>
        ) : null}

        <div className="mt-7 grid gap-3">
          <button
            type="button"
            onClick={openLocalSetup}
            className="min-h-11 rounded-[var(--radius-control)] bg-foreground px-5 text-base font-semibold text-background transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            {supportsDeviceFolder ? 'Select a Local Vault Folder' : 'Create a Private Device Vault'}
          </button>
          {isBackendAuthEnabled ? (
            <button
              type="button"
              onClick={startBackendLogin}
              className="min-h-11 rounded-[var(--radius-control)] bg-primary px-5 text-base font-semibold text-primary-foreground transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              {isAppleMobile ? 'Connect Cloud Vault (Recommended for iOS)' : 'Continue with Google'}
            </button>
          ) : (
            <div className="flex justify-center" ref={googleButtonRef} />
          )}
        </div>

        {isLoading ? <p className="mt-3 text-center text-sm text-muted-foreground">Signing in...</p> : null}
        {configError ? <p role="alert" className="mt-3 text-center text-sm text-yellow-700">Google sign-in is not configured.</p> : null}

        <p aria-live="polite" className="sr-only">
          {isLoading ? 'Signing in to Writin' : error ?? queryError ?? ''}
        </p>

        <div className="mt-6 flex items-start gap-3 border-t border-[var(--app-border)] pt-5">
          <ShieldCheckIcon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-emerald-600" />
          <p className="text-sm leading-6 text-muted-foreground">
            Local workspaces stay on this device. Google workspaces use your own Drive and only
            request access needed to manage files you create here.
          </p>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center">
          <Link
            to="/about"
            className="text-xs font-medium text-muted-foreground transition hover:text-foreground hover:underline"
          >
            Learn more
          </Link>
          <span className="text-xs text-muted-foreground/40">•</span>
          <Link
            to="/privacy"
            className="text-xs font-medium text-muted-foreground transition hover:text-foreground hover:underline"
          >
            Privacy
          </Link>
          <span className="text-xs text-muted-foreground/40">•</span>
          <Link
            to="/terms"
            className="text-xs font-medium text-muted-foreground transition hover:text-foreground hover:underline"
          >
            Terms
          </Link>
        </div>
        {configError ? (
          <p role="alert" className="mt-4 rounded-xl border border-yellow-500/40 bg-yellow-500/10 p-3 text-sm text-yellow-700">
            {configError}
          </p>
        ) : null}
      </section>

      <Dialog open={isLocalSetupOpen} onOpenChange={(open) => { if (!open && !isCreatingLocalWorkspace) setIsLocalSetupOpen(false) }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <div className="mb-1 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FolderOpenIcon aria-hidden="true" className="size-6" />
            </div>
            <DialogTitle>
              {supportsDeviceFolder ? 'Select Local Vault Folder' : 'Create Private Device Vault'}
            </DialogTitle>
            <DialogDescription>
              {supportsDeviceFolder
                ? 'Choose where this device should keep your files and folders.'
                : "This browser doesn't support saving directly into a chosen folder. Your documents stay in this browser's private storage on this device."}
              {' '}Local vaults stay private to this device. Export copies to Files or optionally connect Google Drive at any time.
            </DialogDescription>
          </DialogHeader>

          {cloudSetupError ? <p role="alert" className="text-sm text-destructive">{cloudSetupError}</p> : null}

          <div>
            <label htmlFor="workspace-name" className="block text-sm font-medium text-foreground">
              Vault name
            </label>
            <input
              id="workspace-name"
              value={workspaceName}
              onChange={(event) => setWorkspaceName(event.target.value)}
              className="mt-2 h-11 w-full rounded-[var(--radius-control)] border border-[var(--app-border)] bg-background px-3 text-base outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20"
              placeholder="Writin"
            />
          </div>

          <fieldset>
            <legend className="text-sm font-medium text-foreground">Storage location</legend>
            <div className="mt-2 grid gap-3">
              <label
                className={`flex cursor-pointer gap-3 rounded-lg border p-4 transition ${supportsDeviceFolder ? 'border-[var(--app-border)] hover:border-[var(--accent)]/60' : 'cursor-not-allowed border-[var(--app-border)] bg-muted/40 opacity-70'} ${storagePreference === 'file-system' ? 'ring-2 ring-[var(--accent)]/30' : ''}`}
              >
                <input
                  type="radio"
                  name="local-storage"
                  value="file-system"
                  checked={storagePreference === 'file-system'}
                  disabled={!supportsDeviceFolder}
                  onChange={() => setStoragePreference('file-system')}
                  className="mt-1 size-4 accent-[var(--accent)]"
                />
                <span>
                  <span className="block text-sm font-medium text-foreground">Choose a folder on this device</span>
                  <span className="mt-1 block text-sm leading-6 text-muted-foreground">
                    Best for macOS, Windows, and supported browsers. Files stay visible directly outside the app.
                  </span>
                  {!supportsDeviceFolder ? (
                    <span className="mt-1 block text-xs font-medium text-muted-foreground">
                      Direct folder selection is not available in this browser.
                    </span>
                  ) : null}
                  {supportsDeviceFolder ? (
                    <span className="mt-4 block border-t border-[var(--app-border)] pt-3">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.preventDefault()
                          void browseLocalFolder()
                        }}
                        disabled={isPickingDirectory || isCreatingLocalWorkspace}
                        className="min-h-10 rounded-[var(--radius-control)] border border-[var(--app-border)] px-3 text-sm font-semibold transition hover:bg-muted disabled:opacity-60"
                      >
                        {isPickingDirectory ? 'Opening...' : selectedDirectory ? 'Change folder' : 'Browse folder'}
                      </button>
                      <span className="mt-2 block text-xs font-medium text-muted-foreground">
                        {selectedDirectory ? `Selected folder: ${selectedDirectory.name}` : 'No folder selected yet.'}
                      </span>
                    </span>
                  ) : null}
                </span>
              </label>

              <label className={`flex cursor-pointer gap-3 rounded-lg border border-[var(--app-border)] p-4 transition hover:border-[var(--accent)]/60 ${storagePreference === 'private' ? 'ring-2 ring-[var(--accent)]/30' : ''}`}>
                <input
                  type="radio"
                  name="local-storage"
                  value="private"
                  checked={storagePreference === 'private'}
                  onChange={() => setStoragePreference('private')}
                  className="mt-1 size-4 accent-[var(--accent)]"
                />
                <span>
                  <span className="block text-sm font-medium text-foreground">Use private device storage</span>
                  <span className="mt-1 block text-sm leading-6 text-muted-foreground">
                    Works across devices including iPhone and iPad. Export copies or connect Google Drive to back up work.
                  </span>
                </span>
              </label>
            </div>
          </fieldset>

          {localSetupError ? (
            <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              {localSetupError}
            </p>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsLocalSetupOpen(false)}
              disabled={isCreatingLocalWorkspace}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void startLocalWorkspace()}
              disabled={isCreatingLocalWorkspace}
            >
              {isCreatingLocalWorkspace ? 'Opening...' : 'Open Vault'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isCloudSetupOpen} onOpenChange={(open) => { if (!open && !isCreatingCloudWorkspace) setIsCloudSetupOpen(false) }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <div className="mb-1 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <CloudArrowUpIcon aria-hidden="true" className="size-6" />
            </div>
            <DialogTitle>Set Up Google Drive Vault</DialogTitle>
            <DialogDescription>
              Select a verified Writin vault, connect an existing folder with Google Picker, or create a new vault.
            </DialogDescription>
          </DialogHeader>

          {cloudSetupError ? (
            <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              {cloudSetupError}
            </p>
          ) : null}

          {pendingUnrecognizedFolder ? (
            <div role="alert" className="space-y-3 rounded-lg border border-yellow-500/40 bg-yellow-500/10 p-4 text-sm">
              <p className="font-medium text-foreground">Initialize “{pendingUnrecognizedFolder.name}” as a Writin vault?</p>
              <p className="text-xs leading-5 text-muted-foreground">
                This folder does not contain a verified Writin vault manifest (or its existing files were created outside this app and are hidden under <code className="rounded bg-muted px-1 font-mono">drive.file</code>). Existing files in Google Drive will not be modified or deleted. Pre-existing files must still be authorized individually via Import in Settings.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={isInspectingPickedFolder}
                  onClick={() => void handleConfirmInitializeUnrecognizedFolder()}
                >
                  {isInspectingPickedFolder ? 'Initializing...' : 'Initialize as Writin vault'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isInspectingPickedFolder}
                  onClick={() => setPendingUnrecognizedFolder(null)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : null}

          {isLoadingExistingVaults ? (
            <div className="my-8 flex items-center justify-center gap-3 text-sm text-muted-foreground">
              <div className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              <span>Checking your Google Drive for existing vaults...</span>
            </div>
          ) : vaultDiscoveryError ? (
            <div role="alert" className="space-y-3 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm">
              <p className="font-medium text-destructive">Could not load existing Google Drive vaults</p>
              <p className="text-muted-foreground">{vaultDiscoveryError.message}</p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => void handleGoogleLoginSuccess()}>
                  Retry
                </Button>
                {(vaultDiscoveryError.kind === 'auth' || vaultDiscoveryError.kind === 'permission') ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void reconnect().then((ok) => { if (ok) void handleGoogleLoginSuccess() })}
                  >
                    Reconnect Google
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handlePickExistingFolder()}
                  disabled={isInspectingPickedFolder || Boolean(getGooglePickerConfigError())}
                >
                  Connect an existing vault
                </Button>
              </div>
              {getGooglePickerConfigError() ? (
                <p className="text-xs text-yellow-700">{getGooglePickerConfigError()}</p>
              ) : null}
            </div>
          ) : (
            <fieldset className="space-y-3">
              <legend className="text-sm font-medium text-foreground">Vault selection</legend>
              <div
                className={`rounded-lg border p-4 transition border-[var(--app-border)] hover:border-[var(--accent)]/60 ${vaultChoiceMode === 'select' ? 'ring-2 ring-[var(--accent)]/30' : ''}`}
              >
                <label className="flex cursor-pointer gap-3">
                  <input
                    type="radio"
                    name="vault-choice"
                    value="select"
                    checked={vaultChoiceMode === 'select'}
                    onChange={() => setVaultChoiceMode('select')}
                    className="mt-1 size-4 accent-[var(--accent)]"
                  />
                  <div>
                    <span className="block text-sm font-medium text-foreground">Select an existing vault</span>
                    <span className="mt-1 block text-sm leading-6 text-muted-foreground">
                      Connect to a verified Writin vault or authorize an existing folder with Google Picker.
                    </span>
                  </div>
                </label>
                <div className="mt-3 space-y-2 pl-7">
                  {existingVaults.length > 0 ? (
                    existingVaults.map((vault) => (
                      <label
                        key={vault.id}
                        className={`flex cursor-pointer items-center justify-between rounded-md border p-2.5 text-sm transition ${selectedVaultId === vault.id && vaultChoiceMode === 'select' ? 'border-[var(--accent)] bg-muted/60 font-medium' : 'border-[var(--app-border)] hover:bg-muted/30'}`}
                      >
                        <span className="flex items-center gap-2">
                          <FolderOpenIcon className="size-4 text-primary shrink-0" />
                          <span>{vault.name}</span>
                        </span>
                        <input
                          type="radio"
                          name="selected-vault"
                          value={vault.id}
                          checked={selectedVaultId === vault.id && vaultChoiceMode === 'select'}
                          onChange={() => {
                            setVaultChoiceMode('select')
                            setSelectedVaultId(vault.id)
                            setSelectedVaultName(vault.name)
                          }}
                          className="size-4 accent-[var(--accent)]"
                        />
                      </label>
                    ))
                  ) : (
                    <p className="text-xs leading-5 text-muted-foreground">
                      No verified Writin vaults were automatically discovered for this account. If you already have a Writin folder from an older session or client, use <strong>Connect an existing vault</strong> below.
                    </p>
                  )}
                  <div className="rounded-lg border border-dashed border-[var(--app-border)] p-3 text-xs text-muted-foreground">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span>Have an existing folder in Google Drive?</span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void handlePickExistingFolder()}
                        disabled={isInspectingPickedFolder || Boolean(getGooglePickerConfigError())}
                      >
                        {isInspectingPickedFolder ? 'Inspecting...' : 'Connect an existing vault'}
                      </Button>
                    </div>
                    {getGooglePickerConfigError() ? (
                      <p className="mt-1.5 text-yellow-700">{getGooglePickerConfigError()}</p>
                    ) : (
                      <p className="mt-1.5">
                        Selecting a folder authorizes the folder itself. Pre-existing files inside it created outside this app must be authorized individually via Import in Settings.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div
                className={`rounded-lg border p-4 transition border-[var(--app-border)] hover:border-[var(--accent)]/60 ${vaultChoiceMode === 'create' ? 'ring-2 ring-[var(--accent)]/30' : ''}`}
              >
                <label className="flex cursor-pointer gap-3">
                  <input
                    type="radio"
                    name="vault-choice"
                    value="create"
                    checked={vaultChoiceMode === 'create'}
                    onChange={() => setVaultChoiceMode('create')}
                    className="mt-1 size-4 accent-[var(--accent)]"
                  />
                  <div>
                    <span className="block text-sm font-medium text-foreground">Create a new vault</span>
                    <span className="mt-1 block text-sm leading-6 text-muted-foreground">
                      Start a new root folder on Google Drive.
                    </span>
                  </div>
                </label>
                {vaultChoiceMode === 'create' ? (
                  <div className="mt-3 pl-7">
                    <label htmlFor="new-cloud-vault-name" className="block text-xs font-medium text-foreground">
                      Vault name
                    </label>
                    <input
                      id="new-cloud-vault-name"
                      value={cloudVaultName}
                      onChange={(event) => {
                        setCloudVaultName(event.target.value)
                        setCloudSetupError(null)
                      }}
                      aria-invalid={Boolean(vaultNameConflict || vaultNameCheckError)}
                      aria-describedby={vaultNameStatus ? 'cloud-vault-name-status' : undefined}
                      className="mt-1.5 h-10 w-full rounded-[var(--radius-control)] border border-[var(--app-border)] bg-background px-3 text-sm outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20"
                      placeholder="Writin"
                    />
                    {vaultNameStatus}
                  </div>
                ) : null}
              </div>
            </fieldset>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsCloudSetupOpen(false)}
              disabled={isCreatingCloudWorkspace}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void startCloudWorkspace()}
              disabled={isCloudSetupActionDisabled}
            >
              {isCreatingCloudWorkspace ? 'Opening...' : vaultChoiceMode === 'select' ? 'Open Vault' : 'Create Vault'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  )
}
