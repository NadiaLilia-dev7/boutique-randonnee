import type { CartItem } from "../types/cart";

const CART_STORAGE_KEY = "cart";

export function saveCart(cart: CartItem[]): void {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
}

export function loadCart(): CartItem[] {
  const savedCart = localStorage.getItem(CART_STORAGE_KEY);

  if (savedCart === null) {
    return [];
  }

  try {
    const parsedCart: unknown = JSON.parse(savedCart);
    return Array.isArray(parsedCart) ? parsedCart : [];
  } catch {
    return [];
  }
}
