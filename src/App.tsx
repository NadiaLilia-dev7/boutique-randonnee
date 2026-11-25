import { useState } from "react";
import ProductCard from "./components/ProductCard";
import { products } from "./data/products";
import type { CartItem } from "./types/cart";
import { getCartCount } from "./utils/cart";

function App() {
  const [cart, setCart] = useState<CartItem[]>([]);

  function addToCart(productId: number) {
    setCart([...cart, { productId: productId, quantity: 1 }]);
  }
  const cartCount = getCartCount(cart);

  return (
    <main className="min-h-screen bg-gray-50 p-8">
      <header className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900"> Boutique </h1>
        <p className="text-gray-700">Panier ({cartCount})</p>
      </header>
      <ul className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} onAddToCart={addToCart} />
          </li>
        ))}
      </ul>
    </main>
  );
}

export default App;
