import type { CartItem } from "../types/cart";

export function getCartCount(cart: CartItem[]): number {
  return cart.reduce((total, item) => total + item.quantity, 0);
}

export function addItemToCart(cart: CartItem[], productId: number): CartItem[] {
  const existingItem = cart.find((item) => item.productId === productId);

  if (existingItem) {
    return cart.map((item) => {
      if (item.productId === productId) {
        return { ...item, quantity: item.quantity + 1 };
      }
      return item;
    });
  }
  return [...cart, { productId: productId, quantity: 1 }];
}

export function removeItemFromCart(
  cart: CartItem[],
  productId: number,
): CartItem[] {
  return cart.filter((item) => item.productId !== productId);
}
