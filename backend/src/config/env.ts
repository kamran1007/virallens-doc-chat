import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  PORT: z.coerce.number().int().positive().default(8000),

  DATABASE_URL: z.string().min(1),

  JWT_SECRET: z.string().min(32),

  JWT_EXPIRES_IN: z.string().default("7d"),

  OPENAI_API_KEY: z.string().optional(),

  EMBEDDING_MODEL: z.string().default("text-embedding-3-small"),

  CHAT_MODEL: z.string().min(1).default("gpt-4o-mini"),

  FRONTEND_URL: z.string().url().default("http://localhost:3000"),

  MAX_FILE_SIZE_MB: z.coerce.number().positive().default(25),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error(
    "Invalid environment configuration:",
    result.error.flatten().fieldErrors
  );

  process.exit(1);
}

export const env = result.data;