# Faites-en votre jeu : le mode d'emploi

Prof d'échecs est à toi autant qu'à nous : son code est ouvert, et tu as le droit de le changer. Ce guide t'apprend à le faire, pas à pas. Tu n'as jamais programmé ? Tu peux commencer ici, si possible avec un parent.

| Étape | Ce que tu vas faire | Temps, à peu près |
|---|---|---|
| 1 à 3 | Installer le jeu sur ton ordinateur | 20 à 30 minutes, une seule fois |
| 4 | Changer les couleurs de l'échiquier | 5 minutes |
| 5 | Ajouter un mot au lexique | 5 minutes |
| 6 | Inventer ton propre défi | 15 minutes |
| 7 | Ajouter une nouveauté avec une IA | 20 minutes |
| 8 | Mettre ta version sur un téléphone Android | 1 heure ou plus, avec un parent |
| Pour aller plus loin | [Créer ton serveur](MODE-D-EMPLOI-SERVEUR.md) pour jouer à distance | De 10 minutes à 1 heure, avec un parent |

Il te faut un ordinateur. Les explications sont pour Windows ; sur Mac ou Linux, seule la façon d'ouvrir la fenêtre de commandes change.

**Tu ne peux pas abîmer le jeu.** Tu travailles sur une copie. Le jeu installé sur ton téléphone ne change pas, et si tout casse, il suffit de reprendre le code de départ.

**Pour l'ordinateur, fais attention.** Tape seulement les ordres de ce guide. Si Windows demande une autorisation, ou si un avertissement n'est pas expliqué ici, arrête-toi et demande à un adulte.

## 1. Prends le code

1. Sur l'ordinateur, ouvre https://github.com/corsaire-bzh/prof-echecs
2. Clique sur le bouton vert **Code**, puis sur **Download ZIP**.

   <img src="mode-d-emploi/github.png" width="640" alt="La page GitHub, avec le bouton « Code » et la ligne « Download ZIP » entourés">

3. Dans tes téléchargements, fais un clic droit sur le fichier, puis **Extraire tout**.

Tu obtiens un dossier `prof-echecs-main`. S'il en contient un autre du même nom, entre dedans : le bon dossier est celui où tu vois `package.json` et `src`.

*Pour revenir à cette page depuis le jeu, touche « Faites-en votre jeu » sur l'accueil :*

<img src="mode-d-emploi/accueil.png" width="300" alt="L'accueil du jeu, avec la ligne « Faites-en votre jeu » entourée">

## 2. Installe Node.js

Node.js est le programme gratuit qui fait tourner le jeu sur l'ordinateur. Demande à un parent avant de l'installer.

1. Ouvre https://nodejs.org/fr/download
2. Clique sur **Windows Installateur (.msi)**, en bas. Ne t'occupe pas du texte dans le grand cadre.
3. Ouvre le fichier téléchargé et garde les choix proposés.

<img src="mode-d-emploi/node.png" width="700" alt="La page de Node.js, avec le bouton « Windows Installateur (.msi) » entouré">

## 3. Lance le jeu sur l'ordinateur

1. Appuie en même temps sur la touche **Windows** et sur **R**. Une petite fenêtre s'ouvre : tape `cmd`, puis Entrée. Une fenêtre noire apparaît : c'est là qu'on donne des ordres à l'ordinateur.
2. Il faut maintenant l'emmener dans le dossier du jeu, celui où tu vois `package.json` :
   - tape `cd /d` puis un espace, **sans** appuyer sur Entrée ;
   - avec la souris, fais glisser le dossier du jeu dans la fenêtre noire : son adresse s'écrit toute seule ;
   - clique dans la fenêtre noire et appuie sur Entrée. Le début de la ligne montre maintenant le dossier du jeu.
3. Tape cet ordre, puis Entrée, et attends la fin. Il télécharge les outils du jeu. On ne le fait qu'une fois.

   ```
   npm ci
   ```

4. Tape ensuite :

   ```
   npx vite
   ```

   La fenêtre affiche une adresse, en général `http://localhost:5173/`.

5. Ouvre cette adresse dans ton navigateur. Une petite vidéo peut se lancer : clique dessus pour la passer. Le jeu est là !

<img src="mode-d-emploi/ordinateur.png" width="700" alt="Le jeu ouvert dans le navigateur de l'ordinateur">

Cette adresse ne marche que sur ton ordinateur : personne d'autre ne voit ton jeu. Laisse la fenêtre noire ouverte pendant que tu travailles. La prochaine fois, refais les points 1 et 2, puis tape seulement `npx vite`.

« Jouer à distance » n'apparaît pas dans ta version, car il lui faut son propre serveur. Tout le reste marche. Pas de panique : c'est gratuit sur Cloudflare, et le [mode d'emploi du serveur](MODE-D-EMPLOI-SERVEUR.md) t'explique tout, étape par étape, avec un parent.

## 4. Première modification : les couleurs

1. Dans le dossier `src`, fais un clic droit sur `style.css`, puis **Ouvrir avec** et **Bloc-notes**.
2. Appuie sur Ctrl + F et cherche `--light`. Tu trouves :

   ```css
   --light:#f5f1e3;--dark:#74a8cd
   ```

   `--light` est la couleur des cases claires, `--dark` celle des cases foncées.
3. Remplace les deux couleurs, par exemple par du rose et du violet :

   ```css
   --light:#ffe3ec;--dark:#8e6bbf
   ```

4. Enregistre avec Ctrl + S, puis regarde le jeu et commence une partie.

<img src="mode-d-emploi/couleurs.png" width="600" alt="L'échiquier avant, en bleu, et après, en rose et violet">

Bravo, tu viens de modifier un programme ! Pour trouver d'autres couleurs, cherche « color picker » sur Internet et copie le code qui commence par `#`.

## 5. Ajoute un mot au lexique

1. Ouvre `src/main.js` avec le Bloc-notes et cherche `const WORDS = [`.
2. Juste en dessous, ajoute cette ligne :

   ```js
     ['Zugzwang', 'Le joueur doit jouer, mais tous ses coups abîment sa position. Il préférerait passer son tour !'],
   ```

3. Enregistre, puis ouvre le lexique dans le jeu.

<img src="mode-d-emploi/lexique.png" width="300" alt="Le lexique, avec le mot Zugzwang ajouté en haut">

**Attention aux petits signes.** Garde les crochets, les guillemets droits `'` et la virgule à la fin. Si ton texte contient une apostrophe, écris `\'` : par exemple `'L\'échec'`.

## 6. Invente ton propre défi

1. Ouvre `src/challenges.js` et cherche `export const CHALLENGES = [`.
2. Juste en dessous, colle ceci :

   ```js
     { id: 'mon-defi', phase: 'defis', title: 'Mon premier défi', steps: [
       ...opening('w', {
         start: 'e4 e5 Bc4 Nc6 Qh5 Nf6',
         intro: 'Bienvenue dans mon défi !',
         steps: [{ text: 'Les noirs ont oublié quelque chose. Échec et mat en un coup !', play: 'Qxf7#', hint: 'Ta dame et ton fou visent la même case.', done: 'Bravo, c\'est le mat du berger !' }],
       }),
     ] },
   ```

3. Enregistre, puis ouvre `http://localhost:5173/#lesson/mon-defi`. Tu le trouveras aussi dans les leçons, avec les défis.

<img src="mode-d-emploi/defi.png" width="300" alt="Le défi ajouté, ouvert dans le jeu">

À toi maintenant de changer la position et les textes :

| Mot | À quoi il sert |
|---|---|
| `'w'` | La couleur du joueur : `'w'` pour les blancs, `'b'` pour les noirs |
| `start` | Les coups joués avant ta question |
| `intro` | La phrase du début |
| `text` | Ta question |
| `play` | Le bon coup |
| `hint` | L'indice |
| `done` | Ce qui s'affiche quand on a trouvé |

Les coups s'écrivent avec les lettres anglaises : `K` roi, `Q` dame, `R` tour, `B` fou, `N` cavalier, rien pour un pion. `x` veut dire « prend », `+` échec et `#` mat. Pour un deuxième défi, choisis un autre `id`.

## 7. Ajoute une nouveauté avec une IA

Une IA comme Claude ou ChatGPT peut écrire du code avec toi. Beaucoup de ces outils ont un âge minimum : c'est un adulte qui utilise l'IA, avec son propre compte. Toi, tu apportes les idées et tu essaies.

1. Choisis **une seule** petite idée.
2. L'adulte donne à l'IA le fichier à changer, et seulement celui-là. Si vous ne savez pas lequel, donnez-lui [README.md](README.md) et demandez-lui.
3. Dites-lui précisément ce que vous voulez, par exemple avec `src/main.js` :

   > Voici un fichier de mon jeu d'échecs en JavaScript. Je débute.
   > Je voudrais que l'accueil affiche une phrase d'encouragement au hasard, à la place de « Joue, comprends tes erreurs, progresse. »
   > Change le moins de choses possible. Montre-moi chaque texte à remplacer et par quoi, et explique-moi avec des mots simples.

4. Fais une copie du fichier avant de le changer.
5. Applique les changements, enregistre et essaie.
6. Si quelque chose ne marche pas, copie le message d'erreur. Avant de le donner à l'IA, efface le nom de ton dossier personnel : dans `C:\Users\ton-nom\prof-echecs-main`, enlève `ton-nom`.

Voici un résultat possible :

<img src="mode-d-emploi/ia.png" width="300" alt="L'accueil, avec une phrase d'encouragement à la place de la phrase habituelle">

**Quatre règles.**
- L'IA peut se tromper : essaie toujours toi-même.
- Demande-lui « pourquoi ? » quand tu ne comprends pas. C'est comme ça qu'on apprend.
- Ne lui donne jamais ton nom, ton adresse ni ton école.
- Ne lui donne jamais non plus un mot de passe, une clé, un fichier dont le nom commence par `.env`, une sauvegarde de ta progression ou un code de partie.

## 8. Mets ta version sur un téléphone Android

Cette étape est plus longue et se fait avec un parent.

> **Ne désinstalle jamais le Prof d'échecs d'origine : ta progression serait effacée.**
> Android refuse d'installer ta version par-dessus, car elle ne porte pas la même signature. On lui donne donc un autre identifiant, et les deux jeux vivent côte à côte.

**Donne-lui son identité.**
1. Dans `android/app/build.gradle`, remplace `applicationId "com.profechecs.app"` par un identifiant à toi, en minuscules, sans accent ni espace. Par exemple `applicationId "com.monjeu.echecs"`. Ne touche pas à la ligne `namespace`.
2. Dans `android/app/src/main/res/values/strings.xml`, change le nom entre `>` et `<` sur les lignes `app_name` et `title_activity_main`. Par exemple `Mon jeu d\'échecs`.

**Construis-le.**
1. Installe [Android Studio](https://developer.android.com/studio), gratuit, avec les choix proposés. Il prend plusieurs gigaoctets.
2. Dans la fenêtre noire, arrête le jeu avec Ctrl + C. Si elle demande `Terminer le programme de commandes (O/N) ?`, tape `O`, puis Entrée. Tape ensuite ces deux ordres. Refais-les après chaque modification.

   ```
   npx vite build
   npx cap sync android
   ```

   Pour les parents : Capacitor, l'outil utilisé ici, annonce qu'il envoie des statistiques d'utilisation anonymes. `npx cap telemetry off` les arrête.

3. Dans Android Studio, choisis **Open** et ouvre le dossier `android`. Attends la fin de la préparation.
4. Sur le téléphone, active le [débogage USB](https://developer.android.com/studio/debug/dev-options), branche-le à l'ordinateur de la famille et accepte la demande qui s'affiche. Le débogage USB donne à l'ordinateur beaucoup de pouvoir sur le téléphone : ne le fais jamais sur un ordinateur que tu ne connais pas. Si d'autres personnes se servent de l'ordinateur, ne coche pas « Toujours autoriser ».
5. Dans Android Studio, choisis ton téléphone en haut, puis clique sur le triangle vert.

Pense à désactiver le débogage USB quand tu as fini.

**Retrouve ta progression.** Sur l'accueil du jeu d'origine, touche la petite roue en haut à gauche, puis « Sauvegarder ma progression ». Dans ton jeu, touche la même roue, puis « Restaurer une progression », et choisis ce fichier. Les parties à distance en cours ne sont pas dans ce fichier : elles restent dans le jeu d'origine.

Choisis ce fichier avec un parent, et prends seulement une sauvegarde faite par toi ou ta famille. Garde-la pour toi : elle contient l'historique de tes parties.

<img src="mode-d-emploi/reglages.png" width="600" alt="À gauche, la petite roue entourée sur l'accueil. À droite, la boîte Réglages, avec la musique et la progression">

## Ça ne marche pas ?

| Ce que tu vois | Ce que tu peux faire |
|---|---|
| `npm` n'est pas reconnu | Ferme la fenêtre noire et rouvre-la. Sinon, réinstalle Node.js. |
| `npm ci` parle de `package.json` ou de `package-lock.json` | La fenêtre noire n'est pas dans le bon dossier : refais le point 2 de l'étape 3, avec celui où tu vois `package.json`. |
| `Found another Vite dev process` | Le jeu est déjà lancé : utilise l'autre fenêtre noire, ou ferme-la et recommence. |
| Un cadre rouge en anglais | Il manque sans doute un guillemet, une virgule ou un crochet. Le cadre t'aide : `main.js:77` veut dire « fichier main.js, ligne 77 ». Corrige, puis enregistre. |
| « Cet écran n'a pas pu s'ouvrir » | Il y a une erreur dans ta dernière modification, souvent une virgule oubliée. Annule avec Ctrl + Z dans le Bloc-notes, puis enregistre. |
| Rien ne change | Vérifie que tu as enregistré, puis recharge la page avec F5. |
| Tout est cassé | Reprends le fichier d'origine dans le ZIP. |

## Partage ton jeu

Tu as le droit de donner ta version à tes amis. La [licence GNU GPL](LICENSE) demande en échange de donner aussi ton code source, sous la même licence, et de dire que tu as modifié le jeu.

**Pour donner ton code source.** N'envoie pas ton dossier de travail : il contient des fichiers cachés, parfois avec ton prénom.
1. Extrais encore une fois le ZIP d'origine, dans un nouveau dossier.
2. Copies-y seulement les fichiers que tu as changés ou créés, à la même place.
3. Envoie ce nouveau dossier.

N'y mets jamais `.env.production`, `.env.development.local`, une sauvegarde de progression ni `debug.keystore`.

Donne toujours le code de la même version que l'appli que tu partages.

Avant de publier quelque chose sur Internet, parles-en à un parent, et n'y mets ni ton nom, ni ta photo, ni ton école.

**Pour donner l'appli à des copains, avec un parent.** Le triangle vert d'Android Studio installe une version d'essai, faite pour ton propre téléphone. Pour les autres, construis la version finale :
1. Dans Android Studio, ouvre **Build**, puis **Select Build Variant**, et choisis `release` pour `app`.
2. Dans le menu **Build**, demande à générer l'APK. Tu le trouveras dans `android/app/build/outputs/apk/release`, sous le nom `app-release.apk`.
3. Garde en lieu sûr une copie du fichier `debug.keystore`, rangé dans le dossier `.android` de ton dossier personnel, sur l'ordinateur. C'est la signature de ton jeu : ne la donne à personne et ne la mets pas sur Internet. Si tu la perds, tes copains devront désinstaller ton jeu pour recevoir une nouvelle version, et ils perdront leur progression.

Et maintenant, quelle est ta première idée ?
