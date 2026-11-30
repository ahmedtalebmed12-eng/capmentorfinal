# État au 29 novembre 2026
Lot initial exécutable. Le compte, la vérification locale, le profil conditionnel et le conseil lié à l’objectif sont branchés au backend. Les dépendances PHP et JavaScript sont verrouillées. Consulter TESTING.md pour les validations réalisées.

La sauvegarde automatique du profil conditionnel est opérationnelle, y compris pour des réponses partielles. Le brouillon est repris après rechargement. La reprise après erreur réseau et les conflits entre onglets sont testés.

Le diagnostic v1 est accessible depuis le tableau de bord. Trois mises en situation couvrent confiance, compréhension et feedback. Le nombre de réponses et le bilan sont propres au compte. Le contenu attend sa validation pédagogique.

## Prochain incrément
Compléter les rôles et politiques (enseignant, responsables pédagogique et opérationnel, administrateur) et imposer la MFA aux comptes sensibles. Étendre le questionnaire aux quatre étapes des maquettes et construire son administration versionnée. Traduire les réglages de compte encore issus du starter. Ajouter ensuite catalogue, publication privée, sous-titres et reprise de lecture. Aucun média réel n’est livré dans le lot.

Les phases coach, simulateur, bibliothèque, RAG, atelier LaTeX, matching et analytics restent à développer. Redis, Horizon, le stockage objet et l’exploitation de production restent à intégrer. Valider les droits du guide UMONS, les conseils initiaux, les règles de rétention et les traitements externes. Aucune mesure de disponibilité, de rétention ni de performance en production n’a été réalisée.

## Formation et atelier livrés sur la branche
Le catalogue, les brouillons, la publication, le retrait, l’ajout ultérieur d’une capsule et la lecture privée avec reprise sont implémentés. Le contrôle de rôle et de MFA protège les actions pédagogiques. Il reste à étendre l’administration aux autres domaines et à intégrer les vidéos de formation réelles, les sous-titres, le référentiel MGP et les prérequis.

L’atelier comporte six modèles compilables, la création de projets privés, l’éditeur Monaco, l’enregistrement versionné et l’export de sources. Restent notamment le multifichier, la sauvegarde automatique des projets, le compilateur isolé avec aperçu PDF, le corpus autorisé, le RAG et les fonctions conversationnelles. Les objectifs de production restent à qualifier.

## Scénario de référence du moteur local

Le premier contact Nadia–Sami est intégré avec des locuteurs persistés par réplique et deux voix. Les scripts d’installation, de démarrage et de recette se trouvent dans `services/cap-mentor-engine/`. La version 1,5B satisfait les trois trajectoires mesurées, la version 0,5B échoue sur deux. Voir [l’audit de reprise](00_AUDIT_EXISTANT.md) et [les résultats](15_RESULTATS_TESTS.md).

Restent à qualifier la généralisation à des formulations libres, la qualité pédagogique et la charge. L’animation existante suit l’amplitude audio. L’alignement par visèmes et l’avatar professionnel restent à intégrer. Un pilote utilisant des données réelles requiert la validation des licences des voix, du traitement des données et des règles d’exploitation.
