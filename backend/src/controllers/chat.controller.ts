import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { AppError } from "../utils/app-error.js";

import {
  chatRequestSchema,
  conversationIdSchema,
} from "../schemas/chat.schema.js";

import {
  askQuestion,
  getConversations,
  getConversationById,
  deleteConversation,
} from "../services/chat.service.js";

export async function askQuestionController(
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

    const input =
      chatRequestSchema.parse(req.body);

    const result = await askQuestion({
      ...input,
      userId: req.user.userId,
    });

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getConversationsController(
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

    const result = await getConversations(
      req.user.userId
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getConversationController(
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

    const conversationId =
      conversationIdSchema.parse(req.params.id);

    const result = await getConversationById(
      req.user.userId,
      conversationId
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteConversationController(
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

    const conversationId =
      conversationIdSchema.parse(req.params.id);

    const result = await deleteConversation(
      req.user.userId,
      conversationId
    );

    res.status(200).json({
      success: true,
      message: "Conversation deleted successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}