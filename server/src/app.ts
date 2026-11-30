import express from "express";
import helmet from "helmet";
import { errorHandler, notFoundHandler } from "./middlewares/errors.js";
import { productsRouter } from "./routes/products.js";

export const app = express();

app.use(helmet());

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/products", productsRouter);

app.use(notFoundHandler);
app.use(errorHandler);
