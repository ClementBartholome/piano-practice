# Piano Practice

Travailler le piano à partir de vidéos YouTube : sections, boucle avec élan, vitesse réglable.

**État : prototype (lot 1, étape 1).** Les sections sont gardées dans le navigateur (`localStorage`).

## Lancer

Node.js 22.12 ou plus récent.

```powershell
npm install
npm run dev        # sur le PC
npm run dev:lan    # accessible depuis le téléphone, sur le même Wi-Fi
```

Avec `dev:lan`, ouvrir sur le téléphone l'adresse « Network » affichée dans le terminal.

```powershell
npm test
npm run build
```

## Organisation

- `src/domain` : règles en TypeScript pur (boucle, sections, URL), testées avec Vitest
- `src/infrastructure` : lecteur YouTube et stockage
- `src/features` : écrans et composables Vue

Les boutons et le clavier émettent des `PlayerCommand`. L'entrée MIDI (lot 2) émettra les mêmes.

## Raccourcis clavier

Espace : lecture / pause · ← : reculer de 5 s · R : rejouer · N : section suivante · L : boucle
