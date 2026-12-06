# Plateau Moto 3D — Entraînement Réglementaire (Parcours 1 & 2)

Visualiseur et environnement d'entraînement **3D temps réel, gratuit et open source** dédié au plateau moto français (**catégories A1, A2 et A** — *Arrêté du 18 février 2020*).

Pensé pour aider les élèves motards et moniteurs à mémoriser l'implantation exacte de la piste, les repères visuels, les trajectoires et la perception des vitesses — directement dans le navigateur, sans installation et même hors ligne.

> **Site & démo en ligne (GitHub Pages) :** https://zelldonn.github.io/plateau-moto-3d/  
> **Accès direct au simulateur 3D :** https://zelldonn.github.io/plateau-moto-3d/app.html

![Aperçu 3D du Plateau Moto en temps clair et en hiver sombre](assets/preview.jpeg)

---

## Fonctionnalités

- **Implantation réglementaire exacte (130 m × 6 m)** :
  - **24 cônes** (19 orange + 5 bleus) et **4 piquets** (`1,20 m`) positionnés aux cotes officielles.
  - Lignes transversales discontinues **C4** (`21,20 m`), **C5** (`25,10 m`), **C6** (`40,85 m`), **C7** (`81,60 m`), **Point 4** (`66,10 m`) et demi-tour fond de piste (`124,10 m`).
  - Bascule instantanée **Parcours 1 ↔ Parcours 2** (symétrie axiale complète).
- **Tracés pédagogiques & mode Examen pur** :
  - 5 rubans de trajectoires animés (Poussette, Lent solo, Freinage d'urgence, Lent avec passager, Slalom & Évitement) filtrables individuellement ou masquables.
  - Affichage des zones neutralisées, radars cinémomètres (C6 / C7) et repères métriques.
  - Bascule d'adhérence **Sec (ligne C5)** / **Humide (ligne C4)**.
- **Navigation libre, visite guidée & télémétrie** :
  - **Freecam 3D libre** et **Vue Motard** (hauteur d'œil `1,55 m`), vitesse réglable en km/h (paliers rapides `6`, `18`, `40`, `50`, `90 km/h`).
  - **Visite guidée (`▶ Suivre` / touche `G`)** : suit automatiquement le tracé sélectionné (ou l'enchaînement des 5 ateliers) à hauteur motard et allure réaliste.
  - **Minimap tactique 2D interactive** (clic ou toucher pour se téléporter n'importe où sur la piste) + 7 points de vue rapides (`1` à `7`).
  - Support natif **Mobile & Tablette** (joystick virtuel multi-touch, menu tiroir pliable, minimap escamotable, profil graphique *Éco* automatique et manifeste PWA installable), **Clavier (AZERTY / QWERTY) + Souris** et **Manette (Xbox / PlayStation / USB)**.
- **Environnement réaliste & 5 ambiances météo** :
  - Forêt procédurale multi-essences (chênes, bouleaux, épicéas, pins sylvestres et buissons) avec feuillage animé par le vent et transition hivernale.
  - 5 météos dynamiques : **Soleil**, **Couvert**, **Pluie** (averse 3D + bitume mouillé), **Hiver sombre** (brume glacée, flocons 3D, feuillus dénudés givrés, conifères enneigés et éclairage de piste) et **Crépuscule**.
- **100 % autonome & léger** : HTML/CSS/JS pur avec Three.js embarqué localement — aucune étape de build, aucun appel externe, fonctionne aussi bien sur GitHub Pages qu'en ouvrant directement `index.html`.

---

## Contrôles

### Clavier & Souris (AZERTY / QWERTY)

| Touche | Action |
| --- | --- |
| `Z Q S D` / `W A S D` / `Flèches` | Se déplacer |
| `Cliquer-Glisser` ou `Double-clic` / `F` | Orienter la caméra (mode souris libre ou FPS) |
| `Espace` (`E`) / `Ctrl` (`X`) | Monter / Descendre (Freecam) |
| `Shift` / `Alt` | Accélérer (`×2`) / Précision (`×0,35`) |
| `Molette` | Ajuster la vitesse (km/h) |
| `P` | Basculer **Parcours 1 ↔ Parcours 2** |
| `C` | Basculer **Freecam ↔ Vue Motard** |
| `L` | Changer la **météo** (`Soleil` → `Couvert` → `Pluie` → `Hiver` → `Soir`) |
| `T` | Changer l'affichage des **tracés au sol** |
| `G` | Lancer / arrêter la **visite guidée** (suivi auto du tracé) |
| `1` à `7` | Téléportation rapide sur un atelier / vue aérienne |
| `R` / `H` / `M` | Retour départ / Masquer le HUD / Ouvrir l'aide & réglages |

### Mobile & Tablette (Tactile)

- **Joystick gauche** : avancer / reculer / déplacement latéral (analogique)
- **Glisser sur l'écran (droite)** : orienter le regard (multi-touch simultané avec le joystick)
- **Boutons `▲ / ▼` & `Freecam / Motard`** (bas droite) : altitude en Freecam et bascule de caméra
- **`☰ Réglages` / `Plan` / `▶ Suivre`** (barre supérieure) : tiroir complet, minimap pliable et suivi auto des tracés
- **Qualité graphique (`Auto` / `Éco` / `Haute`)** dans `Aide (?)` : réduit automatiquement le pixel ratio, les ombres et les particules sur smartphone pour rester fluide.

### Manette (HTML5 Gamepad API)

- **Stick gauche / droit** : déplacement / orientation du regard
- **RT / LT** : monter / descendre (Freecam) ou accélérer / ralentir (Vue Motard)
- **LB / RB** : paliers de vitesse (`6` → `18` → `40` → `50` → `90 km/h`)
- **Y / △** : Freecam ↔ Vue Motard · **X / □** : tracés · **B / ○** : retour départ · **Start / Select** : Parcours 1 ↔ 2
- **Croix ← / →** : atelier précédent / suivant · **Croix ↑ / ↓** : changer la météo

---

## Paramètres d'URL

Vous pouvez partager directement une vue précise via les paramètres d'URL :

```text
?parcours=2&preset=4&traj=slalom_evitement&surface=humide&weather=hiver
```

- `parcours` : `1` ou `2`
- `preset` : `0` (Départ) à `6` (Vue aérienne)
- `traj` : `all`, `none`, `poussette`, `lent1`, `freinage`, `passager`, `slalom_evitement`
- `surface` : `sec` ou `humide`
- `weather` : `soleil`, `couvert`, `pluie`, `hiver`, `crepuscule`
- `tour` : `1` pour démarrer immédiatement la visite guidée
- `quality` : `auto`, `eco` ou `high`

---

## Lancer en local

Aucune installation requise :

1. Cloner ou télécharger le dépôt :
   ```bash
   git clone https://github.com/Zelldonn/plateau-moto-3d.git
   cd plateau-moto-3d
   ```
2. Ouvrir directement `index.html` dans un navigateur récent (ou lancer un petit serveur local, ex. `python3 -m http.server 8000`).

---

## Structure du projet

```text
.
├── index.html          # Page d'accueil & présentation des 5 ateliers (Open Graph / SEO)
├── landing.css         # Styles de la page d'accueil
├── app.html            # Simulateur 3D WebGL (interface HUD, modale d'aide)
├── style.css           # Styles HUD desktop & responsive mobile (tiroir, joystick)
├── manifest.json       # Manifeste PWA (ajout sur écran d'accueil mobile)
├── icon.svg            # Icône vectorielle de l'application
├── assets/
│   ├── preview.jpeg    # Vignette Open Graph 1200×630 (WhatsApp, Discord, Reddit)
│   ├── shot-soleil.jpeg
│   ├── shot-hiver.jpeg
│   └── shot-mobile.jpeg
├── js/
│   ├── trackData.js    # Données réglementaires (cônes, piquets, lignes, tracés, presets)
│   ├── trees.js        # Forêt procédurale réaliste (4 essences, textures, vent GPU, hiver)
│   ├── weather.js      # Dôme céleste GLSL, éclairages, pluie & neige 3D
│   ├── environment.js  # Scène Three.js (bitume, marquages, plots, candélabres, abri)
│   ├── controls.js     # Contrôleur caméra (clavier, souris, tactile, manette)
│   ├── minimap.js      # Minimap tactique 2D interactive
│   ├── main.js         # Orchestration UI, visite guidée et boucle de rendu
│   └── analytics.js    # Compteur anonyme sans cookies (GoatCounter, actif en ligne uniquement)
└── vendor/
    └── three.min.js    # Three.js r147 (licence MIT)
```

---

## Statistiques anonymes (sans cookies)

Le projet intègre [js/analytics.js](js/analytics.js) configuré pour [GoatCounter](https://www.goatcounter.com/) (open source, sans cookies, conforme RGPD, désactivé automatiquement en local / `file://`). Pour l'activer sur votre fork ou déploiement, créez un compte gratuit GoatCounter et renseignez votre code de site dans `GOATCOUNTER_CODE`.

---

## Mention pédagogique & crédits

- Outil pédagogique communautaire indépendant, **non affilié** au Ministère de l'Intérieur ni à la Délégation à la Sécurité Routière. Référez-vous toujours aux consignes de votre enseignant de la conduite et aux textes officiels en vigueur.
- Moteur 3D : [Three.js](https://threejs.org/) (r147), distribué sous licence MIT.
- Toutes les textures et géométries de l'environnement sont générées procéduralement en JavaScript / WebGL.

## Licence

Distribué sous licence **MIT** — voir le fichier [LICENSE](LICENSE). Vous êtes libre d'utiliser, partager, héberger et améliorer ce projet.
