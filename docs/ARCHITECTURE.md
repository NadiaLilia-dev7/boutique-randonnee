# Architecture de la boutique

Ce document explique comment l'API est construite, comment le front s'en sert, et comment Docker lance le tout : ce qui tourne où, le rôle de chaque fichier, et qui appelle quoi. Il est mis à jour à chaque étape, dans le même commit que le code.

Légende : ✅ fait · ⏳ prévu

---

## 1. Le projet en bref

Le front React affiche le catalogue et gère le panier. Il demande ses produits à une API REST, qui les lit dans une base PostgreSQL. Le panier reste dans le navigateur (`localStorage`).

| Rôle                                                    | Outil                                                     | Version                            | État                                                       |
| ------------------------------------------------------- | --------------------------------------------------------- | ---------------------------------- | ---------------------------------------------------------- |
| Environnement d'exécution                               | Node.js                                                   | 24                                 | ✅                                                         |
| Serveur HTTP                                            | Express                                                   | 5.3.0                              | ✅                                                         |
| Langage, vérification des types                         | TypeScript (`tsc`)                                        | 7.0.2                              | ✅                                                         |
| Lancement en développement, rechargement automatique    | tsx                                                       | 4.23.15                            | ✅                                                         |
| Base de données                                         | PostgreSQL, dans Docker Compose                           | 17.12                              | ✅                                                         |
| API dans Docker                                         | image `node` (Debian allégée)                             | 24.23.0-trixie-slim                | ✅                                                         |
| Front dans Docker                                       | images `node` (construction) et `nginx` (production)      | 24.23.0-trixie-slim, 1.30.8-trixie | ✅                                                         |
| Serveur en ligne                                        | VPS OVHcloud, Ubuntu 26.04 LTS                            | —                                  | ✅                                                         |
| HTTPS et nom de domaine                                 | Caddy, certificat Let's Encrypt                           | 2.11.9                             | ✅                                                         |
| Accès à la base, migrations, données de départ (_seed_) | Prisma (avec `@prisma/adapter-pg`)                        | 7.10.1                             | ✅                                                         |
| Validation des entrées et de la configuration           | Zod                                                       | 4.6.7                              | ✅ configuration, paramètres d'URL · ⏳ corps des requêtes |
| Sécurité HTTP                                           | Helmet                                                    | 8.3.0                              | ✅                                                         |
| Tests                                                   | Vitest, Supertest                                         | 5.1.2, 7.3.2                       | ✅                                                         |
| Intégration continue                                    | GitHub Actions (`actions/checkout`, `actions/setup-node`) | 7.0.1, 7.1.0                       | ✅                                                         |

---

## 2. Ce qui tourne où

Tout tourne dans Docker, en quatre services. Le projet Compose s'appelle « boutique ».

| Service   | Rôle                                                | Développement          | Production                              |
| --------- | --------------------------------------------------- | ---------------------- | --------------------------------------- |
| `db`      | PostgreSQL 17.12                                    | `127.0.0.1:5434`       | aucun port publié                       |
| `migrate` | attend `db`, applique les migrations, puis s'arrête | aucun port             | aucun port                              |
| `api`     | attend `migrate`, puis Express                      | tsx, `127.0.0.1:3000`  | `node dist/index.js`, aucun port publié |
| `front`   | attend `api`, puis envoie le site                   | Vite, `127.0.0.1:5173` | nginx, `127.0.0.1:8080`                 |

```text
Développement : docker compose up -d
Navigateur → localhost:5173 → front (Vite) ── /api ──→ api:3000 → db:5432

Production : docker compose -f docker-compose.yml up -d --build
Navigateur → localhost:8080 → front (nginx) ── /api/ ─→ api:3000 → db:5432
```

- **Deux modes** : `docker compose up` ajoute `docker-compose.override.yml` (développement) ; avec `-f docker-compose.yml`, Compose ne le lit pas (production). Un seul mode à la fois : l'un remplace les conteneurs `api` et `front` de l'autre. La base est la même.
- **Les noms des services** : dans Docker, `db` et `api` sont des adresses. `127.0.0.1`, dans un conteneur, désigne le conteneur lui-même.
- **Sans Docker** : l'API et le front peuvent aussi tourner sur la machine (`npm run dev`). Il faut alors arrêter les conteneurs `api` et `front`, qui utilisent les mêmes ports, `3000` et `5173`.
- **Le proxy de Vite** (`vite.config.ts`) : en développement, le navigateur ne parle qu'à `localhost:5173`. Vite transmet à l'API toutes les adresses qui commencent par `/api`. Il trouve l'API avec `API_URL` (`http://api:3000` dans Docker), sinon à `http://127.0.0.1:3000`. Le front et l'API ont donc la même origine, et le code du front n'écrit jamais l'adresse de l'API. Si l'API est arrêtée, Vite répond une erreur à sa place. En production, nginx fait le même travail.
- Les ports `5432` et `5433` de la machine de développement sont déjà pris par d'autres projets : la base de la boutique est publiée sur `5434`, en développement seulement. Si la production est lancée sur cette machine, les tests ne joignent plus la base : il faut revenir en développement.
- **Les données** sont dans le volume `boutique_db_data` : le conteneur peut être supprimé et recréé sans perte.
- **`healthcheck`** : Docker lance `pg_isready` toutes les 5 secondes. `docker compose ps` affiche `(healthy)` quand la base accepte vraiment les connexions. `migrate` attend cet état. Le `healthcheck` de l'API appelle `/api/health`, celui du front demande la page d'accueil.
- **L'ordre de démarrage** : `db` en bonne santé, puis `migrate` terminé sans erreur, puis `api` en bonne santé, puis `front`. Si une migration échoue, ni l'API ni le front ne démarrent.

---

## 3. Arborescence

```text
boutique/
├── src/                         le front (Vite, React) ; sa structure complète est dans le README
│   ├── App.tsx                  demande les produits une fois, garde le panier, les donne aux pages
│   ├── api/products.ts          l'appel à GET /api/products
│   ├── hooks/useProducts.ts     les produits et l'état du chargement
│   └── components/StatusMessage.tsx   les messages de chargement et d'erreur
├── public/, index.html          images et page du front
├── vite.config.ts               réglage de Vite, dont le proxy /api (API_URL)
├── Dockerfile                   l'image du front : dev (Vite), build (construction), production (nginx)
├── .dockerignore                ce qui n'entre jamais dans l'image du front (.env, server/, .git…)
├── nginx.conf                   réglages de nginx : /api/ vers l'API, le reste est le site
├── .env                         mot de passe et réglages de la base (jamais dans Git)
├── .env.example                 modèle du .env, sans mot de passe (dans Git)
├── .gitignore                   ce que Git ignore, dont .env, node_modules et le client Prisma généré
├── docker-compose.yml           les quatre services, et le volume db_data
├── docker-compose.override.yml  le mode développement : tsx et Vite, code monté, ports de la base et de l'API
├── .github/workflows/ci.yml     l'intégration continue : les vérifications lancées par GitHub à chaque push
├── docs/
│   └── ARCHITECTURE.md          ce document
└── server/                      ← l'API ; les commandes npm du serveur se lancent depuis ce dossier
    ├── package.json             bibliothèques et scripts du serveur (dev, build, typecheck, test, db:…), override d'effect
    ├── Dockerfile               les deux images : build (outils) et production (dist/ et dependencies)
    ├── .dockerignore            ce qui n'entre jamais dans une image (.env, tests, node_modules…)
    ├── package-lock.json        version exacte de chaque bibliothèque installée
    ├── tsconfig.json            règles de vérification de TypeScript, réglées pour Node
    ├── tsconfig.build.json      réglage du build : seulement src/, vers dist/
    ├── vitest.config.ts         réglage des tests : les dirige vers la base boutique_test
    ├── tests/
    │   ├── globalSetup.ts       une fois au début : crée la base de test et applique les migrations
    │   ├── setup.ts             avant chaque test : vérifie la base, puis vide la table
    │   ├── products.test.ts     les routes des produits et l'erreur inattendue
    │   └── app.test.ts          /api/health, URL inconnue, adresse illisible, Helmet
    ├── prisma.config.ts         réglage de Prisma : charge ../.env, chemins du schéma, des migrations et du seed
    ├── prisma/
    │   ├── schema.prisma        la table products (modèle Product)
    │   ├── migrations/          les changements de structure de la base, en SQL, dans l'ordre (dans Git)
    │   ├── products.ts          les 12 produits de départ
    │   └── seed.ts              enregistre ces produits dans la base
    ├── node_modules/            bibliothèques installées (jamais dans Git)
    └── src/
        ├── index.ts             le point de départ : démarre le serveur
        ├── app.ts               l'application Express : branche les routes sur leurs adresses
        ├── config.ts            vérifie la configuration (HOST, PORT, DATABASE_URL) avec Zod
        ├── middlewares/errors.ts les réponses d'erreur : 404 et 500 en JSON
        ├── prisma.ts            le client Prisma, unique pour toute l'API
        ├── routes/products.ts   les URL des produits : reçoit la requête, envoie la réponse
        ├── services/products.ts les lectures des produits dans la base
        └── generated/prisma/    client Prisma, fabriqué par npm run db:generate (jamais dans Git)
```

**Pourquoi un `package.json` à part pour le serveur :** le front et le serveur n'utilisent pas les mêmes bibliothèques. Express tourne dans Node, React dans le navigateur. L'image Docker de l'API n'installe que les bibliothèques du serveur.

---

## 4. Les routes de l'API

| Méthode | URL                 | Réponse                                                                                   | État                             |
| ------- | ------------------- | ----------------------------------------------------------------------------------------- | -------------------------------- |
| GET     | `/api/health`       | `200` `{"status":"ok"}`                                                                   | ✅ vérifie que le serveur répond |
| GET     | `/api/products`     | `200` avec la liste des produits                                                          | ✅                               |
| GET     | `/api/products/:id` | `200` avec le produit, `404` s'il n'existe pas, `400` si l'id n'est pas un entier positif | ✅                               |

- Une URL inconnue reçoit `404` `{"error":"Not found"}`.
- Une adresse illisible, comme `/api/products/%E0%A4%A`, reçoit `400` `{"error":"Invalid request"}`.
- Une erreur inattendue (base arrêtée, par exemple) reçoit `500` `{"error":"Internal server error"}`. Le détail n'est écrit que dans le terminal du serveur.
- Toutes les routes commencent par `/api` : une route de l'API ne se confond jamais avec une page du front, comme `/panier`.

---

## 5. Cartographie : qui est défini où, et qui l'appelle

### `server/src/index.ts` et `server/src/app.ts` : démarrer et assembler

| Nom                                                    | Appelé par                                          | Pourquoi il existe                                                                                                                                                                                                                                          |
| ------------------------------------------------------ | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app` (`app.ts`)                                       | `index.ts`, les tests                               | L'application Express, avec ses routes. Séparée du démarrage : les tests l'importent sans lancer de serveur.                                                                                                                                                |
| `app.get("/api/health", …)`                            | **Express**, quand une requête arrive sur cette URL | Répond `{"status":"ok"}` avec `res.json(...)`.                                                                                                                                                                                                              |
| `app.use("/api/products", productsRouter)`             | `app.ts`                                            | Branche les routes des produits sur leur adresse.                                                                                                                                                                                                           |
| `app.use(helmet())` (`app.ts`)                         | **Express**, en premier                             | Ajoute des en-têtes de sécurité à toutes les réponses et retire `X-Powered-By`.                                                                                                                                                                             |
| `notFoundHandler` (`middlewares/errors.ts`)            | **Express**, après les routes                       | Répond `404` en JSON quand aucune route ne correspond.                                                                                                                                                                                                      |
| `errorHandler` (`middlewares/errors.ts`)               | **Express**, en dernier                             | Répond en JSON à une erreur inattendue, sans détail interne. Express le reconnaît à ses quatre paramètres. Une erreur du visiteur (400 à 499) garde son code ; les autres deviennent `500` et sont écrites dans le terminal.                                |
| `app.listen(config.PORT, config.HOST, …)` (`index.ts`) | **tsx**, quand `npm run dev` lance le fichier       | Démarre le serveur sur l'adresse et le port vérifiés par `config.ts`. Express 5 donne l'erreur éventuelle (port déjà pris) à la fonction passée en dernier : elle la relance avec `throw`, sinon le serveur afficherait `API listening` sans avoir démarré. |

### Les produits : route, service, client Prisma

| Nom                                       | Appelé par             | Pourquoi il existe                                                                                                                                                                                                                                                                                 |
| ----------------------------------------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `productsRouter` (`routes/products.ts`)   | `app.ts`               | Les URL des produits. La route reçoit la requête et envoie la réponse ; elle ne touche jamais à la base.                                                                                                                                                                                           |
| `getProducts` (`services/products.ts`)    | `productsRouter`       | Lit tous les produits, triés par `id` : sans tri, PostgreSQL ne garantit aucun ordre.                                                                                                                                                                                                              |
| `idSchema` (`routes/products.ts`)         | la route `/:id`        | La règle de l'`id` de l'URL, qui arrive toujours en texte : Zod le transforme en nombre et refuse tout ce qui n'est pas un entier de 1 à 2147483647 (le maximum d'un `INTEGER` de PostgreSQL) avec un `400`. Sans ce maximum, un `id` trop grand ferait échouer la requête, donc une erreur `500`. |
| `getProductById` (`services/products.ts`) | la route `/:id`        | Cherche un produit par sa clé primaire. Renvoie `null` s'il n'existe pas : la route répond alors `404`.                                                                                                                                                                                            |
| `prisma` (`prisma.ts`)                    | `services/products.ts` | Le client Prisma, unique : chaque client ouvre ses propres connexions, et PostgreSQL en accepte un nombre limité.                                                                                                                                                                                  |

### `server/src/config.ts` : la configuration vérifiée

| Nom         | Utilisé par             | Pourquoi il existe                                                                                                                                                           |
| ----------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `envSchema` | `config.ts`             | Les règles de Zod : `HOST` est une adresse IPv4, `PORT` un entier de 1 à 65535 (transformé de texte en nombre), `DATABASE_URL` une adresse `postgres://` ou `postgresql://`. |
| `result`    | `config.ts`             | Le résultat de la vérification de `process.env`. En cas d'échec, une erreur `Invalid configuration` nomme chaque variable fausse, sans afficher sa valeur.                   |
| `config`    | `index.ts`, `prisma.ts` | Les valeurs vérifiées. C'est le seul fichier de `src/` qui lit `process.env`.                                                                                                |

### `server/prisma.config.ts` et `server/prisma/schema.prisma`

| Nom                   | Utilisé par                                   | Pourquoi il existe                                                                                                                                                                            |
| --------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `envFile`             | `prisma.config.ts`                            | Chemin du `.env` de `boutique/`, calculé à partir de ce fichier (`import.meta.url`) et non du dossier courant. S'il existe, `process.loadEnvFile` le charge ; dans Docker, il n'existera pas. |
| `env("DATABASE_URL")` | **Prisma** (`generate`, `migrate`, `db seed`) | L'adresse de la base. Si la variable manque, Prisma s'arrête avec un message qui la nomme.                                                                                                    |
| `generator client`    | `npm run db:generate`                         | Écrit le client TypeScript dans `src/generated/prisma`. Ses imports internes finissent par `.js` : compatible avec le build `tsc` vers `dist/` (vérifié).                                     |
| `model Product`       | la migration, le _seed_, les services         | La table `products` : `id` (entier, donné par PostgreSQL), `name`, `priceInCents`, `image`, tous obligatoires. Mêmes champs que le type `Product` du front.                                   |
| `@@map`, `@map`       | PostgreSQL                                    | Dans le code : `Product`, `priceInCents`. Dans la base : `products`, `price_in_cents`, en minuscules et `snake_case`, la convention SQL (pas de guillemets à écrire dans `psql`).             |

### `server/prisma/seed.ts` et `server/prisma/products.ts`

| Nom                     | Utilisé par                          | Pourquoi il existe                                                                                                                                                                                                     |
| ----------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `products`              | `seed.ts`                            | Les 12 produits de départ, avec leurs `id`. C'est la seule source : le front n'a plus de liste de produits.                                                                                                            |
| `connectionString`      | `adapter`                            | L'adresse de la base. Si elle manque, le script s'arrête avec `DATABASE_URL is not set`, avant toute connexion : sans adresse, le pilote essaierait celle par défaut, `localhost:5432`, donc peut-être une autre base. |
| `adapter`, `prisma`     | `seed.ts`                            | Le pilote PostgreSQL et le client Prisma de ce script. L'API a le sien, dans `src/prisma.ts`.                                                                                                                          |
| `prisma.product.upsert` | la boucle de `seed.ts`               | Met à jour le produit si son `id` existe, le crée sinon : relancer le script ne crée pas de doublons.                                                                                                                  |
| `setval(…)`             | `seed.ts`, une fois, après la boucle | Le script donne lui-même les `id` de 1 à 12, donc le compteur de PostgreSQL n'avance pas. `setval` le règle sur le plus grand `id` : le prochain produit aura le 13. Prisma n'a pas d'équivalent, d'où `$executeRaw`.  |
| `prisma.$disconnect`    | `finally`                            | Ferme la connexion, que le script réussisse ou échoue.                                                                                                                                                                 |

### Le front : des produits de l'API jusqu'à l'écran

| Nom                                        | Utilisé par                             | Pourquoi il existe                                                                                                                                                                                                                                                                                            |
| ------------------------------------------ | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `server.proxy` (`vite.config.ts`)          | **Vite**, pour chaque adresse en `/api` | Transmet la requête à l'API : `API_URL` si elle existe, sinon `http://127.0.0.1:3000`.                                                                                                                                                                                                                        |
| `fetchProducts` (`src/api/products.ts`)    | `useProducts`                           | Demande `/api/products` et renvoie les produits. `fetch` n'échoue pas sur une réponse `404` ou `500` : c'est le test de `response.ok` qui la transforme en erreur. La réponse est reçue en `unknown`, et ce qui n'est pas une liste (`Array.isArray`) est refusé : sans ce test, la page deviendrait blanche. |
| `useProducts` (`src/hooks/useProducts.ts`) | `App`, une seule fois                   | Garde les produits et l'état `"loading"`, `"success"` ou `"error"`. `ignore` écarte une réponse arrivée trop tard : en développement, `StrictMode` lance l'effet deux fois.                                                                                                                                   |
| `ProductsStatus`                           | `HomePage`, `CartPage`, `Cart`          | Le type de l'état, écrit une seule fois.                                                                                                                                                                                                                                                                      |
| `StatusMessage`                            | `HomePage`, `Cart`                      | Affiche le chargement (`role="status"`) ou l'erreur (`role="alert"`), annoncés par les lecteurs d'écran.                                                                                                                                                                                                      |
| `products`, `status` (props)               | `HomePage`, `CartPage`, `Cart`          | Viennent d'`App` : changer de page ne redemande pas les produits.                                                                                                                                                                                                                                             |

Ce que chaque page affiche :

| Situation                              | Accueil                                            | Panier rempli                                                                                     | Panier vide              |
| -------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------ |
| chargement                             | « Chargement des produits… »                       | « Chargement des produits… »                                                                      | « Ton panier est vide. » |
| erreur                                 | message d'erreur                                   | message d'erreur, sans total                                                                      | « Ton panier est vide. » |
| base sans produit                      | « Aucun produit n'est disponible pour le moment. » | « Ce produit n'est plus disponible » sur chaque ligne                                             | « Ton panier est vide. » |
| recherche sans résultat                | « Aucun produit ne correspond à ta recherche. »    | —                                                                                                 | —                        |
| un produit du panier absent de la base | les autres produits                                | « Ce produit n'est plus disponible », avec le bouton « Retirer » ; il ne compte pas dans le total | —                        |

Le panier ne dépend pas de l'API : une panne ne le modifie jamais, parce qu'`App` garde seulement les `id` et les quantités. Un produit absent de la base n'est jamais retiré automatiquement : si la base était vidée par erreur, le panier sauvegardé serait perdu.

### Les tests de l'API

| Nom                                        | Appelé par                             | Pourquoi il existe                                                                                                                                                                                                          |
| ------------------------------------------ | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `testDatabaseUrl` (`vitest.config.ts`)     | **Vitest**, avant tout le reste        | Lit `DATABASE_URL` et ajoute `_test` au nom de la base, pour toute la durée des tests. Le `.env` ne change pas. `prisma.config.ts` ne remplace pas cette valeur : `process.loadEnvFile` garde une variable qui existe déjà. |
| `fileParallelism: false`                   | **Vitest**                             | Un fichier de tests à la fois : ils partagent la même base.                                                                                                                                                                 |
| `applyMigrations` (`tests/globalSetup.ts`) | **Vitest**, une fois au début          | `prisma migrate deploy` crée la base de test si elle manque et applique les migrations : les tests ont la même table que l'API.                                                                                             |
| `beforeEach` (`tests/setup.ts`)            | **Vitest**, avant chaque test          | Garde-fou : s'arrête si la base ne finit pas par `_test`. Ensuite, vide la table et remet le compteur à 1.                                                                                                                  |
| `afterAll` (`tests/setup.ts`)              | **Vitest**, à la fin de chaque fichier | Ferme la connexion à la base.                                                                                                                                                                                               |
| `request(app)` (Supertest)                 | chaque test                            | Envoie une requête à l'application, sans démarrer l'API avec `npm run dev`.                                                                                                                                                 |

### L'API dans Docker

| Nom                                | Utilisé par                             | Pourquoi il existe                                                                                                                                                                                             |
| ---------------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| étape `build` (`Dockerfile`)       | `migrate`, et `api` en développement    | Contient les outils : toutes les bibliothèques, le CLI Prisma, OpenSSL (exigé par les migrations), le client généré et le code compilé.                                                                        |
| étape `production` (`Dockerfile`)  | `api` en production                     | Contient seulement les `dependencies` et `dist/`. Lancée par l'utilisateur `node`, qui ne peut rien écrire dans `/app`.                                                                                        |
| `--omit=dev --omit=optional`       | étape `production`                      | `prisma` et `typescript` sont des dépendances facultatives de `@prisma/client` : avec `--omit=dev` seul, npm les installe quand même (349 Mo au lieu de 89).                                                   |
| `DATABASE_URL=postgresql://unused` | `prisma generate`, dans le `Dockerfile` | `prisma.config.ts` exige la variable, mais la génération ne se connecte pas. La fausse valeur n'existe que pour cette commande : ni `ENV` ni `ARG`.                                                            |
| `tsconfig.build.json`              | `npm run build`                         | Compile seulement `src/` : le résultat est `dist/index.js`, sans les tests.                                                                                                                                    |
| `migrate` (`docker-compose.yml`)   | `api`, qui attend sa fin                | Lance `prisma migrate deploy` et s'arrête. `prisma` reste ainsi dans les `devDependencies`, hors de l'image de production.                                                                                     |
| `api` (`docker-compose.yml`)       | le front, par Vite ou par nginx         | `HOST=0.0.0.0` dans le conteneur. Aucun port publié en production ; `127.0.0.1:3000` en développement. Compose fabrique `DATABASE_URL` avec les `POSTGRES_*`, vers `db:5432`.                                  |
| `init: true`                       | Docker                                  | Un petit processus reçoit l'ordre d'arrêt et le transmet à Node : l'arrêt prend moins d'une seconde au lieu de dix.                                                                                            |
| `docker-compose.override.yml`      | Compose, en développement               | `src/` et `prisma/` viennent de la machine ; les `node_modules` sont ceux de l'image. Au démarrage, le client Prisma est régénéré dans `src/generated/`, puis `tsx watch` relance l'API à chaque modification. |

### Le front dans Docker

| Nom                                       | Utilisé par                                  | Pourquoi il existe                                                                                                                                                                                                          |
| ----------------------------------------- | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| étape `dev` (`Dockerfile`)                | `front` en développement, et l'étape `build` | Installe les bibliothèques et lance Vite avec `--host 0.0.0.0`, pour répondre aux demandes venues de l'extérieur du conteneur. `/app` appartient à l'utilisateur `node`, parce que Vite y écrit.                            |
| étape `build` (`Dockerfile`)              | l'étape `production`                         | Construit le site dans `dist/`.                                                                                                                                                                                             |
| étape `production` (`Dockerfile`)         | `front` en production                        | Contient seulement nginx, ses réglages et `dist/` : ni Node, ni code source. Lancée par l'utilisateur `nginx`, sur le port `8080`.                                                                                          |
| `API_URL` (`docker-compose.override.yml`) | `vite.config.ts`                             | L'adresse de l'API dans Docker.                                                                                                                                                                                             |
| `ports: !override`                        | Compose, en développement                    | Remplace le port `8080` par `5173`, au lieu de l'ajouter.                                                                                                                                                                   |
| `./src` et `./public` montés              | Vite                                         | Le conteneur lit le code de la machine, en lecture seule. Le dossier entier n'est pas monté : le `.env` entrerait dans le conteneur.                                                                                        |
| `location /api/` (`nginx.conf`)           | nginx                                        | Transmet à l'API. `resolver` et la variable `$api` font redemander l'adresse à Docker : sans eux, nginx garderait l'ancienne adresse d'un conteneur recréé. Les délais de 3 secondes évitent de faire attendre le visiteur. |
| `location /assets/`                       | nginx                                        | Fichiers dont le nom change à chaque construction : gardés un an par le navigateur ; `404` s'ils n'existent pas.                                                                                                            |
| `location /`                              | nginx                                        | Le reste : revérifié à chaque visite (`no-cache`) ; une adresse comme `/panier` reçoit `index.html`, et React Router affiche la page.                                                                                       |

Si l'API est arrêtée en production, le site s'affiche toujours. nginx répond `504` (après 3 secondes) tant qu'il garde l'adresse du conteneur, puis `502` : dans les deux cas, la page affiche le message d'erreur.

Au démarrage, nginx affiche un avertissement sur la directive `user` : sans danger, il tourne déjà sans droits d'administration.

### Les limites de mémoire

| Service | Production (`docker-compose.yml`) | Développement (`docker-compose.override.yml`) |
| ------- | --------------------------------- | --------------------------------------------- |
| `db`    | 512 Mo                            | 512 Mo                                        |
| `api`   | 256 Mo                            | 1 Go                                          |
| `front` | 128 Mo                            | 1 Go                                          |

`mem_limit` de `docker-compose.yml` s'applique aussi en développement, sauf si l'override le remplace : avec 128 Mo, Vite serait arrêté par Docker (code 137). `migrate`, qui s'arrête tout seul, n'a pas de limite. Les images se construisent hors de ces limites.

### Trois pièges de lecture

1. **La fonction d'une route n'est appelée nulle part dans le code.** C'est Express qui l'appelle quand une requête arrive sur son URL.
2. **En Express, c'est `res.json(...)` qui envoie la réponse.** Un `return` seul n'envoie rien : le navigateur attendrait une réponse qui ne vient jamais.
3. **L'ordre des lignes d'`app.ts` compte.** Express les parcourt de haut en bas : Helmet d'abord, les routes ensuite, les erreurs à la fin.

---

## 6. Le trajet d'une requête

```text
Navigateur : GET http://127.0.0.1:3000/api/health
 → Express reçoit la requête                       server/src/app.ts (app)
 → il cherche la route GET /api/health             app.get("/api/health", …)
 → il appelle sa fonction
     → res.json({ status: "ok" })                  envoie 200 et le JSON
 ← Navigateur : {"status":"ok"}
```

Le trajet complet, quand on ouvre la boutique en développement :

```text
Navigateur : ouvre http://localhost:5173
 → App appelle useProducts()                       src/App.tsx, src/hooks/useProducts.ts
     état "loading" : « Chargement des produits… » src/components/StatusMessage.tsx
     → fetchProducts()                             src/api/products.ts
 → GET http://localhost:5173/api/products
 → proxy de Vite → http://api:3000                 vite.config.ts (API_URL)
 → Express trouve le routeur des produits          server/src/app.ts (app.use)
 → il appelle la fonction de la route "/"          server/src/routes/products.ts
     → getProducts()                               server/src/services/products.ts
         → prisma.product.findMany(…)              server/src/prisma.ts
             → PostgreSQL : SELECT … ORDER BY id   table products
     → res.json(products)                          envoie 200 et le JSON
 ← useProducts reçoit les produits : état "success"
 ← App les donne à HomePage et à CartPage          les cartes s'affichent
```

En production, deux étapes changent :

```text
Navigateur : ouvre http://localhost:8080
 → nginx envoie index.html, puis /assets/…         nginx.conf (location / et /assets/)
 → le site demande /api/products
 → nginx transmet à http://api:3000                nginx.conf (location /api/)
 → Express, puis la même suite qu'en développement
```

---

## 7. Configuration et secrets

Les valeurs propres à une machine sont dans `.env`, à la racine de `boutique/`. Ce fichier n'est jamais dans Git : il a été ajouté au `.gitignore` **avant** d'être créé. Son modèle, `.env.example`, sans mot de passe, est dans Git.

| Variable            | Lue par                                                   | Rôle                                                                                           |
| ------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `POSTGRES_USER`     | `docker-compose.yml` (création de la base, `healthcheck`) | L'utilisateur de la base                                                                       |
| `POSTGRES_PASSWORD` | `docker-compose.yml` (création de la base)                | Son mot de passe, généré avec `openssl rand -hex 24`                                           |
| `POSTGRES_DB`       | `docker-compose.yml` (création de la base, `healthcheck`) | Le nom de la base                                                                              |
| `POSTGRES_PORT`     | `docker-compose.override.yml` (port publié)               | Le port de la machine qui mène à la base (`5434`)                                              |
| `DATABASE_URL`      | `server/prisma.config.ts`, `server/src/config.ts`         | L'adresse complète de la base, pour Prisma : `postgresql://boutique:…@127.0.0.1:5434/boutique` |
| `HOST`              | `server/src/config.ts`                                    | L'adresse sur laquelle l'API écoute                                                            |
| `PORT`              | `server/src/config.ts`                                    | Le port de l'API (`3000`)                                                                      |

- **Le mot de passe apparaît deux fois** dans `.env` : dans `POSTGRES_PASSWORD` et dans `DATABASE_URL`. C'est la méthode standard de Prisma, choisie plutôt que de fabriquer l'adresse dans le code. Pour le changer : les deux lignes, et PostgreSQL. Dans Docker, Compose fabrique `DATABASE_URL` à partir des `POSTGRES_*`.
- `DATABASE_URL` vise `127.0.0.1`, comme le port publié dans `docker-compose.override.yml`, et non `localhost`, qui peut désigner l'adresse IPv6 `::1` sur certaines machines.
- Docker Compose lit le `.env` de son dossier et remplace chaque `${...}` de `docker-compose.yml` par sa valeur : le mot de passe n'est jamais écrit dans un fichier suivi par Git.
- **`POSTGRES_USER`, `POSTGRES_PASSWORD` et `POSTGRES_DB` ne créent la base qu'au premier démarrage**, quand le volume est vide et que PostgreSQL crée la base. Changer le mot de passe dans `.env` ensuite ne change rien dans la base : il faut aussi le changer dans PostgreSQL.
- Le mot de passe est en hexadécimal (`0-9`, `a-f`) : sans `@`, `:` ou `/`, il ne casse pas l'adresse de connexion que Prisma utilisera.
- Lancé sans Docker, Vite lit aussi le `.env` de `boutique/`, mais il ne transmet au navigateur que les variables qui commencent par `VITE_`. Les variables `POSTGRES_*` ne quittent donc jamais la machine.

**Le serveur Express :**

- `npm run dev` charge `.env` avec l'option `--env-file-if-exists=../.env` de Node, sans bibliothèque supplémentaire. Si le fichier manque, les variables doivent venir d'ailleurs. `config.ts` vérifie ensuite `HOST`, `PORT` et `DATABASE_URL` au démarrage. S'il en manque une, ou si elle est invalide, le serveur refuse de démarrer.
- Le `.env` est lu au démarrage : après l'avoir modifié, il faut relancer `npm run dev`.
- `HOST` vaut `127.0.0.1` en local : seule la machine de développement peut joindre l'API. Dans Docker, il vaut `0.0.0.0` : le conteneur doit accepter les requêtes que Docker lui transmet. En développement, le port est publié sur `127.0.0.1` seulement ; en production, il n'est pas publié.
- Dans Docker, les variables sont fournies par Compose : `config.ts` ne change pas. `HOST` et `PORT` du `.env` ne servent qu'à l'API lancée sans Docker.
- `API_URL` n'est pas dans le `.env` : c'est `docker-compose.override.yml` qui la donne à Vite.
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
- **Faille connue :** `prisma@7.10.1` dépend, par `@prisma/config`, de `effect@3.20.0`, qui a une faille de gravité haute ([GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw), expression régulière trop lente). La correction proposée par `npm audit fix --force` ferait redescendre Prisma à la version 6 : refusée. ✅ `effect@3.22.5`, corrigée, est forcée avec `"overrides"` dans `server/package.json`, ajouté avant l'installation de Prisma : `npm ls effect` affiche `effect@3.22.5 overridden`, et `npm audit` ne signale plus cette faille. La validation du schéma, la génération du client, les migrations et le _seed_ fonctionnent avec cette version. **Quand le retirer :** dès qu'une version stable de Prisma dépend d'une version corrigée d'`effect`. À vérifier à chaque mise à jour de Prisma avec `npm ls effect` puis `npm audit`.
- **Faille `cross-spawn@7.0.6`** (critique, Windows seulement) : elle venait d'un outil de développement de Prisma (`prisma` → `@prisma/dev` → `foreground-child`), absent de l'image de production. Ses correctifs, de 7.1.0 à 8.0.0, ont été publiés en moins de 11 heures, les 28 et 29 novembre 2026 : on a attendu quelques jours avant d'en adopter un. ✅ Le 6 décembre 2026, `npm audit fix`, dans un commit à part, a seulement changé `cross-spawn` en 7.1.2 dans `server/package-lock.json`. Les 14 tests passent, et le conteneur `api` reconstruit a bien la 7.1.2.

### ⏳ À ne pas oublier

- **`prisma generate` échoue si `DATABASE_URL` est absente**, parce que `prisma.config.ts` la demande avec `env(…)`, alors que la génération ne se connecte pas à la base. Réglé dans l'image Docker, et dans l'intégration continue, où `ci.yml` donne la variable.
- **Version de Caddy** (`2.11.9`), écrite dans `~/apps/caddy/compose.yaml`, sur le serveur : à mettre à jour à la main, comme celles des autres images.
- **Version de Node** (`24.23.0`), écrite cinq fois : deux dans `server/Dockerfile` et une dans `Dockerfile` (`24.23.0-trixie-slim`), deux dans `.github/workflows/ci.yml`. À mettre à jour à la main, partout.
- **Version de PostgreSQL** (`17.12-trixie`), écrite deux fois : dans `docker-compose.yml` et dans `ci.yml`.
- **Versions des actions** dans `ci.yml`, fixées par leur code de commit. Pour les mettre à jour : relever la nouvelle version et son code de commit sur le dépôt de l'action, puis changer le code **et** le commentaire. `setup-node` est en 7.1.0 : la 7.2.0 n'avait que quatre jours quand le workflow a été écrit.
- **Identifiant de l'utilisateur** : en développement, le conteneur `api` écrit `server/src/generated` avec l'identifiant 1000. Sur un Linux où le propriétaire du dossier en a un autre, il ne pourra pas écrire.
- **Le panier n'est pas partagé entre 5173 et 8080** : `localStorage` dépend de l'adresse.
- **Sauvegardes de la base :** en ligne, seule la sauvegarde d'OVHcloud existe (24 heures, tout le serveur). Ni copie de la base ailleurs, ni test de restauration pour l'instant, parce que les données viennent du _seed_. À faire avant les commandes.
- **Arrêt de l'API :** Node s'arrête tout de suite, sans finir les requêtes en cours. Un arrêt propre (`SIGTERM`) est à prévoir avant les commandes.
- **Pas de CORS :** le proxy de Vite en développement, puis nginx en production (derrière Caddy en ligne), donnent au front et à l'API la même origine, donc le navigateur n'en a pas besoin. À revoir seulement si le front et l'API sont un jour hébergés séparément.
- **Contrainte `CHECK (price_in_cents >= 0)`** sur la table `products`, par une migration, au plus tard avant les commandes : la base refusera elle-même un prix négatif.

---

## 9. Lancer le projet

```bash
# depuis boutique/ : une seule fois
cp .env.example .env   # puis remplir POSTGRES_PASSWORD (openssl rand -hex 24) et DATABASE_URL (même mot de passe)

# depuis boutique/ : la base, les migrations, l'API et le site
docker compose up -d --build --wait                  # http://localhost:5173
docker compose run --rm migrate npx prisma db seed   # une seule fois : enregistre les 12 produits
```

### Sans Docker, sauf la base

```bash
# depuis boutique/
docker compose stop front api    # libère les ports 5173 et 3000
docker compose up -d --wait db   # la base seule

# terminal 1, depuis boutique/server/ : l'API
npm install
npm run db:generate    # le client Prisma n'est pas dans Git : on le refait
npm run db:migrate     # applique les migrations
npm run db:seed        # enregistre les 12 produits
npm run dev            # http://127.0.0.1:3000/api/health → {"status":"ok"}

# terminal 2, depuis boutique/ : le front
npm install
npm run dev            # http://localhost:5173
```

**Piège :** le front et le serveur ont tous les deux un script `dev`. C'est le dossier où l'on se trouve qui décide : dans `boutique/`, `npm run dev` lance Vite ; dans `boutique/server/`, il lance l'API.

### Docker au quotidien

```bash
# depuis boutique/
docker compose up -d           # lance tout en arrière-plan (développement, 5173)
docker compose up -d --build   # après un changement de package.json, Dockerfile, index.html ou vite.config.ts
docker compose -f docker-compose.yml up -d --build   # production (8080) : images finales, sans rechargement
docker compose ps -a           # état : db, api et front (healthy), migrate Exited (0)
docker compose logs api        # journaux de l'API (ou db, migrate, front), en cas de problème
docker compose exec db psql -U boutique -d boutique   # PostgreSQL en ligne de commande (\q pour sortir)
docker compose stop            # arrête tout, sans rien supprimer
docker compose down            # arrête et supprime les conteneurs ; le volume, donc les données, est gardé
```

**⚠️ `docker compose down -v`** supprime aussi le volume, donc toutes les données de la base. Seulement pour repartir d'une base vide.

### Vérifier

```bash
# depuis boutique/server/
npm run typecheck      # vérifie les types du serveur
npm test               # lance les tests de l'API (la base doit tourner en mode développement ; l'API, non)

# depuis boutique/
npm run lint           # oxlint, sur le front et sur le serveur
npm run format         # Prettier, sur le front et sur le serveur
```

---

## 10. La version en ligne

La boutique est en ligne sur **https://boutique.ghnadia.fr**, sur un serveur privé virtuel (VPS) OVHcloud sous Ubuntu 26.04 LTS. Elle y tourne en **mode production**, avec les mêmes fichiers que sur la machine de développement.

```text
Navigateur : https://boutique.ghnadia.fr
 → DNS : boutique.ghnadia.fr → adresse IPv4 du serveur   zone DNS chez OVHcloud
 → pare-feu ufw : seuls 22, 80 et 443 sont ouverts
 → Caddy, ports 80 et 443 : HTTPS (Let's Encrypt)       ~/apps/caddy, hors de ce dépôt
 → 127.0.0.1:8080 : front (nginx)                        ~/apps/boutique, ce dépôt
     → /api/ → api:3000 → db:5432                        à l'intérieur de Docker
```

### Le nom de domaine et la zone DNS

| Enregistrement                             | Rôle                                                                    |
| ------------------------------------------ | ----------------------------------------------------------------------- |
| `boutique` → `A` → adresse IPv4 du serveur | mène les visiteurs au serveur                                           |
| `NS`, `MX`, `SPF`                          | gardés tels qu'OVHcloud les a créés : serveurs de la zone et messagerie |

- Les enregistrements par défaut qui menaient à une page d'attente d'OVHcloud (`@`, `www`, `ftp` et deux `TXT`) ont été supprimés.
- Pas d'enregistrement `AAAA` (IPv6) : l'IPv4 suffit.
- Le domaine se renouvelle chaque année ; la première échéance est en décembre 2027.

### Le serveur

| Réglage                                                                                                                                       | Pourquoi                                                  |
| --------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Connexion SSH **par clé seulement**, avec un utilisateur dédié ; `root` et les mots de passe refusés (`/etc/ssh/sshd_config.d/00-acces.conf`) | un mot de passe peut être deviné, une clé non             |
| Empreinte du serveur vérifiée par la console KVM d'OVHcloud                                                                                   | la première connexion SSH arrivait bien sur ce serveur    |
| Pare-feu `ufw` : 22, 80 et 443 en TCP, IPv4 et IPv6                                                                                           | tout le reste est fermé                                   |
| Mises à jour de sécurité automatiques (`unattended-upgrades`)                                                                                 | les correctifs s'installent chaque jour                   |
| Docker depuis le dépôt officiel de Docker, journaux en mode `local`, 10 Mo par fichier                                                        | les journaux ne remplissent pas le disque                 |
| Swap de 2 Go                                                                                                                                  | de la marge pendant la construction des images            |
| Sauvegarde automatique d'OVHcloud, une par jour, gardée 24 heures                                                                             | la restaurer **efface tout le serveur** : dernier recours |

**Docker passe par-dessus `ufw`** : un port publié par Docker est joignable même si le pare-feu le ferme. C'est pour ça que, en production, seul `front` publie un port, et sur `127.0.0.1` seulement. Vérifié de l'extérieur : 3000, 5432, 5434 et 8080 ne répondent pas.

### La boutique sur le serveur

- Le dépôt est cloné en HTTPS dans `~/apps/boutique` : il est public, donc le serveur n'a aucun accès au compte GitHub.
- Le `.env` du serveur est créé à partir de `.env.example`, lisible par son seul propriétaire. Le mot de passe de la base y est généré **sur le serveur**, en hexadécimal, et n'a jamais été affiché.
- Il contient aussi `COMPOSE_FILE=docker-compose.yml` : sur le serveur, `docker compose` lance **toujours la production**, jamais le mode développement.
- Les 12 produits ont été enregistrés une fois : `docker compose run --rm migrate npx prisma db seed`.

### Caddy, hors de ce dépôt

Caddy servira à tous les projets du serveur : il a son propre dossier, `~/apps/caddy`.

```yaml
# ~/apps/caddy/compose.yaml
name: caddy

services:
  caddy:
    image: caddy:2.11.9
    network_mode: host
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data
      - caddy_config:/config
    restart: unless-stopped
    mem_limit: 128m

volumes:
  caddy_data:
  caddy_config:
```

```text
# ~/apps/caddy/Caddyfile
boutique.ghnadia.fr {
	reverse_proxy 127.0.0.1:8080
}
```

- **`network_mode: host`** : Caddy utilise directement les ports 80 et 443 du serveur. Docker ne publie aucun port pour lui, donc le pare-feu s'applique.
- **`caddy_data`** garde les certificats : ils survivent à un redémarrage ou à une nouvelle version de Caddy.
- Caddy obtient le certificat, le **renouvelle** avant son expiration, et redirige `http://` vers `https://` (code `308`).
- **Un nouveau projet** : un enregistrement DNS, un port libre sur `127.0.0.1`, et trois lignes dans le `Caddyfile`, puis `docker compose exec -w /etc/caddy caddy caddy reload`, depuis `~/apps/caddy`.

### Mettre le site à jour

```bash
# sur la machine de développement, une fois le commit poussé
ssh vps                               # alias défini dans ~/.ssh/config

# sur le serveur
cd ~/apps/boutique
git log -1 --format=%h                # noter la version en place
git pull --ff-only
docker compose up -d --build --wait   # migrate applique les nouvelles migrations avant l'API
docker compose ps -a                  # db, api, front (healthy), migrate Exited (0)
```

**Revenir à la version d'avant :** `git switch --detach <version notée>`, puis la même commande `up`. Une migration déjà appliquée n'est pas annulée pour autant : copier la base avant toute mise à jour qui en contient une.

**Avant la mise à jour suivante :** revenir sur `main` avec `git switch main`, sinon `git pull` refuse de s'exécuter.

### Vérifié le 3 décembre 2026

- `https://boutique.ghnadia.fr/`, `/panier` et `/api/products` répondent `200`, avec un certificat Let's Encrypt valide ; `http://` est redirigé vers `https://`.
- De l'extérieur, les ports 3000, 5432, 5434 et 8080 ne répondent pas.
- Après un redémarrage du serveur, Caddy, `front`, `api` et `db` reviennent seuls, avec les 12 produits.

---

## 11. L'intégration continue

À chaque push sur `main`, et à chaque _pull request_, GitHub Actions lance `.github/workflows/ci.yml` sur des machines neuves. Rien n'y est installé d'avance : le projet est installé depuis `package-lock.json`, comme sur un nouvel ordinateur. Le résultat s'affiche dans l'onglet **Actions** du dépôt, et sur le badge en haut du README.

| Tâche   | Où             | Étapes, dans l'ordre                                                                                              |
| ------- | -------------- | ----------------------------------------------------------------------------------------------------------------- |
| `Front` | à la racine    | `npm ci`, `npm audit --audit-level=high`, `npm run format:check`, `npm run lint`, `npm run build`                 |
| `API`   | dans `server/` | `npm ci`, `npm audit --audit-level=high`, `npm run db:generate`, `npm run typecheck`, `npm run build`, `npm test` |

Les deux tâches tournent en même temps, chacune sur sa machine. Une étape qui échoue arrête sa tâche, et le passage devient rouge.

### La base des tests

La tâche `API` a son propre PostgreSQL : un **service** `postgres:17.12-trixie`, la même image qu'en développement. GitHub le démarre avant les étapes, attend que `pg_isready` réponde, puis le supprime à la fin.

Il n'y a pas de `.env` : `ci.yml` donne lui-même `HOST`, `PORT` et `DATABASE_URL`. Le mot de passe (`ci-only`) est faux, et écrit en clair exprès : la base est vide, jetable, et joignable seulement depuis la machine du passage. Comme en local, `vitest.config.ts` ajoute `_test` au nom de la base : les tests tournent sur `boutique_test`.

### La sécurité du workflow

- **`permissions: contents: read`** : le jeton du workflow peut lire le dépôt, rien d'autre.
- **Actions fixées par leur code de commit** (`actions/checkout@3d3c42e…`, suivi de `# v7.0.1` en commentaire) : une étiquette comme `v7` peut être déplacée vers un autre code, un code de commit non.
- **`persist-credentials: false`** : `checkout` ne laisse pas le jeton d'accès sur la machine. Le workflow ne pousse rien.
- **Aucun secret, aucun déploiement automatique** : ni clé SSH ni adresse du serveur dans GitHub. La mise en ligne reste manuelle (section 10, « Mettre le site à jour »).
- **`npm audit --audit-level=high`**, dans les deux tâches : le passage devient rouge si une faille haute ou critique est connue dans une bibliothèque, même sans changement du code. Les failles faibles ou moyennes s'affichent dans le journal, sans bloquer.
- **`timeout-minutes: 10`** : une tâche bloquée s'arrête au bout de 10 minutes, au lieu de 6 heures.
- **Versions fixées** : Node `24.23.0`, comme les images Docker ; PostgreSQL `17.12` ; machines `ubuntu-24.04`. Le serveur est en 26.04, mais actionlint 1.7.12 ne connaît pas encore l'étiquette `ubuntu-26.04`. Node et PostgreSQL étant fixés, la version d'Ubuntu compte peu ici.

### Vérifier avant de pousser

```bash
# depuis boutique/
docker run --rm -v "$PWD:/repo" -w /repo rhysd/actionlint:1.7.12   # n'affiche rien si ci.yml est valide
npm run format:check                                                 # Prettier vérifie aussi ci.yml
```

En YAML, le décalage dit ce qui est rangé dans quoi : 2 espaces par niveau, jamais de tabulation. Un décalage faux change le sens du fichier ; actionlint le repère.

### Quand le passage est rouge

Onglet **Actions** du dépôt → le passage en rouge → la tâche en rouge → l'étape marquée en échec. Son journal montre la même erreur que la commande lancée en local.

### Pas encore

- **Les tests du front** : les fonctions de `src/utils` n'en ont pas encore.
- **La construction des images Docker** : le workflow ne la vérifie pas. Elle a lieu à chaque mise à jour du serveur (`docker compose up -d --build`).

---

## 12. Bonnes pratiques

### Appliquées

- **Versions exactes** (`npm install --save-exact`) et `package-lock.json` dans Git : chaque installation reproduit exactement les versions testées.
- **Outils de développement séparés** (`devDependencies`) : TypeScript, tsx et les types ne servent qu'à écrire le code. L'image de production n'installe que les `dependencies`.
- **`"private": true`** : npm refuse de publier le serveur sur son catalogue public, même par erreur.
- **TypeScript strict**, avec les mêmes règles que le front : variables et paramètres inutilisés refusés, `case` sans `break` refusé, seulement de la syntaxe TypeScript qui s'efface (`erasableSyntaxOnly`, donc pas d'`enum`).
- **Toutes les routes sous `/api`.**
- **Docker :** images en version exacte (`postgres:17.12-trixie`, `node:24.23.0-trixie-slim`, `nginx:1.30.8-trixie`), pour qu'un `docker compose pull` ne change pas de version sans prévenir ; port publié sur `127.0.0.1` seulement (un port publié contourne le pare-feu de la machine) ; données dans un volume nommé ; `healthcheck` avec `pg_isready`.
- **Image de l'API :** construite en plusieurs étapes, lancée par un utilisateur sans droits d'administration, sans `.env`, sans tests et sans outils de développement. Aucun secret dans l'image : les valeurs arrivent au démarrage.
- **Production :** `tsc` compile `src/` vers `dist/`, et Docker lance `node dist/index.js`. C'est pour ça que les imports relatifs s'écrivent avec `.js` (`import { app } from "./app.js"`), même quand le fichier s'appelle `app.ts` : c'est le nom qu'il aura une fois compilé.
- **Image du front :** en production, nginx sans Node ni code source, lancé sans droits d'administration.
- **Un seul service publié en production :** le site. L'API n'est joignable que par nginx, la base seulement à l'intérieur de Docker.
- **Une limite de mémoire par service** (`db`, `api`, `front`) : un problème dans l'un ne bloque pas les autres.
- **API sans mémoire entre deux requêtes :** rien n'est gardé dans le processus, donc plusieurs exemplaires peuvent tourner derrière nginx, en production (`--scale api=3`, vérifié).
- **Migrations dans un service à part**, terminé avant le démarrage de l'API.
- **Nom du projet fixé** (`name: boutique` dans `docker-compose.yml`) : sans lui, Compose prend le nom du dossier, et renommer le dossier ferait démarrer la base sur un volume neuf, vide.
- **Secrets :** générés (`openssl rand -hex 24`), jamais inventés ; `.env` ignoré par Git avant sa création ; seul `.env.example`, sans secret, est publié.
- **Prisma :** versions stables exactes, identiques pour les trois paquets ; faille d'une dépendance corrigée par `overrides` plutôt qu'en redescendant de version ; code généré hors de Git (ignoré avant d'être créé) ; configuration vérifiée au lancement (`env("DATABASE_URL")`) ; migration relue avant d'être appliquée.
- **_Seed_ :** peut être relancé sans doublons (`upsert`) ; s'arrête avant toute connexion si l'adresse de la base manque.
- **Configuration vérifiée au démarrage** avec Zod, à un seul endroit : le serveur ne démarre pas avec une configuration fausse, et l'erreur n'affiche jamais de valeur.
- **Une responsabilité par fichier :** `index.ts` démarre, `app.ts` assemble, les routes répondent, les services lisent la base, `prisma.ts` tient la connexion.
- **Erreurs gérées à un seul endroit**, en JSON, sans jamais renvoyer de détail interne au client.
- **Chaque route a ses tests**, sur une base dédiée (`boutique_test`), construite par les migrations et vidée avant chaque test. Un garde-fou vérifie le nom de la base avant de vider.
- **Helmet** : en-têtes de sécurité, et `X-Powered-By: Express` retiré.
- **Serveur en ligne fermé à clé :** SSH par clé seulement, sans `root` ; pare-feu limité à 22, 80 et 443 ; mises à jour de sécurité automatiques ; empreinte du serveur vérifiée hors SSH.
- **HTTPS automatique** avec Caddy, et redirection de `http://` vers `https://`.
- **Secrets du serveur générés sur le serveur**, jamais affichés ni copiés ailleurs.
- **Intégration continue :** chaque push est revérifié sur une machine neuve (failles connues, format, lint, builds, tests sur une base jetable), avec un jeton en lecture seule, des actions fixées par leur code de commit, et aucun secret.
- **API joignable seulement depuis la machine** en développement (`HOST=127.0.0.1`).
- **Chaque état est prévu dans le front :** chargement, erreur, catalogue vide, recherche sans résultat. Une erreur de l'API ne vide jamais le panier.
- **Une seule demande des produits**, dans `App`, pour toutes les pages.
- **Adresse de l'API hors du code du front :** il appelle `/api/products`, et c'est le proxy (Vite ou nginx) qui sait où est l'API.
- **Scripts npm `db:…`** : les commandes de la base sont visibles dans `package.json`.

### ⏳ Prévues

- **Validation de tout ce qui entre**, avec Zod : fait pour les paramètres d'URL, à faire pour le corps des requêtes (commandes).
- **Prix en centimes**, en nombres entiers. Pour les commandes, le serveur recalcule lui-même le total : il ne fait jamais confiance à un prix envoyé par le navigateur.

---

## 13. Feuille de route

Chaque étape met à jour ce document.

- [x] **1. Serveur minimal** : Express et TypeScript, `GET /api/health`
- [x] **2. PostgreSQL 17** dans `docker-compose.yml`, à la racine de `boutique/` : port `127.0.0.1:5434` (depuis : en développement seulement), volume nommé, `healthcheck` avec `pg_isready`, `.env` (ajouté au `.gitignore`) et `.env.example`
- [x] **3. Prisma** : le modèle `Product`, la première migration, et un _seed_ avec les 12 produits actuels
  - [x] installation (7.10.1, override d'`effect`), `DATABASE_URL`, `prisma.config.ts`, schéma, client généré
  - [x] première migration, relue avant d'être appliquée
  - [x] _seed_ des 12 produits, avec les mêmes `id` que l'ancienne liste du front
  - [x] typecheck étendu à `prisma/` et `prisma.config.ts`
- [x] **4. Les routes des produits** : d'abord une seule instance du client Prisma pour l'API, avec la configuration vérifiée par Zod ; `GET /api/products` et `GET /api/products/:id` (`404` si l'id n'existe pas) ; `app.ts` et `index.ts` séparés ; routes, services, Prisma ; _middleware_ d'erreur central ; Zod pour les paramètres et pour la configuration (`PORT`, `HOST`, `DATABASE_URL`) ; Helmet
  - [x] configuration vérifiée par Zod (`HOST`, `PORT`, `DATABASE_URL`)
  - [x] une seule instance du client Prisma
  - [x] `app.ts` et `index.ts` séparés
  - [x] `GET /api/products` : route et service
  - [x] `GET /api/products/:id` : `200`, `400`, `404`
  - [x] erreurs gérées à un seul endroit, et Helmet
- [x] **5. Le front lit les produits depuis l'API**, avec des états de chargement, d'erreur et de liste vide ; proxy Vite (`/api` vers `127.0.0.1:3000`) en développement ; `src/data/products.ts` supprimé
- [x] **6. Les tests** (Vitest et Supertest) sur une base de test dédiée
- [x] **7. L'API dans Docker** : `Dockerfile` (image en version exacte, utilisateur sans droits d'administration, build `tsc` vers `dist/`), `.dockerignore`, migrations dans un service à part, mode développement dans `docker-compose.override.yml`
- [x] **8. Le front dans Docker** :
  - en développement : Vite tourne dans un conteneur, avec rechargement automatique, dans `docker-compose.override.yml` ;
  - en production : une image en plusieurs étapes, où Node construit le front, puis nginx, en version exacte, sert `dist/` ;
  - nginx transmet `/api` au service `api`, et renvoie `index.html` pour les routes de React Router comme `/panier` ;
  - le but : `docker compose up`, depuis `boutique/`, lance `db`, `api` et `front`.
- [x] **9. La documentation** : ce document, le README et le cahier des charges
- [x] **10. La mise en ligne** : https://boutique.ghnadia.fr
  - [x] préparation : base fermée en production, limites de mémoire
  - [x] serveur sécurisé : clé SSH, pare-feu, mises à jour automatiques
  - [x] Docker, puis la boutique en production
  - [x] nom de domaine, zone DNS, Caddy et HTTPS
- [x] **11. L'intégration continue** : GitHub Actions, à chaque push sur `main` et à chaque _pull request_
  - [x] tâche `Front` : format, lint, build
  - [x] tâche `API` : PostgreSQL jetable, client Prisma, types, build, tests
  - [x] jeton en lecture seule, actions fixées, aucun secret, aucun déploiement automatique
  - [x] badge dans le README
  - [x] `npm audit` dans les deux tâches, après le correctif de `cross-spawn`
- [ ] **12. Plus tard** : les commandes (`POST /api/orders`, total calculé par le serveur, transaction), les en-têtes de sécurité du front, puis le contrôle final et la version 1.0.0
