# Serveur « Jouer à distance »

Il fait passer les coups entre deux téléphones. Il est prévu pour l'offre gratuite de Cloudflare Workers (un Durable Object par partie).

## Protection des joueurs
- Une partie se rejoint seulement avec un code de 8 signes, tiré au hasard (environ 850 milliards de possibilités), valable une fois et 24 heures.
- Pas de liste de joueurs, pas de compte, pas de messagerie. Seul un pseudo est transmis, composé avec les listes fermées de `src/commun.js` (1 097 pseudos possibles) : le serveur refuse tout le reste. Un ancien pseudo libre s'affiche « Copain » chez l'adversaire.
- La partie ne commence que si celui qui a invité accepte le joueur entré avec le code. Refuser efface la partie et son code.
- Quitter une partie efface la clé du joueur. L'appli peut joindre ce que le joueur voyait (`vu`) : si la partie a changé entre-temps, le serveur ne touche à rien et répond 409 avec l'état actuel. Quand les deux sont partis, la partie est effacée.
- L'état est enregistré avant d'être montré : si l'écriture échoue, la connexion est fermée et l'appli renvoie le coup.
- Chaque téléphone a une clé secrète par partie. Le serveur n'en garde que l'empreinte, et la vérifie avant d'ouvrir la connexion.
- Le serveur rejoue la partie et refuse tout coup illégal ou hors de son tour.
- Limites par adresse IP et par minute : 10 créations, 20 essais de code, 120 autres demandes. En IPv6, c'est le préfixe /64 qui compte.
- Le serveur ne garde aucun journal, mais Cloudflare, qui l'héberge, traite les connexions (adresse IP comprise) selon ses propres règles.
- Une partie est effacée après 7 jours sans coup, une invitation après 24 heures.

## Fichiers
- `src/commun.js` : pseudos et codes, partagé avec l'appli
- `src/adresse.js` : adresse comptée par les limites
- `src/regles.js` : déroulement d'une partie, sans réseau
- `src/index.js` : le serveur
- `wrangler.jsonc` : réglages (l'option `EUROPE` garde les données dans l'Union européenne)

## Tester
`npm install`, puis `npm test` (lance un vrai serveur local et deux joueurs simulés, moins d'une minute).
Pour essayer dans un navigateur : `npm run dev` ici, puis à la racine `npx vite` avec `VITE_SERVEUR=http://localhost:8788` dans `.env.development.local`.

## Mettre en ligne
1. `npx wrangler login` : ouvre la page de connexion Cloudflare dans le navigateur
2. `npm run deploy` : affiche l'adresse du serveur
3. Écrire cette adresse dans `.env.production`, à la racine : `VITE_SERVEUR=https://…`
4. Reconstruire l'appli
