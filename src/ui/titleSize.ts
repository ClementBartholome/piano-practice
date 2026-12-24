export type TitleSize = 'l' | 'm' | 's'

/** Un titre court occupe toute la largeur, un titre long reste sur quelques lignes. */
export function titleSize(title: string): TitleSize {
  if (title.length <= 24) return 'l'
  return title.length <= 48 ? 'm' : 's'
}
