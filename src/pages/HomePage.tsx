import ProductCard from "../components/ProductCard";
import { products } from "../data/products";
import Hero from "../components/Hero";
import { useState } from "react";
import { filterProducts } from "../utils/filterProducts";

interface HomePageProps {
  onAddToCart: (productId: number) => void;
}

function HomePage({ onAddToCart }: HomePageProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const filteredProducts = filterProducts(products, searchTerm);
  return (
    <>
      <Hero />
      <section className="mt-12">
        <h2 className="text-center text-3xl font-bold text-gray-900">
          Nos produits
        </h2>

        <label htmlFor="search" className="sr-only">
          Rechercher un produit
        </label>
        <input
          id="search"
          type="search"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder="Rechercher un produit…"
          className="mx-auto mt-4 block w-full rounded-md border border-gray-300 bg-white px-4 py-2 sm:w-120"
        />

        <ul className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {filteredProducts.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} onAddToCart={onAddToCart} />
            </li>
          ))}
        </ul>
        {filteredProducts.length === 0 && (
          <p className="mt-6 text-center text-gray-600">
            Aucun produit ne correspond à ta recherche.
          </p>
        )}
      </section>
    </>
  );
}

export default HomePage;
