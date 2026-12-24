/**
 * Toutes les actions du lecteur. Boutons et clavier émettent ces commandes ;
 * au lot 2, les touches MIDI émettront exactement les mêmes.
 */
export type PlayerCommand =
  | 'togglePlay'
  | 'rewind'
  | 'replaySection'
  | 'nextSection'
  | 'toggleLoop'
  | 'slower'
  | 'faster'
  | 'markStart'
  | 'markEnd'
