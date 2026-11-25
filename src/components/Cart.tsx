import { products } from "../data/products";
import type { CartItem } from "../types/cart";

interface CartProps {
  cart: CartItem[];
  onRemoveFromCart: (productId: number) => void;
}

function Cart({ cart, onRemoveFromCart }: CartProps) {
  if (cart.length === 0) {
    return <p className="mt-4 text-gray-700">Ton panier est vide.</p>;
  }

  return (
    <ul className="mt-4 space-y-2">
      {cart.map((item) => {
        const product = products.find((p) => p.id === item.productId);

        if (!product) {
          return null;
        }

        return (
          <li
            key={item.productId}
            className="flex items-center justify-between"
          >
            <span>
              {product.name} × {item.quantity}
            </span>
            <button
              type="button"
              onClick={() => onRemoveFromCart(item.productId)}
              className="text-sm text-red-600 hover:underline"
            >
              Retirer
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default Cart;
