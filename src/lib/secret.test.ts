import { describe, it, expect } from "vitest";
import { isDayOpen, checkPassword, DAY_UNLOCK_MODE } from "./secret";

describe("calendario de adviento", () => {
  it("mantiene el modo de calendario configurado", () => {
    expect(DAY_UNLOCK_MODE).toBe("date");
  });
  it.each(Array.from({ length: 21 }, (_, i) => i + 1))("la casilla %i está abierta", (day) => {
    expect(isDayOpen(day, new Date("2026-12-03T00:00:00+01:00"))).toBe(true);
    expect(isDayOpen(day, new Date("2026-11-01T00:00:00+01:00"))).toBe(true);
  });
  it("no permite números fuera del calendario", () => {
    expect(isDayOpen(0)).toBe(false);
    expect(isDayOpen(22)).toBe(false);
    expect(isDayOpen(1.5)).toBe(false);
  });
  it("la contraseña ignora mayúsculas y tildes", () => {
    expect(checkPassword("LUCÍA16")).toBe(true);
    expect(checkPassword("otra")).toBe(false);
  });
});
