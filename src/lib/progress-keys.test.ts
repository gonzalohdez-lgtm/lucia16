import { describe, expect, it } from "vitest";
import { isProgressKey, PROFILE_KEY, progressChanges, mergeProgress } from "./progress-keys";
describe("guardado de perfiles", () => {
 it("incluye Pou, álbum, máquina, Tetris y fechas", () => {
  for (const key of ["soleao-v3", "lucia-sticker-album-v1", "lucia-claw-v2", "lg-game-tetris", "lg-game-photodates", "lg-block-blast-92", "lg-block-blast-92-best"]) expect(isProgressKey(key)).toBe(true);
 });
 it("excluye sesiones, PIN y accesos secretos", () => {
  for (const key of [PROFILE_KEY, "sb-abc-auth-token", "password", "lucia16-unlocked", "other"]) expect(isProgressKey(key)).toBe(false);
 });
 it("conserva juegos distintos guardados desde otro dispositivo", () => {
  const before = { "lg-game-tetris": "1" };
  const patch = progressChanges(before, { "lg-game-tetris": "2" });
  expect(mergeProgress({ ...before, "soleao-v3": "3" }, patch)).toEqual({ "lg-game-tetris": "2", "soleao-v3": "3" });
 });
 it("permite reiniciar un juego sin borrar los demás", () => {
  expect(mergeProgress({ "soleao-v3": "3", "lg-game-tetris": "2" }, { "lg-game-tetris": null })).toEqual({ "soleao-v3": "3" });
 });
});
