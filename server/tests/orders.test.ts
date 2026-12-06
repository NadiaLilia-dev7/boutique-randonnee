import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/prisma.js";

beforeEach(async () => {
  await prisma.product.createMany({
    data: [
      { id: 1, name: "Sac à dos", priceInCents: 4900, image: "/backpack.jpg" },
      { id: 2, name: "Montre", priceInCents: 12000, image: "/watch.jpg" },
    ],
  });
});

describe("POST /api/orders", () => {
  it("saves the order with the total computed by the server", async () => {
    const response = await request(app)
      .post("/api/orders")
      .send({
        items: [
          { productId: 1, quantity: 2, priceInCents: 1 },
          { productId: 2, quantity: 1 },
        ],
      });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: 1,
      createdAt: expect.any(String),
      totalInCents: 21800,
    });

    const lines = await prisma.orderItem.findMany({
      orderBy: { productId: "asc" },
    });
    expect(lines).toEqual([
      { id: 1, orderId: 1, productId: 1, quantity: 2, unitPriceInCents: 4900 },
      { id: 2, orderId: 1, productId: 2, quantity: 1, unitPriceInCents: 12000 },
    ]);
  });

  it.each([
    ["no items", {}],
    ["an empty cart", { items: [] }],
    ["a quantity of 0", { items: [{ productId: 1, quantity: 0 }] }],
    ["a decimal quantity", { items: [{ productId: 1, quantity: 1.5 }] }],
    ["an id as text", { items: [{ productId: "1", quantity: 1 }] }],
    [
      "the same product twice",
      {
        items: [
          { productId: 1, quantity: 1 },
          { productId: 1, quantity: 2 },
        ],
      },
    ],
  ])("returns 400 for %s", async (_case, body) => {
    const response = await request(app).post("/api/orders").send(body);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "Invalid order" });
    expect(await prisma.order.count()).toBe(0);
  });

  it("returns 400 and saves nothing when a product does not exist", async () => {
    const response = await request(app)
      .post("/api/orders")
      .send({
        items: [
          { productId: 1, quantity: 1 },
          { productId: 999, quantity: 1 },
        ],
      });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "Unknown product" });
    expect(await prisma.order.count()).toBe(0);
  });

  it("returns 400 for unreadable JSON", async () => {
    const response = await request(app)
      .post("/api/orders")
      .set("Content-Type", "application/json")
      .send('{"items": [');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "Invalid request" });
  });
});
