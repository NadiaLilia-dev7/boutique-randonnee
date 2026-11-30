import { execFileSync } from "node:child_process";

export default function applyMigrations() {
  execFileSync("npx", ["prisma", "migrate", "deploy"]);
}
