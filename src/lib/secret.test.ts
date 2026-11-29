import { describe, it, expect } from "vitest";
import { isDayOpen, checkPassword, DAY_UNLOCK_MODE } from "./secret";

describe("calendario de adviento", () => {
  it("usa apertura por fecha y no por contraseña", () => {
    expect(DAY_UNLOCK_MODE).toBe("date");
  });
  it.each(Array.from({ length: 21 }, (_, i) => i + 1))("la casilla %i abre exactamente a las 00:00 de Madrid", (day) => {
    const midnight = new Date(`2026-12-${String(day).padStart(2, "0")}T00:00:00+01:00`);
    expect(isDayOpen(day, new Date(midnight.getTime() - 1))).toBe(false);
    expect(isDayOpen(day, midnight)).toBe(true);
    if (day < 21) expect(isDayOpen(day + 1, midnight)).toBe(false);
  });
  it("el día 21 no abre el 20 de diciembre", () => {
    expect(isDayOpen(21, new Date("2026-12-20T12:00:00Z"))).toBe(false);
  });
  it("el día 21 abre el 21 de diciembre", () => {
    expect(isDayOpen(21, new Date("2026-12-21T12:00:00Z"))).toBe(true);
  });
  it("nada abre en noviembre", () => {
    expect(isDayOpen(1, new Date("2026-11-30T12:00:00Z"))).toBe(false);
  });
  it("la contraseña ignora mayúsculas y tildes", () => {
    expect(checkPassword("LUCÍA16")).toBe(true);
    expect(checkPassword("otra")).toBe(false);
  });
});
