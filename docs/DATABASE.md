# Données
users, sessions, password_reset_tokens et passkeys servent les parcours de compte. teacher_profiles utilise user_id comme clé primaire et étrangère avec suppression en cascade. Le contrat initial version 1 contient experience, years et objective. years est remis à null dès que le professeur indique préparer son premier cours.

diagnostic_answers associe le compte vérifié, la version, la situation, la réponse et sa date. La clé primaire composée garantit une seule réponse initiale par situation et version. La suppression du compte efface les réponses associées.

La migration de formation crée lessons et lesson_progress (clé composée du compte et de la leçon) et ajoute users.role avec enseignant comme valeur initiale. latex_projects référence le propriétaire et la dernière révision. latex_versions conserve les textes avec une clé composée du projet et de la révision. Les versions sont supprimées en cascade avec leur projet.
