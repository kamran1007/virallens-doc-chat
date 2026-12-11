import multer from "multer";

import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

export const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: env.MAX_FILE_SIZE_MB * 1024 * 1024,
    files: 1,
    fields: 5,
    parts: 6,
    fieldSize: 4096,
  },

  fileFilter: (_req, file, callback) => {
    const isPdf =
      file.mimetype === "application/pdf" &&
      file.originalname.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      return callback(
        new AppError("Only PDF files are allowed", 400)
      );
    }

    callback(null, true);
  },
});