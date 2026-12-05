
import { z } from "zod";

export const chatSchema = z.object({
  documentId: z.string().uuid(),
  question: z.string().trim().min(1).max(2000),
});
