# Rétrospective — L'IA dans le produit et dans ma façon de travailler

> Relis et ajuste à ta voix, ajoute 1-2 exemples précis (prompt, PR) si tu veux, puis supprime cette ligne.

- **Équipe** : TrendPulse (GR20)
- **Auteur** : Ahmed Sayeh (tech-lead)

## Ce que j'ai appris sur l'IA du produit

L'« IA » de TrendPulse, c'est **deux choses distinctes**, et c'est la leçon
principale :

1. **Le scoring** (durabilité, confiance, prévision d'arrivée) est **statistique**,
   pas un LLM : ETS, CUSUM, bootstrap, Theil-Sen, calculés par le pipeline
   Data/IA. C'est ça qui distingue une vraie tendance d'un buzz — pas une IA
   générative.
2. **La génération de texte** (explication, argumentaire) repose sur un **petit
   modèle local** via Ollama (ADR 0002), et n'est **pas** active en ligne.

- **Données** : sources externes + (en cible) données internes Givaudan, d'où le
  choix d'une IA locale — aucune donnée ne sort (ADR 0002).
- **Cache** : en prod on ne calcule rien en direct, on sert des résultats
  **pré-calculés** en base (ADR 0007). C'est ce qui rend le lien autonome et
  reproductible.

J'ai compris que, pour ce produit, le cœur de valeur est statistique et le LLM
n'est qu'un confort — ce qui a directement orienté mes choix d'archi.

## Ce que j'ai construit pour la Data/IA (ou avec elle)

- **Déployé la data-api (FastAPI)** sur Render et branché le front dessus en mode
  réel, avec la confiance affichée sur chaque tendance.
- **Mis en place la stratégie de cache** : servir les résultats pré-calculés
  depuis Neon plutôt que d'appeler le modèle en ligne.
- **Cadré le contrat d'API** (clé `X-API-Key`, routes `/data-api/*`).
- **Investigué `trendpulse_v2`** et cadré la bascule pour passer de 9 à 41
  tendances servies.

## Mes nouvelles compétences en IA

Il y a deux semaines, je n'aurais pas su : déployer un service de modèle
containerisé sur un hébergeur gratuit, concevoir un **cache de réponses**
pré-calculées pour rendre une IA utilisable à 0 €, et surtout **raisonner sur
quand l'IA n'apporte rien** (ici, le LLM en direct n'avait pas sa place). J'ai
aussi gagné en debug d'infra (cold-start, variables d'env, 3 services qui se
parlent).

## L'IA dans de futurs projets

Mon avis, tiré de ce projet : l'IA générative apporte de la valeur quand sa sortie
est **visible et centrale** et que la latence/le coût sont maîtrisés. Quand ce
n'est pas le cas, elle ne vaut pas son coût (quota, dépendance fournisseur,
données sensibles). Ici j'ai sorti le LLM de la prod — défendable, mais ça a rendu
l'« IA » invisible en ligne. La vraie leçon : si l'IA fait partie du pitch, il
faut en montrer au moins une tranche (par ex. des narrations pré-calculées dans le
cache), sinon autant assumer que le cœur est statistique — ce qui, pour nous,
était le bon choix de fond.

## L'IA pour coder

J'ai beaucoup utilisé un assistant IA cette semaine : renommage complet du
vocabulaire métier sur plusieurs fichiers, page propositions en kanban, debug de
déploiement, rédaction d'ADR, écriture de fichiers via le pont vers ma machine.
Règle de la sem. 1 : `AGENTS.md` dans le repo.

**Ce qui a marché** : les tâches mécaniques et répétitives — le renommage
multi-fichiers (rendez-vous → propositions partout) et le gros du kanban — faites
vite et proprement.

**Ce qui a échoué, honnêtement** :

- Une vérification « rendu pixel-perfect » **fausse** : l'assistant comparait le
  mauvais onglet (la maquette au lieu du site en ligne) et a affirmé que c'était
  identique. Rattrapé en vérifiant sur le **vrai** lien. Leçon : toujours vérifier
  une affirmation de l'IA sur la source réelle.
- Du **CSS cassé livré** (classe `page-tableau` manquante) qui a passé la PR et
  n'a été vu qu'au déploiement — ça rejoint mon point sur la relecture.

## Les risques à surveiller, en tech-lead

À partir de ce que j'ai observé sur ce projet :

- **Code que personne n'explique** : du code généré qu'il faut quand même
  comprendre et pouvoir défendre devant un jury. Je garde la règle : on ne merge
  pas ce qu'on ne sait pas expliquer.
- **Affirmations non vérifiées de l'IA** : une sortie présentée comme juste mais
  fausse (l'onglet comparé) → vérification systématique sur la source réelle.
- **Dépendance fournisseur** : Render gratuit qui s'endort, quotas, conditions —
  le lien doit marcher sans ça (cache + keep-alive).
- **Charge de relecture** : l'IA produit vite, donc les PR sont plus grosses et
  passent plus facilement sans vraie review — c'est exactement ce qui a laissé
  filer le CSS cassé. Réponse : une relecture courte mais réelle sur chaque PR.
