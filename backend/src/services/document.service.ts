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