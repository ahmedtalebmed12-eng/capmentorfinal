# Cap Mission
Espace enseignant Laravel, Inertia et React. Le lot initial couvre l’inscription, la vérification du compte, le profil pédagogique et une recommandation personnalisée.

## Aperçu de l’application

![Accueil de Cap Mission](docs/apercu/accueil-cap-mentor.png)

[Voir le parcours enseignant sur mobile](docs/apercu/parcours-cap-mentor.png)

Pour explorer la branche dans GitHub Codespaces, choisir **Code → Codespaces → Create codespace on feat/parcours-enseignant**. Après installation, ouvrir le port privé 8000 dans l’onglet Ports. Cette option nécessite un accès Codespaces sur le compte GitHub.

Depuis le tableau de bord, choisir **Commencer mon diagnostic**. Chaque réponse validée permet de reprendre plus tard et donne accès à un conseil associé au choix. Après la troisième situation, **Consulter mon bilan** ouvre les trois retours.

[Voir le diagnostic sur mobile](docs/apercu/diagnostic-cap-mentor.png)

## Installation locale
PHP 8.5 avec PDO SQLite, mbstring, DOM, XML, curl et zip, Composer 2 et Node 24 sont requis. Depuis la racine extraite :

```sh
cp .env.example .env
composer install
php artisan key:generate
touch database/database.sqlite
php artisan migrate
npm ci
npm run build
php artisan serve
```

Ouvrir http://localhost:8000, créer un compte et ouvrir le lien signé écrit dans storage/logs/laravel.log. Dans « Mon parcours », renseigner l’expérience, choisir un objectif et attendre la confirmation de sauvegarde automatique. La prochaine activité apparaît après sauvegarde. Une nouvelle connexion restitue les choix du compte.

## Vérification
```sh
npm run types:check
php artisan test
```
Le plan, la couverture et les limites du lot figurent dans docs/.
