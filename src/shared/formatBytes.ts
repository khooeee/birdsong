const KB = 1024;
const MB = KB * 1024;
const GB = MB * 1024;

/** "12 KB", "3.4 MB" or "1.2 GB" for a file size. */
export function formatBytes(bytes: number): string {
  if (bytes < KB) return `${bytes} B`;
  if (bytes < MB) return `${Math.round(bytes / KB)} KB`;
  if (bytes < GB) return `${(bytes / MB).toFixed(1)} MB`;
  return `${(bytes / GB).toFixed(1)} GB`;
}
