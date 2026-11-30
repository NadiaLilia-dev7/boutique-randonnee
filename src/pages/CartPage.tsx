import Cart from "../components/Cart";
import type { ProductsStatus } from "../hooks/useProducts";
import type { CartItem } from "../types/cart";
import type { Product } from "../types/product";

interface CartPageProps {
  cart: CartItem[];
  products: Product[];
  status: ProductsStatus;
  onRemoveFromCart: (productId: number) => void;
}

function CartPage({ cart, products, status, onRemoveFromCart }: CartPageProps) {
  return (
    <section className="mx-auto max-w-3xl rounded-2xl bg-white p-6 shadow-sm ring-1 ring-stone-200 sm:p-8">
      <h1 className="text-3xl font-bold text-stone-900">Mon panier</h1>
      <Cart
        cart={cart}
        products={products}
        status={status}
        onRemoveFromCart={onRemoveFromCart}
      />
    </section>
  );
}

export default CartPage;
