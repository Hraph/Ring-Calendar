# Ring Calendar

Générateur de calendrier annuel circulaire, inspiré de [o-calendar.com](https://o-calendar.com/).
Tout se passe dans le navigateur : ni serveur, ni compte.

- Styles minimal et classique (zodiaque, saisons), de 2020 à 2049 ou sans année
- Français, anglais, espagnol, allemand
- Mois de départ, jour en haut, sens de rotation, hémisphère, fuseau horaire, texte libre
- Phases de la lune, solstices et équinoxes calculés à l'heure exacte
- Coloration des jours écoulés, unie ou en dégradé des saisons, mise à jour chaque jour
- Fond d'écran dynamique, clair ou sombre : page plein écran pour ordinateur, image du jour pour téléphone
- Export PDF vectoriel (A4 à A0, Letter, Tabloid) et PNG 8000 × 8000
- Réglages conservés dans l'URL, donc partageables

## Développement

```bash
npm install
npm run dev
```

`npm test` lance les tests, `npm run build` produit le site statique dans `dist/`.

## Architecture

`timeline.ts` (dates et astronomie) → `scene.ts` (formes vectorielles) → `svg.ts`, `png.ts`, `pdf.ts`.
Les textes sont convertis en tracés : l'aperçu et les exports sont identiques.

## Déploiement

Chaque push sur `main` publie le site via GitHub Actions. À faire une seule fois :
**Settings → Pages → Source : GitHub Actions**.

## Fond d'écran pour téléphone

Chaque nuit, GitHub Actions redessine 320 images (32 par format d'écran) et les publie à des adresses fixes :

`https://hraph.github.io/Ring-Calendar/wallpaper/<format>/phone-<style>-<langue>-<couleurs>-<thème>.png`

- format : résolution exacte de l'iPhone 11 au 17, par exemple `1206x2622` ; sans dossier, 1290 × 2796
- style : `minimal`, `classic` ; langue : `fr`, `en`, `es`, `de`
- couleurs : `plain` (orange), `seasons` ; thème : `light`, `dark`

Le site donne l'adresse correspondant aux réglages choisis. Formats et fuseau horaire se changent dans `src/phone.ts`.
`npm run wallpapers` génère les images en local, après `npm run build`. Elles ne sont jamais commitées.

GitHub suspend les tâches planifiées d'un dépôt public après 60 jours sans activité : il faut alors
réactiver le workflow dans l'onglet Actions.

## Licences tierces

Polices Jost, JetBrains Mono et Noto Sans Symbols (OFL 1.1) ; astronomy-engine et opentype.js (MIT).
