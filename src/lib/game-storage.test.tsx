import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { useSavedGame } from "./game-storage";
const schema = z.object({ lines: z.number().int().min(0), completed: z.boolean() });
beforeEach(() => localStorage.clear());
afterEach(cleanup);
describe("partidas persistentes", () => {
 it("restaura los valores por defecto de partidas anteriores", () => {
  const withDefaults = schema.extend({ next: z.number().default(2) });
  localStorage.setItem("lg-game-tetris", '{"lines":1,"completed":false}');
  const hook = renderHook(() => useSavedGame("lg-game-tetris", withDefaults, () => ({ lines: 0, completed: false, next: 2 })));
  expect(hook.result.current[0].next).toBe(2);
 });
 it("recupera líneas y victoria tras cerrar y volver a abrir", () => {
  const first = renderHook(() => useSavedGame("lg-game-tetris", schema, () => ({ lines: 0, completed: false })));
  act(() => first.result.current[1]({ lines: 10, completed: true }));
  first.unmount();
  const next = renderHook(() => useSavedGame("lg-game-tetris", schema, () => ({ lines: 0, completed: false })));
  expect(next.result.current[0]).toEqual({ lines: 10, completed: true });
 });
 it("rechaza una partida dañada y empieza una válida", () => {
  localStorage.setItem("lg-game-tetris", '{"lines":-1,"completed":true}');
  const hook = renderHook(() => useSavedGame("lg-game-tetris", schema, () => ({ lines: 0, completed: false })));
  expect(hook.result.current[0]).toEqual({ lines: 0, completed: false });
 });
});
