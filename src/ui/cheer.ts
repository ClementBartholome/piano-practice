/** Morceau devenu entièrement maîtrisé dans le bilan : sa fiche le fête en s'ouvrant. */
let pendingId: string | null = null

export function requestCheer(pieceId: string): void {
  pendingId = pieceId
}

export function takeCheer(pieceId: string): boolean {
  const found = pendingId === pieceId
  pendingId = null
  return found
}
