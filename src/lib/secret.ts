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

/** Los días 1 y 2 están siempre disponibles. Del 3 al 21, cada casilla se abre a las 00:00 de su propio día en hora de Madrid. */
export function isDayOpen(day: number, now = new Date()) {
  if (!Number.isInteger(day) || day < 1 || day > 21) return false;
  if (day <= 2) return true;

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Madrid",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const date = Number(parts.find((p) => p.type === "day")?.value);

  return year > 2026 || (year === 2026 && (month > 12 || (month === 12 && date >= day)));
}
