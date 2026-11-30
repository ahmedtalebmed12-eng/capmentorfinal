# Simulateur oral Cap Mentor

Le professeur écrit dans Laravel. Un personnage fictif répond oralement en français. Nadia est une mère attentive mais sceptique, et Yassine est un élève découragé. Leurs fiches versionnables définissent la situation, la personnalité, le comportement et la première réplique. Les tours suivants sont générés à partir du scénario, de l’historique et de l’émotion précédente. Le bilan devient disponible après deux réponses écrites et le dialogue s’arrête après six réponses.

## Exécution de la recette locale

La migration Laravel crée les simulations et conserve l’identité dans Laravel. Configurer `CAP_MENTOR_SIMULATION_ENABLED=true`, `CAP_MENTOR_ENGINE_PORT=8765` et `CAP_MENTOR_ENGINE_TOKEN` dans l’environnement Laravel. Le jeton doit être aléatoire, comporter au moins 32 caractères et être partagé avec le seul service Python local. Exécuter `php artisan migrate`, compiler les assets avec `npm ci && npm run build` et ouvrir **Simulation orale** avec un compte vérifié.

Dans un environnement dédié à Python 3.12, cloner [Open-LLM-VTuber](https://github.com/Open-LLM-VTuber/Open-LLM-VTuber) au commit `992309c0aa19845960228f880013d4685fde93b5`. Installer les dépendances de l’adaptateur et les voix après avoir vérifié leurs conditions d’utilisation.

```sh
cd services/cap-mentor-engine
uv venv --python 3.12
uv pip install -r requirements.txt
mkdir -p "$CAP_MENTOR_VOICES"
.venv/bin/python -m piper.download_voices --download-dir "$CAP_MENTOR_VOICES" \
  fr_FR-siwis-medium fr_FR-upmc-medium
PYTHONPATH="$CAP_MENTOR_VTUBER_CHECKOUT" .venv/bin/python -m uvicorn engine:app \
  --host 127.0.0.1 --port 8765 --no-access-log
```

Définir `CAP_MENTOR_VOICES`, `CAP_MENTOR_VTUBER_CHECKOUT` et `CAP_MENTOR_ENGINE_TOKEN` avant ce démarrage. Lancer Ollama avec `OLLAMA_NO_CLOUD=1` lorsque la version installée expose ce réglage. L’adaptateur s’attend à un Ollama sur `127.0.0.1:11434` avec `qwen2.5:1.5b` installé localement. Pour le moteur alternatif llama.cpp, démarrer `llama-server` sur `127.0.0.1:8081` avec le GGUF local, puis définir `CAP_MENTOR_LLM_BACKEND=llama.cpp`. `CAP_MENTOR_LLM_PORT` et `CAP_MENTOR_MODEL` permettent d'ajuster le port et le nom du modèle local. Servir les poids et les deux fichiers de configuration Piper depuis des chemins locaux. Le démarrage de l’adaptateur n’exécute aucun téléchargement. Utiliser un ordonnanceur Laravel actif pour exécuter la purge horaire.

## Chemin des données

Laravel contrôle la session, la vérification du compte, le CSRF, le propriétaire, la limite de requêtes et la révision. Une modification périmée est refusée. L’historique et le bilan sont chiffrés au repos avec la clé Laravel et expirent après sept jours par défaut. Le professeur peut supprimer sa simulation courante. Aucun identifiant du compte ne figure dans les requêtes au modèle. Le service utilise HTTP sur loopback et exclut les proxys et redirections. Les sorties JSON sont validées avant d’être utilisées. Les conseils par critère et l’exercice par situation sont éditoriaux. Le moteur propose des citations, affichées uniquement si elles se retrouvent textuellement dans une réponse du professeur.

Piper synthétise la voix locale en mémoire. Le navigateur peut lire ou relire un WAV privé depuis Laravel. Il règle l’ouverture de la bouche selon l’amplitude du signal en cours de lecture. L’émotion rendue modifie les sourcils et la forme de la bouche. L’interface ne déclare aucun flux de capture. Le moteur conserve le contexte borné de la simulation et utilise une validation Pydantic pour les réponses et le bilan. Les trois critères du bilan sont écoute et reformulation, clarté et précision, et prochaine étape concrète.

## Conditions de validation avant un pilote réel

La version est désactivée par défaut. Les essais utilisent des situations et comptes fictifs. La loi marocaine 09-08 reste à valider pour le traitement effectif par Cap Mission. Le responsable du traitement doit confirmer le fondement, l’information et les droits des enseignants, la durée de conservation et le sort des sauvegardes, la procédure CNDP applicable, la gestion des accès et clés, et l’absence de transfert dans l’hébergement prévu. La politique réseau de l’instance d’inférence doit bloquer les sorties après installation des artefacts. Les journaux de l’instance native amont contiennent le texte des dialogues et sont réservés à la recette fictive. La recette ne vaut ni validation pédagogique du bilan ni conformité juridique. [CNDP](https://www.cndp.ma/)

## Licences des composants utilisés

- Open-LLM-VTuber, code sous MIT. L’adaptateur importe le seul moteur Piper du projet épinglé. Le moteur Python n’embarque pas les ressources Live2D de la démonstration. [Licence](https://github.com/Open-LLM-VTuber/Open-LLM-VTuber/blob/992309c0aa19845960228f880013d4685fde93b5/LICENSE)
- Piper 1.8.0 sous GPL-3.0-or-later pour le code. Qualifier les obligations de distribution avant conditionnement et conserver les notices. [Licence Piper](https://github.com/OHF-Voice/piper1-gpl/blob/main/COPYING)
- Les fiches des voix françaises indiquent CC BY 4.0 pour le corpus SIWIS et CC BY-SA 4.0 pour le corpus UPMC. Vérifier les attributions, les conditions relatives aux poids dérivés, les modèles de départ et l’utilisation professionnelle prévue. Les poids restent hors du dépôt. [SIWIS](https://huggingface.co/rhasspy/piper-voices/blob/main/fr/fr_FR/siwis/medium/MODEL_CARD) · [UPMC](https://huggingface.co/rhasspy/piper-voices/blob/main/fr/fr_FR/upmc/medium/MODEL_CARD)
- Qwen2.5-1.5B-Instruct-GGUF sous Apache-2.0. Ollama et llama.cpp sont sous MIT. FastAPI, Uvicorn, HTTPX, Pydantic, Loguru et ONNX Runtime portent respectivement MIT, BSD-3-Clause, BSD-3-Clause, MIT, MIT et MIT. NumPy est sous BSD-3-Clause. [Qwen2.5](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF) · [Ollama](https://github.com/ollama/ollama/blob/main/LICENSE) · [llama.cpp](https://github.com/ggml-org/llama.cpp/blob/master/LICENSE)

[Résultats mesurés](BENCHMARK_CAP_MENTOR.md) · [Audit de l’amont et des composants](AUDIT_OPEN_LLM_VTUBER.md)
