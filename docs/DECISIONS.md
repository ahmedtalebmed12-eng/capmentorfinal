# Décisions
- Laravel conserve l’identité et le profil. Fortify gère le cycle du compte, la double authentification et les liens signés. Réutilisation du starter React officiel sous licence MIT.
- Le nom public est Cap Mission. Cap Mentor est la référence visuelle des maquettes. L’accueil reprend le panneau anthracite, l’accent orange profond et le conseil relationnel. Les chiffres de démonstration sont exclus du tableau de bord.
- L’activité proposée découle exclusivement de l’objectif déclaré. Elle constitue un conseil éditorial initial à valider pédagogiquement. Aucun niveau de maîtrise n’est inféré des années de pratique.
- Le document fourni est WP 07/2018, Bocquillon, Derobertmasure et Demeuse, 3e édition du 18 octobre 2018, MGP 2.2. La référence WP08/2019 mentionnée dans le mandat est distincte. Arbitrer l’édition avec le responsable pédagogique avant publication. Les droits de reproduction restent à vérifier.
- SQLite permet une installation locale autonome et des tests rapides. PostgreSQL est la cible pour la suite documentaire. Les capsules restent en attente de livraison.

- Chaque sauvegarde automatique porte la révision du profil affiché. Le serveur vérifie cette révision dans la requête SQL et retourne HTTP 409 en cas de conflit. Le professeur conserve la saisie à l’écran et peut recharger la version persistée.
