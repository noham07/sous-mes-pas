# Sous mes pas

*(nom provisoire)* Charger une sortie (course, rando, vélo) et remonter le temps le long de la trace,
sur les cartes et photos de l'IGN : Cassini, état-major, photos 1950-1965, photos actuelles.

Projet personnel de démonstration.

## Lancer

Node 22 ou plus récent.

```bash
npm install
npm run dev      # puis ouvrir l'adresse affichée (http://localhost:5173)
npm test
npm run build
```

## Utiliser

- « Importer un GPX » ou déposer le fichier sur la carte.
- Faire glisser le curseur, ou cliquer sur une époque. Les flèches du clavier fonctionnent aussi.
- Pour une démo en un clic, placer un fichier dans `private/demo.gpx` : le bouton
  « Ma sortie de démo » apparaît en mode développement.

## Confidentialité

Le GPX est lu dans le navigateur et n'est pas envoyé à un serveur. Les tuiles sont demandées à
l'IGN, qui voit donc la zone consultée. `private/` et les fichiers `*.gpx`, `*.fit`, `*.tcx` sont
ignorés par Git.

## Limites

- La disponibilité d'une époque est estimée sur quelques tuiles le long de la trace.
- Cassini et l'état-major sont flous au-delà des zooms 14 et 15 ; le calage de Cassini est approximatif.

## Feuille de route

- [x] V1 : import GPX, trace, frise temporelle
- [ ] V2 : loupe du passé, relecture, mode Voyage
- [ ] V3 : connexion Strava
- [ ] V4 : relief 3D

## Cartes

Flux publics de la [Géoplateforme](https://cartes.gouv.fr/). Cartes et photos © IGN (Cassini : IGN / BnF).
