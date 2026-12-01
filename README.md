# Boutique

Boutique en ligne de matériel de randonnée : un front React, TypeScript et Tailwind CSS, et une API Express qui lit les produits dans une base PostgreSQL.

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
- Docker Compose pour la base, les migrations et l'API
- Vitest et Supertest pour les tests de l'API
- oxlint et Prettier

## Choix techniques

- **Prix en centimes** : les prix sont des nombres entiers (`4900` pour 49,00 €), ce qui évite les erreurs d'arrondi. Ils sont affichés en euros avec `Intl.NumberFormat`.
- **Logique séparée de l'affichage** : les calculs du panier, la recherche et la sauvegarde sont des fonctions dans `src/utils`. Les composants se contentent d'afficher.
- **Une seule source de vérité** : le panier ne garde que l'identifiant et la quantité de chaque produit. Le nom, la photo et le prix sont retrouvés dans le catalogue.
- **État partagé** : le panier et les produits sont gérés dans `App`, puis transmis aux pages par les props. Les produits ne sont demandés à l'API qu'une fois, pour les deux pages.
- **Panne de l'API** : les pages affichent un message d'erreur, et le panier sauvegardé n'est pas touché.
- **Sauvegarde du panier** : il est relu une seule fois au démarrage (`useState(loadCart)`), puis sauvegardé dans `localStorage` à chaque changement avec `useEffect`. Une sauvegarde invalide est ignorée sans faire planter la page.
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
└── src/          routes, services, configuration et gestion des erreurs
```

Le fonctionnement complet est décrit dans [l'architecture](./docs/ARCHITECTURE.md).

## Installation

Prérequis : Node.js 24, et Docker avec Docker Compose.

Pour afficher les produits, le site a besoin de la base et de l'API : les trois doivent tourner en même temps.

### 1. La configuration

À la racine du projet :

```bash
cp .env.example .env
openssl rand -hex 24
```

La seconde commande affiche un mot de passe. Il faut le copier dans `.env` à deux endroits : après `POSTGRES_PASSWORD=`, et à la place de `CHANGE_ME` dans `DATABASE_URL`.

### 2. La base et l'API, dans Docker

```bash
docker compose up -d --build --wait
docker compose run --rm migrate npx prisma db seed
```

La première commande construit les images, démarre la base, applique les migrations, puis lance l'API en mode développement. La seconde enregistre les 12 produits : elle ne sert qu'une fois. L'API répond sur http://127.0.0.1:3000/api/products.

### 3. Le front

```bash
npm install
npm run dev
```

Le site s'ouvre sur http://localhost:5173.

### Les fois suivantes

`docker compose up -d`, puis `npm run dev`, à la racine.

### L'API sans Docker

Pour lancer l'API directement sur la machine, à la place du conteneur (les deux utilisent le port 3000) :

```bash
docker compose stop api
docker compose up -d --wait db
cd server
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

### La version de production de l'API

Sans le fichier de développement, Compose lance l'image finale, sans rechargement :

```bash
docker compose -f docker-compose.yml up -d --build --wait
```

## Scripts

À la racine, pour le front :

| Commande               | Rôle                                               |
| ---------------------- | -------------------------------------------------- |
| `npm run dev`          | Lance le serveur de développement                  |
| `npm run build`        | Vérifie les types et crée la version de production |
| `npm run preview`      | Affiche la version de production en local          |
| `npm run lint`         | Vérifie le code avec oxlint                        |
| `npm run format`       | Formate le code avec Prettier                      |
| `npm run format:check` | Vérifie le formatage sans rien modifier            |

Dans `server/`, pour l'API :

| Commande              | Rôle                                            |
| --------------------- | ----------------------------------------------- |
| `npm run dev`         | Lance l'API, avec rechargement automatique      |
| `npm run build`       | Compile l'API vers `dist/`                      |
| `npm run typecheck`   | Vérifie les types                               |
| `npm test`            | Lance les tests de l'API (la base doit tourner) |
| `npm run db:generate` | Génère le client Prisma                         |
| `npm run db:migrate`  | Applique les migrations (développement)         |
| `npm run db:seed`     | Enregistre les 12 produits de départ            |

## Crédits

Photos : [Unsplash](https://unsplash.com) et [Pexels](https://www.pexels.com).
