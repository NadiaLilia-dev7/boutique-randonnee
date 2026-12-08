import type { OrderStatus } from "../types/order";

interface OrderButtonProps {
  orderStatus: OrderStatus;
  hasUnavailableProduct: boolean;
  onOrder: () => void;
}

function OrderButton({
  orderStatus,
  hasUnavailableProduct,
  onOrder,
}: OrderButtonProps) {
  return (
    <div className="mt-6">
      <button
        type="button"
        onClick={onOrder}
        disabled={orderStatus === "sending" || hasUnavailableProduct}
        className="w-full rounded-full bg-brand-500 px-6 py-3 font-semibold text-brand-950 transition-colors hover:bg-brand-400 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {orderStatus === "sending" ? "Envoi en cours..." : "Commander"}
      </button>
      {hasUnavailableProduct && (
        <p className="mt-3 text-center text-sm text-stone-600">
          Retire les produits indisponibles pour commander.
        </p>
      )}
      {orderStatus === "error" && (
        <p role="alert" className="mt-3 text-center text-red-700">
          La commande n'a pas pu être enregistrée. Réessaie dans quelques
          instants.
        </p>
      )}
    </div>
  );
}

export default OrderButton;
