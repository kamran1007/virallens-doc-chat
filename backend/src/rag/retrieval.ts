import { Prisma } from "@prisma/client";

import { prisma } from "../config/db.js";
import { AppError } from "../utils/app-error.js";
import { generateEmbedding } from "./embedding.js";

export interface RetrievedChunk {
  chunkId: string;
  documentId: string;
  documentVersionId: string;
  documentName: string;
  fileName: string;
  version: number;
  pageNumber: number;
  chunkIndex: number;
  content: string;
  similarity: number;
}

interface RetrievalInput {
  userId: string;
  question: string;
  documentIds?: string[];
  topK?: number;
}

const DEFAULT_TOP_K = 6;
const MAX_TOP_K = 20;
const MIN_SIMILARITY = 0.25;

export async function retrieveRelevantChunks(
  input: RetrievalInput
): Promise<RetrievedChunk[]> {
  const {
    userId,
    question,
    documentIds,
    topK = DEFAULT_TOP_K,
  } = input;

  const normalizedQuestion = question.trim();

  if (!normalizedQuestion) {
    throw new AppError("Question is required", 400);
  }

  if (normalizedQuestion.length > 4000) {
    throw new AppError("Question is too long", 400);
  }

  if (
    !Number.isInteger(topK) ||
    topK < 1 ||
    topK > MAX_TOP_K
  ) {
    throw new AppError("Invalid retrieval limit", 400);
  }

  if (documentIds && documentIds.length === 0) {
    return [];
  }

  // Avoid unnecessary API calls if no searchable
  // documents are available.
  const availableDocuments = await prisma.document.count({
    where: {
      userId,
      activeVersion: {
        is: {
          status: "READY",
        },
      },
      ...(documentIds
        ? { id: { in: documentIds } }
        : {}),
    },
  });

  if (availableDocuments === 0) {
    return [];
  }

  // Generate an embedding for the question.
  const embedding = await generateEmbedding(
    normalizedQuestion
  );

  const vector = `[${embedding.join(",")}]`;

  // Optional document selection filter.
  const documentFilter = documentIds
    ? Prisma.sql`
        AND d."id" IN (${Prisma.join(documentIds)})
      `
    : Prisma.empty;

  const results = await prisma.$queryRaw<
    RetrievedChunk[]
  >(Prisma.sql`
    SELECT
      dc."id" AS "chunkId",
      d."id" AS "documentId",
      dv."id" AS "documentVersionId",
      d."name" AS "documentName",
      dv."fileName" AS "fileName",
      dv."version" AS "version",
      dc."pageNumber" AS "pageNumber",
      dc."chunkIndex" AS "chunkIndex",
      dc."content" AS "content",

      1 - (
        dc."embedding" <=> ${vector}::vector
      ) AS "similarity"

    FROM "DocumentChunk" dc

    INNER JOIN "DocumentVersion" dv
      ON dv."id" = dc."documentVersionId"

    INNER JOIN "Document" d
      ON d."id" = dv."documentId"

    WHERE d."userId" = ${userId}

      AND d."activeVersionId" = dv."id"

      AND dv."status" = 'READY'

      ${documentFilter}

      AND 1 - (
        dc."embedding" <=> ${vector}::vector
      ) >= ${MIN_SIMILARITY}

    ORDER BY
      dc."embedding" <=> ${vector}::vector ASC,
      dc."id" ASC

    LIMIT ${topK}
  `);

  return results;
}