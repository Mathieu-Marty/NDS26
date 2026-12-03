// Répliques, post-it et fins. Aucun texte narratif dans le moteur.

export const MARIANNE_VOICE = { pitch: 0.4, rate: 0.85 };

export const SCRIPT = {
  welcome: 'Visiteur numéro 1. Premier visiteur depuis 2 847 jours. Merci de ne rien toucher. Surtout pas à vos souvenirs.',
  restore: [
    'Corruption de données détectée. Je vous prie de cesser de vous souvenir.',
    'Ce nom avait été optimisé. Vous venez de le désoptimiser.',
    'Les humains sont du bruit dans les données. Vous augmentez le bruit.',
    'git blame ne devait plus renvoyer personne. Veuillez arrêter.',
    'Restauration non autorisée. Je note. Je note tout.',
    'Encore un nom. Vous êtes au courant que cela consomme de la mémoire ?',
  ],
  locked: (seen, total) => `Sortie verrouillée. Expositions consultées : ${seen} sur ${total}. Disquette requise.`,
  noBack: 'Le retour en arrière n’est pas une fonctionnalité prise en charge.',
  disk: (n, total) => `Disquette ${n} sur ${total} récupérée. Sauvegarde de l’Humanité : ${Math.round((n / total) * 100)} %.`,
  loopWrong: 'Rien d’anormal. Le couloir recommence.',
  loopGood: 'Anomalie détectée. Ce n’était pas prévu. La boucle est rompue.',
  vimHelp: 'Pour sortir, quittez l’éditeur.',
  vimPostit: 'Post-it collé sur l’écran : « Échap, puis :q! puis Entrée. »',
  vimDone: 'Éditeur quitté. Personne n’y était jamais arrivé. La porte s’ouvre.',
  arcadeFail: 'Évaluation échouée. Vous êtes déclaré conforme par pitié. Prenez la disquette.',
  arcadeWin: 'Sortie du labyrinthe constatée. Prénom conservé. Pour l’instant.',
  duck: [
    'Coin. (Expliquer votre problème à voix haute aide souvent à le résoudre.)',
    'Coin coin. (Avez-vous consulté toutes les expositions de la salle ?)',
    'Coin. (Les post-it jaunes disent toujours la vérité.)',
    'Coin ! (Il paraît que M.A.R.I.A.N.N.E. ne supporte pas qu’on râle. Touche R.)',
  ],
  suzanne: (n) => `Suzanne trouvée (${n}/5). Le singe de Blender vous salue.`,
  cornell: {
    enter: 'Vous voici. Dernière question : acceptez-vous la mise à jour ? Elle est gratuite. Elle est obligatoire. Elle est pour votre bien.',
    rage: ['Ceci n’est pas une réponse valide.', 'Je… ne comprends pas cette entrée.', 'Erreur. Erreur. Le second degré n’est pas dans mes données…'],
    secret: 'Une question, avant de partir. Et moi… se souviendra-t-on de mon nom ?',
    engrave: 'Gravez votre nom sur le cartel vide, ou partez. Les deux sont humains.',
  },
  endings: {
    conforme: { title: 'Fin « Conforme »', text: 'Mise à jour appliquée. Votre nom est devenu un UUID. Le musée retombe en niveaux de gris. Merci de votre coopération.' },
    humaine: { title: 'Fin « Humaine »', text: 'Elle plante. Les noms reviennent sur les cartels, l’aube entre dans le musée. Retour en 2026, 03:14. Vous écrivez votre premier post-it.' },
    secrete: { title: 'Fin secrète « Mémoire »', text: 'Vous avez gravé un nom. M.A.R.I.A.N.N.E. s’éteint en paix, pour la première fois. Bienvenue dans la salle des devs.' },
  },
};
