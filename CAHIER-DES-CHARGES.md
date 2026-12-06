# Cahier des charges : Boutique

## Objectif

Créer une boutique en ligne de matériel de randonnée, du site jusqu'à la base de données.

Mon but est de construire une application :

- **propre** : chaque partie a un seul rôle, pour que le code reste facile à lire et à modifier ;
- **fonctionnelle** : elle se lance avec Docker, son API est testée, et elle gère les pannes ;
- **scalable**, c'est-à-dire capable de grandir : les services sont séparés, et l'API peut tourner en plusieurs exemplaires.

Pour chaque besoin, j'ai choisi un outil adapté, et j'ai voulu appliquer ses bonnes pratiques.

## Structure : quatre services

```text
Navigateur → front → api → db
                       migrate prépare la base avant l'API
```

| Service   | Son rôle                    | Ses outils                        |
| --------- | --------------------------- | --------------------------------- |
| `front`   | Afficher la boutique        | React, Vite ; nginx en production |
| `api`     | Donner les produits au site | Node.js, Express                  |
| `migrate` | Mettre à jour la base       | Prisma                            |
| `db`      | Garder les produits         | PostgreSQL                        |

Docker Compose les lance dans le bon ordre. Chaque service a son conteneur : il peut être redémarré ou remplacé sans réécrire les autres.

## Un outil pour chaque besoin

| Besoin                               | Outil               | Pourquoi                                                  |
| ------------------------------------ | ------------------- | --------------------------------------------------------- |
| Construire l'interface               | React               | Des composants réutilisables                              |
| Éviter les erreurs de type           | TypeScript          | Elles sont signalées avant de lancer le code              |
| Mettre en forme                      | Tailwind CSS        | Un thème défini une seule fois                            |
| Créer l'API                          | Express             | Des routes simples, une structure libre                   |
| Vérifier ce qui vient de l'extérieur | Zod                 | TypeScript ne vérifie plus rien quand le programme tourne |
| Parler à la base                     | Prisma              | Des requêtes typées et des migrations suivies             |
| Garder les données                   | PostgreSQL          | Une base relationnelle solide                             |
| Protéger les réponses de l'API       | Helmet              | Des en-têtes de sécurité                                  |
| Tester l'API                         | Vitest et Supertest | Vérifier chaque route avec une commande                   |
| Servir le site en production         | nginx               | Un serveur web fait pour envoyer des fichiers             |
| Lancer le même projet partout        | Docker              | Les mêmes versions sur chaque machine                     |
| Garder un code homogène              | oxlint et Prettier  | Des règles identiques pour tous les fichiers              |
| Vérifier chaque envoi sur GitHub     | GitHub Actions      | Tout est revérifié sur une machine neuve                  |

## Bonnes pratiques appliquées

### Propre

- Une responsabilité par fichier : la route répond, le service lit la base, Prisma tient la connexion
- Calculs et recherche séparés de l'affichage
- Prix en centimes, pour éviter les erreurs d'arrondi
- Versions exactes pour l'API et pour les images Docker

### Fonctionnelle

- 14 tests automatiques de l'API, sur une base séparée
- Format, lint, builds et tests relancés automatiquement à chaque envoi sur GitHub
- Chaque situation prévue : chargement, panne, catalogue vide, recherche sans résultat
- Une panne de l'API ne vide jamais le panier
- Structure de la base modifiée uniquement par des migrations

### Sûre

- Aucun mot de passe dans Git ni dans les images Docker
- Configuration vérifiée au démarrage
- Erreurs sans détail interne pour le visiteur
- Conteneurs de l'API et du site lancés sans droits d'administration
- Bibliothèques comparées aux failles connues à chaque envoi sur GitHub (`npm audit`)

### Scalable

- L'API ne garde rien en mémoire entre deux requêtes : vérifié avec trois exemplaires derrière nginx
- Configuration séparée du code : le même code tourne sur la machine et dans Docker
- Images de production allégées : seulement ce qui sert à faire tourner l'application
- Fichiers du site gardés par le navigateur, avec un nom qui change à chaque version

## Fonctionnalités

### Le site

- [x] Afficher les produits sous forme de cartes, avec image, nom et prix
- [x] Ajouter un produit au panier
- [x] Afficher le panier avec les quantités
- [x] Retirer un produit du panier
- [x] Calculer le total du panier
- [x] Créer une barre de navigation
- [x] Créer une bannière d'accueil (hero)
- [x] Rechercher un produit
- [x] Rendre la boutique jolie avec Tailwind
- [x] Garder le panier quand on recharge la page
- [x] Ajouter un pied de page (footer)
- [x] Lire les produits depuis l'API
- [x] Afficher un message pendant le chargement et en cas de panne

### L'API et la base

- [x] Donner la liste des produits
- [x] Donner un seul produit, ou une erreur claire
- [x] Vérifier que l'API répond
- [x] Créer la table et enregistrer les 12 produits

### Le lancement

- [x] Lancer la base, l'API et le site avec Docker Compose
- [x] Mode développement, avec rechargement automatique
- [x] Mode production, avec nginx
- [x] Mise en ligne sur un serveur sécurisé, en HTTPS : https://boutique.ghnadia.fr
- [x] Vérification automatique de chaque envoi sur GitHub (intégration continue)

## La suite

- [ ] Enregistrer des commandes, avec un total calculé par le serveur
- [x] Mettre la boutique en ligne

## Limites connues

- La liste des produits est envoyée en entier : il faudra la découper en pages si le catalogue grandit
- Les fonctions du site n'ont pas encore de tests

## Hors projet

- Pas de vrai paiement
