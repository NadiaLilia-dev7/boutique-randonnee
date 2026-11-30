import { useEffect, useState } from "react";
import { fetchProducts } from "../api/products";
import type { Product } from "../types/product";

export type ProductsStatus = "loading" | "success" | "error";

export function useProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [status, setStatus] = useState<ProductsStatus>("loading");

  useEffect(() => {
    // StrictMode runs this effect twice in development: the first response must be ignored.
    let ignore = false;

    async function loadProducts() {
      try {
        const loadedProducts = await fetchProducts();

        if (!ignore) {
          setProducts(loadedProducts);
          setStatus("success");
        }
      } catch (error) {
        if (!ignore) {
          console.error(error);
          setStatus("error");
        }
      }
    }

    loadProducts();

    return () => {
      ignore = true;
    };
  }, []);

  return { products, status };
}
