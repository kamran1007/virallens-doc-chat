import { getOpenAIClient } from "../config/openai.js";
import { env } from "../config/env.js";

const EMBEDDING_DIMENSIONS = 1536;
const BATCH_SIZE = 64;

export async function generateEmbeddings(
  texts: string[]
): Promise<number[][]> {
  if (texts.length === 0) {
    return [];
  }

  const openai = getOpenAIClient();

  const embeddings: number[][] = [];

  for (
    let start = 0;
    start < texts.length;
    start += BATCH_SIZE
  ) {
    const batch = texts.slice(
      start,
      start + BATCH_SIZE
    );

    const response = await openai.embeddings.create({
      model: env.EMBEDDING_MODEL,
      input: batch,
      dimensions: EMBEDDING_DIMENSIONS,
      encoding_format: "float",
    });

    const ordered = [...response.data].sort(
      (a, b) => a.index - b.index
    );

    if (ordered.length !== batch.length) {
      throw new Error(
        "Embedding response count mismatch"
      );
    }

    for (const [index, item] of ordered.entries()) {
      if (
        item.index !== index ||
        item.embedding.length !== EMBEDDING_DIMENSIONS ||
        !item.embedding.every(Number.isFinite)
      ) {
        throw new Error("Invalid embedding response");
      }

      embeddings.push(item.embedding);
    }
  }

  return embeddings;
}

export async function generateEmbedding(
  text: string
): Promise<number[]> {
  const embeddings = await generateEmbeddings([text]);

  if (!embeddings[0]) {
    throw new Error("Embedding generation failed");
  }

  return embeddings[0];
}