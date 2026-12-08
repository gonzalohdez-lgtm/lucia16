import { describe, expect, it } from "vitest";
import { isProgressKey, PROFILE_KEY } from "./progress-keys";
describe("claves de progreso", () => {
  it("guarda el progreso de los juegos", () => { expect(isProgressKey("mochi-romantico-v2")).toBe(true); });
  it("no guarda la sesión ni el perfil elegido", () => { expect(isProgressKey("sb-abc-auth-token")).toBe(false); expect(isProgressKey(PROFILE_KEY)).toBe(false); });
});
