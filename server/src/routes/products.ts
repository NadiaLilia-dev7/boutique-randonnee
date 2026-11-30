import { Router } from "express";
import { z } from "zod";
import { getProductById, getProducts } from "../services/products.js";

const idSchema = z.coerce.number().int().min(1).max(2147483647);

export const productsRouter = Router();

productsRouter.get("/", async (_req, res) => {
  const products = await getProducts();
  res.json(products);
});

productsRouter.get("/:id", async (req, res) => {
  const result = idSchema.safeParse(req.params.id);
  if (!result.success) {
    res.status(400).json({ error: "Invalid product id" });
    return;
  }

  const product = await getProductById(result.data);
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(product);
});
