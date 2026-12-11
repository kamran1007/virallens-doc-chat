import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { AppError } from "../utils/app-error.js";

import {
  uploadDocumentSchema,
  documentIdSchema,
} from "../schemas/document.schema.js";

import {
  uploadDocument,
  getDocuments,
  getDocumentById,
  replaceDocument,
  getDocumentVersions,
  deleteDocument,
  downloadDocument
} from "../services/document.service.js";

export async function uploadDocumentController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      throw new AppError("Authentication required", 401);
    }

    if (!req.file) {
      throw new AppError("PDF file is required", 400);
    }

    const input = uploadDocumentSchema.parse(req.body);

    const document = await uploadDocument({
      userId: req.user.userId,
      file: req.file,
      name: input.name,
    });

    res.status(201).json({
      success: true,
      message: "Document uploaded successfully",
      data: document,
    });
  } catch (error) {
    next(error);
  }
}

export async function getDocumentsController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      throw new AppError("Authentication required", 401);
    }

    const documents = await getDocuments(
      req.user.userId
    );

    res.status(200).json({
      success: true,
      data: documents,
    });
  } catch (error) {
    next(error);
  }
}

export async function getDocumentController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      throw new AppError("Authentication required", 401);
    }

    const documentId = documentIdSchema.parse(
      req.params.id
    );

    const document = await getDocumentById(
      req.user.userId,
      documentId
    );

    res.status(200).json({
      success: true,
      data: document,
    });
  } catch (error) {
    next(error);
  }
}

export async function replaceDocumentController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      throw new AppError(
        "Authentication required",
        401
      );
    }

    if (!req.file) {
      throw new AppError(
        "PDF file is required",
        400
      );
    }

    const documentId =
      documentIdSchema.parse(req.params.id);

    const result = await replaceDocument({
      userId: req.user.userId,
      documentId,
      file: req.file,
    });

    res.status(201).json({
      success: true,
      message: "Document version uploaded successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getDocumentVersionsController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      throw new AppError(
        "Authentication required",
        401
      );
    }

    const documentId =
      documentIdSchema.parse(req.params.id);

    const result = await getDocumentVersions(
      req.user.userId,
      documentId
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}


export async function deleteDocumentController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) {
      throw new AppError(
        "Authentication required",
        401,
      );
    }

    const documentId =
      documentIdSchema.parse(req.params.id);

    const result = await deleteDocument(
      req.user.userId,
      documentId,
    );

    res.status(200).json({
      success: true,
      message: "Document deleted successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}


export async function downloadDocumentController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) {
      throw new AppError(
        "Authentication required",
        401,
      );
    }

    const documentId =
      documentIdSchema.parse(req.params.id);

    const result = await downloadDocument(
      req.user.userId,
      documentId,
    );

    res.attachment(result.fileName);

    res.setHeader(
      "Content-Type",
      "application/pdf",
    );

    res.setHeader(
      "Cache-Control",
      "private, no-store",
    );

    res.setHeader(
      "Content-Length",
      result.fileData.length,
    );

    res.status(200).send(result.fileData);
  } catch (error) {
    next(error);
  }
}
