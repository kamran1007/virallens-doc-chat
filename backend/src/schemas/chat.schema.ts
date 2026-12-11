import { z } from "zod";

export const chatRequestSchema = z.object({
  question: z.string()
    .trim()
    .min(1, "Question is required")
    .max(4000, "Question is too long"),

  conversationId: z.string()
    .uuid()
    .optional(),

  documentIds: z.array(
    z.string().uuid()
  )
    .min(1)
    .max(50)
    .optional(),
});

export const conversationIdSchema =
  z.string().uuid();

export type ChatRequestInput =
  z.infer<typeof chatRequestSchema>;