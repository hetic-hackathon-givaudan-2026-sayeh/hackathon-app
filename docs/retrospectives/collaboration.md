# Rétrospective — Collaboration avec la Data/IA et le Product

> Relis et ajuste à ta voix, remplace les `#__` par les vrais numéros de PR/commit, puis supprime cette ligne.

- **Équipe** : TrendPulse (GR20) — HETIC × Givaudan
- **Auteur** : Ahmed Sayeh (tech-lead)
- **Période** : semaine 1 (24 nov. 2026) → tag `m3` (6 déc. 2026)

## Le contexte

Équipe de 5 : tech-lead (moi), Product (Lucie Barthes, Gianni Vecchio), Data/IA
(Mouhamed Sow, Franck Mboutou, dont un arrivé en semaine 2). On partait du
prototype local de la semaine 1 avec un objectif clair pour `m3` : un **lien
public** qui marche sans nous, à 0 €. Règles posées en semaine 1 : tickets,
branches, pull requests, CI, ADR, `AGENTS.md`.

## La chronologie

- **Sem. 1** — Setup fullstack commun (dev container), GitFlow, premiers ADR
  (stack, fournisseur d'IA, contrat d'API). Tags `setup`, `m0`.
- **~1 déc.** — Mise en ligne : Neon (base) + 3 services Render (front statique,
  API Node, data-api FastAPI). Tags `m1`, `m2`.
- **Sem. 2** — Mode réel par défaut avec confiance affichée, comptes légers
  (nom + e-mail), fiche tendance alignée sur la maquette, tableau de bord.
- **Jeudi 3 déc.** — Démo au prof (`release/demo-3-decembre`) : **validée**.
- **4 déc.** — J'ai découvert via Neon une nouvelle base `trendpulse_v2` créée par
  la Data/IA (41 tendances contre 9 en prod) + des vues `agent_v_*`.
- **4-5 déc.** — Page « propositions » en kanban, puis renommage complet
  « rendez-vous » → « propositions » dans toute l'UI (PR #41 → #43).
- **6 déc.** — Finalisation des livrables écrits et tag `m3`.

## Avec la Data/IA

**Ce qui a marché** : le scoring tournait (statistique, pas un LLM) et était servi
depuis un cache en base, recalculé par le batch. La Data/IA a poussé une v2
nettement plus riche (`trendpulse_v2` : 41 tendances, ~40k points, vues agent).

**Les difficultés** : le front ne consommait qu'une poignée de tendances en dur,
alors que la base en contenait bien plus → on n'en affichait que ~9. Surtout,
l'évolution côté Data (nouvelle base `trendpulse_v2`, API plus large) n'a pas été
remontée par un ticket ou une PR : l'interface data↔front n'était pas communiquée,
et je l'ai découverte tard via Neon. Ce n'est pas un reproche à l'équipe Data —
poser une règle claire pour que ces changements soient partagés, c'était mon rôle
de tech-lead, et c'est ce que je corrige (voir « La prochaine fois »).

**Ce que j'ai fait** : je suis allé inspecter le projet Neon, j'ai comparé
`trendpulse_data` (9 tendances, servie en prod) et `trendpulse_v2` (41, plus
fraîche), et j'ai identifié le vrai verrou : ce n'est pas la base qui manque de
données, c'est le front qui demande des slugs codés en dur. J'ai cadré la bascule
(repointer la data-api sur v2 + faire récupérer au front la liste complète).

**Le résultat** : `trendpulse_v2` est désormais identifiée comme la source à
brancher pour passer de 9 à 41 tendances ; la bascule est cadrée et à faire avec
le binôme.

## Avec le Product

Pas de désaccord frontal avec le Product, mais une vraie difficulté de rythme. Le
design sortait 2 à 3 maquettes par jour, et je devais adapter le front à chaque
fois — beaucoup de reprise pour suivre des écrans qui bougeaient en continu. En
parallèle, je suis allé passer du temps avec la Data sur leur partie : je ne
pouvais pas être à fond sur le front ET sur la data en même temps, et ça s'est
senti sur les deux.

Ce que je corrige : fixer un gel du design à une date (après, les nouvelles idées
partent en V2, pas dans le sprint), et ne pas m'éparpiller sur deux fronts à la
fois — soit je tiens le front, soit j'épaule la Data, avec un relais clair.

À améliorer aussi : mes choix de simplification (IA hors prod, comptes sans mot de
passe, renommage) avaient un impact produit et je les ai tranchés vite et plutôt
seul — la prochaine fois je les remonte au Product pour que ce soit partagé.

## Mes décisions de tech-lead

Les décisions structurantes, et mon verdict franc sur chacune :

- **Tout héberger sur Render + base Neon.** À 3 jours de la démo, j'ai pris des
  outils déjà connus plutôt qu'un hébergeur meilleur mais nouveau. ✅ En ligne en
  quelques heures, zéro galère de prise en main. Revers assumé : le cold-start du
  gratuit, devenu mon plus gros blocage — à anticiper avec un keep-alive dès le début.
- **Architecture B : front statique + deux API séparées** (Node pour les comptes,
  FastAPI pour la data). ✅ Ça a tenu, mais 3 services à surveiller, et ce découpage a
  laissé passer l'écart « front qui tire 9 tendances en dur / base qui en a 41 ».
- **Servir l'IA via un cache pré-calculé** plutôt qu'en direct. ✅ Le bon move
  technique (0 €, reproductible, données qui ne sortent pas).
- **Comptes légers (nom + e-mail, sans mot de passe).** ✅ Bon arbitrage pour une
  démo : retrouver ses données sans construire une vraie auth. Limite assumée et
  affichée, à remplacer en V2.
- **Aligner l'UI sur la maquette + unifier le vocabulaire** (fiche tendance, tableau
  de bord, page propositions en kanban, « rendez-vous » → « propositions » partout).
  ✅ Produit cohérent et lisible. ⚠️ Le renommage découpé en plusieurs PR a généré des
  conflits à répétition — à faire en un seul lot la prochaine fois.
- **Garder GitFlow + protection de branches + CI.** ✅ La base a tenu tout du long ;
  seule la relecture sérieuse des PR a sauté sous la pression (voir questions).

**Ce que je referais autrement — sortir l'IA générative de la prod.** C'était
défendable (0 €, pas de GPU, données internes qui ne sortent pas), mais le résultat
en ligne, c'est que l'« IA » du produit devient invisible : on ne montre que des
scores statistiques, pas de texte généré. Avec le recul, j'aurais pré-calculé
quelques narrations du modèle dans le cache, pour qu'au moins une tranche de
génération soit visible sur le lien public sans rien coûter.

## Les questions du sujet

- **Le plus gros blocage, sa durée, pourquoi pas plus court ?**
  Le **cold-start de la data-api** (Render gratuit) : après 15 min d'inactivité,
  le conteneur se rendort et met 30-60 s à revenir, et le front bloque tout
  l'écran sur cet appel. Ça a traîné **toute la semaine** parce que je l'ai
  contourné « à la main » (réveiller le service avant de tester/démo) au lieu de
  traiter la cause tôt. La vraie réponse — un pinger de keep-alive + le cache —
  n'a été priorisée que tard.
- **Quand as-tu dû dire non au Product ?** Pas de vrai non cette fois : on était
  alignés sur le MVP. Mes arbitrages ont porté sur la technique (hébergement,
  cache, comptes légers), pas sur des coupes imposées au Product.
- **Qu'as-tu fait pour la Data/IA sans l'avoir prévu ?** Enquêter sur Neon et
  comprendre l'écart `trendpulse_data` vs `trendpulse_v2`, puis cadrer la bascule.
  J'ai appris à lire leur schéma ; eux ont vu que le front ne tirait pas parti de
  toute leur data.
- **Quel signal as-tu vu trop tard ?** La v2 de la base, construite en parallèle,
  repérée seulement le 4 déc. via Neon et pas via un ticket/PR.
- **Quelle règle de la sem. 1 a sauté ?** La **relecture sérieuse des PR**. Sous
  la deadline, des PR sont passées vite, sans vraie review — c'est comme ça que la
  page propositions est partie avec un CSS cassé (classe manquante), rattrapé au
  déploiement. Non, ce n'était pas le bon choix : la relecture m'aurait coûté 2
  minutes et évité un aller-retour.

## La prochaine fois (3 actions)

1. **Keep-alive + cache dès le jour 1** (pinger sur la data-api) pour qu'un lien
   gratuit reste toujours réactif, au lieu de réveiller à la main.
2. **Une relecture, même courte, sur chaque PR** — surtout l'UI : un coup d'œil
   au rendu aurait attrapé le CSS cassé.
3. **Tout changement de schéma/base passe par un ticket + PR**, Data comprise,
   pour ne plus découvrir une v2 en parallèle.
