import { Link } from "react-router";
import { products } from "../data/products";
import type { CartItem } from "../types/cart";
import { getCartTotal, getLineTotal } from "../utils/cart";
import { formatPrice } from "../utils/formatPrice";

interface CartProps {
  cart: CartItem[];
  onRemoveFromCart: (productId: number) => void;
}

function Cart({ cart, onRemoveFromCart }: CartProps) {
  if (cart.length === 0) {
    return (
      <div className="mt-8 text-center">
        <p className="text-stone-600">Ton panier est vide.</p>
        <Link
          to="/"
          className="mt-4 inline-block rounded-full bg-brand-500 px-6 py-2 text-sm font-semibold text-brand-950 transition-colors hover:bg-brand-400"
        >
          Voir les produits
        </Link>
      </div>
    );
  }
  const total = getCartTotal(cart, products);

  return (
    <>
      <ul className="mt-6 divide-y divide-stone-200">
        {cart.map((item) => {
          const product = products.find((p) => p.id === item.productId);

          if (!product) {
            return null;
          }

          return (
            <li key={item.productId} className="flex items-center gap-4 py-4">
              <img
                src={product.image}
                alt=""
                width={64}
                height={64}
                className="h-16 w-16 shrink-0 rounded-lg object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="font-medium text-stone-900">{product.name}</p>
                <p className="text-sm text-stone-500">
                  Quantité : {item.quantity}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <p className="font-semibold whitespace-nowrap text-stone-900">
                  {formatPrice(getLineTotal(product, item.quantity))}
                </p>
                <button
                  type="button"
                  onClick={() => onRemoveFromCart(item.productId)}
                  aria-label={`Retirer ${product.name}`}
                  className="text-sm text-red-600 hover:underline"
                >
                  Retirer
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-2 flex items-center justify-between border-t border-stone-200 pt-6">
        <p className="text-lg font-semibold text-stone-900">Total</p>
        <p className="text-2xl font-bold text-brand-700">
          {formatPrice(total)}
        </p>
      </div>
    </>
  );
}

export default Cart;
