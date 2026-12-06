import { prisma } from "../prisma.js";

export class UnknownProductError extends Error {}

interface OrderItemInput {
  productId: number;
  quantity: number;
}

export function createOrder(items: OrderItemInput[]) {
  return prisma.$transaction(async (tx) => {
    const products = await tx.product.findMany({
      where: { id: { in: items.map((item) => item.productId) } },
    });
    const prices = new Map(
      products.map((product) => [product.id, product.priceInCents]),
    );

    const lines = items.map((item) => {
      const unitPriceInCents = prices.get(item.productId);
      if (unitPriceInCents === undefined) {
        throw new UnknownProductError();
      }
      return { ...item, unitPriceInCents };
    });

    const totalInCents = lines.reduce(
      (total, line) => total + line.unitPriceInCents * line.quantity,
      0,
    );

    return tx.order.create({
      data: { totalInCents, items: { create: lines } },
    });
  });
}
