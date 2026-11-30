import { prisma } from "../prisma.js";

export function getProducts() {
  return prisma.product.findMany({ orderBy: { id: "asc" } });
}

export function getProductById(id: number) {
  return prisma.product.findUnique({ where: { id } });
}
