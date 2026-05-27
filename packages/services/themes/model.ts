import { z } from "zod";

export const themeInput = z.object({
  name: z.string().min(1),
  primaryColor: z.string().optional(),
});

export type ThemeInput = z.infer<typeof themeInput>;
