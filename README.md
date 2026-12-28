# Prof d'échecs

Un jeu d'échecs pour téléphone Android, en français, avec un professeur qui explique. Il est fait pour les débutants.
C'est un projet familial : gratuit, sans publicité, sans achat et sans compte à créer.

Cette page permet à chacun de lire le code du jeu, c'est-à-dire de voir exactement ce qu'il fait. Elle présente la version 1.4.

<img src="mode-d-emploi/distance-accueil.png" width="240" alt="L'accueil du jeu : nouvelle partie, défi du jour, jouer à distance, leçons"> <img src="mode-d-emploi/video.png" width="240" alt="Une image de la vidéo de démarrage : une tour blanche face au roi noir">

## Ce qu'on peut faire
- Jouer contre le professeur, avec plusieurs niveaux. Il prévient en cas de grosse erreur, donne des indices et permet de reprendre un coup.
- Suivre 92 leçons : règles, ouvertures, milieu de partie, finales, et des parties inspirées de la série « Le Jeu de la dame ».
- Résoudre trois positions par jour et revoir ses erreurs.
- Jouer à distance avec un copain, grâce à un code d'invitation.

## Les nouveautés de la version 1.4
- **Un nouveau style, « Grand ciel ».** Des couleurs claires, de gros boutons, des dessins et un cavalier professeur, pensés pour les enfants.
- **Une vidéo de démarrage en 3D.** Elle montre la « partie de l'Opéra », jouée par Paul Morphy à Paris en 1858. Un toucher la passe.
- **Des parties à distance plus faciles à retrouver.** « Mes parties » indique contre qui on joue, qui doit jouer, le numéro de la partie et quand elle a commencé. Les parties finies sont gardées dans « Mes progrès ».
- **Moins de mauvaises surprises.** Le jeu prévient avant de remplacer une partie en cours, et il explique ce qu'est un pat quand il arrive.
- **Une progression mieux protégée.** Si le téléphone n'arrive pas à enregistrer une partie finie, le jeu le dit et propose de réessayer. Une restauration interrompue est réparée à l'ouverture suivante.
- **Les réglages réunis.** Une petite roue, en haut de l'accueil, ouvre la musique, la sauvegarde et la restauration.
- **« Faites-en votre jeu ».** Cette page du jeu invite à le modifier et mène aux deux guides ci-dessous.

## Faites-en votre jeu !
Il manque quelque chose ? Ajoutez-le ! Le code est ouvert à tous : prenez-le, changez-le, avec ou sans IA, seul ou avec un parent. Le [mode d'emploi illustré](MODE-D-EMPLOI.md) guide les débutants pas à pas : changer les couleurs, ajouter un mot, inventer un défi, puis mettre sa version sur un téléphone. Un [deuxième guide](MODE-D-EMPLOI-SERVEUR.md) montre comment créer son propre serveur pour jouer à distance.

Ne désinstallez pas le jeu d'origine pour installer le vôtre : la progression serait effacée. Le mode d'emploi montre comment garder les deux côte à côte.

## Pour les parents
**Ce que le jeu demande.** Une seule autorisation Android : Internet, pour jouer à distance. Il ne demande ni le nom, ni l'adresse mail, ni la position, ni les photos, ni les contacts.

**Ce qui reste sur le téléphone.** La progression et les parties. Si la sauvegarde d'Android est activée sur le téléphone, Android peut en garder une copie dans le compte Google.

**Jouer à distance.**
- On ne rejoint une partie qu'avec un code, qui marche une seule fois et pendant 24 heures. Celui qui invite doit ensuite accepter l'autre joueur.
- Il n'y a pas de messagerie et pas de liste de joueurs. Le pseudo se choisit dans une liste, par exemple « Tour majestueuse » : on ne peut pas en écrire un autre.
- Le serveur garde le pseudo, les coups, les dates et une empreinte technique qui protège la partie. Une partie est effacée après 7 jours sans coup.
- Le serveur est chez Cloudflare, avec les données des parties dans l'Union européenne. Il se sert de l'adresse Internet pour bloquer les abus et ne tient pas de journal. Cloudflare traite les connexions selon ses propres règles.

**Où le vérifier dans le code.**
- L'autorisation demandée : [AndroidManifest.xml](android/app/src/main/AndroidManifest.xml)
- Les adresses que le jeu peut contacter : [vite.config.js](vite.config.js)
- Ce que le jeu envoie au serveur : [src/online.js](src/online.js)
- La liste des pseudos : [serveur/src/commun.js](serveur/src/commun.js)
- Ce que le serveur garde : [serveur/README.md](serveur/README.md) et [serveur/src/index.js](serveur/src/index.js)

## Licence
Le code du jeu est libre, sous licence [GNU GPL version 3](LICENSE) ou toute version ultérieure : on peut le lire, l'utiliser, le modifier et le partager, à condition de garder la même licence et de donner le code source. Il est fourni sans garantie.

Le jeu utilise aussi le travail d'autres personnes, avec leurs propres licences : voir [LICENCES-TIERCES.md](LICENCES-TIERCES.md).

---

## Pour les développeurs
Capacitor, Vite et JavaScript, avec le moteur Stockfish. Tout marche hors ligne, sauf « Jouer à distance ».

### Contenu
- `src/game.js` : parties, niveaux, mode « Dame cachée »
- `src/play.js`, `src/coach.js`, `src/analysis.js` : écran de jeu, conseils, analyse
- `src/lessons.js` : assemble les leçons (`special`, `openings*`, `middlegame`, `endgames`, `challenges`, `queens-gambit`, `drills`)
- `src/review.js` : révision des erreurs
- `src/daily*.js` : défi du jour
- `src/progress.js` : niveau conseillé
- `src/backup*.js`, `BackupPlugin.java` : sauvegarde de la progression dans un fichier, et restauration. Les clés des parties à distance n'y sont pas.
- `src/music.js` : musiques
- `src/settings.js` : la roue de l'accueil et sa boîte « Réglages »
- `src/online*.js`, `serveur/` : jeu à distance
- `src/yours.js` : page « Faites-en votre jeu »
- `src/intro.js`, `public/intro-prof-echecs.mp4` : vidéo de démarrage. Les scripts qui l'ont créée sont dans [video-intro/](video-intro/LISEZ-MOI.md)
- `src/style.css`, `public/dessins`, `public/polices` : style « Grand ciel », et les marges qui laissent la place aux touches d'Android
- `android/` : projet Android

### Construire
Il faut Node.js 24 ou plus récent et le SDK Android.
1. `npm ci`
2. Facultatif, pour jouer à distance : mettre en ligne son propre serveur (voir [serveur/README.md](serveur/README.md)), puis copier `.env.example` en `.env.production` avec son adresse
3. `npx vite build`, puis `npx cap sync android`
4. Dans `android/` : `./gradlew assembleRelease` (`gradlew.bat` sous Windows)

L'APK est signé avec la clé de debug de l'ordinateur qui le construit. Il ne peut donc pas mettre à jour une version construite ailleurs : Android demanderait de désinstaller d'abord le jeu, ce qui efface la progression.

### Tester
- `npm test` : le jeu. Stockfish contrôle les leçons, cela prend plusieurs minutes.
- `cd serveur && npm ci && npm test` : le serveur, en local.
- `test/phone-run.mjs` pilote une version de debug sur un téléphone branché. **Avec `--reset`, il efface la progression du téléphone.**
