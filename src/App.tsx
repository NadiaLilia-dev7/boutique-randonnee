import { useEffect, useState } from "react";
import { Route, Routes } from "react-router";
import Footer from "./components/Footer";
import NavBar from "./components/NavBar";
import { useProducts } from "./hooks/useProducts";
import CartPage from "./pages/CartPage";
import HomePage from "./pages/HomePage";
import type { CartItem } from "./types/cart";
import { addItemToCart, getCartCount, removeItemFromCart } from "./utils/cart";
import { loadCart, saveCart } from "./utils/cartStorage";

function App() {
  const { products, status } = useProducts();
  const [cart, setCart] = useState<CartItem[]>(loadCart);
  useEffect(() => {
    saveCart(cart);
  }, [cart]);

  function addToCart(productId: number) {
    setCart(addItemToCart(cart, productId));
  }

  function removeFromCart(productId: number) {
    setCart(removeItemFromCart(cart, productId));
  }

  function clearCart() {
    setCart([]);
  }

  const cartCount = getCartCount(cart);

  return (
    <div className="flex min-h-screen flex-col bg-stone-50 text-stone-900">
      <NavBar cartCount={cartCount} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8">
        <Routes>
          <Route
            path="/"
            element={
              <HomePage
                products={products}
                status={status}
                onAddToCart={addToCart}
              />
            }
          />
          <Route
            path="/panier"
            element={
              <CartPage
                cart={cart}
                products={products}
                status={status}
                onRemoveFromCart={removeFromCart}
                onClearCart={clearCart}
              />
            }
          />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default App;
