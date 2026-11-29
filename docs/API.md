# Routes web
GET / présente l’accueil. /register et /login utilisent Fortify. GET /dashboard fournit teacher et profile au seul utilisateur authentifié et vérifié. PUT /mon-parcours accepte experience (debut ou pratique), years (entier de 0 à 80 exigé pour pratique), objective (vide, confiance, comprehension ou feedback). Laravel redirige après sauvegarde et transmet les erreurs de validation via la session. Le propriétaire provient de la session.

PATCH /mon-parcours/brouillon reçoit le formulaire partiel et sa revision (0 à la création). Le serveur renvoie la nouvelle révision après écriture, 422 pour une réponse invalide ou 409 pour une révision périmée. La session vérifiée et le jeton CSRF sont requis.
