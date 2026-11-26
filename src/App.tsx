import { useState } from "react";
import { Route, Routes } from "react-router";
import NavBar from "./components/NavBar";
import CartPage from "./pages/CartPage";
import HomePage from "./pages/HomePage";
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
    <div className="min-h-screen bg-gray-50">
      <NavBar cartCount={cartCount} />
      <main className="mx-auto max-w-6xl p-8">
        <Routes>
          <Route path="/" element={<HomePage onAddToCart={addToCart} />} />
          <Route
            path="/panier"
            element={<CartPage cart={cart} onRemoveFromCart={removeFromCart} />}
          />
        </Routes>
      </main>
    </div>
  );
}

export default App;
