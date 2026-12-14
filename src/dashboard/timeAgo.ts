/**
 * "3 min ago" for the "Last saved by" line (D6). `now` is passed in, so the
 * caller decides when it ticks (`useNow`).
 */
export function formatTimeAgo(at: string, now: number): string {
  const seconds = Math.floor((now - Date.parse(at)) / 1000)
  // A browser clock behind the server's gives a negative age.
  if (seconds < 10) return 'just now'
  if (seconds < 60) return `${seconds} s ago`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  return `${Math.floor(hours / 24)} d ago`
}
