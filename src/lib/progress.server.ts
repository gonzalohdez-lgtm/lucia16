import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";

export type Profile = "lucia" | "gonzalo";

async function hash(profile: Profile, pin: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`lg-progress:${profile}:${pin}`));
  return Array.from(new Uint8Array(bytes)).map(b => b.toString(16).padStart(2, "0")).join("");
}

/** Comprueba el PIN del perfil. Si el perfil aún no existe, lo crea con ese PIN (o sin PIN). */
async function authorize(profile: Profile, pin: string) {
  const { data, error } = await supabaseAdmin.from("game_progress").select("pin_hash,data").eq("profile", profile).maybeSingle();
  if (error) throw new Error("No se pudo conectar con la nube.");
  const pinHash = pin ? await hash(profile, pin) : null;
  if (!data) {
    const { error: insertError } = await supabaseAdmin.from("game_progress").insert({ profile, pin_hash: pinHash });
    if (insertError) throw new Error("No se pudo crear el perfil.");
    return {} as Record<string, string>;
  }
  if (data.pin_hash !== pinHash) throw new Error("PIN incorrecto.");
  return (data.data ?? {}) as Record<string, string>;
}

export async function loadProgress(profile: Profile, pin: string) {
  return { data: await authorize(profile, pin) };
}

export async function saveProgress(profile: Profile, pin: string, progress: Record<string, string>) {
  await authorize(profile, pin);
  const { error } = await supabaseAdmin.from("game_progress").update({ data: progress as unknown as Json, updated_at: new Date().toISOString() }).eq("profile", profile);
  if (error) throw new Error("No se pudo guardar el progreso.");
  return { ok: true };
}
