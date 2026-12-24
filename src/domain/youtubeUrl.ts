const VIDEO_ID = /^[\w-]{11}$/

/** Extrait l'identifiant d'une URL YouTube (watch, youtu.be, shorts, embed, live) ou d'un id brut. */
export function parseYouTubeId(input: string): string | null {
  const value = input.trim()
  if (VIDEO_ID.test(value)) return value

  let url: URL
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`)
  } catch {
    return null
  }

  const host = url.hostname.replace(/^(www|m|music)\./, '')
  const segments = url.pathname.split('/').filter(Boolean)
  let id: string | null | undefined

  if (host === 'youtu.be') id = segments[0]
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = ['shorts', 'embed', 'live'].includes(segments[0] ?? '')
      ? segments[1]
      : url.searchParams.get('v')
  }

  return id && VIDEO_ID.test(id) ? id : null
}

/**
 * Lien reçu par « Partager » (paramètres `title`, `text` et `url` du manifest), ou `null` si rien n'a été partagé.
 * YouTube place son lien au milieu d'un texte. Sans vidéo reconnue, on rend le texte reçu pour que l'utilisateur le voie.
 */
export function readSharedLink(search: string): string | null {
  const params = new URLSearchParams(search)
  const received = ['url', 'text', 'title'].map((key) => params.get(key)?.trim() ?? '').filter(Boolean)
  const links = received.flatMap((value) => value.match(/https?:\/\/[^\s<>"]+/gi) ?? [])
  return links.find((link) => parseYouTubeId(link) !== null) ?? received[0] ?? null
}
