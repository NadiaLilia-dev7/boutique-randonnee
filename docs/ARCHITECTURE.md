# Architecture de l'API de la boutique

Ce document explique comment le serveur est construit : ce qui tourne où, le rôle de chaque fichier, et qui appelle quoi. Il est mis à jour à chaque étape, dans le même commit que le code.

Légende : ✅ fait · ⏳ prévu

---

## 1. Le projet en bref

Le front React affiche le catalogue et gère le panier. Aujourd'hui, il lit ses produits dans `src/data/products.ts`. Le serveur va les lui fournir par une API REST, depuis une base PostgreSQL.

| Rôle                                                    | Outil                              | Version | État |
| ------------------------------------------------------- | ---------------------------------- | ------- | ---- |
| Environnement d'exécution                               | Node.js                            | 24      | ✅   |
| Serveur HTTP                                            | Express                            | 5.3.0   | ✅   |
| Langage, vérification des types                         | TypeScript (`tsc`)                 | 7.0.2   | ✅   |
| Lancement en développement, rechargement automatique    | tsx                                | 4.23.15 | ✅   |
| Base de données                                         | PostgreSQL, dans Docker Compose    | 17.12   | ✅   |
| Accès à la base, migrations, données de départ (_seed_) | Prisma (avec `@prisma/adapter-pg`) | 7.10.1  | ✅   |
| Validation des entrées et de la configuration           | Zod                                | —       | ⏳   |
| Sécurité HTTP                                           | Helmet, CORS                       | —       | ⏳   |
| Tests                                                   | Vitest, Supertest                  | —       | ⏳   |

---

## 2. Ce qui tourne où

Aujourd'hui, en développement, le front et l'API tournent sur la machine, chacun dans son terminal. La base tourne dans Docker :

```text
Navigateur
├── http://localhost:5173 → Vite : le front       (npm run dev, depuis boutique/)
└── http://localhost:3000 → Express : l'API      (npm run dev, depuis boutique/server/)

Docker, projet « boutique » (docker compose up -d, depuis boutique/)
└── service db : PostgreSQL 17.12 → publié sur 127.0.0.1:5434 de la machine
                                    (5432 à l'intérieur du conteneur)
```

- Les ports `5432` et `5433` de la machine de développement sont déjà pris par d'autres projets : la base de la boutique est publiée sur `5434`.
- **Les données** sont dans le volume `boutique_db_data` : le conteneur peut être supprimé et recréé sans perte.
- **`healthcheck`** : Docker lance `pg_isready` toutes les 5 secondes. `docker compose ps` affiche `(healthy)` quand la base accepte vraiment les connexions. ⏳ L'API attendra cet état avant de démarrer.
- ⏳ À la fin, `docker compose up`, lancé depuis `boutique/`, démarrera la base, l'API et le front.

---

## 3. Arborescence

```text
boutique/
├── src/, public/, index.html…   le front (Vite, React) : voir le README
├── .env                         mot de passe et réglages de la base (jamais dans Git)
├── .env.example                 modèle du .env, sans mot de passe (dans Git)
├── .gitignore                   ce que Git ignore, dont .env, node_modules et le client Prisma généré
├── docker-compose.yml           la base PostgreSQL dans Docker (service db, volume db_data)
├── docs/
│   └── ARCHITECTURE.md          ce document
└── server/                      ← l'API ; les commandes npm du serveur se lancent depuis ce dossier
    ├── package.json             bibliothèques et scripts du serveur (dev, typecheck, db:…), override d'effect
    ├── package-lock.json        version exacte de chaque bibliothèque installée
    ├── tsconfig.json            règles de vérification de TypeScript, réglées pour Node
    ├── prisma.config.ts         réglage de Prisma : charge ../.env, chemins du schéma, des migrations et du seed
    ├── prisma/
    │   ├── schema.prisma        la table products (modèle Product)
    │   ├── migrations/          les changements de structure de la base, en SQL, dans l'ordre (dans Git)
    │   ├── products.ts          les 12 produits de départ
    │   └── seed.ts              enregistre ces produits dans la base
    ├── node_modules/            bibliothèques installées (jamais dans Git)
    └── src/
        ├── index.ts             le point de départ : crée l'application, déclare les routes, démarre le serveur
        └── generated/prisma/    client Prisma, fabriqué par npm run db:generate (jamais dans Git)
```

**Pourquoi un `package.json` à part pour le serveur :** le front et le serveur n'utilisent pas les mêmes bibliothèques. Express tourne dans Node, React dans le navigateur. L'image Docker de l'API n'installera que les bibliothèques du serveur.

---

## 4. Les routes de l'API

| Méthode | URL                 | Réponse                                                                                   | État                             |
| ------- | ------------------- | ----------------------------------------------------------------------------------------- | -------------------------------- |
| GET     | `/api/health`       | `200` `{"status":"ok"}`                                                                   | ✅ vérifie que le serveur répond |
| GET     | `/api/products`     | `200` avec la liste des produits                                                          | ⏳                               |
| GET     | `/api/products/:id` | `200` avec le produit, `404` s'il n'existe pas, `400` si l'id n'est pas un entier positif | ⏳                               |

- Une URL inconnue reçoit une réponse `404` d'Express.
- Toutes les routes commencent par `/api` : une route de l'API ne se confond jamais avec une page du front, comme `/panier`.

---

## 5. Cartographie : qui est défini où, et qui l'appelle

### `server/src/index.ts` : le point de départ

| Nom                           | Appelé par                                          | Pourquoi il existe                                                                                      |
| ----------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `app`                         | `index.ts` (`app.get`, `app.listen`)                | L'application Express : elle reçoit les requêtes et les transmet à la bonne route.                      |
| `port`                        | `app.listen` et le message de démarrage             | Le numéro du port, écrit une seule fois. ⏳ Il sera lu dans le `.env`.                                  |
| fonction de `GET /api/health` | **Express**, quand une requête arrive sur cette URL | Répond `{"status":"ok"}` avec `res.json(...)`.                                                          |
| `app.listen(port, …)`         | **tsx**, quand `npm run dev` lance le fichier       | Démarre le serveur. La fonction passée en second affiche `API listening on …` une fois le serveur prêt. |

### `server/prisma.config.ts` et `server/prisma/schema.prisma`

| Nom                   | Utilisé par                                   | Pourquoi il existe                                                                                                                                                                            |
| --------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `envFile`             | `prisma.config.ts`                            | Chemin du `.env` de `boutique/`, calculé à partir de ce fichier (`import.meta.url`) et non du dossier courant. S'il existe, `process.loadEnvFile` le charge ; dans Docker, il n'existera pas. |
| `env("DATABASE_URL")` | **Prisma** (`generate`, `migrate`, `db seed`) | L'adresse de la base. Si la variable manque, Prisma s'arrête avec un message qui la nomme.                                                                                                    |
| `generator client`    | `npm run db:generate`                         | Écrit le client TypeScript dans `src/generated/prisma`. Ses imports internes finissent par `.js` : compatible avec le build `tsc` vers `dist/` (vérifié).                                     |
| `model Product`       | la migration, le _seed_, ⏳ les services      | La table `products` : `id` (entier, donné par PostgreSQL), `name`, `priceInCents`, `image`, tous obligatoires. Mêmes champs que le type `Product` du front.                                   |
| `@@map`, `@map`       | PostgreSQL                                    | Dans le code : `Product`, `priceInCents`. Dans la base : `products`, `price_in_cents`, en minuscules et `snake_case`, la convention SQL (pas de guillemets à écrire dans `psql`).             |

### `server/prisma/seed.ts` et `server/prisma/products.ts`

| Nom                     | Utilisé par                          | Pourquoi il existe                                                                                                                                                                                                     |
| ----------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `products`              | `seed.ts`                            | Les 12 produits, copiés de `src/data/products.ts` avec les mêmes `id`. ⏳ Le fichier du front sera supprimé à l'étape 5 : celui-ci restera la seule source.                                                            |
| `connectionString`      | `adapter`                            | L'adresse de la base. Si elle manque, le script s'arrête avec `DATABASE_URL is not set`, avant toute connexion : sans adresse, le pilote essaierait celle par défaut, `localhost:5432`, donc peut-être une autre base. |
| `adapter`, `prisma`     | `seed.ts`                            | Le pilote PostgreSQL et le client Prisma de ce script. ⏳ L'API aura sa propre instance, unique.                                                                                                                       |
| `prisma.product.upsert` | la boucle de `seed.ts`               | Met à jour le produit si son `id` existe, le crée sinon : relancer le script ne crée pas de doublons.                                                                                                                  |
| `setval(…)`             | `seed.ts`, une fois, après la boucle | Le script donne lui-même les `id` de 1 à 12, donc le compteur de PostgreSQL n'avance pas. `setval` le règle sur le plus grand `id` : le prochain produit aura le 13. Prisma n'a pas d'équivalent, d'où `$executeRaw`.  |
| `prisma.$disconnect`    | `finally`                            | Ferme la connexion, que le script réussisse ou échoue.                                                                                                                                                                 |

### Deux pièges de lecture

1. **La fonction d'une route n'est appelée nulle part dans le code.** C'est Express qui l'appelle quand une requête arrive sur son URL.
2. **En Express, c'est `res.json(...)` qui envoie la réponse.** Un `return` seul n'envoie rien : le navigateur attendrait une réponse qui ne vient jamais.

---

## 6. Le trajet d'une requête

```text
Navigateur : GET http://localhost:3000/api/health
 → Express reçoit la requête                       server/src/index.ts (app)
 → il cherche la route GET /api/health             app.get("/api/health", …)
 → il appelle sa fonction
     → res.json({ status: "ok" })                  envoie 200 et le JSON
 ← Navigateur : {"status":"ok"}
```

⏳ Le trajet complet (route → service → Prisma → PostgreSQL) sera décrit avec les routes des produits.

---

## 7. Configuration et secrets

Les valeurs propres à une machine sont dans `.env`, à la racine de `boutique/`. Ce fichier n'est jamais dans Git : il a été ajouté au `.gitignore` **avant** d'être créé. Son modèle, `.env.example`, sans mot de passe, est dans Git.

| Variable            | Lue par                                                   | Rôle                                                                                           |
| ------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `POSTGRES_USER`     | `docker-compose.yml` (création de la base, `healthcheck`) | L'utilisateur de la base                                                                       |
| `POSTGRES_PASSWORD` | `docker-compose.yml` (création de la base)                | Son mot de passe, généré avec `openssl rand -hex 24`                                           |
| `POSTGRES_DB`       | `docker-compose.yml` (création de la base, `healthcheck`) | Le nom de la base                                                                              |
| `POSTGRES_PORT`     | `docker-compose.yml` (port publié)                        | Le port de la machine qui mène à la base (`5434`)                                              |
| `DATABASE_URL`      | `server/prisma.config.ts` ; ⏳ le serveur                 | L'adresse complète de la base, pour Prisma : `postgresql://boutique:…@127.0.0.1:5434/boutique` |

- **Le mot de passe apparaît deux fois** dans `.env` : dans `POSTGRES_PASSWORD` et dans `DATABASE_URL`. C'est la méthode standard de Prisma, choisie plutôt que de fabriquer l'adresse dans le code. Pour le changer : les deux lignes, et PostgreSQL. ⏳ Dans Docker, Compose fabriquera `DATABASE_URL` à partir des `POSTGRES_*`.
- `DATABASE_URL` vise `127.0.0.1`, comme le port publié dans `docker-compose.yml`, et non `localhost`, qui peut désigner l'adresse IPv6 `::1` sur certaines machines.
- Docker Compose lit le `.env` de son dossier et remplace chaque `${...}` de `docker-compose.yml` par sa valeur : le mot de passe n'est jamais écrit dans un fichier suivi par Git.
- **Ces variables ne servent qu'au premier démarrage**, quand le volume est vide et que PostgreSQL crée la base. Changer le mot de passe dans `.env` ensuite ne change rien dans la base : il faut aussi le changer dans PostgreSQL.
- Le mot de passe est en hexadécimal (`0-9`, `a-f`) : sans `@`, `:` ou `/`, il ne casse pas l'adresse de connexion que Prisma utilisera.
- Vite lit aussi le `.env` de `boutique/`, mais il ne transmet au navigateur que les variables qui commencent par `VITE_`. Les variables `POSTGRES_*` ne quittent donc jamais la machine.

**Le serveur Express :** aucune configuration pour l'instant. Le port `3000` est écrit dans `index.ts`, et le serveur écoute sur toutes les adresses de la machine.

**⏳ Prévu :**

- `PORT`, `HOST` et `DATABASE_URL` seront lues dans le `.env` et vérifiées par Zod au démarrage. S'il en manque une, ou si elle est invalide, le serveur refuse de démarrer, avec un message qui la nomme sans afficher sa valeur.
- `HOST` vaudra `127.0.0.1` en local : seule la machine de développement peut joindre l'API. Dans Docker, il vaudra `0.0.0.0` : le conteneur doit accepter les requêtes que Docker lui transmet, et le port reste publié sur `127.0.0.1` seulement.
- Les secrets sont générés (`openssl rand …`), jamais inventés.

---

## 8. Base de données et migrations

Avec Prisma. ✅ Schéma, client généré, première migration appliquée, 12 produits enregistrés.

```bash
# toujours depuis boutique/server/
npx prisma validate                                  # vérifie le schéma et prisma.config.ts (lecture du .env comprise)
npx prisma format                                    # met en forme schema.prisma (Prettier ne lit pas les .prisma)
npm run db:generate                                  # refait le client, après chaque changement du schéma et après un clone
npm run db:migrate -- --create-only --name <nom>     # écrit la migration sans l'appliquer : on la relit
npm run db:migrate                                   # applique les migrations en attente (développement seulement)
npm run db:seed                                      # enregistre les 12 produits ; peut être relancé
npx prisma migrate status                            # compare les migrations du dossier et celles de la base
```

- La structure de la base ne se modifie jamais à la main : chaque changement passe par une migration Prisma, relue avant d'être appliquée (`--create-only`). Le dossier `prisma/migrations/` va dans Git ; le client généré, non.
- **La première migration**, `20261130113629_init`, crée la table `products` et sa clé primaire. `id` est de type `SERIAL` : PostgreSQL lui associe un compteur. Une migration appliquée ne se modifie plus : un nouveau changement passe par une nouvelle migration.
- **La migration donne la structure, le _seed_ met les données.** `npm run db:migrate` ne relance ni la génération du client, ni le _seed_ (vérifié) : ce sont trois commandes séparées.
- **Le _seed_ se lance avec `npm run db:seed`**, pas en lançant `seed.ts` directement : c'est Prisma qui lit `prisma.config.ts`, et ce fichier charge `.env`. Vérifié : deux lancements laissent 12 lignes, `id` de 1 à 12. Il remet aussi les valeurs d'origine de ces 12 produits.
- **`npx prisma` se lance depuis `server/`.** Ailleurs, `npx` ne trouve pas la version installée et télécharge la dernière, une version candidate.
- Prisma peut afficher un cadre qui propose `prisma@latest` : à ignorer, pour la même raison.
- **Version de Prisma :** sur npm, le tag `latest` de `prisma` pointe vers une version candidate (`8.0.0-rc`). On installe la dernière version stable de la série 7, en version exacte. `prisma`, `@prisma/client` et `@prisma/adapter-pg` restent dans la même version.
- **Faille connue :** `prisma@7.10.1` dépend, par `@prisma/config`, de `effect@3.20.0`, qui a une faille de gravité haute ([GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw), expression régulière trop lente). La correction proposée par `npm audit fix --force` ferait redescendre Prisma à la version 6 : refusée. ✅ `effect@3.22.5`, corrigée, est forcée avec `"overrides"` dans `server/package.json`, ajouté avant l'installation de Prisma : `npm ls effect` affiche `effect@3.22.5 overridden`, et `npm audit` ne trouve aucune faille. La validation du schéma, la génération du client, les migrations et le _seed_ fonctionnent avec cette version. **Quand le retirer :** dès qu'une version stable de Prisma dépend d'une version corrigée d'`effect`. À vérifier à chaque mise à jour de Prisma avec `npm ls effect` puis `npm audit`.

### ⏳ À ne pas oublier

- **`tsconfig.build.json`**, à créer avec le build de production (étape 7) : `tsconfig.json` vérifie aussi `prisma/` et `prisma.config.ts`, donc un build avec ce fichier écrirait `dist/src/index.js` au lieu de `dist/index.js` (vérifié). Celui du build ne prendra que `src/`.
- **`prisma generate` échoue si `DATABASE_URL` est absente**, parce que `prisma.config.ts` la demande avec `env(…)`, alors que la génération ne se connecte pas à la base. À prévoir dans l'image Docker et dans l'intégration continue, où il n'y a pas de `.env`.
- **`prisma` est dans les `devDependencies`**, alors que les migrations lancées au démarrage du conteneur en ont besoin. À régler à l'étape 7.
- **Contrainte `CHECK (price_in_cents >= 0)`** sur la table `products`, par une migration, au plus tard avant les commandes : la base refusera elle-même un prix négatif.

---

## 9. Lancer le projet

```bash
# depuis boutique/ : la base, en arrière-plan
cp .env.example .env   # une seule fois, puis remplir POSTGRES_PASSWORD (openssl rand -hex 24) et DATABASE_URL (même mot de passe)
docker compose up -d
docker compose ps      # db « (healthy) », sur 127.0.0.1:5434

# terminal 1, depuis boutique/ : le front
npm install
npm run dev            # http://localhost:5173

# terminal 2, depuis boutique/server/ : l'API
npm install
npm run db:generate    # le client Prisma n'est pas dans Git : on le refait
npm run db:migrate     # crée les tables
npm run db:seed        # enregistre les 12 produits
npm run dev            # http://localhost:3000/api/health → {"status":"ok"}
```

**Piège :** le front et le serveur ont tous les deux un script `dev`. C'est le dossier où l'on se trouve qui décide : dans `boutique/`, `npm run dev` lance Vite ; dans `boutique/server/`, il lance l'API.

### La base dans Docker

```bash
# depuis boutique/
docker compose up -d           # lance la base en arrière-plan (sans -d : journaux affichés, Ctrl+C l'arrête)
docker compose ps              # état du conteneur : (healthy) quand la base est prête
docker compose logs db         # journaux de la base, en cas de problème
docker compose exec db psql -U boutique -d boutique   # PostgreSQL en ligne de commande (\q pour sortir)
docker compose down            # arrête et supprime le conteneur ; le volume, donc les données, est gardé
```

**⚠️ `docker compose down -v`** supprime aussi le volume, donc toutes les données de la base. Seulement pour repartir d'une base vide.

### Vérifier

```bash
# depuis boutique/server/
npm run typecheck      # vérifie les types du serveur

# depuis boutique/
npm run lint           # oxlint, sur le front et sur le serveur
npm run format         # Prettier, sur le front et sur le serveur
```

---

## 10. Bonnes pratiques

### Appliquées

- **Versions exactes** (`npm install --save-exact`) et `package-lock.json` dans Git : chaque installation reproduit exactement les versions testées.
- **Outils de développement séparés** (`devDependencies`) : TypeScript, tsx et les types ne servent qu'à écrire le code. L'image de production n'installera que les `dependencies`.
- **`"private": true`** : npm refuse de publier le serveur sur son catalogue public, même par erreur.
- **TypeScript strict**, avec les mêmes règles que le front : variables et paramètres inutilisés refusés, `case` sans `break` refusé, seulement de la syntaxe TypeScript qui s'efface (`erasableSyntaxOnly`, donc pas d'`enum`).
- **Toutes les routes sous `/api`.**
- **Docker :** image PostgreSQL en version exacte (`postgres:17.12-trixie`), pour qu'un `docker compose pull` ne change pas de version sans prévenir ; port publié sur `127.0.0.1` seulement (un port publié contourne le pare-feu de la machine) ; données dans un volume nommé ; `healthcheck` avec `pg_isready`.
- **Nom du projet fixé** (`name: boutique` dans `docker-compose.yml`) : sans lui, Compose prend le nom du dossier, et renommer le dossier ferait démarrer la base sur un volume neuf, vide.
- **Secrets :** générés (`openssl rand -hex 24`), jamais inventés ; `.env` ignoré par Git avant sa création ; seul `.env.example`, sans secret, est publié.
- **Prisma :** versions stables exactes, identiques pour les trois paquets ; faille d'une dépendance corrigée par `overrides` plutôt qu'en redescendant de version ; code généré hors de Git (ignoré avant d'être créé) ; configuration vérifiée au lancement (`env("DATABASE_URL")`) ; migration relue avant d'être appliquée.
- **_Seed_ :** peut être relancé sans doublons (`upsert`) ; s'arrête avant toute connexion si l'adresse de la base manque.
- **Scripts npm `db:…`** : les commandes de la base sont visibles dans `package.json`.

### ⏳ Prévues

- **Une responsabilité par fichier :** `app.ts` crée et assemble l'application (les tests Supertest l'importent sans démarrer de serveur), `index.ts` la démarre, puis les routes, les services et l'accès à la base (Prisma) chacun dans leur fichier.
- **Production :** `tsc` compile `src/` vers `dist/`, et Docker lance `node dist/index.js`. C'est pour ça que les imports relatifs s'écrivent avec `.js` (`import { app } from "./app.js"`), même quand le fichier s'appelle `app.ts` : c'est le nom qu'il aura une fois compilé. La compatibilité avec le client Prisma sera vérifiée à son installation.
- **Validation de tout ce qui entre** (paramètres d'URL, corps des requêtes) et de la configuration, avec Zod.
- **Erreurs gérées à un seul endroit** (un _middleware_ d'erreur), avec les bons codes HTTP (`200`, `201`, `400`, `404`, `500`), sans jamais renvoyer de détail interne au client.
- **Sécurité de base :** Helmet (en-têtes de sécurité ; retire aussi `X-Powered-By: Express`), CORS limité à l'origine du front, ports Docker publiés sur `127.0.0.1` seulement.
- **Prix en centimes**, en nombres entiers. Pour les commandes, le serveur recalcule lui-même le total : il ne fait jamais confiance à un prix envoyé par le navigateur.
- **Chaque route a ses tests.**

---

## 11. Feuille de route

Chaque étape met à jour ce document.

- [x] **1. Serveur minimal** : Express et TypeScript, `GET /api/health`
- [x] **2. PostgreSQL 17** dans `docker-compose.yml`, à la racine de `boutique/` : port `127.0.0.1:5434`, volume nommé, `healthcheck` avec `pg_isready`, `.env` (ajouté au `.gitignore`) et `.env.example`
- [x] **3. Prisma** : le modèle `Product`, la première migration, et un _seed_ avec les 12 produits actuels
  - [x] installation (7.10.1, override d'`effect`), `DATABASE_URL`, `prisma.config.ts`, schéma, client généré
  - [x] première migration, relue avant d'être appliquée
  - [x] _seed_ des 12 produits, avec les mêmes `id` que `src/data/products.ts`
  - [x] typecheck étendu à `prisma/` et `prisma.config.ts`
- [ ] **4. Les routes des produits** : d'abord une seule instance du client Prisma pour l'API, avec la configuration vérifiée par Zod ; `GET /api/products` et `GET /api/products/:id` (`404` si l'id n'existe pas) ; `app.ts` et `index.ts` séparés ; routes, services, Prisma ; _middleware_ d'erreur central ; Zod pour les paramètres et pour la configuration (`PORT`, `HOST`, `DATABASE_URL`) ; Helmet et CORS
- [ ] **5. Le front lit les produits depuis l'API**, avec des états de chargement, d'erreur et de liste vide ; proxy Vite (`/api` vers `localhost:3000`) en développement ; `src/data/products.ts` supprimé à la fin
- [ ] **6. Les tests** (Vitest et Supertest) sur une base de test dédiée
- [ ] **7. L'API dans Docker** : `Dockerfile` (image en version exacte, utilisateur sans droits d'administration, build `tsc` vers `dist/`), `.dockerignore`, migrations au démarrage, mode développement dans `docker-compose.override.yml`
- [ ] **8. Le front dans Docker** :
  - en développement : Vite tourne dans un conteneur, avec rechargement automatique, dans `docker-compose.override.yml` ;
  - en production : une image en plusieurs étapes, où Node construit le front, puis nginx, en version exacte, sert `dist/` ;
  - nginx transmet `/api` au service `api`, et renvoie `index.html` pour les routes de React Router comme `/panier` ;
  - le but : `docker compose up`, depuis `boutique/`, lance `db`, `api` et `front`.
- [ ] **9. La documentation** : ce document, le README, et le cahier des charges (sa partie « Hors projet » dit encore « Pas de serveur »)
- [ ] **10. Plus tard** : les commandes (`POST /api/orders`, total calculé par le serveur, transaction), puis la mise en ligne
