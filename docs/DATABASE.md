# Données
users, sessions, password_reset_tokens et passkeys servent les parcours de compte. teacher_profiles utilise user_id comme clé primaire et étrangère avec suppression en cascade. Le contrat initial version 1 contient experience, years et objective. years est remis à null dès que le professeur indique préparer son premier cours.

diagnostic_answers associe le compte vérifié, la version, la situation, la réponse et sa date. La clé primaire composée garantit une seule réponse initiale par situation et version. La suppression du compte efface les réponses associées.
