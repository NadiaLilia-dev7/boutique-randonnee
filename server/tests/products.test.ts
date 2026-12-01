import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/prisma.js";

const backpack = {
  id: 1,
  name: "Sac à dos",
  priceInCents: 4900,
  image: "/images/products/backpack.jpg",
};
const watch = {
  id: 2,
  name: "Montre",
  priceInCents: 12000,
  image: "/images/products/watch.jpg",
};

beforeEach(async () => {
  await prisma.product.createMany({ data: [watch, backpack] });
});

describe("GET /api/products", () => {
  it("returns all products sorted by id", async () => {
    const response = await request(app).get("/api/products");

    expect(response.status).toBe(200);
    expect(response.body).toEqual([backpack, watch]);
  });

  it("returns an empty list when there are no products", async () => {
    await prisma.product.deleteMany();

    const response = await request(app).get("/api/products");

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });
});

describe("GET /api/products/:id", () => {
  it("returns the product", async () => {
    const response = await request(app).get("/api/products/2");

    expect(response.status).toBe(200);
    expect(response.body).toEqual(watch);
  });

  it("returns 404 when the product does not exist", async () => {
    const response = await request(app).get("/api/products/999");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Product not found" });
  });

  it.each(["abc", "0", "-1", "1.5", "2147483648"])(
    "returns 400 for the id %s",
    async (id) => {
      const response = await request(app).get(`/api/products/${id}`);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: "Invalid product id" });
    },
  );
});

describe("errors", () => {
  it("hides the details of an unexpected error", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    vi.spyOn(prisma.product, "findMany").mockRejectedValueOnce(
      new Error("secret detail"),
    );

    const response = await request(app).get("/api/products");

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: "Internal server error" });
    expect(consoleError).toHaveBeenCalled();
  });
});
