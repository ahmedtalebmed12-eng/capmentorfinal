#!/bin/sh
# Démarrage Render : base SQLite éphémère (démo), moteur IA local, serveur PHP sur $PORT.
set -eu
cd /app

# Render génère une valeur base64 de 256 bits ; Laravel attend le préfixe base64:.
# Sans valeur (Docker local), une clé aléatoire est créée pour cette exécution.
case "${APP_KEY:-}" in
    base64:*) ;;
    "") export APP_KEY="base64:$(php -r 'echo base64_encode(random_bytes(32));')" ;;
    *) export APP_KEY="base64:$APP_KEY" ;;
esac
# Jeton partagé Laravel <-> moteur : généré s'il est absent (32 caractères minimum).
TOKEN="${CAP_MENTOR_ENGINE_TOKEN:-}"
if [ "${#TOKEN}" -lt 32 ]; then
    TOKEN="$(php -r 'echo bin2hex(random_bytes(24));')"
fi
export CAP_MENTOR_ENGINE_TOKEN="$TOKEN"

# Render fournit RENDER_EXTERNAL_URL (https://...onrender.com).
export APP_URL="${APP_URL:-${RENDER_EXTERNAL_URL:-http://localhost}}"

mkdir -p storage/app/private storage/framework/cache storage/framework/sessions storage/framework/views storage/logs
touch database/database.sqlite
php artisan migrate --force --no-interaction
# Formation et référentiel EEF : restaurés depuis deploy/content si la base est vide.
php artisan cap:content restore
php artisan config:cache
php artisan view:cache

# Moteur IA sur la boucle locale uniquement ; il lit les variables de l'environnement Render.
(cd services/cap-mentor-engine && /opt/engine/bin/python -m uvicorn engine:app \
    --host 127.0.0.1 --port "${CAP_MENTOR_ENGINE_PORT:-8765}" --no-access-log) &

exec php artisan serve --host=0.0.0.0 --port="${PORT:-10000}" --no-reload
