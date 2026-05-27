import { publicProcedure, router } from "../../trpc";
import { z } from "../../schema";
import { themesService } from "@repo/services/themes";
import { themeInput } from "@repo/services/themes/model";

export const themesRouter = router({
  saveTheme: publicProcedure
    .meta({ openapi: { method: "POST", path: "/themes" } })
    .input(themeInput)
    .output(z.object({ success: z.boolean() }))
    .mutation(async ({ input }) => {
      themesService.saveTheme(input);
      return { success: true };
    }),
});
