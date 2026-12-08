import { Link } from "react-router";
import type { Order } from "../types/order";
import { formatPrice } from "../utils/formatPrice";

interface OrderConfirmationProps {
  order: Order;
}

function OrderConfirmation({ order }: OrderConfirmationProps) {
  return (
    <div role="status" className="mt-8 text-center">
      <p className="text-lg font-semibold text-stone-900">
        Merci ! Ta commande n° {order.id} est enregistrée.
      </p>
      <p className="mt-2 text-stone-600">
        Total : {formatPrice(order.totalInCents)}
      </p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-full bg-brand-500 px-6 py-2 text-sm font-semibold text-brand-950 transition-colors hover:bg-brand-400"
      >
        Continuer mes achats
      </Link>
    </div>
  );
}

export default OrderConfirmation;
