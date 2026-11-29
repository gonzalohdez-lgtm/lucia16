// Contraseña que pide el corazón del río para abrir la sorpresa.
export const SECRET_PASSWORD = "lucia16";
const KEY = "lucia-sorpresa-abierta";

const normalize = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "").trim();

export function checkPassword(input: string) {
  return normalize(input) === normalize(SECRET_PASSWORD);
}
export function markUnlocked() {
  localStorage.setItem(KEY, "1");
}
export function isUnlocked() {
  return typeof window !== "undefined" && localStorage.getItem(KEY) === "1";
}

// Cada día se abre a medianoche de su fecha, sin adelantos por contraseña.
export const DAY_UNLOCK_MODE: "password" | "date" = "date";
const DAYS_KEY = "lucia-dias-abiertos";
export function markDaysUnlocked() {
  localStorage.setItem(DAYS_KEY, "1");
}
export function areDaysUnlocked() {
  return typeof window !== "undefined" && localStorage.getItem(DAYS_KEY) === "1";
}

/** Día del calendario disponible según la hora peninsular española. */
export function isDayOpen(day: number, now = new Date()) {
  if (!Number.isInteger(day) || day < 1 || day > 21) return false;
  // El día 1 se adelanta al 30 de noviembre; los demás mantienen su apertura a las 00:00 de diciembre.
  const unlockDate = day === 1 ? "2026-11-30" : `2026-12-${String(day).padStart(2, "0")}`;
  const midnight = Date.parse(`${unlockDate}T00:00:00+01:00`);
  return now.getTime() >= midnight;
}
