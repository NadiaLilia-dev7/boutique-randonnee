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
      {cart.map((item) => (
        <li key={item.productId}>
          Produit {item.productId} × {item.quantity}
        </li>
      ))}
    </ul>
  );
}

export default Cart;
