import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const auth = z.object({ profile: z.enum(["lucia", "gonzalo"]), pin: z.string().regex(/^(\d{4})?$/) });

export const loadGameProgress = createServerFn({ method: "POST" })
  .inputValidator((d) => auth.parse(d))
  .handler(async ({ data }) => {
    const { loadProgress } = await import("./progress.server");
    return loadProgress(data.profile, data.pin);
  });

export const saveGameProgress = createServerFn({ method: "POST" })
  .inputValidator((d) => auth.extend({ progress: z.record(z.string(), z.string().max(500_000)) }).parse(d))
  .handler(async ({ data }) => {
    const { saveProgress } = await import("./progress.server");
    return saveProgress(data.profile, data.pin, data.progress);
  });
