const NOISE = /\b(tutorial|tuto|tutoriel|synthesia|sheet music|partition|piano cover|easy piano|piano solo|how to play)\b/i

/** Remplace une suggestion laissée telle quelle (ou un champ vide), jamais ce que l'utilisateur a écrit. */
export function replaceSuggestion(value: string, previous: string, next: string): string {
  return value === '' || value === previous ? next : value
}

/**
 * Propose un titre et une œuvre à partir du titre d'une vidéo :
 * « Final Fantasy X - To Zanarkand - Piano Tutorial » → « To Zanarkand », « Final Fantasy X ».
 */
export function suggestTitle(videoTitle: string): { title: string; source: string } {
  const parts = videoTitle
    .split(/\s+[-–—|]\s+|\s*[|[\]()]\s*/)
    .map((p) => p.trim())
    .filter((p) => p && !NOISE.test(p) && !/^piano$/i.test(p))
  const [first, second] = parts
  if (!first) return { title: videoTitle.trim(), source: '' }
  return second ? { title: second, source: first } : { title: first, source: '' }
}
