import type { Product } from "../types/product";

export function filterProducts(
  products: Product[],
  searchTerm: string,
): Product[] {
  const search = searchTerm.trim().toLowerCase();
  return products.filter((product) =>
    product.name.toLowerCase().includes(search),
  );
}
