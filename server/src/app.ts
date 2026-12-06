import express from "express";
import helmet from "helmet";
import { errorHandler, notFoundHandler } from "./middlewares/errors.js";
import { ordersRouter } from "./routes/orders.js";
import { productsRouter } from "./routes/products.js";

export const app = express();

app.use(helmet());
app.use(express.json({ limit: "10kb" }));

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/orders", ordersRouter);
app.use("/api/products", productsRouter);

app.use(notFoundHandler);
app.use(errorHandler);
