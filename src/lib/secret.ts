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
  // Apertura especial de prueba: casilla 1 el 29 de noviembre de 2026 a las 11:15 (España peninsular, UTC+1).
  if (day === 1) {
    return now.getTime() >= Date.parse("2026-11-29T11:35:00+01:00");
  }
  // Las demás casillas se abren a medianoche de su día de diciembre de 2026 (UTC+1).
  const midnight = Date.parse(`2026-12-${String(day).padStart(2, "0")}T00:00:00+01:00`);
  return now.getTime() >= midnight;
}
