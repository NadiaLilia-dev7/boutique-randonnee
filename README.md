# Boutique

[![Intégration continue](https://github.com/NadiaLilia-dev7/boutique-randonnee/actions/workflows/ci.yml/badge.svg)](https://github.com/NadiaLilia-dev7/boutique-randonnee/actions/workflows/ci.yml)

Boutique en ligne de matériel de randonnée : un front React, TypeScript et Tailwind CSS, et une API Express qui lit les produits dans une base PostgreSQL. Le tout se lance avec Docker Compose.

**La boutique en ligne : [https://boutique.ghnadia.fr](https://boutique.ghnadia.fr)**

![Page d'accueil de la boutique](docs/apercu.png)

## Fonctionnalités

- Catalogue de 12 produits présentés en cartes, avec photo, nom et prix, lus depuis l'API
- Recherche en direct par nom de produit
- Panier complet : ajout, regroupement des quantités, retrait, prix par ligne et total
- Panier sauvegardé dans le navigateur : il est conservé après un rechargement de la page
- Deux pages avec React Router : l'accueil et le panier
- Messages de chargement, d'erreur et de catalogue vide
- Mise en page adaptée au téléphone, à la tablette et à l'ordinateur
- Accessibilité : champ de recherche avec label, boutons explicites, navigation au clavier visible

Le suivi des fonctionnalités est détaillé dans le [cahier des charges](./CAHIER-DES-CHARGES.md).

## Technologies

- React 19 et React Router
- TypeScript
- Vite
- Tailwind CSS 4
- Node.js et Express 5 pour l'API, avec Zod et Helmet
- PostgreSQL 17 avec Prisma 7
- Docker Compose pour la base, les migrations, l'API et le front
- nginx pour servir le site en production
- Caddy pour le HTTPS sur le serveur en ligne, avec un certificat Let's Encrypt
- Un serveur privé virtuel (VPS) sous Ubuntu, pour la mise en ligne
- Vitest et Supertest pour les tests de l'API
- oxlint et Prettier
- GitHub Actions pour l'intégration continue

## Choix techniques

- **Prix en centimes** : les prix sont des nombres entiers (`4900` pour 49,00 €), ce qui évite les erreurs d'arrondi. Ils sont affichés en euros avec `Intl.NumberFormat`.
- **Logique séparée de l'affichage** : les calculs du panier, la recherche et la sauvegarde sont des fonctions dans `src/utils`. Les composants se contentent d'afficher.
- **Une seule source de vérité** : le panier ne garde que l'identifiant et la quantité de chaque produit. Le nom, la photo et le prix sont retrouvés dans le catalogue.
- **État partagé** : le panier et les produits sont gérés dans `App`, puis transmis aux pages par les props. Les produits ne sont demandés à l'API qu'une fois, pour les deux pages.
- **Panne de l'API** : les pages affichent un message d'erreur, et le panier sauvegardé n'est pas touché.
- **Sauvegarde du panier** : il est relu une seule fois au démarrage (`useState(loadCart)`), puis sauvegardé dans `localStorage` à chaque changement avec `useEffect`. Une sauvegarde invalide est ignorée sans faire planter la page.
- **Deux modes** : en développement, le code est rechargé à chaque modification ; en production, l'API est compilée et nginx sert le site déjà construit.
- **Limites de mémoire** : la base, l'API et le site ont chacun la leur, pour qu'un problème ne bloque pas les autres.
- **Même origine** : le site et l'API ont la même adresse, grâce au proxy de Vite en développement et à nginx en production. Le front appelle `/api/products`, sans connaître l'adresse de l'API.
- **Thème** : la couleur de la marque est définie une seule fois dans `src/index.css`, avec `@theme` de Tailwind.

## Structure du projet

```text
src/              le front
├── api/          appels à l'API
├── components/   composants (carte produit, panier, barre de navigation, pied de page…)
├── hooks/        chargement des produits et état du chargement
├── pages/        pages du site (accueil, panier)
├── types/        types TypeScript (Product, CartItem)
└── utils/        calculs du panier, recherche, sauvegarde et format des prix

server/           l'API
├── prisma/       schéma de la base, migrations et produits de départ
├── src/          routes, services, configuration et gestion des erreurs
├── tests/        tests de l'API
└── Dockerfile    image de l'API

Dockerfile                    image du front
nginx.conf                    réglages de nginx, pour la production
docker-compose.yml            les quatre services : db, migrate, api, front
docker-compose.override.yml   le mode développement
.github/workflows/ci.yml      l'intégration continue (GitHub Actions)
```

Le fonctionnement complet est décrit dans [l'architecture](./docs/ARCHITECTURE.md).

## En ligne

La boutique tourne sur un serveur privé virtuel (VPS) sous Ubuntu, avec Docker Compose en mode production. Caddy reçoit les visites en HTTPS, obtient et renouvelle seul le certificat, puis les transmet au site. Le serveur n'accepte que les connexions SSH par clé, et son pare-feu n'ouvre que les ports 22, 80 et 443.

Le détail est dans [l'architecture](./docs/ARCHITECTURE.md), section « La version en ligne ».

## Installation

Prérequis : Docker, avec Docker Compose. Node.js 24 n'est nécessaire que pour développer sans Docker et pour lancer les tests.

Les ports 5173, 3000 et 5434 (développement) ou 8080 (production) doivent être libres.

### 1. La configuration, une seule fois

À la racine du projet :

```bash
cp .env.example .env
openssl rand -hex 24
```

La seconde commande affiche un mot de passe. Il faut le copier dans `.env` à deux endroits : après `POSTGRES_PASSWORD=`, et à la place de `CHANGE_ME` dans `DATABASE_URL`.

### 2. Tout lancer

```bash
docker compose up -d --build --wait
```

Cette commande construit les images, démarre la base, applique les migrations, puis lance l'API et le site.

### 3. Enregistrer les 12 produits, une seule fois

```bash
docker compose run --rm migrate npx prisma db seed
```

Le site est sur http://localhost:5173.

### Les fois suivantes

`docker compose up -d` pour lancer, `docker compose stop` pour arrêter. Les données sont gardées.

## Les deux modes

|          | Développement                                  | Production                                           |
| -------- | ---------------------------------------------- | ---------------------------------------------------- |
| Commande | `docker compose up -d`                         | `docker compose -f docker-compose.yml up -d --build` |
| Adresse  | http://localhost:5173                          | http://localhost:8080                                |
| Front    | Vite, page mise à jour                         | nginx, site déjà construit                           |
| API      | tsx, relancée à chaque modification, port 3000 | JavaScript compilé, joignable seulement par nginx    |
| Base     | joignable sur le port 5434                     | fermée, joignable seulement dans Docker              |

Les deux modes utilisent la même base. Le panier, lui, est sauvegardé par adresse : celui de 5173 n'apparaît pas sur 8080.

Après un changement de `index.html`, de `vite.config.ts`, d'un `package.json` ou d'un `Dockerfile`, il faut ajouter `--build`.

Sur un Linux où l'identifiant de l'utilisateur n'est pas 1000, le conteneur de développement ne peut pas écrire dans `server/src/generated` : utiliser le mode production, ou développer sans Docker.

## Développer sans Docker

Seule la base reste dans Docker. Les conteneurs `api` et `front` sont arrêtés, car ils utilisent les mêmes ports, 3000 et 5173.

```bash
docker compose stop front api
docker compose up -d --wait db
```

Dans un premier terminal, l'API :

```bash
cd server
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

Dans un second terminal, à la racine, le front :

```bash
npm install
npm run dev
```

Le site est sur http://localhost:5173.

## Tests

Les tests de l'API utilisent une base à part, `boutique_test`. La base doit tourner en mode développement ; l'API n'est pas nécessaire. En mode production, la base est fermée et les tests ne la joignent pas.

```bash
cd server
npm install
npm run db:generate
npm test
```

À chaque push sur `main`, GitHub Actions refait toutes ces vérifications sur une machine neuve : les failles connues des bibliothèques (`npm audit`), le format, le lint et le build du front, puis les types, le build et les tests de l'API, avec sa propre base PostgreSQL. Le résultat s'affiche sur le badge, en haut de cette page.

## Scripts

À la racine, pour le front :

| Commande               | Rôle                                               |
| ---------------------- | -------------------------------------------------- |
| `npm run dev`          | Lance le site en développement, sans Docker        |
| `npm run build`        | Vérifie les types et crée la version de production |
| `npm run preview`      | Affiche la version de production en local          |
| `npm run lint`         | Vérifie le code avec oxlint                        |
| `npm run format`       | Formate le code avec Prettier                      |
| `npm run format:check` | Vérifie le formatage sans rien modifier            |

Dans `server/`, pour l'API :

| Commande              | Rôle                                            |
| --------------------- | ----------------------------------------------- |
| `npm run dev`         | Lance l'API sans Docker, avec rechargement      |
| `npm run build`       | Compile l'API vers `dist/`                      |
| `npm run typecheck`   | Vérifie les types                               |
| `npm test`            | Lance les tests de l'API (la base doit tourner) |
| `npm run db:generate` | Génère le client Prisma                         |
| `npm run db:migrate`  | Applique les migrations (développement)         |
| `npm run db:seed`     | Enregistre les 12 produits de départ            |

## Crédits

Photos : [Unsplash](https://unsplash.com) et [Pexels](https://www.pexels.com).
