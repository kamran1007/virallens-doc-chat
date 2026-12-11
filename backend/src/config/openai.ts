import OpenAI from "openai";

import { env } from "./env.js";
import { AppError } from "../utils/app-error.js";

let client: OpenAI | undefined;

export function getOpenAIClient(): OpenAI {
  if (!env.OPENAI_API_KEY?.trim()) {
    throw new AppError(
      "OpenAI API key is not configured",
      503
    );
  }

  if (!client) {
    client = new OpenAI({
      apiKey: env.OPENAI_API_KEY,
      timeout: 60_000,
      maxRetries: 2,
    });
  }

  return client;
}