// Recipes shared into the app from another app's share menu (Android, once installed).
// The manifest's share_target sends them to /share?title=…&text=…&url=…

export type Shared = { kind: 'link'; url: string } | { kind: 'caption'; caption: string; link: string | null }

const URL_RE = /https?:\/\/[^\s<>"']+/i
// These sites don't let the importer read the post, and only share the link.
const SOCIAL = /(?:^|\.)(?:instagram\.com|tiktok\.com|facebook\.com|fb\.watch)$/i

const isSocial = (url: string) => {
  try { return SOCIAL.test(new URL(url).hostname) } catch { return false }
}

export function parseShare(params: URLSearchParams): Shared | null {
  const title = params.get('title')?.trim() ?? ''
  const text = params.get('text')?.trim() ?? ''
  const link = params.get('url')?.trim() || text.match(URL_RE)?.[0] || title.match(URL_RE)?.[0] || null
  const rest = text.replace(URL_RE, '').trim()
  // More than a title's worth of text is most likely a caption someone copied.
  const looksLikeCaption = rest.split('\n').filter(l => l.trim()).length >= 3 || rest.length > 150
  if (looksLikeCaption) return { kind: 'caption', caption: rest, link }
  if (link) return isSocial(link) ? { kind: 'caption', caption: '', link } : { kind: 'link', url: link }
  return rest ? { kind: 'caption', caption: rest, link: null } : null
}

const KEY = 'schoceries.shared'
let pending: Shared | null = null

// Read once when the app loads. Kept in session storage too, so signing in with a redirect doesn't lose it.
if (typeof location !== 'undefined' && location.pathname === '/share') {
  pending = parseShare(new URLSearchParams(location.search))
  try { sessionStorage.setItem(KEY, JSON.stringify(pending)) } catch { /* kept in memory only */ }
  history.replaceState(null, '', '/')
}

export function takeShare(): Shared | null {
  if (pending) return pending
  try {
    const saved = sessionStorage.getItem(KEY)
    return saved ? (JSON.parse(saved) as Shared | null) : null
  } catch {
    return null
  }
}

export function clearShare() {
  pending = null
  try { sessionStorage.removeItem(KEY) } catch { /* nothing to clear */ }
}
