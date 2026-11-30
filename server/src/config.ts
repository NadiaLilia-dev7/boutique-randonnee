import { z } from "zod";

const envSchema = z.object({
  HOST: z.ipv4(),
  PORT: z.coerce.number().int().min(1).max(65535),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

const result = envSchema.safeParse(process.env);
if (!result.success) {
  throw new Error(`Invalid configuration:\n${z.prettifyError(result.error)}`);
}

export const config = result.data;
