# Notation des cibles d'acquisition

Cas pratique Groupe Poncelet. Une API NestJS + PostgreSQL note des entreprises candidates (les « cibles »)
selon des critères pondérés, et une page Next.js affiche le résultat. Toutes les données sont fictives.

## Lancer le projet

Une seule commande, avec Docker :

```bash
docker compose up --build
```

| Service | Adresse |
|---|---|
| Application (Next.js) | http://localhost:3000 |
| API (NestJS) | http://localhost:3001 |
| Documentation Swagger | http://localhost:3001/docs |
| PostgreSQL | localhost:5432 (utilisateur, mot de passe et base : `poncelet`) |

Au premier démarrage, l'API applique les migrations, remplit la table des paramètres avec les poids du brief,
importe `api/data/cibles.csv` (si la table est vide) et stocke un premier calcul par cible.

Deux utilisateurs fictifs, à envoyer dans l'en-tête `Authorization: Bearer <jeton>` :

| Utilisateur | Jeton | Voit |
|---|---|---|
| Horus | `token-horus` | les cibles de l'entité Horus |
| Strong | `token-strong` | les cibles de l'entité Strong |

Dans la page, le bouton Horus / Strong en haut à droite choisit l'utilisateur. Dans Swagger, bouton « Authorize »
puis coller le jeton.

Exemple :

```bash
curl -H "Authorization: Bearer token-horus" http://localhost:3001/cibles
```

Pour simuler une panne du registre : `POST /cibles/444444444/enrichir?panne=true` (avec le jeton Horus). Ou
`REGISTRE_TAUX_PANNE=0.5` dans l'environnement de l'API pour une panne au hasard une fois sur deux.

## Lancer les tests

Pas besoin de Docker : les tests de l'API tournent sur PGlite, un PostgreSQL en mémoire.

```bash
cd api && npm ci && npm test && npm run test:e2e
cd web && npm ci && npm test
```

Vérifications de qualité : `npm run lint` et `npm run build` dans `api/` et dans `web/`.

Ce que les tests couvrent :
- la notation : tout correspond, rien ne correspond, critères inconnus avec poids renormalisés, tout inconnu
  (score `null`, complétude 0), critères indisponibles, texte affiché, fourchette (Delta Info : 70 à 100),
  étiquette de fiabilité, tri ;
- le rejeu : on change un poids, on rejoue un ancien calcul, le résultat est identique ;
- les permissions : 401 sans jeton, 403 sur une cible d'une autre entité (lecture, recalcul, enrichissement, rejeu) ;
- le registre : panne, injoignable, trop lent → l'enrichissement répond 200 et les critères sont `indisponible` ;
- les routes et Swagger.

## Règles de notation

| Critère | Poids | Correspond si |
|---|---|---|
| Chiffre d'affaires | 30 | entre 500 000 et 2 000 000 |
| Effectif | 20 | entre 5 et 30 |
| Code NAF | 25 | commence par 62 ou 63 |
| Région | 15 | Grand Est |
| Résultat net | 10 | strictement positif |

Un critère vide est `inconnu` (ou `indisponible` si le registre était en panne au dernier essai). Il est retiré du calcul.

- score = poids des critères qui correspondent ÷ poids des critères connus × 100
- complétude = poids des critères connus ÷ poids de tous les critères × 100
- affichage : `84 % calculé sur 71 % des critères`

Les poids, les seuils et les deux seuils de fiabilité sont dans la table `parametres` et se modifient par
`PATCH /parametres/:critere`.

## Choix techniques

- **Monorepo simple** : `api/` (NestJS) et `web/` (Next.js), chacun avec son `package.json`.
- **Drizzle ORM** : le schéma est du TypeScript (`api/src/db/schema.ts`), les migrations sont du SQL généré, et les
  requêtes restent proches du SQL (par exemple un `DISTINCT ON` pour le dernier calcul de chaque cible).
  Les données de calcul sont en JSONB.
- **Fonction de notation pure** (`api/src/scoring/scoring.ts`) : elle reçoit les valeurs et les paramètres, et
  renvoie le résultat. Pas de base, pas de HTTP : c'est ce qui la rend facile à tester et à rejouer.
  Les poids et seuils ne sont jamais écrits dans la fonction.
- **Rejeu** : chaque calcul stocke ses entrées, une copie des paramètres utilisés et son résultat. Rejouer, c'est
  relancer la même fonction pure sur ces données stockées. Changer un poids ensuite ne modifie aucun ancien calcul ;
  « Recalculer » (ou un enrichissement) en stocke un nouveau. La liste montre toujours le dernier calcul de chaque cible.
- **Fourchette et fiabilité, en plus du score officiel** : le score officiel ne change pas. À côté, la page montre
  une fourchette (du pire cas, où tous les critères manquants ne correspondent pas, au meilleur cas, où tous
  correspondent) et une étiquette de fiabilité (élevée à partir de 80 % de complétude, moyenne de 50 à 79, faible
  en dessous). Pourquoi : un score de 100 % calculé sur 40 % des critères ne doit pas avoir l'air aussi solide
  qu'un score de 100 % sur tous les critères. Exemple : Delta Info a 100 % sur 70 % des critères, fourchette de 70 à 100.
- **Permissions** : un guard lit le jeton et met l'entité sur la requête ; ensuite `CiblesService.trouverPourEntite`
  refuse (403) toute cible d'une autre entité, avant tout calcul. Le contrôle est côté serveur, sur chaque route
  qui prend un SIREN ou un identifiant de calcul. La liste est filtrée dans la requête SQL.
- **Panne du registre contenue** : le registre fictif est dans la même API mais appelé en HTTP avec un délai court.
  Toute erreur (panne, injoignable, trop lent) est attrapée dans `EnrichissementService` : la cible passe en
  statut `indisponible`, les critères vides deviennent `indisponible`, le résultat porte
  `incompletPour: "source_indisponible"`, et la requête répond quand même 200. Le reste de l'application ne
  dépend pas du registre.
- **Vitest et pas Jest** : le projet NestJS généré aujourd'hui utilise Vitest. L'écriture des tests est la même.
- **Tests sur PGlite** : rapides et sans Docker, avec les mêmes migrations SQL que la production. Le comportement
  de l'application avec le vrai PostgreSQL est vérifié par `docker compose up --build`.

### Limites connues
- Tout utilisateur connecté peut modifier les paramètres de notation (ils sont communs au groupe).
- Les jetons sont fixes et écrits dans le code, y compris dans le front.
- Un SIREN inexistant répond 404 et celui d'une autre entité 403, donc on peut savoir qu'un SIREN existe.
- Pour `chiffre_affaires`, `naf` et `region`, seule l'origine (CSV) est connue, pas la date.
- Le front est vérifié à la main (liste, volet, enrichissement, panne du registre) et par des tests unitaires de ses fonctions d'affichage ; il n'y a pas de tests de composants ni de tests de bout en bout du navigateur.

## Ce que je ferais avec plus de temps

- De vrais utilisateurs et des jetons signés (JWT), avec un rôle pour modifier les paramètres.
- Des tests de bout en bout du navigateur (Playwright) et des tests de composants.
- Des classes de réponse typées dans Swagger, et un historique des calculs visible dans la page.
- Un import CSV par l'API (avec rapport d'erreurs) plutôt qu'au démarrage seulement.
- Une file de tâches pour l'enrichissement (voir plus bas), avec suivi de l'avancement dans la page.
- Journal des modifications de paramètres (qui, quand, ancienne valeur).

## Méthode de travail

J'ai conçu le modèle, les règles et l'architecture. Le code a été écrit avec Claude Code, test d'abord, chaque
changement relu par moi. Un jalon à la fois, un commit par jalon.

## Questions bonus

**Comment enrichir 50 000 cibles sans bloquer l'API ni dépasser les limites de la source ?**
Une file de tâches (pg-boss, qui réutilise PostgreSQL, ou BullMQ) avec des workers séparés de l'API. La requête
HTTP ne fait que créer les tâches et répond tout de suite. Les workers traitent les cibles par lots, avec une
limitation de débit alignée sur le quota de la source, et des nouvelles tentatives avec attente croissante
(backoff) en cas de panne. L'état de chaque cible est suivi (`non_tente`, `ok`, `indisponible`, avec la date du
dernier essai), ce qui permet de reprendre où l'on s'est arrêté et d'afficher l'avancement. Un disjoncteur arrête
les appels quand la source est en panne, pour ne pas la saturer.

**Une IA classe l'activité d'une cible à partir de son site web. Comment intégrer cette note sans qu'elle fausse le score avant validation humaine ?**
Stocker la classification comme une suggestion à part, avec son propre statut (`proposee`, `validee`, `rejetee`),
sa source et sa date. Elle n'entre jamais dans le calcul tant qu'un humain ne l'a pas validée : la fonction de
notation ne lit que les valeurs validées. Chaque validation ou rejet est tracé (qui, quand). Une fois validée,
la valeur devient une entrée comme les autres, avec son origine (`ia_validee`), et le calcul stocké la garde
dans ses entrées, donc le rejeu reste fidèle. Tant qu'elle est seulement proposée, la page peut l'afficher
à part, clairement marquée comme non validée.
