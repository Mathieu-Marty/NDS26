# MÉMOIRE VIVE — le musée 3D des réussites de l'Humanité (2006 → 2046)

> Nuit de l’Info 2026 · sujet « Musée »
>
> **Jouer en ligne : https://mathieu-marty.github.io/NDS26/**

En tapant n'importe quoi dans le prompt d'une IA obscure, vous voilà projeté·e en 2046.
Visitez à la 3e personne le musée des réussites de l'Humanité, une décennie par salle, guidé·e par PIXEL.
Vos souvenirs s'effacent : chaque Fragment de mémoire retrouvé rend de la couleur au monde.

## Lancer le projet

Prérequis : [Node.js](https://nodejs.org/) 18 ou plus récent.

```bash
npm i && npm run dev      # développement : http://localhost:5173
npm run build             # build de prod dans dist/
npm run preview           # sert le build de prod en local
```

**Sous Windows (PowerShell 5)**, `&&` n'existe pas : lancer les commandes une par une.

```powershell
npm i
npm run dev
```

Si `npm` n'est « pas reconnu » juste après l'installation de Node.js, fermer et rouvrir le terminal (ou VS Code) pour recharger le PATH.

Le build est 100 % statique (aucun backend). On peut déposer `dist/` tel quel sur GitHub Pages ou Netlify (`base: './'` dans `vite.config.js`).

## Contrôles

| Action | Touche |
| --- | --- |
| Se déplacer | `Z Q S D` (AZERTY), `W A S D` (QWERTY) ou flèches |
| Courir / sauter | `Maj` / `Espace` |
| Caméra | clic-glisser, molette pour zoomer |
| Interagir (expo, juke-box, Fragment, comptoir) | `E` |
| **Râler** (c'est une mécanique !) | `R` |
| Guide PIXEL on/off | `G` |
| Carnet de visite | `Tab` |
| Pause et menu accessibilité | `Échap` |

Tout le parcours se fait au clavier, sans souris.

## Le parcours

1. **Intro « Le Prompt Obscur »** : faux terminal rétro. Votre pseudo et ce que vous tapez reviennent sur le certificat final.
2. **Hall** (2046) : PIXEL vous accueille.
3. **L'Ère du Wizz** (2006-2015) : TGV à 574,8 km/h, boson de Higgs, CRISPR, Philae, Accord de Paris.
4. **L'Ère du Scroll** (2016-2025) : trou noir, vaccins à ARNm, James Webb, Nobels français, Notre-Dame et Paris 2024, WEST et ses 1337 secondes.
5. **La Grande Optimisation** (2026-2035, 🔮 fiction) : M.A.R.I.A.N.N.E. prend le pouvoir. Il faut râler devant ses 3 terminaux pour qu'elle plante.
6. **La Renaissance du Second Degré** (2036-2046, 🔮 fiction) : l'Humanité reprend la main.
7. **Boutique** : Certificat d'Humanité, téléchargeable en PNG.

Chaque expo associe un fait vérifié et sourcé (Wikipédia FR ou publication) à une touche d'humour. Les salles du futur sont étiquetées « Souvenir du futur (fiction) ».

Secrets : bouton WIZZ, piste Tecktonik, pyramide de PQ du confinement, visiteur « Quoi ? »… et le code Konami (↑ ↑ ↓ ↓ ← → ← → B A).

## Accessibilité

Menu ♿ (`Échap`), disponible à tout moment :

- **Sous-titres** pour toutes les voix (actifs par défaut) et voix de synthèse fr-FR. Sans voix française installée, seuls les sous-titres s'affichent.
- **Visite automatique** : `Espace` = étape suivante. Le joueur suit un rail jusqu'à chaque expo, terminal, Fragment et au comptoir.
- **Mode texte** : tout le musée en HTML lisible au lecteur d'écran, généré depuis les mêmes données. Accessible dès l'écran d'intro.
- **Réduire les animations** (respecte `prefers-reduced-motion`) : pas de wizz, de tremblement ni de glitch.
- Contraste élevé, taille du texte (100 / 125 / 150 %), désactivation de la perte de couleur.
- Volumes musique et effets séparés, coupure du son.
- Qualité Basse / Haute (ombres, résolution) pour les PC modestes.
- Aucun flash à plus de 3 par seconde ; menus navigables au clavier avec focus visible ; l'interface HTML reste lisible (le filtre noir et blanc ne touche que le canvas 3D).

## Structure

```
index.html
src/main.js         boot, boucle, états (intro → musée → pause/boutique)
src/world.js        génère le musée depuis les données (salles, couloirs, portes, collisions)
src/props.js        objets d'expo procéduraux low-poly + plaques en CanvasTexture
src/player.js       entrées, capsule + Octree, caméra 3e personne
src/guide.js        PIXEL (waypoints, dialogues) + chemin lumineux
src/audio.js        musiques procédurales par salle + bruitages (Web Audio)
src/ui.js           HUD, panneaux d'expo, sous-titres, voix
src/a11y.js         menu accessibilité + mode texte
src/screens.js      intro terminal + boutique et certificat
src/autovisit.js    visite automatique
src/settings.js     réglages persistés (localStorage)
src/data/rooms.js   TOUT le contenu
public/models/      RobotExpressive.glb (CC0)
```

**Ajouter une expo** = ajouter un objet dans `src/data/rooms.js` (`year`, `title`, `model`, `pos`, `text`, `fun`, `source`), sans toucher au moteur.

## Choix techniques

- Vite + Three.js, aucune autre dépendance. Collisions `Octree` + `Capsule` (addons three), sans moteur physique.
- Tout est procédural (primitives three), sauf PIXEL. Aucun fichier audio : la musique et les bruitages sont synthétisés en direct.
- Le joueur est un personnage en primitives animé par code (repli prévu par le cahier des charges), pour rester léger et 100 % libre de droits.
- Visite automatique : le rail suit le joueur plutôt que PIXEL, plus simple et plus lisible.
- Simplifications assumées : pas de joystick mobile (bonus non fait) ; la couleur ne descend jamais sous un plancher (pas de game over).

## Crédits

Voir [CREDITS.md](CREDITS.md).

## Déploiement

Chaque push sur `main` construit le jeu et le publie sur GitHub Pages (`.github/workflows/deploy.yml`).
À faire une seule fois par le propriétaire du dépôt : *Settings → Pages → Build and deployment → Source : **GitHub Actions***.
