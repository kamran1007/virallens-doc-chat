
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
        // Lock the document to prevent concurrent activation
        // or deletion while ingestion is being finalized.
        const documents = await tx.$queryRaw<
          {
            id: string;
            activeVersionId: string | null;
          }[]
        >`
          SELECT
            "id",
            "activeVersionId"
          FROM "Document"
          WHERE "id" = ${documentId}
            AND "userId" = ${userId}
          FOR UPDATE
        `;

        const document = documents[0];

        if (!document) {
          throw new AppError("Document not found", 404);
        }

        const version = await tx.documentVersion.findFirst({
          where: {
            id: versionId,
            documentId,
            status: "PROCESSING",
          },
          select: {
            id: true,
            version: true,
          },
        });

        if (!version) {
          throw new AppError(
            "Document version is unavailable",
            409,
          );
        }

        // 5. Prevent older versions from replacing newer ones.
        if (document.activeVersionId) {
          const activeVersion =
            await tx.documentVersion.findFirst({
              where: {
                id: document.activeVersionId,
                documentId,
              },
              select: {
                version: true,
              },
            });

          if (!activeVersion) {
            throw new AppError(
              "Invalid active document version",
              409,
            );
          }

          if (activeVersion.version >= version.version) {
            throw new AppError(
              "A newer document version is already active",
              409,
            );
          }
        }

        // 6. Store document chunks and embeddings.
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

        // 7. Mark the new version as ready.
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

        // 8. Invalidate conversations citing older versions.
        if (document.activeVersionId) {
          await tx.conversation.deleteMany({
            where: {
              userId,
              messages: {
                some: {
                  citations: {
                    some: {
                      chunk: {
                        documentVersion: {
                          documentId,
                          id: {
                            not: versionId,
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          });
        }

        // 9. Activate the newly processed version.
        await tx.document.update({
          where: {
            id: documentId,
          },
          data: {
            activeVersionId: versionId,
          },
        });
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
    const message =
      error instanceof AppError
        ? error.message
        : "Document processing failed";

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

    // Avoid logging document contents or provider credentials.
    console.error(
      "Document ingestion failed:",
      error instanceof Error ? error.name : "UnknownError",
    );

    throw new AppError(message, 500);
  }
}
