import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { isProgressKey } from "./progress-keys";
const profile = z.enum(["lucia", "gonzalo"]);
const auth = z.object({ profile, token: z.string().uuid() });
export const loginGameProfile = createServerFn({ method: "POST" })
 .inputValidator(z.object({ profile, pin: z.string().regex(/^(\d{4})?$/) }))
 .handler(async ({ data }) => { const { loginProfile } = await import("./progress.server"); return loginProfile(data.profile, data.pin); });
export const loadGameProgress = createServerFn({ method: "POST" })
 .inputValidator(auth)
 .handler(async ({ data }) => { const { loadProgress } = await import("./progress.server"); return loadProgress(data.profile, data.token); });
export const saveGameProgress = createServerFn({ method: "POST" })
 .inputValidator(auth.extend({ patch: z.record(z.string().max(100).refine(isProgressKey), z.string().max(100000).nullable()).refine(p => JSON.stringify(p).length <= 500000) }))
 .handler(async ({ data }) => { const { saveProgress } = await import("./progress.server"); return saveProgress(data.profile, data.token, data.patch); });
export const logoutGameProfile = createServerFn({ method: "POST" })
 .inputValidator(auth)
 .handler(async ({ data }) => { const { logoutProfile } = await import("./progress.server"); return logoutProfile(data.profile, data.token); });
