import { beforeEach, describe, expect, it, vi } from "vitest";
import { webcrypto } from "node:crypto";
const fake = vi.hoisted(() => ({ rows: new Map<string, Record<string, unknown>>(), calls: [] as string[] }));
vi.mock("@tanstack/react-start/server", () => ({ setResponseHeader: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {
 rpc: async () => ({ data: true, error: null }),
 from: (table: string) => {
  const filters: Record<string, unknown> = {}; let update: Record<string, unknown> | null = null, insert: Record<string, unknown> | null = null;
  const q = {
   select: () => q, eq: (key: string, value: unknown) => { filters[key] = value; return q; }, gt: () => q,
   insert: (value: Record<string,unknown>) => { insert = value; return q; }, update: (value: Record<string,unknown>) => { update = value; return q; }, delete: () => q,
   maybeSingle: async () => perform(), single: async () => perform(), then: (resolve: (v: unknown) => unknown) => Promise.resolve(perform()).then(resolve),
  };
  function perform() {
   fake.calls.push(table);
   if (insert) { const key = String(insert['token_hash'] ?? insert['profile']); fake.rows.set(`${table}:${key}`, {data:{}, pin_hash:null, version:0,...insert}); return {data: fake.rows.get(`${table}:${key}`), error:null}; }
   const key = `${table}:${String(filters["token_hash"] ?? filters["profile"])}`;
   const candidate = fake.rows.get(key);
   const row = candidate && Object.entries(filters).every(([k,v]) => candidate[k] === v) ? candidate : undefined;
   if (row && update) Object.assign(row,update);
   return {data: row ?? null,error:null};
  }
  return q;
 }
} }));
import { loginProfile, loadProgress, saveProgress } from "./progress.server";
beforeEach(() => { fake.rows.clear(); fake.calls.length = 0; vi.stubGlobal('crypto',webcrypto); });
describe("perfil y progreso", () => {
 it("permite perfil sin PIN y recupera Tetris tras guardar", async () => {
  const session = await loginProfile("gonzalo", "");
  await saveProgress("gonzalo", session.token, { "lg-game-tetris": '10' });
  expect((await loadProgress("gonzalo",session.token)).progress['lg-game-tetris']).toBe('10');
 });
 it("rechaza un PIN incorrecto", async () => {
  await loginProfile("lucia", "7452");
  await expect(loginProfile("lucia", "7453")).rejects.toThrow("PIN incorrecto");
 });
 it("la sesión de otro perfil no da acceso", async () => {
  const session = await loginProfile("lucia", "");
  await expect(loadProgress("gonzalo", session.token)).rejects.toThrow("sesión ha caducado");
 });
 it("no admite una sesión inexistente", async () => {
  await expect(saveProgress("lucia", crypto.randomUUID(), {"lg-game-tetris":"10"})).rejects.toThrow("sesión ha caducado");
 });
});
