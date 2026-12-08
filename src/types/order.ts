export interface Order {
  id: number;
  totalInCents: number;
}

export type OrderStatus = "idle" | "sending" | "error";
