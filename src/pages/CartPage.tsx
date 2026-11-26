import Cart from "../components/Cart";
import type { CartItem } from "../types/cart";

interface CartPageProps {
  cart: CartItem[];
  onRemoveFromCart: (productId: number) => void;
}

function CartPage({ cart, onRemoveFromCart }: CartPageProps) {
  return (
    <section className="rounded-lg bg-white p-6 shadow-sm">
      <h1 className="text-3xl font-bold text-gray-900">Mon panier</h1>
      <Cart cart={cart} onRemoveFromCart={onRemoveFromCart} />
    </section>
  );
}

export default CartPage;
