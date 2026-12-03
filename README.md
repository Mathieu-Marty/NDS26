# MÉMOIRE VIVE — le musée 3D des réussites de l'Humanité (2006 → 2046)

> Nuit de l’Info 2026 · sujet « Musée » + défi **Lasergame Evolution**
>
> **Musée : https://mathieu-marty.github.io/NDS26/**
> **Lasergame (lien direct pour le jury du défi) : https://mathieu-marty.github.io/NDS26/lasergame.html**

En tapant n'importe quoi dans le prompt d'une IA obscure, vous voilà en 2046, seul·e dans le musée des réussites de l'Humanité.
M.A.R.I.A.N.N.E., l'IA conservatrice, a effacé tous les noms humains des cartels : consultez les expos pour les restaurer, retrouvez les disquettes 3½ et décidez de son sort.
Sérieux sur les faits (sourcés), humour noir à froid sur la forme.

## Lancer le projet

Prérequis : [Node.js](https://nodejs.org/) 20.19 ou plus récent.

```bash
npm i && npm run dev      # développement : http://localhost:5173 (musée) et /lasergame.html
npm run build             # build statique dans dist/ (2 pages)
npm run server            # build + serveur Node avec classements partagés : http://localhost:3000
```

**Sous Windows (PowerShell 5)**, `&&` n'existe pas : lancer les commandes une par une (`npm i`, puis `npm run dev`).
Si `npm` n'est « pas reconnu » juste après l'installation de Node.js, fermer et rouvrir le terminal (ou VS Code).

Le musée et le Lasergame tournent **sans serveur** (GitHub Pages) : les classements sont alors locaux au navigateur (`localStorage`).

## Contrôles du musée

| Action | Touche |
| --- | --- |
| Se déplacer | `Z Q S D` (AZERTY), `W A S D` (QWERTY) ou flèches |
| Courir / sauter | `Maj` / `Espace` |
| Caméra | clic-glisser, molette pour zoomer |
| Interagir (expo, disquette, post-it, terminal, borne…) | `E` |
| **Râler** (c'est une mécanique !) | `R` |
| Guide PIXEL on/off | `G` |
| Carnet de visite | `Tab` |
| Pause et menu accessibilité | `Échap` |

## Le parcours

Prologue (terminal rétro : votre pseudo et votre prompt sont gardés) → **Hall · Les Fondations** → **L'Ère du Wizz** 2006-2015 → **L'Ère du Scroll** 2016-2025 → **Couloir des Mises à jour** 🔮 → **La Grande Optimisation** 🔮 → **Centre d'Évaluation de Conformité** 🔮 (le Lasergame) → **03:14:07 · La Renaissance** 🔮 (bug de l'an 2038) → **Salle Cornell** (3 fins) → **Boutique** (certificat PNG).

- **Un petit jeu facile par salle**, sur une borne d'arcade : le gagner fait apparaître la **disquette** de la salle, et la disquette ouvre la porte. Après 2 échecs, on peut passer (« conforme par pitié »). Les portes se referment derrière vous.

  | Salle | Mini-jeu | Genre |
  | --- | --- | --- |
  | Hall | Le Glouton du 3615 : une disquette mange 60 bits, deux cookies traqueurs la poursuivent | labyrinthe-glouton |
  | Ère du Wizz | Pluie de Wizz : 3 lignes | blocs qui tombent |
  | Ère du Scroll | L'As du Ciel : un biplan abat 12 drones à notifications | combat aérien rétro |
  | Couloir | Le Câble : avaler 10 mises à jour | serpent |
  | Grande Optimisation | Casse-CAPTCHA : 18 cases « Je suis un robot » | casse-briques |
  | Renaissance | Pong des Râleurs contre M.A.R.I.A.N.N.E. | pong |

- Les expositions ne bloquent plus rien : les lire **restaure les noms** des contributeurs effacés (et compte pour le certificat).
- Trois fins : **Conforme** (accepter la mise à jour), **Humaine** (râler 3 fois), **secrète** (7 disquettes + 5 Suzanne cachées).
- Secrets : post-it signés de votre prompt, 5 Suzanne, canard en caoutchouc (indices), bouton WIZZ, piste Tecktonik, pyramide de PQ, « 42 », code Konami (Mode Baguette).
- Chaque fait réel est sourcé (Wikipédia, RFC, *Nature*) ; tout ce qui est après 2026 est étiqueté « 🔮 Souvenir du futur (fiction) ».

## Lasergame Evolution — « Le Labyrinthe des Portes »

Test de Conformité n°2031. **Trouve la sortie. Les portes mentent. Tire sur les murs… ou pas.**

- Vue de dessus Canvas 2D (vert phosphore, ambre, rouge), cône de vision et brouillard de guerre.
- Labyrinthe 21×21 généré depuis une seed ; 15 % de murs **destructibles mais identiques** aux autres. Sur un mur indestructible, le laser ricoche (il peut vous toucher) et coûte 3 s.
- 25 portes dont l'effet **change avec le temps**, parmi 30 effets (points, commandes inversées, lag, kernel panic, téléportation, `git revert`, brouillard, modem 56k, fork bomb…). Leur couleur ment 30 % du temps ; toutes les 45 s, **mise à jour des CGU** : tout est remélangé et les couleurs changent de sens.
- Accessoires (`1` `2` `3`) : canard en caoutchouc, bouclier RGPD, lunettes rayons X, disquette, clé sudo. Combos : 3 couleurs identiques, `0x04` puis `0x02` (42 : la sortie se révèle), flèches Konami, race condition.
- Modes : solo 3 min, **seed du jour**, **Kafka**, **agents de conformité** (bots), **duel local** (`ZQSD`+`Espace` contre flèches+`Entrée`).
- Classements : score, temps, portes, précision, moins d'inputs, **Hall of Shame** (le plus de malus), filtrables par mode et seed du jour.
- Bande-son darkwave générée par code, qui accélère quand le chrono baisse.

Dans le musée, la borne ouvre `lasergame.html?embed=1&mode=museum&pseudo=…` en iframe ; la fin de partie renvoie `postMessage({type:'lasergame:end', exited, score, time, doors})`.

## Accessibilité

Menu ♿ (`Échap`), à tout moment :

- **Sous-titres** pour toutes les voix (actifs par défaut) et voix de synthèse fr-FR (sous-titres seuls sans voix française).
- **Visite automatique** : `Espace` = étape suivante, le joueur suit un rail jusqu'à chaque expo, disquette, terminal et choix.
- **Mode texte** : tout le musée en HTML lisible au lecteur d'écran, généré depuis les données, accessible dès l'intro.
- **Mode moins pesant** (ni grésillement ni bourdonnement), réduction des animations (`prefers-reduced-motion` respecté), contraste élevé, taille du texte, désactivation de la perte de couleur, volumes séparés, qualité Basse / Haute.
- Aucun flash à plus de 3 par seconde, tout se joue au clavier, focus visible, pause automatique quand l'onglet perd le focus.
- Le Lasergame se met en pause s'il perd le focus ; dans le musée, deux échecs suffisent à obtenir la disquette (« conforme par pitié »).

## Structure

```
index.html · lasergame.html
src/main.js          musée : boot, boucle, touches
src/story.js         histoire : portes, noms restaurés, disquettes, fins
src/world.js         génère le musée depuis les données ; eggs.js : easter eggs et éléments spéciaux
src/props.js props2.js  objets 3D procéduraux + plaques CanvasTexture
src/player.js        entrées, capsule + Octree, caméra 3e personne
src/guide.js         PIXEL + chemin lumineux ; autovisit.js : visite automatique
src/atmosphere.js    caméras de surveillance, néons
src/audio.js         musiques procédurales + bruitages + 50 Hz (Web Audio)
src/ui.js a11y.js screens.js  HUD, menu ♿, mode texte, intro, borne Lasergame, certificat
src/minigames/       index.js (fenêtre, boucle, réessayer) · arcade1.js · arcade2.js (6 mini-jeux)
src/data/            rooms.js (TOUT le contenu) · script.js (répliques, fins)
src/lasergame/       main.js game.js maze.js bots.js render.js · data/effects.js
src/shared/          rng.js (mulberry32) · api.js (classements serveur ou local)
server/index.js      Express : API de classements + dist/
```

Ajouter une expo = ajouter un objet dans `src/data/rooms.js`. Ajouter un effet de porte = une ligne dans `src/lasergame/data/effects.js`.

## Choix et coupes assumés

- **Vue à la 3e personne conservée** (la v1 fonctionnait bien) plutôt que la première personne du prompt v2 ; l'ambiance passe par l'éclairage, les caméras et le son.
- Rendu volontairement léger : primitives low-poly, pas de post-process ni de modèles scannés (moins de 1 Mo d'assets hors three.js).
- Liste de coupe appliquée : mode en ligne et vue visiteur (socket.io) non faits.
- Les énigmes à terminaux du prompt v2 (râler devant 3 terminaux, éditeur à quitter avec :q!, couloir à anomalie) ont été remplacées par un mini-jeu par salle, plus simple et plus fun. Râler (R) reste utile partout et sert à la fin « Humaine ».
- Les mini-jeux reprennent des genres classiques (labyrinthe, blocs, combat aérien, serpent, casse-briques, pong) avec des noms, règles et visuels originaux.
- Duel local sur un écran partagé unique (deux cônes de vision), pas d'écran scindé.
- Pas de joystick mobile.

## Crédits

Voir [CREDITS.md](CREDITS.md).

## Déploiement

Chaque push sur `main` construit le jeu et le publie sur GitHub Pages (`.github/workflows/deploy.yml`).
Pour les classements partagés, déployer `npm run server` sur un service Node (Render, Railway, Fly ou VPS).
