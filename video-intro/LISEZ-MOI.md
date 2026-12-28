# Vidéo de démarrage

La vidéo est `public/intro-prof-echecs.mp4` (720 × 1280, 16,7 s, 2 Mo, H.264 + AAC), lue par `src/intro.js`.
Partie de l'Opéra (Morphy, 1858), extraits calés sur le jazz manouche du jeu (`jazz-manouche.mp3`, composition originale, sons FluidR3 GM, licence MIT).
Pièces, échiquier, animation et bruits de bois sont créés par les scripts de ce dossier : aucun modèle, image, personne ou extrait venu d'ailleurs. Le titre est dessiné avec la police Georgia de Windows, qui n'est pas distribuée.

## Pour la refaire (Blender 5.3)
1. `node partie.mjs` : valide les coups, écrit `partie.json`
2. `FORMAT=v bash run.sh scene.py …/scene-verticale.blend` : construit la scène et contrôle les 33 positions ; `collisions.py` vérifie qu'aucune pièce n'en traverse une autre
3. `rendu.py` (images de `temps.COURT`, avec `v` en dernier argument), `son.py … court`, `habillage.py … court`, `assemble.py`, puis `extrait.py` pour contrôler le résultat

La vidéo est recadrée sur les écrans plus allongés que 9:16 : garder l'important dans les 75 % du centre en largeur.
