import { useEffect, useState } from "react";
import { z } from "zod";
/** Mounted inside ProfileGate, after the selected profile has been restored. */
export function useSavedGame<T>(key: string, schema: z.ZodType<T, z.ZodTypeDef, unknown>, initial: () => T) {
 const [value, setValue] = useState<T>(() => {
  try { const parsed = schema.safeParse(JSON.parse(localStorage.getItem(key) ?? "null")); if (parsed.success) return parsed.data; } catch { /* fresh game */ }
  return initial();
 });
 useEffect(() => { localStorage.setItem(key, JSON.stringify(value)); }, [key, value]);
 return [value, setValue] as const;
}
