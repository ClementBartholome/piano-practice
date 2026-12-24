# Piano Practice

App web pour travailler le piano avec des vidéos YouTube de type Synthesia : découper un morceau en sections, les jouer en boucle à la bonne vitesse, suivre sa progression. Le README décrit le lancement, l'organisation du code et les choix métier : le lire d'abord.

## Travailler sur ce projet

- Répondre en français. Code en anglais ; commentaires, textes de l'interface et messages de commit en français.
- Donner les commandes pour PowerShell.
- Avant de pousser : `npm test` puis `npm run build`. Un push sur `main` met l'app en ligne.
- Le dépôt est public : ni secret, ni donnée personnelle.

## Contexte d'usage

- Téléphone Android, Chrome, posé en paysage sur le pupitre d'un piano numérique (Shiver DPS-200), à environ 70 cm des yeux.
- Les mains sont sur le clavier : gros boutons, le moins de gestes possible, vidéo la plus grande possible.
- Les autres écrans s'utilisent en portrait.

## Design validé

Maquettes : https://claude.ai/artifact/P7mfmcSF9RMppcVE3XHaCf (accès privé).

- Chaque morceau a une couleur (`data-color`, variable `--piece`), comme une collection de partitions. Hors du lecteur, fond clair ; dans le lecteur, noir pur autour de la vidéo.
- L'avancement se lit par le remplissage, jamais par la couleur seule : plein = maîtrisée, hachuré = en cours, vide = à apprendre.
- Section en boucle : couleur du morceau et barres de reprise. Élan : hachures à la fin de la section précédente.
- Police Archivo variable, titres resserrés (`.title`). Pas de cartes ni d'ombres.

## Pièges connus

- **YouTube**
  - L'iframe ne doit jamais changer de place dans le DOM, sinon elle se recharge. D'où un seul écran (`PracticeStage`) pour lire, régler la vitesse, découper et finir la séance.
  - Ne rien superposer au lecteur : ses conditions d'utilisation l'interdisent.
  - Avant la première lecture, `seekTo` lance la vidéo. `started` dans `usePractice` gère ce cas.
  - Après un saut, l'ancienne position est encore annoncée un instant. `LoopController` attend, puis réessaie.
  - YouTube bloque la lecture depuis les navigateurs hébergés dans le cloud (« confirm you're not a bot »). Tester avec un faux `iframe_api`, puis sur un vrai téléphone.
- **Sauvegarde** : un champ ajouté à `Piece` ou `PracticeSession` doit être facultatif et vérifié dans `src/domain/backup.ts`, sinon les anciens fichiers ne se restaurent plus.
- **Mises à jour** : après un déploiement, l'app déjà ouverte garde l'ancienne version jusqu'à « Mettre à jour » dans la bibliothèque. Le service worker n'existe pas avec `npm run dev` : tester avec `npm run build` puis `npm run preview`.
- **IndexedDB** refuse les proxys de Vue : garder les entités dans des `shallowRef` et les remplacer sans les modifier.
- Écran allumé et plein écran demandent HTTPS ou `localhost`.
- Web MIDI n'existe pas dans Safari.

## Où on en est

Fait (lot 1) : bibliothèque, ajout, fiche, découpe, boucle avec élan, ±5 s, vitesse par section et progressive, temps de pratique, bilan de séance, renommage depuis la fiche, sauvegarde et restauration en JSON, recherche et rangement de la bibliothèque, remise en route des vieux morceaux, PWA installable et hors ligne, ajout par « Partager » depuis YouTube, annulation dans la découpe, avancement noté depuis la fiche, rayon « À revoir », suppression d'une section, note par morceau, bilan au geste retour, boucle sur plusieurs sections d'affilée.

À valider sur le téléphone, avec le vrai YouTube : fluidité du retour de boucle, durée de l'élan, boutons « + C » et vitesse à 70 cm, plein écran paysage, taille des boutons, installation de la PWA, « Partager » depuis l'app YouTube.

Reste du lot 1 :

1. Déploiement sur un VPS (Docker, nginx). GitHub Pages sert aux tests.

Prédécoupage automatique : mis en attente, demande une étude approfondie. Le navigateur n'a accès ni à l'image ni au son du lecteur YouTube.

Idée gardée en réserve : rappels de révision.

Défaut connu : un lecteur laissé ouvert jusqu'au lendemain compte le temps sur la veille.

Lot 2, le MIDI :

- Lire les touches avec Web MIDI. Le piano a des prises MIDI In, Thru, Out et de l'USB. La forme de la prise USB reste à vérifier : carrée (type B), un câble suffit sans doute ; plate (type A), il faudra une interface MIDI vers USB.
- Les touches graves émettent des `PlayerCommand` : La0 rejouer, Si bémol 0 lecture / pause, Si0 section suivante. Réglable, car un morceau peut les utiliser.
- Compter le temps réellement joué au piano.
