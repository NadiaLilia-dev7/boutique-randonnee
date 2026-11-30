import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";

describe("app", () => {
  it("answers on /api/health", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });

  it("returns 404 in JSON for an unknown URL", async () => {
    const response = await request(app).get("/api/nope");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Not found" });
  });

  it("returns 400 without details for an unreadable URL", async () => {
    const response = await request(app).get("/api/products/%E0%A4%A");

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "Invalid request" });
  });

  it("sets the security headers", async () => {
    const response = await request(app).get("/api/health");

    expect(response.headers["x-powered-by"]).toBeUndefined();
    expect(response.headers["content-security-policy"]).toBeDefined();
  });
});
