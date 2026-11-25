import { products } from "../data/products";
import type { CartItem } from "../types/cart";

interface CartProps {
  cart: CartItem[];
}

function Cart({ cart }: CartProps) {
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
          <li key={item.productId}>
            {product.name} × {item.quantity}
          </li>
        );
      })}
    </ul>
  );
}

export default Cart;
