import { createHash } from "node:crypto";

import { prisma } from "../config/db.js";
import { AppError } from "../utils/app-error.js";
import { ingestDocument } from "../rag/ingestion.js";

interface UploadDocumentParams {
  userId: string;
  file: Express.Multer.File;
  name?: string;
}

export async function uploadDocument(
  params: UploadDocumentParams
) {
  const { userId, file, name } = params;

  if (!file.buffer || file.buffer.length === 0) {
    throw new AppError("PDF file is empty", 400);
  }

  if (
    file.buffer.subarray(0, 5).toString() !== "%PDF-"
  ) {
    throw new AppError("Invalid PDF file", 400);
  }

  const fileHash = createHash("sha256")
    .update(file.buffer)
    .digest("hex");

  const fileName = file.originalname
    .replace(/\\/g, "/")
    .split("/")
    .pop()!
    .slice(0, 255);

  const documentName =
    name || fileName.replace(/\.pdf$/i, "");

  // Create the document and its initial version.
  const document = await prisma.document.create({
    data: {
      userId,
      name: documentName || "Untitled document",
      versions: {
        create: {
          version: 1,
          fileName,
          mimeType: "application/pdf",
          fileSize: file.size,
          fileHash,
          fileData: new Uint8Array(file.buffer),
          status: "PROCESSING",
        },
      },
    },
    select: {
      id: true,
      name: true,
      versions: {
        select: {
          id: true,
          version: true,
        },
      },
    },
  });

  const version = document.versions[0];

  if (!version) {
    throw new Error("Document version creation failed");
  }

  const result = await ingestDocument({
    documentId: document.id,
    versionId: version.id,
    userId,
    buffer: file.buffer,
  });

  return {
    id: document.id,
    name: document.name,
    fileName,
    version: version.version,
    ...result,
  };
}

export async function getDocuments(userId: string) {
  return prisma.document.findMany({
    where: {
      userId,
    },
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      name: true,
      activeVersionId: true,
      createdAt: true,
      updatedAt: true,

      versions: {
        orderBy: {
          version: "desc",
        },
        select: {
          id: true,
          version: true,
          fileName: true,
          fileSize: true,
          pageCount: true,
          status: true,
          error: true,
          createdAt: true,

          _count: {
            select: {
              chunks: true,
            },
          },
        },
      },
    },
  });
}

export async function getDocumentById(
  userId: string,
  documentId: string
) {
  const document = await prisma.document.findFirst({
    where: {
      id: documentId,
      userId,
    },
    select: {
      id: true,
      name: true,
      activeVersionId: true,
      createdAt: true,
      updatedAt: true,

      versions: {
        orderBy: {
          version: "desc",
        },
        select: {
          id: true,
          version: true,
          fileName: true,
          mimeType: true,
          fileSize: true,
          pageCount: true,
          status: true,
          error: true,
          createdAt: true,

          _count: {
            select: {
              chunks: true,
            },
          },
        },
      },
    },
  });

  if (!document) {
    throw new AppError("Document not found", 404);
  }

  return document;
}

interface ReplaceDocumentInput {
  userId: string;
  documentId: string;
  file: Express.Multer.File;
}

export async function replaceDocument(
  input: ReplaceDocumentInput
) {
  const {
    userId,
    documentId,
    file,
  } = input;

  if (!file.buffer || file.buffer.length === 0) {
    throw new AppError("Empty file", 400);
  }

  if (
    file.buffer.subarray(0, 5).toString() !== "%PDF-"
  ) {
    throw new AppError("Invalid PDF file", 400);
  }

  const fileHash = createHash("sha256")
    .update(file.buffer)
    .digest("hex");

  const fileName =
    file.originalname
      .replace(/\\/g, "/")
      .split("/")
      .pop()
      ?.slice(0, 255) || "document.pdf";

  const createdVersion = await prisma.$transaction(
    async (tx) => {
      // Serialize version number allocation.
      const documents = await tx.$queryRaw<
        {
          id: string;
          name: string;
          activeVersionId: string | null;
        }[]
      >`
        SELECT
          "id",
          "name",
          "activeVersionId"
        FROM "Document"
        WHERE "id" = ${documentId}
          AND "userId" = ${userId}
        FOR UPDATE
      `;

      const document = documents[0];

      if (!document) {
        throw new AppError(
          "Document not found",
          404
        );
      }

      const processingVersion =
        await tx.documentVersion.findFirst({
          where: {
            documentId,
            status: "PROCESSING",
          },
          select: {
            id: true,
          },
        });

      if (processingVersion) {
        throw new AppError(
          "Another document version is being processed",
          409
        );
      }

      // Reject identical active PDF uploads.
      if (document.activeVersionId) {
        const activeVersion =
          await tx.documentVersion.findUnique({
            where: {
              id: document.activeVersionId,
            },
            select: {
              fileHash: true,
            },
          });

        if (activeVersion?.fileHash === fileHash) {
          throw new AppError(
            "This PDF is identical to the active version",
            409
          );
        }
      }

      const latestVersion =
        await tx.documentVersion.findFirst({
          where: {
            documentId,
          },
          orderBy: {
            version: "desc",
          },
          select: {
            version: true,
          },
        });

      const nextVersion =
        (latestVersion?.version ?? 0) + 1;

      const version =
        await tx.documentVersion.create({
          data: {
            documentId,
            version: nextVersion,
            fileName,
            mimeType: "application/pdf",
            fileSize: file.size,
            fileHash,
            fileData: new Uint8Array(file.buffer),
            status: "PROCESSING",
          },
          select: {
            id: true,
            version: true,
          },
        });

      return {
        ...version,
        documentName: document.name,
      };
    }
  );

  const result = await ingestDocument({
    documentId,
    versionId: createdVersion.id,
    userId,
    buffer: file.buffer,
  });

  return {
    id: documentId,
    name: createdVersion.documentName,
    fileName,
    version: createdVersion.version,
    ...result,
  };
}

export async function getDocumentVersions(
  userId: string,
  documentId: string
) {
  const document = await prisma.document.findFirst({
    where: {
      id: documentId,
      userId,
    },
    select: {
      id: true,
      name: true,
      activeVersionId: true,

      versions: {
        orderBy: {
          version: "desc",
        },
        select: {
          id: true,
          version: true,
          fileName: true,
          fileSize: true,
          pageCount: true,
          status: true,
          error: true,
          createdAt: true,

          _count: {
            select: {
              chunks: true,
            },
          },
        },
      },
    },
  });

  if (!document) {
    throw new AppError(
      "Document not found",
      404
    );
  }

  return {
    id: document.id,
    name: document.name,
    activeVersionId: document.activeVersionId,

    versions: document.versions.map(
      (version) => ({
        ...version,
        isActive:
          version.id === document.activeVersionId,
      })
    ),
  };
}


export async function deleteDocument(
  userId: string,
  documentId: string,
) {
  return prisma.$transaction(
    async (tx) => {
      // Verify ownership and lock the document.
      const documents = await tx.$queryRaw<
        { id: string }[]
      >`
        SELECT "id"
        FROM "Document"
        WHERE "id" = ${documentId}
          AND "userId" = ${userId}
        FOR UPDATE
      `;

      if (documents.length === 0) {
        throw new AppError(
          "Document not found",
          404,
        );
      }

      // Delete conversations containing information
      // cited from any version of this document.
      const deletedConversations =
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
                      },
                    },
                  },
                },
              },
            },
          },
        });

      // Remove the active version reference before
      // cascading deletion of document versions.
      await tx.document.update({
        where: {
          id: documentId,
        },
        data: {
          activeVersionId: null,
        },
      });

      // Prisma cascade relations remove versions,
      // PDF bytes, chunks, embeddings and citations.
      await tx.document.delete({
        where: {
          id: documentId,
        },
      });

      return {
        documentId,
        deleted: true,
        deletedConversations:
          deletedConversations.count,
      };
    },
    {
      maxWait: 10_000,
      timeout: 30_000,
    },
  );
}


export async function downloadDocument(
  userId: string,
  documentId: string,
) {
  const document = await prisma.document.findFirst({
    where: {
      id: documentId,
      userId,
    },
    select: {
      id: true,
      activeVersion: {
        select: {
          id: true,
          documentId: true,
          fileName: true,
          mimeType: true,
          fileData: true,
          status: true,
          version: true,
        },
      },
    },
  });

  if (!document) {
    throw new AppError(
      "Document not found",
      404,
    );
  }

  const version = document.activeVersion;

  if (
    !version ||
    version.documentId !== documentId ||
    version.status !== "READY"
  ) {
    throw new AppError(
      "No active document version available",
      404,
    );
  }

  return {
    fileName: version.fileName,
    mimeType: version.mimeType,
    fileData: Buffer.from(version.fileData),
    version: version.version,
  };
}
