import ProductCard from "../components/ProductCard";
import Hero from "../components/Hero";
import StatusMessage from "../components/StatusMessage";
import type { ProductsStatus } from "../hooks/useProducts";
import type { Product } from "../types/product";
import { useState } from "react";
import { filterProducts } from "../utils/filterProducts";

interface HomePageProps {
  products: Product[];
  status: ProductsStatus;
  onAddToCart: (productId: number) => void;
}

function HomePage({ products, status, onAddToCart }: HomePageProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const filteredProducts = filterProducts(products, searchTerm);
  return (
    <>
      <Hero />
      <section className="mt-16">
        <h2 className="text-center text-3xl font-bold text-stone-900">
          Nos produits
        </h2>

        <label htmlFor="search" className="sr-only">
          Rechercher un produit
        </label>
        <div className="relative mx-auto mt-6 w-full sm:w-120">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-stone-400"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            id="search"
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Rechercher un produit…"
            className="w-full rounded-full border border-stone-300 bg-white py-2.5 pr-4 pl-11 shadow-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 focus:outline-none"
          />
        </div>

        <ul className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {filteredProducts.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} onAddToCart={onAddToCart} />
            </li>
          ))}
        </ul>
        {status !== "success" && <StatusMessage status={status} />}
        {status === "success" && products.length === 0 && (
          <p className="mt-6 text-center text-stone-600">
            Aucun produit n'est disponible pour le moment.
          </p>
        )}
        {products.length > 0 && filteredProducts.length === 0 && (
          <p className="mt-6 text-center text-stone-600">
            Aucun produit ne correspond à ta recherche.
          </p>
        )}
      </section>
    </>
  );
}

export default HomePage;
