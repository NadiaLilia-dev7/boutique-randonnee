import type { CartItem } from "../types/cart";
import type { Product } from "../types/product";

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

export function getLineTotal(product: Product, quantity: number): number {
  return product.priceInCents * quantity;
}

export function getCartTotal(cart: CartItem[], products: Product[]): number {
  return cart.reduce((total, item) => {
    const product = products.find((p) => p.id === item.productId);

    if (!product) {
      return total;
    }

    return total + getLineTotal(product, item.quantity);
  }, 0);
}
