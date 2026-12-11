import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import { authenticate } from "../middleware/auth.middleware.js";

import {
  askQuestionController,
  getConversationsController,
  getConversationController,
  deleteConversationController,
} from "../controllers/chat.controller.js";

const router = Router();

const chatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,

  message: {
    success: false,
    message:
      "Too many chat requests. Please try again later.",
  },
});

router.use(authenticate);

router.post(
  "/",
  chatLimiter,
  askQuestionController
);

router.get(
  "/conversations",
  getConversationsController
);

router.get(
  "/conversations/:id",
  getConversationController
);

router.delete(
  "/conversations/:id",
  deleteConversationController
);

export default router;