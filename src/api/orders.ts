import type { CartItem } from "../types/cart";
import type { Order } from "../types/order";

function isOrder(data: unknown): data is Order {
  return (
    typeof data === "object" &&
    data !== null &&
    "id" in data &&
    typeof data.id === "number" &&
    "totalInCents" in data &&
    typeof data.totalInCents === "number"
  );
}

export async function createOrder(cart: CartItem[]): Promise<Order> {
  const response = await fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items: cart }),
  });

  if (!response.ok) {
    throw new Error(`POST /api/orders failed: ${response.status}`);
  }

  const data: unknown = await response.json();

  if (!isOrder(data)) {
    throw new Error("POST /api/orders did not return an order");
  }

  return data;
}
