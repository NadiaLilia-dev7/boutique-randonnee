import { Router } from "express";
import { z } from "zod";
import { createOrder, UnknownProductError } from "../services/orders.js";

const orderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.number().int().min(1).max(2147483647),
        quantity: z.number().int().min(1).max(99),
      }),
    )
    .min(1)
    .max(50)
    .refine(
      (items) =>
        new Set(items.map((item) => item.productId)).size === items.length,
    ),
});

export const ordersRouter = Router();

ordersRouter.post("/", async (req, res) => {
  const result = orderSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ error: "Invalid order" });
    return;
  }

  try {
    const order = await createOrder(result.data.items);
    res.status(201).json(order);
  } catch (error) {
    if (error instanceof UnknownProductError) {
      res.status(400).json({ error: "Unknown product" });
      return;
    }
    throw error;
  }
});
