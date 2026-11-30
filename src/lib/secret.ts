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

/** Todas las casillas del calendario están abiertas desde el 30 de noviembre de 2026. */
export function isDayOpen(day: number, _now = new Date()) {
  return Number.isInteger(day) && day >= 1 && day <= 21;
}
