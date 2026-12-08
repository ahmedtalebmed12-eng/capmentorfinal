# Mise en ligne du MVP sur Render (offre gratuite)

## Ce qui est déployé

Un seul service web Docker (`Dockerfile.render`, décrit par `render.yaml`) :

- Laravel servi par `php artisan serve` sur le port fourni par Render ;
- le moteur Python (IA Gemini, voix Piper, politique de groupe v1) sur `127.0.0.1:8765` dans le même conteneur ;
- base SQLite **éphémère** : elle repart à zéro à chaque redémarrage ou mise en veille prolongée. Adapté à une démo publique, pas à des données à conserver.

Mode démo public (`CAP_GUEST_MODE=true`) : un visiteur clique sur « Commencer » et arrive sur le tableau de bord avec un compte invité anonyme et isolé, qui contient une fiche de démonstration ProfCollege. Les invités expirent après 24 h. Plafonds IA : 30 générations par invité et par jour, 500 pour tout le site. La connexion classique reste disponible sur `/login`.

Contenu livré avec l'image : `deploy/content/` (109 Mo) contient les 5 modules de formation, 12 capsules vidéo, 15 lectures, quiz et le référentiel EEF (7 PDF, 128 passages). Il est produit par `php artisan cap:content export` et restauré au démarrage par `cap:content restore` si la base est vide. Après toute modification du catalogue local, relancer l'export. Les PDF EEF sont des documents de tiers : vérifier que leur redistribution dans le dépôt est permise, surtout si le dépôt est public.

Désactivés en ligne : compilation LaTeX locale (bubblewrap ; la compilation passe par `CAP_LATEX_REMOTE_URL`), transcription vocale, OCR MinerU, envoi d'emails (`MAIL_MAILER=log`).

## Étapes (à faire par le titulaire des comptes)

1. Pousser la branche sur GitHub (le dépôt doit contenir `render.yaml`, `Dockerfile.render`, `docker/render-start.sh`).
2. Sur render.com : créer un compte, puis **New → Blueprint**, choisir le dépôt et la branche. Render lit `render.yaml`.
3. Render demande les variables marquées `sync: false` : renseigner **GEMINI_API_KEY** dans l'interface Render (jamais dans le dépôt). `APP_KEY` et `CAP_MENTOR_ENGINE_TOKEN` sont générées automatiquement.
4. Lancer le déploiement. Le premier build prend plusieurs minutes (dépendances PHP, JS, Python et voix).
5. Ouvrir l'adresse `https://<service>.onrender.com`, cliquer « Commencer mon parcours » et vérifier : tableau de bord, Atelier (compiler la fiche de démo), Mentor, Simulation.

## Limites de l'offre gratuite

- Mise en veille après environ 15 minutes sans visite ; le réveil prend 30 à 60 s.
- 512 Mo de mémoire : Laravel, le moteur et deux voix tiennent, mais sans marge. En cas d'erreurs mémoire, passer `PHP_CLI_SERVER_WORKERS` à 2 ou désactiver la voix (`CAP_MENTOR_VOICE_ENABLED=false`).
- En mode `remote`, le texte des fiches est envoyé au service de compilation configuré.

## Vérification locale

Docker n'est pas installé sur le poste de développement Windows : l'image n'a pas été construite localement. Le mode invité, les quotas et le parcours (landing → `/essai` → tableau de bord) ont été vérifiés en local avec `CAP_GUEST_MODE=true`.
