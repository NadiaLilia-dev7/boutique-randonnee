import { useState } from "react";
import { createOrder } from "../api/orders";
import Cart from "../components/Cart";
import OrderConfirmation from "../components/OrderConfirmation";
import type { ProductsStatus } from "../hooks/useProducts";
import type { CartItem } from "../types/cart";
import type { Order, OrderStatus } from "../types/order";
import type { Product } from "../types/product";

interface CartPageProps {
  cart: CartItem[];
  products: Product[];
  status: ProductsStatus;
  onRemoveFromCart: (productId: number) => void;
  onClearCart: () => void;
}

function CartPage({
  cart,
  products,
  status,
  onRemoveFromCart,
  onClearCart,
}: CartPageProps) {
  const [orderStatus, setOrderStatus] = useState<OrderStatus>("idle");
  const [order, setOrder] = useState<Order | null>(null);

  async function placeOrder() {
    setOrderStatus("sending");
    try {
      const newOrder = await createOrder(cart);
      setOrder(newOrder);
      setOrderStatus("idle");
      onClearCart();
    } catch (error) {
      console.error(error);
      setOrderStatus("error");
    }
  }

  return (
    <section className="mx-auto max-w-3xl rounded-2xl bg-white p-6 shadow-sm ring-1 ring-stone-200 sm:p-8">
      <h1 className="text-3xl font-bold text-stone-900">Mon panier</h1>
      {order ? (
        <OrderConfirmation order={order} />
      ) : (
        <Cart
          cart={cart}
          products={products}
          status={status}
          onRemoveFromCart={onRemoveFromCart}
          orderStatus={orderStatus}
          onOrder={placeOrder}
        />
      )}
    </section>
  );
}

export default CartPage;
