# Piano Practice

Travailler le piano à partir de vidéos YouTube : découper un morceau en sections, les jouer en boucle à la bonne vitesse et suivre sa progression.

En ligne : https://clementbartholome.github.io/piano-practice/

## Lancer

Node.js 22.12 ou plus récent.

```powershell
npm install
npm run dev        # sur le PC
npm run dev:lan    # accessible depuis le téléphone, sur le même Wi-Fi
npm test
npm run build
npm run test:e2e   # après le build ; la première fois : npx playwright install chromium
```

Chaque push sur `main` lance tous ces tests et, s'ils passent, déploie sur GitHub Pages.

## Organisation

- `src/domain` : règles en TypeScript pur, testées avec Vitest. Ne dépend ni de Vue, ni de YouTube, ni du stockage.
- `src/infrastructure` : lecteur YouTube et IndexedDB (Dexie), derrière les interfaces du domaine ; installation et mises à jour de la PWA.
- `src/features` : un dossier par écran, avec ses composables.
- `src/ui` et `src/styles` : éléments visuels partagés.
- `e2e` : l'app construite, jouée dans Chromium avec un faux lecteur YouTube et une bibliothèque fictive (Playwright). Couvre les parcours, le lecteur, la PWA et le rendu à la densité du téléphone.

## Habillage

Inspiré des jeux de rôle 16 bits, sans aucune image reprise d'un jeu : tout est dessiné pour l'app.

- `base.css` contient les couleurs et trois classes : `.pix` (coins en escalier), `.pix-btn` (bouton en relief), `.pix-win` (fenêtre). Elles rognent ce qui dépasse : jamais autour de la vidéo.
- `--u` est un « pixel » du dessin. `main.ts` l'arrondit aux pixels de l'écran, pour des traits nets.
- Espacements : `--s1` (4 px) dans un élément, `--s2` (8 px) entre les éléments d'un groupe, `--s3` (16 px) entre deux groupes. `--inset` sépare le bord d'une fenêtre de son texte.
- Les icônes (`AppIcon.vue`) sont dessinées sur 12 × 12 : 12, 24, 36 ou 48 px seulement.
- Polices : [Jersey 15](https://github.com/scfried/soft-type-jersey) pour les titres et les boutons, à partir de 22 px ; [Archivo](https://github.com/Omnibus-Type/Archivo) pour le texte courant. Toutes deux sous licence SIL Open Font License 1.1, installées avec `@fontsource`.

## Choix à connaître

- **Une section n'enregistre que son début.** Elle s'arrête où commence la suivante : ni trou, ni chevauchement.
- **Supprimer une section** : sa durée rejoint la section précédente ou, pour la première, la suivante. La voisine garde son nom et sa vitesse. Deux avancements identiques sont gardés, deux avancements différents donnent « en cours ». La fiche demande confirmation ; la découpe non, car « Annuler » y existe.
- **Annuler dans la découpe** : revient sur les coupes, suppressions et retouches, pas sur les noms. L'historique s'efface en quittant la découpe.
- **Élan** : la boucle reprend quelques secondes avant la section, pour se replacer dans le tempo.
- **Enchaînement** : « + C » ajoute à la boucle la section qui la suit. L'enchaînement prend la vitesse de sa section la plus lente ; la changer ne vaut que pour lui. Un tour compte pour chacune de ses sections. Il n'est pas enregistré : toucher une de ses sections, passer à la précédente ou à la suivante, ou ouvrir la découpe y met fin.
- **Vitesse progressive** : un cran de plus tous les 3 tours, jusqu'à 1×.
- **Temps de pratique** : la lecture, plus les pauses de moins de 2 minutes.
- **Commandes** : boutons et clavier émettent des `PlayerCommand`. L'entrée MIDI (lot 2) émettra les mêmes.
- **Rangement de la bibliothèque** : déduit, jamais à la main. *Appris* : tout est maîtrisé. *À revoir* : tout est maîtrisé, mais pas joué depuis plus de 30 jours ; le plus ancien en premier. *Mis de côté* : inachevé et pas joué depuis plus de 30 jours. *En cours* : le reste.
- **Bibliothèque** : en haut, le dernier morceau travaillé, prêt à reprendre. À partir de 6 morceaux s'ajoutent la recherche et quatre cases, une par rayon : en toucher une ne montre que ce rayon, la retoucher ramène à tout. Un rayon de plus de 5 morceaux n'en montre que 4, sauf « En cours ». Recherche et rayon sont dans l'adresse : on les retrouve, avec le défilement, en revenant d'une fiche.
- **Avancement** : se note dans le bilan de séance, ou depuis la fiche en touchant la lettre d'une section. Un morceau jamais joué dans l'app n'a pas de date d'apprentissage : elle est inconnue.
- **Morceau appris** : quand sa dernière section devient maîtrisée, des notes montent une fois sur la fiche.
- **Note** : un texte libre par morceau, 500 caractères au plus, lu et modifié depuis la fiche. Seules trois lignes s'y affichent : la toucher montre le reste.
- **Reprise** : à la dernière section jouée ou, si elle est maîtrisée, à la prochaine qui ne l'est pas. Quand le bouton nomme cette section, un petit chef d'orchestre s'y tient, dans la bibliothèque et sur la fiche.
- **Geste retour dans le lecteur** : après au moins 5 secondes de pratique, il affiche le bilan ; un second retour quitte sans rien noter. Le lecteur ne reste pas dans l'historique : depuis la fiche, « retour » mène là où il menait avant la séance. Seule exception : si l'app a été ouverte directement sur le lecteur, le premier retour quitte l'app sans bilan.
- **Remise en route** : après plus de 30 jours, un morceau su au moins en partie se rejoue d'abord en entier. Le bilan permet alors de noter chaque section jouée au moins à moitié.
- **PWA** : l'interface marche hors ligne, pas les vidéos. Une nouvelle version s'installe quand on l'accepte, depuis la bibliothèque : jamais de rechargement en pleine séance.
- **Partage depuis YouTube** : une fois l'app installée, Android la propose dans « Partager ». Le lien arrive avant le `#` de l'adresse ; `router.ts` l'envoie au formulaire d'ajout.
- **Données** : elles restent dans le navigateur de l'appareil. La sauvegarde est un fichier JSON ; la restaurer remplace tout.

## Raccourcis clavier

Espace : lecture / pause · ← → : reculer, avancer de 5 s · ↑ ↓ : section précédente, suivante · R : rejouer · + : ajouter la section suivante à la boucle

## Suite

- Lot 2 : piloter le lecteur avec les touches du piano (Web MIDI)
