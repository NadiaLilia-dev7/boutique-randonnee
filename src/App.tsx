import { useState } from "react";
import ProductCard from "./components/ProductCard";
import Cart from "./components/Cart";
import { products } from "./data/products";
import type { CartItem } from "./types/cart";
import { addItemToCart, getCartCount, removeItemFromCart } from "./utils/cart";

function App() {
  const [cart, setCart] = useState<CartItem[]>([]);

  function addToCart(productId: number) {
    setCart(addItemToCart(cart, productId));
  }

  function removeFromCart(productId: number) {
    setCart(removeItemFromCart(cart, productId));
  }

  const cartCount = getCartCount(cart);

  return (
    <main className="min-h-screen bg-gray-50 p-8">
      <header className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900"> Boutique </h1>
        <p className="text-gray-700">Panier ({cartCount})</p>
      </header>

      <section className="mt-6 rounded-lg bg-white p-4 shadow-sm">
        <h2 className="text-xl font-semibold text-gray-900">Panier</h2>
        <Cart cart={cart} onRemoveFromCart={removeFromCart} />
      </section>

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
