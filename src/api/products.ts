import type { Product } from "../types/product";

export async function fetchProducts(): Promise<Product[]> {
  const response = await fetch("/api/products");

  if (!response.ok) {
    throw new Error(`GET /api/products failed: ${response.status}`);
  }

  const data: unknown = await response.json();

  if (!Array.isArray(data)) {
    throw new Error("GET /api/products did not return a list");
  }

  return data;
}
