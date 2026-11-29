# Configuration
Copier .env.example vers .env. APP_KEY doit être unique par installation. APP_URL doit correspondre à l’origine utilisée pour les liens signés. MAIL_MAILER=log écrit les notifications localement. Configurer SMTP pour une distribution réelle. Pour Compose, définir CAP_DB_PASSWORD dans .env. Utiliser des secrets dédiés en préproduction et production.
