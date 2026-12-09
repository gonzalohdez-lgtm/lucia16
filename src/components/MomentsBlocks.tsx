import { useCallback, useEffect, useRef, useState } from "react";
import { z } from "zod";
import { useSavedGame } from "@/lib/game-storage";
import photo from "@/assets/tetris-foto.jpeg.asset.json";

const W = 10, H = 20, GOAL = 10;
const SHAPES = [
  [[1,1,1,1]], [[1,1],[1,1]], [[0,1,0],[1,1,1]], [[1,0,0],[1,1,1]], [[0,0,1],[1,1,1]], [[1,1,0],[0,1,1]], [[0,1,1],[1,1,0]],
];
const COLORS = ["#7dd3fc", "#fda4af", "#c4b5fd", "#fcd34d", "#86efac", "#f9a8d4", "#93c5fd"];
type Piece = { s: number[][]; x: number; y: number; c: number };
const blocksSchema = z.object({ board: z.array(z.array(z.number().int().min(0).max(7)).length(W)).length(H), piece: z.object({ s: z.array(z.array(z.number().int().min(0).max(1)).min(1).max(4)).min(1).max(4), x: z.number().int().min(0).max(9), y: z.number().int().min(0).max(19), c: z.number().int().min(1).max(7) }), lines: z.number().int().min(0), state: z.enum(["play", "over", "won"]) });
const empty = () => Array.from({ length: H }, () => Array<number>(W).fill(0));
const rnd = (): Piece => { const c = Math.floor(Math.random() * 7); const s = SHAPES[c]!; return { s, x: Math.floor((W - s[0]!.length) / 2), y: 0, c: c + 1 }; };
const rotate = (s: number[][]) => s[0]!.map((_, i) => s.map(r => r[i]!).reverse());
const fits = (b: number[][], p: Piece) => p.s.every((r, y) => r.every((v, x) => !v || (p.x + x >= 0 && p.x + x < W && p.y + y < H && (p.y + y < 0 || !b[p.y + y]![p.x + x]))));

export function MomentsBlocks() {
  const [saved, setSaved] = useSavedGame("lg-game-tetris", blocksSchema, () => ({ board: empty(), piece: rnd(), lines: 0, state: "play" as const }));
  const { board, piece, lines, state } = saved;
  const setBoard = (board: number[][]) => setSaved(s => ({ ...s, board }));
  const setPiece = (piece: Piece) => setSaved(s => ({ ...s, piece }));
  const setLines = (lines: number) => setSaved(s => ({ ...s, lines }));
  const setState = (state: "play" | "over" | "won") => setSaved(s => ({ ...s, state }));
  const canvas = useRef<HTMLCanvasElement>(null);
  const img = useRef<HTMLImageElement | null>(null);
  const done = state !== "play";
  const clarity = state === "won" ? 1 : Math.min(lines / GOAL, 1);

  useEffect(() => { const i = new Image(); i.src = photo.url; i.onload = () => { img.current = i; draw(); }; }, []);
  const draw = useCallback(() => {
    const cv = canvas.current, i = img.current; if (!cv || !i) return;
    const ctx = cv.getContext("2d")!; const px = state === "won" ? cv.width : Math.max(4, Math.round(4 + clarity * 60));
    const ratio = Math.max(cv.width / i.width, cv.height / i.height); const sw = cv.width / ratio, sh = cv.height / ratio;
    const tmp = document.createElement("canvas"); tmp.width = px; tmp.height = Math.round(px * cv.height / cv.width);
    tmp.getContext("2d")!.drawImage(i, (i.width - sw) / 2, (i.height - sh) / 2, sw, sh, 0, 0, tmp.width, tmp.height);
    ctx.imageSmoothingEnabled = state === "won"; ctx.drawImage(tmp, 0, 0, cv.width, cv.height);
  }, [clarity, state]);
  useEffect(draw, [draw]);

  const lock = useCallback((p: Piece) => {
    const b = board.map(r => [...r]);
    p.s.forEach((r, y) => r.forEach((v, x) => { if (v && p.y + y >= 0) b[p.y + y]![p.x + x] = p.c; }));
    const kept = b.filter(r => r.some(v => !v)); const cleared = H - kept.length;
    const nb = [...Array.from({ length: cleared }, () => Array<number>(W).fill(0)), ...kept];
    const nl = lines + cleared; setBoard(nb); setLines(nl);
    if (nl >= GOAL) return setState("won");
    const n = rnd(); if (!fits(nb, n)) return setState("over"); setPiece(n);
  }, [board, lines]);

  const move = useCallback((dx: number, dy: number, rot = false) => {
    if (done) return;
    const p = { ...piece, x: piece.x + dx, y: piece.y + dy, s: rot ? rotate(piece.s) : piece.s };
    if (fits(board, p)) setPiece(p); else if (dy) lock(piece);
  }, [board, piece, done, lock]);
  const drop = () => { if (done) return; let p = piece; while (fits(board, { ...p, y: p.y + 1 })) p = { ...p, y: p.y + 1 }; lock(p); };

  useEffect(() => { if (done) return; const t = setInterval(() => move(0, 1), Math.max(180, 650 - lines * 40)); return () => clearInterval(t); }, [move, done, lines]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { const m: Record<string, () => void> = { ArrowLeft: () => move(-1, 0), ArrowRight: () => move(1, 0), ArrowDown: () => move(0, 1), ArrowUp: () => move(0, 0, true), " ": drop };
      if (m[e.key]) { e.preventDefault(); m[e.key]!(); } };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });
  const restart = () => { setBoard(empty()); setPiece(rnd()); setLines(0); setState("play"); };

  const cells = board.map(r => [...r]);
  if (!done) piece.s.forEach((r, y) => r.forEach((v, x) => { if (v && piece.y + y >= 0) cells[piece.y + y]![piece.x + x] = piece.c; }));
  const btn = "rounded-xl border border-border bg-secondary px-4 py-3 text-lg active:scale-95";

  return (
    <div className="text-center">
      <p className="mt-1 text-sm text-muted-foreground">Cada línea revela un poco más la foto · {Math.min(lines, GOAL)}/{GOAL} líneas</p>
      <div className="relative mx-auto mt-4 aspect-[1/2] w-full max-w-[240px] overflow-hidden rounded-xl border border-border">
        <canvas ref={canvas} width={240} height={480} className="absolute inset-0 h-full w-full" style={{ opacity: 0.25 + clarity * 0.75 }} />
        {!done && <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${W},1fr)`, gridTemplateRows: `repeat(${H},1fr)` }}>
          {cells.flat().map((v, i) => <div key={i} style={{ background: v ? COLORS[v - 1] : "transparent", border: v ? "1px solid rgba(255,255,255,.7)" : "none" }} />)}
        </div>}
        {state === "over" && <div className="absolute inset-0 grid place-items-center bg-black/50 p-4 text-white"><div><p className="font-serif text-2xl">¡Casi!</p><button className="pill-button mt-3 bg-white text-black" onClick={restart}>Otra vez</button></div></div>}
      </div>
      {state === "won" && <p className="mt-4 font-serif text-xl">¡Foto revelada! Nuestro momento 🩵</p>}
      {!done && <div className="mt-4 flex justify-center gap-2">
        <button className={btn} aria-label="Izquierda" onClick={() => move(-1, 0)}>◀</button>
        <button className={btn} aria-label="Girar" onClick={() => move(0, 0, true)}>⟳</button>
        <button className={btn} aria-label="Bajar" onClick={() => move(0, 1)}>▼</button>
        <button className={btn} aria-label="Derecha" onClick={() => move(1, 0)}>▶</button>
        <button className={btn} aria-label="Soltar" onClick={drop}>⤓</button>
      </div>}
    </div>
  );
}
