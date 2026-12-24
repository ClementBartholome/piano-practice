/**
 * Les actions du lecteur. Boutons et clavier émettent ces commandes ;
 * au lot 2, les touches MIDI émettront exactement les mêmes.
 */
export type PlayerCommand =
  | 'togglePlay'
  | 'rewind'
  | 'forward'
  | 'replaySection'
  | 'nextSection'
  | 'previousSection'
  /** Ajoute à la boucle la section qui la suit. */
  | 'extendLoop'
