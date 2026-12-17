import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { setResponseHeader } from "@tanstack/react-start/server";
import { mergeProgress } from "./progress-keys";
export type Profile = "lucia" | "gonzalo";
async function hash(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes)).map(b => b.toString(16).padStart(2, "0")).join("");
}
async function pinHash(pin: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 100000 }, key, 256);
  return Array.from(new Uint8Array(bits)).map(b => b.toString(16).padStart(2,"0")).join("");
}
export async function loginProfile(profile: Profile, pin: string) {
  setResponseHeader("Cache-Control", "no-store");
  let { data: row, error } = await supabaseAdmin.from("game_progress").select("pin_hash,data").eq("profile", profile).maybeSingle();
  if (error) throw new Error("No se pudo conectar con la nube.");
  if (!row) {
    const salt = crypto.randomUUID();
    const stored = pin ? `${salt}:${await pinHash(pin, salt)}` : null;
    const inserted = await supabaseAdmin.from("game_progress").insert({ profile, pin_hash: stored }).select("pin_hash,data").maybeSingle();
    if (inserted.error || !inserted.data) throw new Error("El perfil acaba de crearse. Inténtalo de nuevo.");
    row = inserted.data;
  }
  const attempt = await supabaseAdmin.rpc("reserve_profile_attempt", { p_profile: profile });
  if (attempt.error || !attempt.data) throw new Error("Demasiados intentos. Espera 15 minutos.");
  let valid = row.pin_hash === null && pin === "";
  if (row.pin_hash) {
    const [salt, expected] = row.pin_hash.split(":");
    valid = !!salt && !!expected && await pinHash(pin, salt) === expected;
    // Existing profiles used the original SHA-256 format; upgrade after verification.
    if (!expected) {
      valid = await hash(`lg-progress:${profile}:${pin}`) === row.pin_hash;
      if (valid) {
        const freshSalt = crypto.randomUUID();
        await supabaseAdmin.from("game_progress").update({ pin_hash: `${freshSalt}:${await pinHash(pin, freshSalt)}` }).eq("profile", profile);
      }
    }
  }
  if (!valid) throw new Error("PIN incorrecto.");
  await supabaseAdmin.from("game_progress").update({ failed_attempts: 0, locked_until: null }).eq("profile", profile);
  const token = crypto.randomUUID();
  const session = await supabaseAdmin.from("game_profile_sessions").insert({ token_hash: await hash(token), profile });
  if (session.error) throw new Error("No se pudo iniciar sesión.");
  return { profile, token, progress: row.data as Record<string, string> };
}
async function authorize(profile: Profile, token: string) {
  setResponseHeader("Cache-Control", "no-store");
  const { data, error } = await supabaseAdmin.from("game_profile_sessions").select("profile").eq("token_hash", await hash(token)).eq("profile", profile).gt("expires_at", new Date().toISOString()).maybeSingle();
  if (error || !data) throw new Error("Tu sesión ha caducado. Vuelve a entrar.");
}
export async function loadProgress(profile: Profile, token: string) {
  await authorize(profile, token);
  const { data, error } = await supabaseAdmin.from("game_progress").select("data").eq("profile", profile).single();
  if (error) throw new Error("No se pudo cargar el progreso.");
  return { progress: data.data as Record<string, string> };
}
export async function saveProgress(profile: Profile, token: string, patch: Record<string, string | null>) {
  await authorize(profile, token);
  for (let attempt = 0; attempt < 4; attempt++) {
    const { data: row, error } = await supabaseAdmin.from("game_progress").select("data,version").eq("profile", profile).single();
    if (error) throw new Error("No se pudo guardar el progreso.");
    const data = mergeProgress(row.data as Record<string, string>, patch);
    if (JSON.stringify(data).length > 1000000) throw new Error("El progreso supera el límite de guardado.");
    const saved = await supabaseAdmin.from("game_progress").update({ data, version: row.version+1, updated_at: new Date().toISOString() }).eq("profile", profile).eq("version", row.version).select("profile").maybeSingle();
    if (saved.error) throw new Error("No se pudo guardar el progreso.");
    if (saved.data) return { ok: true };
  }
  throw new Error("Otro dispositivo está guardando. Inténtalo de nuevo.");
}
export async function logoutProfile(profile: Profile, token: string) {
  await authorize(profile, token);
  const { error } = await supabaseAdmin.from("game_profile_sessions").delete().eq("token_hash", await hash(token));
  if (error) throw new Error("No se pudo cerrar sesión.");
  return { ok: true };
}

type ControlAction = "hug" | "silence" | "love" | "dinner" | "kisses" | "attention" | "pamper";
type ControlRequest = { id: string; action: ControlAction; title: string; emoji: string; message: string; createdAt: string; readAt: string | null; attendedAt: string | null };
const CONTROL_KEY = "lg-control-panel-requests-v1";
async function controlData() {
  const { data, error } = await supabaseAdmin.from("game_progress").select("data,version").eq("profile", "lucia").single();
  if (error) throw new Error("No se pudo consultar el buzón.");
  const raw = (data.data as Record<string, string>)[CONTROL_KEY];
  let requests: ControlRequest[] = [];
  try { requests = raw ? JSON.parse(raw) as ControlRequest[] : []; } catch { requests = []; }
  return { row: { data: data.data as Record<string, string>, version: data.version }, requests };
}
async function saveControlData(row: { data: Record<string, string>; version: number }, requests: ControlRequest[]) {
  const next = { ...row.data, [CONTROL_KEY]: JSON.stringify(requests) };
  const saved = await supabaseAdmin.from("game_progress").update({ data: next, version: row.version + 1, updated_at: new Date().toISOString() }).eq("profile", "lucia").eq("version", row.version).select("profile").maybeSingle();
  if (saved.error) throw new Error("No se pudo guardar la petición.");
  return !!saved.data;
}
const ACTION_INFO: Record<ControlAction, { title: string; emoji: string; message: string }> = {
  hug: { title: "Pedir abrazo urgente", emoji: "🫂", message: "Lucía necesita un abrazo urgente. Gonzalo, se te reclama." },
  silence: { title: "Modo silencio (tengo razón yo)", emoji: "🤫", message: "Se ha activado el protocolo: hoy tiene razón Lucía. Sin preguntas." },
  love: { title: "Recordatorio de cuánto te quiero", emoji: "💌", message: "Lucía quiere una dosis extra de amor." },
  dinner: { title: "Pedir cena gratis", emoji: "🍕", message: "Lucía ha emitido un cupón de cena gratis. ¡A canjear!" },
  kisses: { title: "Lluvia de besos", emoji: "💋", message: "Lucía solicita una lluvia de besos." },
  attention: { title: "Necesito atención", emoji: "🎮", message: "Lucía reclama atención inmediata (con cariño)." },
  pamper: { title: "Estoy mimosa", emoji: "🥺", message: "Lucía está en modo mimosa. Se aceptan mimos sin límite." },
};
export async function addControlRequest(profile: Profile, token: string, action: ControlAction) {
  await authorize(profile, token);
  if (profile !== "lucia") throw new Error("Perfil no autorizado.");
  for (let attempt = 0; attempt < 5; attempt++) {
    const { row, requests } = await controlData();
    const info = ACTION_INFO[action];
    const request: ControlRequest = { id: crypto.randomUUID(), action, ...info, createdAt: new Date().toISOString(), readAt: null, attendedAt: null };
    if (await saveControlData(row, [request, ...requests].slice(0, 250))) return { ok: true, request };
  }
  throw new Error("Hay otra actualización en curso. Vuelve a intentarlo.");
}
export async function getControlRequests(profile: Profile, token: string) {
  await authorize(profile, token);
  if (profile !== "gonzalo") throw new Error("Perfil no autorizado.");
  const { requests } = await controlData();
  return { requests: requests.sort((a,b) => b.createdAt.localeCompare(a.createdAt)) };
}
export async function setControlRequestStatus(profile: Profile, token: string, requestId: string, status: "read" | "attended") {
  await authorize(profile, token);
  if (profile !== "gonzalo") throw new Error("Perfil no autorizado.");
  for (let attempt = 0; attempt < 5; attempt++) {
    const { row, requests } = await controlData();
    const now = new Date().toISOString();
    const next = requests.map(item => item.id !== requestId ? item : status === "read" ? { ...item, readAt: item.readAt ?? now } : { ...item, readAt: item.readAt ?? now, attendedAt: item.attendedAt ?? now });
    if (await saveControlData(row, next)) return { ok: true, requests: next };
  }
  throw new Error("Hay otra actualización en curso. Vuelve a intentarlo.");
}

export async function clearControlRequests(profile: Profile, token: string) {
  await authorize(profile, token);
  if (profile !== "gonzalo") throw new Error("Perfil no autorizado.");
  for (let attempt = 0; attempt < 5; attempt++) {
    const { row } = await controlData();
    const next = { ...row.data };
    delete next[CONTROL_KEY];
    const saved = await supabaseAdmin.from("game_progress").update({ data: next, version: row.version + 1, updated_at: new Date().toISOString() }).eq("profile", "lucia").eq("version", row.version).select("profile").maybeSingle();
    if (saved.error) throw new Error("No se pudo reiniciar el buzón.");
    if (saved.data) return { ok: true, requests: [] };
  }
  throw new Error("Hay otra actualización en curso. Vuelve a intentarlo.");
}
