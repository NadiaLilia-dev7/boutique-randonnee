import type { Product } from "../types/product";

export const products: Product[] = [
  {
    id: 1,
    name: "Sac à dos",
    priceInCents: 4900,
    image: "https://picsum.photos/seed/backpack/400/300",
  },
  {
    id: 2,
    name: "Montre",
    priceInCents: 12000,
    image: "https://picsum.photos/seed/watch/400/300",
  },
  {
    id: 3,
    name: "Chaussure de randonnée",
    priceInCents: 18000,
    image: "https://picsum.photos/seed/hiking-shoes/400/300",
  },
  {
    id: 4,
    name: "Manteau imperméable",
    priceInCents: 58000,
    image: "https://picsum.photos/seed/raincoat/400/300",
  },
];
