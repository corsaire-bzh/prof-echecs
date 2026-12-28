# Crée ton serveur : le mode d'emploi

« Jouer à distance » a besoin d'un serveur : un petit programme sur Internet qui passe les coups d'un téléphone à l'autre. Dans ta version du jeu, il te faut le tien. Ce guide montre comment le créer chez Cloudflare, avec l'offre gratuite.

Fais d'abord les étapes 1 à 3 du [mode d'emploi du jeu](MODE-D-EMPLOI.md) : tu dois savoir lancer le jeu sur l'ordinateur.

Compte de 10 minutes à une heure. C'est plus rapide si le parent a déjà un compte Google et l'habitude de l'ordinateur.

| Étape | Ce que tu vas faire | Qui |
|---|---|---|
| 1 | Essayer le serveur sur l'ordinateur, sans créer de compte | Toi |
| 2 et 3 | Créer un compte Cloudflare et le relier à l'ordinateur | **Un parent** |
| 4 | Mettre le serveur en ligne | Avec un parent |
| 5 | Donner son adresse au jeu | Toi |
| 6 | Jouer entre deux téléphones | Ensemble |

## À lire par un parent d'abord

- **Le compte doit être le vôtre.** Vous acceptez les conditions de Cloudflare et vous êtes responsable du serveur.
- **L'offre gratuite suffit.** Elle permet 100 000 demandes par jour, bien plus qu'il n'en faut entre copains. Au-delà, le serveur refuse les demandes jusqu'au lendemain. Ne choisissez pas d'offre payante, et n'entrez pas de carte bancaire.
- **Le serveur sera accessible sur Internet.** Il est fait pour protéger les joueurs : ni messagerie, ni liste de joueurs, des pseudos choisis dans une liste, et un code d'invitation qui ne sert qu'une fois. Ses règles sont expliquées dans [serveur/README.md](serveur/README.md). Si votre enfant modifie le dossier `serveur`, relisez ces règles avec lui.
- **Ce que le serveur garde :** le pseudo, les coups, les dates et une empreinte technique. Une partie est effacée après 7 jours sans coup.
- **L'adresse Internet (IP) des joueurs :** le serveur s'en sert pour limiter le nombre de demandes. Le code du jeu ne l'enregistre pas. Cloudflare, qui héberge le serveur, la traite selon ses propres règles.

## 1. Essaie le serveur sur l'ordinateur

Il te faut deux fenêtres noires : une pour le serveur, une pour le jeu.

**Première fenêtre, le serveur.**
1. Appuie en même temps sur la touche **Windows** et sur **R**, tape `cmd`, puis Entrée. La fenêtre noire s'ouvre.
2. Tape `cd /d` puis un espace, sans appuyer sur Entrée. Fais glisser le dossier `serveur`, qui est dans le dossier du jeu, jusque dans la fenêtre noire. Clique dans la fenêtre noire et appuie sur Entrée.
3. Tape ces deux ordres, l'un après l'autre. Le premier ne se fait qu'une fois.

   ```
   npm ci
   npm run dev
   ```

   La première fois, un adulte lit tous les avertissements en entier. Deux sont normaux, en anglais : l'un parle de « install scripts », l'autre d'un outil nommé `cf`. N'installe rien de plus. Pour tout autre avertissement, ou si Windows demande une autorisation, arrête-toi et demande à un adulte.

4. Attends la ligne qui commence par `Ready on` et se termine par `8788`, puis laisse cette fenêtre ouverte.

**Deuxième fenêtre, le jeu.** Si le jeu est déjà lancé dans une autre fenêtre noire, ferme-la d'abord.
1. Ouvre une autre fenêtre noire de la même façon, mais fais glisser cette fois le dossier du jeu, celui où tu vois `index.html` et `src`.
2. Crée le fichier qui donne au jeu l'adresse du serveur :

   ```
   copy .env.example .env.development.local
   notepad .env.development.local
   ```

3. Dans le Bloc-notes, remplace la dernière ligne par celle-ci, puis enregistre :

   ```
   VITE_SERVEUR=http://localhost:8788
   ```

4. Lance le jeu, et ouvre `http://localhost:5173/` dans le navigateur :

   ```
   npx vite
   ```

« Jouer à distance » est apparu !

<img src="mode-d-emploi/distance-accueil.png" width="300" alt="L'accueil du jeu, avec la ligne « Jouer à distance » entourée">

**Joue contre toi-même.** Ouvre la même adresse dans une fenêtre de navigation privée : elle fera le deuxième joueur.
1. Dans la première fenêtre, choisis un pseudo et touche « Créer un code ».
2. Dans la deuxième, choisis un autre pseudo, tape le code et touche « Rejoindre ».
3. Dans la première, touche « Accepter ».

<img src="mode-d-emploi/distance-code.png" width="600" alt="À gauche, le code d'invitation. À droite, la demande du deuxième joueur, avec les boutons Accepter et Refuser">

La partie commence, et chaque coup passe d'une fenêtre à l'autre :

<img src="mode-d-emploi/distance-partie.png" width="600" alt="La même partie vue par les blancs et par les noirs">

Pour l'instant, tout se passe dans ton ordinateur. Tu peux t'arrêter là, ou continuer pour jouer entre deux téléphones.

## 2. Crée le compte Cloudflare (un parent)

1. Ouvrez https://dash.cloudflare.com/sign-up
2. Choisissez une des deux façons :
   - **Avec Google, le plus rapide :** si vous avez une adresse Gmail, choisissez l'option Google et prenez votre compte, pas celui de l'enfant. Il n'y a pas de nouveau mot de passe à inventer.
   - **Avec une adresse mail :** entrez-la avec un mot de passe long, que vous n'utilisez nulle part ailleurs. Ouvrez ensuite le mail de Cloudflare et cliquez sur le lien pour confirmer l'adresse.
3. Activez la double authentification dans les réglages de votre profil. Si vous passez par Google, activez-la aussi sur votre compte Google : c'est lui qui ouvre la porte.

Il n'y a pas besoin d'acheter un nom de domaine : si on vous le propose, passez cette étape. Ne donnez jamais le mot de passe à une IA, et ne l'écrivez pas dans le code.

## 3. Relie l'ordinateur au compte (un parent)

1. Dans la fenêtre noire du serveur, arrêtez-le avec Ctrl + C. Si elle demande `Terminer le programme de commandes (O/N) ?`, tapez `O`, puis Entrée. Tapez ensuite :

   ```
   npx wrangler login
   ```

2. Le navigateur s'ouvre. Connectez-vous et acceptez la demande de Wrangler, l'outil de Cloudflare.
3. Revenez à la fenêtre noire : elle confirme la connexion.

## 4. Mets le serveur en ligne

1. Toujours dans la fenêtre noire du serveur, tape :

   ```
   npm run deploy
   ```

2. La première fois, l'outil pose des questions en anglais :

   | Question | Réponse |
   |---|---|
   | `Would you like to register a workers.dev subdomain now?` | `y`, pour oui |
   | `What would you like your workers.dev subdomain to be?` | Le nom de ton choix, en minuscules et sans accent, par exemple `les-rois-du-roque`. Il sera public : n'y mets ni ton nom, ni ta ville, ni ton école. |
   | `Ok to proceed?` | `y`, si le nom te convient |

3. À la fin, l'outil affiche l'adresse de ton serveur. Elle ressemble à ceci :

   ```
   https://prof-echecs.les-rois-du-roque.workers.dev
   ```

4. Copie-la et ouvre-la dans le navigateur. Si tu vois `{"error":"introuvable"}`, c'est gagné : ton serveur répond bien à cette adresse. Si la page ne s'ouvre pas, attends quelques minutes et réessaie.

**Si d'autres personnes se servent de l'ordinateur,** un parent tape `npx wrangler logout` à la fin de chaque séance. Sinon, elles pourraient changer ou supprimer le serveur. La prochaine fois, il faudra refaire l'étape 3.

## 5. Donne l'adresse au jeu

1. Dans la fenêtre du jeu, arrête-le avec Ctrl + C (et `O`, puis Entrée, si elle le demande). Tape ensuite :

   ```
   copy .env.example .env.production
   notepad .env.production
   ```

2. Remplace la dernière ligne par l'adresse de **ton** serveur, puis enregistre :

   ```
   VITE_SERVEUR=https://prof-echecs.les-rois-du-roque.workers.dev
   ```

3. Reconstruis le jeu, puis installe-le sur le téléphone comme à l'étape 8 du [mode d'emploi du jeu](MODE-D-EMPLOI.md) :

   ```
   npx vite build
   npx cap sync android
   ```

Dans le navigateur de l'ordinateur, le jeu continue d'utiliser le serveur de l'étape 1 : c'est voulu.

L'adresse de ton serveur en ligne est publique : quelqu'un qui la connaît peut lui envoyer des demandes. Le serveur refuse les pages web des autres sites, limite le nombre d'essais, et on ne rejoint une partie qu'avec son code. Ne publie pas l'adresse pour autant.

## 6. Joue entre deux téléphones

Les deux téléphones doivent avoir **ta** version du jeu : l'appli d'origine utilise un autre serveur, et vos codes n'y marcheront pas.

1. Installe ta version sur les deux téléphones.
2. Sur l'un, touche « Jouer à distance », puis « Créer un code ».
3. Donne le code à ton copain, à lui seul.
4. Quand un pseudo s'affiche, demande à ton copain, de vive voix ou au téléphone, si c'est bien lui qui vient de rejoindre. Touche « Accepter » seulement s'il dit oui. Sinon, touche « Refuser ».

Avant de donner ta version à des copains, parles-en à leurs parents : montre-leur ce guide et la partie « À lire par un parent d'abord ».

## Arrêter le serveur

Tu ne t'en sers plus ? Avec un parent, ouvre une fenêtre noire dans le dossier `serveur`, comme à l'étape 1. Si l'ordinateur a été déconnecté de Cloudflare avec `npx wrangler logout`, refaites d'abord l'étape 3. Tape ensuite :

```
npx wrangler delete
```

Le serveur et ses parties disparaissent, pour toi et pour tes copains. `npx wrangler logout` coupe ensuite le lien entre l'ordinateur et le compte.

## Ça ne marche pas ?

| Ce que tu vois | Ce que tu peux faire |
|---|---|
| « Jouer à distance » n'apparaît pas sur l'ordinateur | Vérifie la ligne `VITE_SERVEUR` dans `.env.development.local`, puis arrête et relance `npx vite`. |
| « Jouer à distance » n'apparaît pas sur le téléphone | Vérifie `.env.production`, puis refais les deux ordres de l'étape 5 et réinstalle ta version. |
| « Pas de réponse du serveur » | Sur l'ordinateur, vérifie que la fenêtre du serveur est ouverte. Sur le téléphone, vérifie Internet et l'adresse. |
| « Ce code ne marche pas » | Il sert une seule fois, pendant 24 heures. Vérifie aussi que vous avez la même version du jeu. |
| « Trop d'essais d'un coup » | Attends une minute : le serveur se protège. |
| L'adresse en ligne affiche `error 1027` | La limite gratuite du jour est atteinte. Elle repart à zéro à minuit UTC, soit 1 h ou 2 h du matin en France. |

Et si tu veux changer le serveur lui-même, commence par lire `serveur/src/regles.js` : il décide de ce qui se passe pendant une partie. Après chaque changement, lance `npm test` dans le dossier `serveur`, puis refais l'étape 4. Si l'ordinateur a été déconnecté de Cloudflare, un parent refait d'abord l'étape 3.
