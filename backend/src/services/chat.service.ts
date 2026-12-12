import { Prisma } from "@prisma/client";

import { prisma } from "../config/db.js";
import { AppError } from "../utils/app-error.js";

import {
  retrieveRelevantChunks,
  retrieveSummaryChunks,
} from "../rag/retrieval.js";

import { detectRagIntent } from "../rag/intent.js";
import { generateAnswer } from "../rag/generation.js";

import type {
  ChatRequestInput,
} from "../schemas/chat.schema.js";

interface AskQuestionInput extends ChatRequestInput {
  userId: string;
}

export async function askQuestion(
  input: AskQuestionInput
) {
  const {
    userId,
    question,
    conversationId,
    documentIds,
  } = input;

  // Verify conversation ownership.
  if (conversationId) {
    const conversation =
      await prisma.conversation.findFirst({
        where: {
          id: conversationId,
          userId,
        },
        select: {
          id: true,
        },
      });

    if (!conversation) {
      throw new AppError(
        "Conversation not found",
        404
      );
    }
  }

  // Verify selected document ownership.
  if (documentIds) {
    const uniqueIds = [...new Set(documentIds)];

    const ownedDocuments =
      await prisma.document.count({
        where: {
          id: {
            in: uniqueIds,
          },
          userId,
        },
      });

    if (ownedDocuments !== uniqueIds.length) {
      throw new AppError(
        "One or more documents were not found",
        404
      );
    }
  }

  // Retrieve relevant document evidence.
  // Determine the retrieval strategy.
const intent = detectRagIntent(question);

const summary =
  intent === "DOCUMENT_SUMMARY"
    ? await retrieveSummaryChunks({
        userId,
        documentIds,
      })
    : null;

// Retrieve evidence using the appropriate strategy.
const chunks = summary
  ? summary.chunks
  : await retrieveRelevantChunks({
      userId,
      question,
      documentIds,
      topK: 6,
    });

// Generate a grounded answer.
const generated = await generateAnswer(
  question,
  chunks,
);

// Disclose partial document coverage.
if (summary?.sampled && generated.supported) {
  generated.answer =
    `**Document overview** — Based on ` +
    `${summary.chunks.length} representative chunks ` +
    `out of ${summary.totalChunks} available chunks. ` +
    `Some details may not be covered.\n\n` +
    generated.answer;
}

  // Save messages and citations atomically.
  const saved = await prisma.$transaction(
    async (tx) => {
      // Recheck retrieved evidence before persistence.
      if (chunks.length > 0) {
        const chunkIds = chunks.map(
          (chunk) => chunk.chunkId
        );

        const validChunks = await tx.$queryRaw<
          { id: string }[]
        >(Prisma.sql`
          SELECT dc."id"

          FROM "DocumentChunk" dc

          INNER JOIN "DocumentVersion" dv
            ON dv."id" = dc."documentVersionId"

          INNER JOIN "Document" d
            ON d."id" = dv."documentId"

          WHERE dc."id" IN (
            ${Prisma.join(chunkIds)}
          )

          AND d."userId" = ${userId}

          AND d."activeVersionId" = dv."id"

          AND dv."status" = 'READY'

          FOR SHARE OF d, dv, dc
        `);

        if (validChunks.length !== chunkIds.length) {
          throw new AppError(
            "Documents changed during processing. Please retry.",
            409
          );
        }
      }

      let currentConversationId = conversationId;

      if (currentConversationId) {
        const updated =
          await tx.conversation.updateMany({
            where: {
              id: currentConversationId,
              userId,
            },
            data: {
              updatedAt: new Date(),
            },
          });

        if (updated.count !== 1) {
          throw new AppError(
            "Conversation not found",
            404
          );
        }
      } else {
        const conversation =
          await tx.conversation.create({
            data: {
              userId,
              title: question.slice(0, 80),
            },
          });

        currentConversationId = conversation.id;
      }

      await tx.message.create({
        data: {
          conversationId: currentConversationId,
          role: "USER",
          content: question,
        },
      });

      const assistantMessage =
        await tx.message.create({
          data: {
            conversationId: currentConversationId,
            role: "ASSISTANT",
            content: generated.answer,

            citations: {
              create: generated.citations.map(
                (citation) => ({
                  chunkId: citation.chunkId,
                })
              ),
            },
          },
        });

      return {
        conversationId: currentConversationId,
        messageId: assistantMessage.id,
        createdAt: assistantMessage.createdAt,
      };
    },
     {
    maxWait: 10000,
    timeout: 30000,
  }
    
  );

  return {
    ...saved,
    answer: generated.answer,
    supported: generated.supported,
    citations: generated.citations,
  };
}

export async function getConversations(
  userId: string
) {
  return prisma.conversation.findMany({
    where: {
      userId,
    },

    orderBy: {
      updatedAt: "desc",
    },

    select: {
      id: true,
      title: true,
      createdAt: true,
      updatedAt: true,

      _count: {
        select: {
          messages: true,
        },
      },
    },

    take: 100,
  });
}

export async function getConversationById(
  userId: string,
  conversationId: string
) {
  const conversation =
    await prisma.conversation.findFirst({
      where: {
        id: conversationId,
        userId,
      },

      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,

        messages: {
          orderBy: [
            { createdAt: "asc" },
            { id: "asc" },
          ],

          select: {
            id: true,
            role: true,
            content: true,
            createdAt: true,

            citations: {
              select: {
                chunk: {
                  select: {
                    id: true,
                    content: true,
                    pageNumber: true,

                    documentVersion: {
                      select: {
                        id: true,
                        version: true,
                        fileName: true,

                        document: {
                          select: {
                            id: true,
                            name: true,
                            userId: true,
                            activeVersionId: true,
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

  if (!conversation) {
    throw new AppError(
      "Conversation not found",
      404
    );
  }

  const messages = conversation.messages.map(
    (message) => {
      // Reject stale or unauthorized source references.
      for (const citation of message.citations) {
        const version =
          citation.chunk.documentVersion;

        if (
          version.document.userId !== userId ||
          version.document.activeVersionId !== version.id
        ) {
          throw new AppError(
            "Conversation contains outdated sources",
            409
          );
        }
      }

      const orderedCitations = [
        ...message.citations,
      ].sort((a, b) =>
        a.chunk.id.localeCompare(b.chunk.id)
      );

      return {
        id: message.id,
        role: message.role,
        content: message.content,
        createdAt: message.createdAt,

        citations: orderedCitations.map(
          (citation, index) => {
            const chunk = citation.chunk;
            const version = chunk.documentVersion;

            return {
              source: index + 1,
              chunkId: chunk.id,
              documentId: version.document.id,
              documentVersionId: version.id,
              documentName: version.document.name,
              fileName: version.fileName,
              version: version.version,
              pageNumber: chunk.pageNumber,
              excerpt: chunk.content,
            };
          }
        ),
      };
    }
  );

  return {
    id: conversation.id,
    title: conversation.title,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
    messages,
  };
}

export async function deleteConversation(
  userId: string,
  conversationId: string
) {
  const deleted =
    await prisma.conversation.deleteMany({
      where: {
        id: conversationId,
        userId,
      },
    });

  if (deleted.count === 0) {
    throw new AppError(
      "Conversation not found",
      404
    );
  }

  return {
    id: conversationId,
  };
}