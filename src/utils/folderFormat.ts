/**
 * Formats folder child counts for display in list and grid views.
 */
export function formatFolderContents(fileCount: number, folderCount: number): string {
  const parts: string[] = []
  if (fileCount > 0) parts.push(`${fileCount} ${fileCount === 1 ? 'file' : 'files'}`)
  if (folderCount > 0) parts.push(`${folderCount} ${folderCount === 1 ? 'folder' : 'folders'}`)
  return parts.length ? parts.join(', ') : 'Empty'
}
