# Boutique

Boutique en ligne de matériel de randonnée, réalisée avec React, TypeScript et Tailwind CSS.

![Page d'accueil de la boutique](docs/apercu.png)

## Fonctionnalités

- Catalogue de 12 produits présentés en cartes, avec photo, nom et prix
- Recherche en direct par nom de produit
- Panier complet : ajout, regroupement des quantités, retrait, prix par ligne et total
- Panier sauvegardé dans le navigateur : il est conservé après un rechargement de la page
- Deux pages avec React Router : l'accueil et le panier
- Mise en page adaptée au téléphone, à la tablette et à l'ordinateur
- Accessibilité : champ de recherche avec label, boutons explicites, navigation au clavier visible

Le suivi des fonctionnalités est détaillé dans le [cahier des charges](./CAHIER-DES-CHARGES.md).

## Technologies

- React 19 et React Router
- TypeScript
- Vite
- Tailwind CSS 4
- oxlint et Prettier

## Choix techniques

- **Prix en centimes** : les prix sont des nombres entiers (`4900` pour 49,00 €), ce qui évite les erreurs d'arrondi. Ils sont affichés en euros avec `Intl.NumberFormat`.
- **Logique séparée de l'affichage** : les calculs du panier, la recherche et la sauvegarde sont des fonctions dans `src/utils`. Les composants se contentent d'afficher.
- **Une seule source de vérité** : le panier ne garde que l'identifiant et la quantité de chaque produit. Le nom, la photo et le prix sont retrouvés dans le catalogue.
- **État partagé** : le panier est géré dans `App`, puis transmis aux pages par les props.
- **Sauvegarde du panier** : il est relu une seule fois au démarrage (`useState(loadCart)`), puis sauvegardé dans `localStorage` à chaque changement avec `useEffect`. Une sauvegarde invalide est ignorée sans faire planter la page.
- **Thème** : la couleur de la marque est définie une seule fois dans `src/index.css`, avec `@theme` de Tailwind.

## Structure du projet

```text
src/
├── components/   composants (carte produit, panier, barre de navigation, pied de page…)
├── pages/        pages du site (accueil, panier)
├── data/         catalogue des produits
├── types/        types TypeScript (Product, CartItem)
└── utils/        calculs du panier, recherche, sauvegarde et format des prix
```

## Installation

Prérequis : Node.js 22 ou plus récent.

```bash
npm install
npm run dev
```

Le site s'ouvre sur http://localhost:5173.

## Scripts

| Commande               | Rôle                                               |
| ---------------------- | -------------------------------------------------- |
| `npm run dev`          | Lance le serveur de développement                  |
| `npm run build`        | Vérifie les types et crée la version de production |
| `npm run preview`      | Affiche la version de production en local          |
| `npm run lint`         | Vérifie le code avec oxlint                        |
| `npm run format`       | Formate le code avec Prettier                      |
| `npm run format:check` | Vérifie le formatage sans rien modifier            |

## Crédits

Photos : [Unsplash](https://unsplash.com) et [Pexels](https://www.pexels.com).
