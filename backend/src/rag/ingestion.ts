import { randomUUID } from "node:crypto";

import { prisma } from "../config/db.js";
import { AppError } from "../utils/app-error.js";
import { extractPdfText } from "./pdf-extractor.js";
import { chunkPages } from "./chunker.js";
import { generateEmbeddings } from "./embedding.js";

interface IngestionInput {
  documentId: string;
  versionId: string;
  userId: string;
  buffer: Buffer;
}

export async function ingestDocument(input: IngestionInput) {
  const { documentId, versionId, userId, buffer } = input;

  try {
    // 1. Extract PDF text.
    const extracted = await extractPdfText(buffer);

    // 2. Generate page-aware chunks.
    const chunks = chunkPages(extracted.pages);

    if (chunks.length === 0) {
      throw new AppError("No usable text found in document", 422);
    }

    // 3. Generate embeddings outside the transaction.
    const embeddings = await generateEmbeddings(
      chunks.map((chunk) => chunk.content),
    );

    if (embeddings.length !== chunks.length) {
      throw new Error("Chunk and embedding count mismatch");
    }

    // 4. Store chunks and activate the version atomically.
    await prisma.$transaction(
      async (tx) => {
        const document = await tx.document.findFirst({
          where: {
            id: documentId,
            userId,
          },
          select: {
            id: true,
            activeVersionId: true,
          },
        });

        if (!document) {
          throw new AppError("Document not found", 404);
        }

        const version = await tx.documentVersion.findFirst({
          where: {
            id: versionId,
            documentId,
            status: "PROCESSING",
          },
        });

        if (!version) {
          throw new AppError("Document version is unavailable", 409);
        }

        for (const [index, chunk] of chunks.entries()) {
          const vector = `[${embeddings[index].join(",")}]`;

          await tx.$executeRaw`
            INSERT INTO "DocumentChunk" (
              "id",
              "documentVersionId",
              "chunkIndex",
              "pageNumber",
              "content",
              "embedding",
              "createdAt"
            )
            VALUES (
              ${randomUUID()},
              ${versionId},
              ${chunk.chunkIndex},
              ${chunk.pageNumber},
              ${chunk.content},
              ${vector}::vector,
              NOW()
            )
          `;
        }

        await tx.documentVersion.update({
          where: {
            id: versionId,
          },
          data: {
            status: "READY",
            pageCount: extracted.pageCount,
            error: null,
          },
        });

        // Only activate the initial version.
        // Replacement logic will be implemented separately.
        const activated = await tx.document.updateMany({
          where: {
            id: documentId,
            userId,
            activeVersionId: null,
          },
          data: {
            activeVersionId: versionId,
          },
        });

        if (activated.count !== 1) {
          throw new AppError("Document already has an active version", 409);
        }
      },
      {
        maxWait: 10_000,
        timeout: 60_000,
      },
    );

    return {
      documentId,
      versionId,
      pageCount: extracted.pageCount,
      chunkCount: chunks.length,
      status: "READY" as const,
    };
  } catch (error) {
    // Do not expose provider errors or document contents.
    const message =
      error instanceof AppError ? error.message : "Document processing failed";

    try {
      await prisma.documentVersion.updateMany({
        where: {
          id: versionId,
          documentId,
          status: "PROCESSING",
          document: {
            userId,
          },
        },
        data: {
          status: "FAILED",
          error: message,
        },
      });
    } catch {
      console.error("Failed to update ingestion status");
    }

    if (error instanceof AppError) {
      throw error;
    }

    if (process.env.NODE_ENV === "development") {
      console.error("Document ingestion failed:", error);
    } else {
      console.error(
        "Document ingestion failed:",
        error instanceof Error ? error.name : "UnknownError",
      );
    }

    throw new AppError(message, 500);
  }
}
