# Recette du lot initial
50 tests Laravel réussis, 240 assertions, SQLite en mémoire et PHP 8.5. Les quatre tests TeacherProfileTest couvrent la reprise, le nettoyage des années lors du changement de situation, la validation, la propriété des réponses et le refus du compte non vérifié. La suite Fortify couvre notamment la signature, la limitation de connexion et la récupération du compte.

La compilation des assets et tsc --noEmit ont réussi. Le test Chromium à une largeur de 390 px a créé un compte fictif, suivi son lien signé local, saisi une expérience, enregistré un objectif puis rechargé la page pour contrôler la reprise et la largeur de l’écran. Pour le reproduire, démarrer le serveur sur une base locale de recette et utiliser MAIL_MAILER=log. Installer Python Playwright et Chromium (/usr/bin/chromium), puis exécuter python tests/browser/parcours.py. CAP_TEST_URL permet de choisir le port. Le test crée un compte dans la base locale.

## Couverture
| Critère | Vérification ou procédure restante |
|---|---|
| REC-01 | Tests Fortify et parcours navigateur local. Livraison SMTP à valider. |
| REC-02 | Sauvegarde automatique, reprise d’une saisie partielle, erreur réseau et conflit entre onglets vérifiés sous Chromium. Questionnaire administrable à construire. |
| REC-03 | Profil et objectif persistés contrôlés par TeacherProfileTest. Indicateurs de formation à venir. |
| REC-04 à 06 | Créer un geste, publier une capsule privée, interrompre puis reprendre une leçon. À réaliser. |
| REC-07 à 12 | Tester fournisseur autorisé, scénario disponible, transitions, bilan, fidélité des citations et révision humaine. À réaliser. |
| REC-13 | Le parcours actuel utilise exclusivement les formulaires. À contrôler également dans les futurs écrans IA. |
| REC-14 à 19 | Importer un document autorisé, vérifier ses équations, index, recherche et insertion avec citations. À réaliser. |
| REC-20 à 24 | Éditer, compiler, consulter le PDF et vérifier l’isolation et les erreurs. À réaliser. |
| REC-25 | Isolation du profil vérifiée. Étendre les contrôles aux futures ressources privées. |
| REC-26 à 28 | Qualifier matching, rétention et indisponibilité des fournisseurs sur jeux validés. À réaliser. |
| REC-29 | Parcours principal vérifié sur Chromium mobile. Recette visuelle complète et audit WCAG à réaliser. |
| REC-30 | Migrations, assets et exécution locale vérifiés. Qualifier Compose et la restauration sur une machine vierge. |

DiagnosticTest vérifie la version, les choix autorisés, le contrôle d’accès, l’isolation entre comptes, les doubles envois et la correspondance entre choix et conseil. Dans Chromium à 390 px, le parcours a été interrompu par un rechargement après la première réponse, puis achevé jusqu’au bilan et au retour au tableau de bord.

Recette formation et atelier : 53 tests Laravel réussis, 296 assertions. La capsule WebM de test vérifie le téléversement sur disque privé. Les tests couvrent la publication et son retrait, les autorisations, la reprise propre à chaque compte et les conflits de version des fiches. TypeScript et le build passent. Sous Chromium à 390 px, création d’une fiche de révision, édition dans Monaco, enregistrement, rechargement et export du texte ont réussi. Les six modèles livrés ont été compilés par latexmk avec shell escape désactivé. Le compilateur de sources utilisateur en production et la qualification des vidéos réelles restent ouverts.
