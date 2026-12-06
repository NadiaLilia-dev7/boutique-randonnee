import { afterAll, beforeEach } from "vitest";
import { prisma } from "../src/prisma.js";

beforeEach(async () => {
  const [row] = await prisma.$queryRaw<
    { name: string }[]
  >`SELECT current_database() AS name`;
  if (!row?.name.endsWith("_test")) {
    throw new Error("Tests stopped: this is not a test database");
  }

  await prisma.$executeRaw`TRUNCATE products, orders, order_items RESTART IDENTITY`;
});

afterAll(async () => {
  await prisma.$disconnect();
});
