# Cap Mentor : installation et test

Ce dossier contient le code complet de Cap Mentor : site Laravel 13 (PHP) avec interface React, et moteur IA Python (FastAPI) pour les simulations, la voix et les agents. Deux méthodes de lancement sont décrites. La méthode Docker est recommandée : une seule commande, identique sous Windows, macOS et Linux.

La clé d'API Gemini n'est pas incluse dans le dossier. Sans clé, l'application fonctionne entièrement, mais les réponses de l'IA passent en mode de repli (extraits de documents, répliques préparées). Une clé gratuite s'obtient sur https://aistudio.google.com/apikey.

## Méthode 1 (recommandée) : Docker

Prérequis : Docker Desktop installé et démarré (https://www.docker.com/products/docker-desktop/). Prévoir environ 5 Go d'espace disque et une connexion Internet pour la première construction.

1. Décompresser le dossier et ouvrir un terminal dedans (PowerShell sous Windows).
2. Facultatif, pour activer l'IA : copier `.env.demo.example` en `.env.demo` et y coller la clé Gemini après `GEMINI_API_KEY=`.
3. Lancer :

   ```
   docker compose -f docker-compose.demo.yml up --build
   ```

   La première construction prend 10 à 20 minutes (dépendances PHP, JavaScript, Python et voix françaises). Les lancements suivants prennent quelques secondes.
4. Attendre la ligne `Server running on [http://0.0.0.0:8000]`, puis ouvrir http://localhost:8000.
5. Pour arrêter : `Ctrl+C` dans le terminal, ou `docker compose -f docker-compose.demo.yml down`.

La base de données repart de zéro à chaque redémarrage du conteneur ; le contenu de formation et le référentiel EEF sont restaurés automatiquement.

## Méthode 2 : installation manuelle

Prérequis :

- PHP 8.3 ou plus, accessible par la commande `php` (il est appelé pendant `npm run build`), avec les extensions pdo_sqlite, sqlite3, mbstring, intl, zip, curl, openssl, fileinfo. Sous Windows, activer ces extensions dans `php.ini` et renseigner `curl.cainfo` et `openssl.cafile` vers un fichier de certificats (par exemple `cacert.pem` de https://curl.se/docs/caextract.html) ; sans cela, la compilation LaTeX en ligne échoue avec « Service de compilation injoignable ».
- Composer 2 et Node.js 22 ou plus.
- Python **3.11 ou 3.12** (pas 3.13 ou plus : `numpy==1.26.4` n'a pas de version installable au-delà).

Depuis le dossier du projet :

```
cp .env.example .env
composer install
php artisan key:generate
```

Sous Windows (PowerShell), la première commande s'écrit `Copy-Item .env.example .env`.

Dans `.env`, renseigner au minimum :

```
GEMINI_API_KEY=la-cle-gemini
CAP_MENTOR_ENGINE_TOKEN=une-chaine-aleatoire-d-au-moins-32-caracteres
CAP_MENTOR_SIMULATION_ENABLED=true
CAP_MENTOR_VOICE_ENABLED=true
CAP_MENTOR_VOICES=chemin/absolu/vers/un/dossier/voices
CAP_MENTOR_GROUP_ENABLED=true
CAP_MENTOR_GROUP_POLICY_PATH=services/cap-mentor-engine/rl/policies/group-v1.json
CAP_LATEX_DRIVER=remote
CAP_GUEST_MODE=true
CAP_RAG_ANSWERS=local
CAP_EEF_ENABLED=true
```

Ces lignes existent déjà dans `.env` : modifier leur valeur plutôt que les ajouter une seconde fois. Créer aussi le dossier indiqué dans `CAP_MENTOR_VOICES`.

Puis créer la base, vide, et préparer l'application :

```
# Linux / macOS
touch database/database.sqlite
# Windows (PowerShell)
New-Item database/database.sqlite -ItemType File

php artisan migrate
php artisan cap:content restore
npm ci
npm run build
python -m venv services/cap-mentor-engine/.venv
services/cap-mentor-engine/.venv/bin/pip install -r services/cap-mentor-engine/requirements.txt
services/cap-mentor-engine/.venv/bin/python -m piper.download_voices --download-dir <dossier voices> fr_FR-siwis-medium fr_FR-upmc-medium
```

Sous Windows, remplacer `.venv/bin/` par `.venv\Scripts\`. Pour l'import de PDF dans la Bibliothèque, installer `pdftotext` (paquet poppler-utils sous Linux ; il est fourni avec Git for Windows dans `C:\Program Files\Git\ucrt64\bin\pdftotext.exe`) et indiquer son chemin dans `CAP_PDFTOTEXT_BINARY`.

Lancer ensuite deux terminaux :

```
# Terminal 1 : moteur IA
cd services/cap-mentor-engine
.venv/bin/python -m uvicorn engine:app --host 127.0.0.1 --port 8765

# Terminal 2 : site
php artisan serve --host=127.0.0.1 --port=8082
```

Ouvrir http://127.0.0.1:8082. La commande `php artisan cap:agent-status` vérifie la liaison entre le site et le moteur.

## Parcours de test conseillé

1. Page d'accueil : cliquer sur « Commencer mon parcours ». Un compte invité est créé, sans inscription, et le tableau de bord s'ouvre.
2. Mentor : poser une question (par exemple « Comment rassurer un parent inquiet ? »).
3. Simulations : lancer l'entretien avec Nadia, répondre deux fois, écouter la voix, puis demander le bilan. Tester aussi la simulation de groupe (Sami, Yassine, Inès).
4. Formation : ouvrir un module, une capsule vidéo et une lecture.
5. Bibliothèque : importer un PDF ou un texte, puis poser une question sur ce document.
6. Atelier LaTeX : ouvrir la fiche « Démo — Empilements de cubes », compiler, puis demander une modification à l'agent.

## Ce qui dépend de l'environnement

- La compilation LaTeX passe par un service en ligne (`CAP_LATEX_REMOTE_URL`) : Internet est nécessaire. Le bac à sable local bubblewrap n'existe que sous Linux.
- L'IA (Gemini) et la compilation exigent Internet ; le reste fonctionne hors ligne.
- La transcription de la voix du professeur et l'OCR MinerU sont désactivés dans la configuration de démonstration.
- Les quotas de démonstration limitent l'IA à 30 générations par invité et par jour.

## Dépannage

| Symptôme | Cause et solution |
|---|---|
| Docker : `port is already allocated` | Le port 8000 est pris. Dans `docker-compose.demo.yml`, remplacer `"8000:8000"` par `"8080:8000"` et ouvrir http://localhost:8080. |
| Docker : `env_file ... required` non reconnu | Docker Compose trop ancien. Mettre Docker Desktop à jour, ou créer un fichier `.env.demo` (même vide). |
| La page s'affiche sans mise en forme (méthode manuelle) | L'interface n'a pas été compilée : relancer `npm run build`. |
| Réponses marquées « mode de repli » ou « moteur indisponible » | Clé Gemini absente ou invalide, ou moteur IA arrêté. Vérifier avec `php artisan cap:agent-status`. |
| « Le moteur d'IA n'est pas configuré » | `CAP_MENTOR_ENGINE_TOKEN` vide ou de moins de 32 caractères dans `.env`. |
| Compilation LaTeX : « Service de compilation injoignable » | Pas d'Internet, ou certificats PHP absents sous Windows (voir prérequis). |
| « Limite quotidienne de la démo atteinte » | Quota de démonstration : mettre `CAP_GUEST_MODE=false` ou augmenter `CAP_GUEST_AI_DAILY`. |

## Documentation

- `docs/Cours-architecture-Cap-Mentor.pdf` : architecture expliquée (version technique et version simplifiée).
- `docs/DEPLOIEMENT_RENDER.md` : mise en ligne sur Render.
- `docs/DECISIONS.md`, `docs/PROGRESS.md` : décisions de conception et validations.
