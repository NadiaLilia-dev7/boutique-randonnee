import type { Product } from "../types/product";

export const products: Product[] = [
  {
    id: 1,
    name: "Sac à dos",
    priceInCents: 4900,
    image: "/images/products/backpack.jpg",
  },
  {
    id: 2,
    name: "Montre",
    priceInCents: 12000,
    image: "/images/products/watch.jpg",
  },
  {
    id: 3,
    name: "Chaussure de randonnée",
    priceInCents: 18000,
    image: "/images/products/hiking-shoes.jpg",
  },
  {
    id: 4,
    name: "Veste imperméable",
    priceInCents: 3500,
    image: "/images/products/rain-jacket.jpg",
  },
];
