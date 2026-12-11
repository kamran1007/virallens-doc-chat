import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import { authenticate } from "../middleware/auth.middleware.js";
import { upload } from "../middleware/upload.middleware.js";

import {
  uploadDocumentController,
  getDocumentsController,
  getDocumentController,
  replaceDocumentController,
  getDocumentVersionsController,
  deleteDocumentController,
  downloadDocumentController
} from "../controllers/document.controller.js";

const router = Router();

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many upload requests. Try again later.",
  },
});

// All document routes require authentication.
router.use(authenticate);

router.post(
  "/upload",
  uploadLimiter,
  upload.single("file"),
  uploadDocumentController,
);

router.get("/", getDocumentsController);

router.get("/:id", getDocumentController);
router.post(
  "/:id/versions",
  uploadLimiter,
  upload.single("file"),
  replaceDocumentController,
);

router.get("/:id/versions", getDocumentVersionsController);
router.delete(
  "/:id",
  deleteDocumentController,
);
router.get(
  "/:id/download",
  downloadDocumentController,
);

export default router;
