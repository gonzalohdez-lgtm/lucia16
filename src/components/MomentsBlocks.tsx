import { useCallback, useEffect, useRef, useState } from "react";
import { z } from "zod";
import { useSavedGame } from "@/lib/game-storage";
import photo from "@/assets/tetris-foto.jpeg.asset.json";

const W = 10, H = 20, GOAL = 10, CELL = 32;
const SHAPES = [
  [[1,1,1,1]], [[1,1],[1,1]], [[0,1,0],[1,1,1]], [[1,0,0],[1,1,1]],
  [[0,0,1],[1,1,1]], [[1,1,0],[0,1,1]], [[0,1,1],[1,1,0]],
];
const COLORS = ["#55d7f2", "#ff789c", "#b18cff", "#ffd166", "#70e1a1", "#ff9cce", "#7da8ff"];
type Piece = { s: number[][]; x: number; y: number; c: number };
const pieceSchema = z.object({
  s: z.array(z.array(z.number().int().min(0).max(1)).min(1).max(4)).min(1).max(4),
  x: z.number().int().min(-3).max(9), y: z.number().int().min(0).max(19),
  c: z.number().int().min(1).max(7),
});
const blocksSchema = z.object({
  board: z.array(z.array(z.number().int().min(0).max(7)).length(W)).length(H),
  piece: pieceSchema,
  next: pieceSchema.default({ s: [[1,1],[1,1]], x: 4, y: 0, c: 2 }),
  lines: z.number().int().min(0), state: z.enum(["play", "over", "won"]),
});
const empty = () => Array.from({ length: H }, () => Array<number>(W).fill(0));
const rnd = (): Piece => {
  const c = Math.floor(Math.random() * SHAPES.length), s = SHAPES[c]!;
  return { s, x: Math.floor((W - s[0]!.length) / 2), y: 0, c: c + 1 };
};
const rotate = (s: number[][]) => s[0]!.map((_, i) => s.map(r => r[i]!).reverse());
const fits = (b: number[][], p: Piece) => p.s.every((r, y) => r.every((v, x) =>
  !v || (p.x + x >= 0 && p.x + x < W && p.y + y < H && (p.y + y < 0 || !b[p.y + y]![p.x + x]))
));

export function MomentsBlocks() {
  const [saved, setSaved] = useSavedGame("lg-game-tetris", blocksSchema, () => ({
    board: empty(), piece: rnd(), next: rnd(), lines: 0, state: "play" as const,
  }));
  const { board, piece, next, lines, state } = saved;
  const [paused, setPaused] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [photoReady, setPhotoReady] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const photoRef = useRef<HTMLImageElement | null>(null);
  const clarity = state === "won" ? 1 : Math.min(lines / GOAL, 1);
  const done = state !== "play";
  const level = Math.min(10, Math.floor(lines / 2) + 1);
  const score = lines * 100 + Math.max(0, lines - 1) * 25;

  useEffect(() => {
    const img = new Image();
    img.src = photo.url;
    img.onload = () => { photoRef.current = img; setPhotoReady(true); };
  }, []);

  const draw = useCallback(() => {
    const cv = canvas.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const img = photoRef.current;
    const width = cv.width, height = cv.height;
    ctx.clearRect(0, 0, width, height);

    if (img) {
      const ratio = Math.max(width / img.width, height / img.height);
      const sw = width / ratio, sh = height / ratio;
      const pixel = state === "won" ? width : Math.max(5, Math.round(5 + clarity * 70));
      const temp = document.createElement("canvas");
      temp.width = pixel; temp.height = Math.max(1, Math.round(pixel * height / width));
      const tctx = temp.getContext("2d");
      if (tctx) {
        tctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, temp.width, temp.height);
        ctx.imageSmoothingEnabled = state === "won";
        ctx.drawImage(temp, 0, 0, width, height);
      }
    } else {
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, "#102b45"); bg.addColorStop(1, "#101326");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, width, height);
    }

    ctx.fillStyle = state === "won" ? "rgba(5,12,25,.04)" : "rgba(5,12,25,.70)";
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "rgba(210,235,255,.10)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x++) { ctx.beginPath(); ctx.moveTo(x * CELL, 0); ctx.lineTo(x * CELL, height); ctx.stroke(); }
    for (let y = 0; y <= H; y++) { ctx.beginPath(); ctx.moveTo(0, y * CELL); ctx.lineTo(width, y * CELL); ctx.stroke(); }

    const drawBlock = (x: number, y: number, color: string, ghost = false) => {
      const px = x * CELL + 2, py = y * CELL + 2, size = CELL - 4;
      if (ghost) {
        ctx.fillStyle = color + "35"; ctx.strokeStyle = color + "bb"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(px, py, size, size, 6); ctx.fill(); ctx.stroke();
        return;
      }
      const grad = ctx.createLinearGradient(px, py, px + size, py + size);
      grad.addColorStop(0, color); grad.addColorStop(1, "#17223d");
      ctx.shadowColor = color + "88"; ctx.shadowBlur = 9;
      ctx.fillStyle = grad; ctx.beginPath(); ctx.roundRect(px, py, size, size, 6); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255,255,255,.58)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(px + .5, py + .5, size - 1, size - 1, 6); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.20)"; ctx.fillRect(px + 5, py + 4, size - 10, 2);
    };

    board.forEach((row, y) => row.forEach((v, x) => { if (v) drawBlock(x, y, COLORS[v - 1]!); }));
    if (!done) {
      let ghost = { ...piece };
      while (fits(board, { ...ghost, y: ghost.y + 1 })) ghost = { ...ghost, y: ghost.y + 1 };
      ghost.s.forEach((row, y) => row.forEach((v, x) => { if (v && ghost.y + y >= 0) drawBlock(ghost.x + x, ghost.y + y, COLORS[ghost.c - 1]!, true); }));
      piece.s.forEach((row, y) => row.forEach((v, x) => { if (v && piece.y + y >= 0) drawBlock(piece.x + x, piece.y + y, COLORS[piece.c - 1]!); }));
    }
    if (state === "won") {
      ctx.fillStyle = "rgba(8,18,35,.18)"; ctx.fillRect(0, 0, width, height);
    }
  }, [board, piece, done, state, clarity, photoReady]);

  useEffect(() => { draw(); }, [draw]);

  const lock = useCallback((p: Piece) => {
    const b = board.map(r => [...r]);
    p.s.forEach((row, y) => row.forEach((v, x) => { if (v && p.y + y >= 0) b[p.y + y]![p.x + x] = p.c; }));
    const kept = b.filter(row => row.some(v => !v));
    const cleared = H - kept.length;
    const nextBoard = [...Array.from({ length: cleared }, () => Array<number>(W).fill(0)), ...kept];
    const total = lines + cleared;
    if (total >= GOAL) {
      setSaved(s => ({ ...s, board: nextBoard, lines: total, state: "won" }));
      return;
    }
    const upcoming = next;
    if (!fits(nextBoard, upcoming)) {
      setSaved(s => ({ ...s, board: nextBoard, lines: total, state: "over" }));
      return;
    }
    setSaved(s => ({ ...s, board: nextBoard, lines: total, piece: { ...upcoming }, next: rnd() }));
  }, [board, lines, next, setSaved]);

  const move = useCallback((dx: number, dy: number, rotatePiece = false) => {
    if (done || paused || clearing) return;
    const candidate = { ...piece, x: piece.x + dx, y: piece.y + dy, s: rotatePiece ? rotate(piece.s) : piece.s };
    if (fits(board, candidate)) {
      setSaved(s => ({ ...s, piece: candidate }));
    } else if (dy > 0) {
      lock(piece);
    }
  }, [board, piece, done, paused, clearing, lock, setSaved]);

  const drop = useCallback(() => {
    if (done || paused || clearing) return;
    let p = piece;
    while (fits(board, { ...p, y: p.y + 1 })) p = { ...p, y: p.y + 1 };
    lock(p);
  }, [board, piece, done, paused, clearing, lock]);

  useEffect(() => {
    if (done || paused) return;
    const timer = window.setInterval(() => move(0, 1), Math.max(120, 680 - (level - 1) * 55));
    return () => window.clearInterval(timer);
  }, [move, done, paused, level]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const actions: Record<string, () => void> = {
        ArrowLeft: () => move(-1, 0), ArrowRight: () => move(1, 0),
        ArrowDown: () => move(0, 1), ArrowUp: () => move(0, 0, true),
        " ": drop, Escape: () => setPaused(v => !v),
      };
      if (actions[e.key]) { e.preventDefault(); actions[e.key]!(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move, drop]);

  const restart = () => {
    setSaved({ board: empty(), piece: rnd(), next: rnd(), lines: 0, state: "play" });
    setPaused(false); setClearing(false);
  };
  const control = "grid h-12 min-w-0 flex-1 place-items-center rounded-xl border border-white/15 bg-white/10 text-xl text-white shadow-lg transition active:scale-90 active:bg-cyan-300/25 select-none";

  return (
    <div className="mx-auto w-full max-w-[520px] overflow-hidden rounded-[28px] border border-cyan-200/15 bg-[#081426] p-4 text-white shadow-2xl sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold tracking-[.32em] text-cyan-300">L&G ARCADE · 001</p>
          <h3 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">MOMENTS BLOCKS</h3>
          <p className="mt-1 text-xs text-slate-400">Completa 10 líneas para revelar vuestro recuerdo.</p>
        </div>
        <div className="rounded-2xl border border-cyan-300/20 bg-cyan-300/10 px-3 py-2 text-right">
          <p className="text-[9px] tracking-widest text-cyan-200">PUNTOS</p>
          <p className="font-mono text-xl font-black tabular-nums">{String(score).padStart(5, "0")}</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-[1fr_92px] gap-3">
        <div className="relative overflow-hidden rounded-xl border border-cyan-100/20 bg-[#101b30] shadow-[0_12px_35px_rgba(0,0,0,.35)]">
          <canvas ref={canvas} width={W * CELL} height={H * CELL} className="block h-auto w-full" />
          {paused && !done && <div className="absolute inset-0 grid place-items-center bg-[#07111f]/85 backdrop-blur-sm"><div className="text-center"><p className="text-2xl font-black">PAUSA</p><button className="mt-3 rounded-full bg-cyan-300 px-5 py-2 font-bold text-slate-950" onClick={() => setPaused(false)}>Continuar</button></div></div>}
          {state === "over" && <div className="absolute inset-0 grid place-items-center bg-[#07111f]/85 p-4 text-center backdrop-blur-sm"><div><p className="text-xs font-bold tracking-[.25em] text-rose-300">FIN DE PARTIDA</p><p className="mt-2 text-3xl font-black">¡Casi!</p><p className="mt-1 text-sm text-slate-300">{lines}/{GOAL} líneas completadas</p><button className="mt-4 rounded-full bg-cyan-300 px-5 py-2 font-bold text-slate-950" onClick={restart}>Volver a jugar</button></div></div>}
          {state === "won" && <div className="absolute inset-0 flex flex-col items-center justify-end bg-gradient-to-t from-[#07111f]/85 via-transparent to-transparent p-4 text-center"><p className="text-2xl font-black drop-shadow-lg">¡RECUERDO REVELADO! 🩵</p><button className="mt-2 rounded-full bg-white px-5 py-2 text-sm font-bold text-slate-950" onClick={restart}>Jugar otra vez</button></div>}
        </div>
        <aside className="flex flex-col gap-3">
          <div className="rounded-xl border border-white/10 bg-white/[.06] p-3">
            <p className="text-[9px] font-bold tracking-widest text-slate-400">SIGUIENTE</p>
            <div className="mt-3 grid min-h-[76px] place-items-center">
              <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${Math.max(...next.s.map(r => r.length))}, 13px)` }}>
                {next.s.flatMap((row, y) => row.map((v, x) => <span key={y + "-" + x} className="h-[13px] w-[13px] rounded-[3px]" style={{ background: v ? COLORS[next.c - 1] : "transparent", boxShadow: v ? "inset 0 1px 2px #ffffff88, 0 2px 5px #0008" : "none" }} />))}
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[.06] p-3">
            <p className="text-[9px] font-bold tracking-widest text-slate-400">NIVEL</p>
            <p className="mt-1 text-3xl font-black text-cyan-200">{String(level).padStart(2, "0")}</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-cyan-300 transition-all" style={{ width: `${(lines % 2) * 50 + 10}%` }} /></div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[.06] p-3">
            <p className="text-[9px] font-bold tracking-widest text-slate-400">LÍNEAS</p>
            <p className="mt-1 text-3xl font-black">{Math.min(lines, GOAL)}<span className="text-sm text-slate-500">/10</span></p>
            <div className="mt-2 grid grid-cols-5 gap-1">{Array.from({ length: GOAL }, (_, i) => <span key={i} className={`h-1.5 rounded-full ${i < lines ? "bg-cyan-300 shadow-[0_0_8px_#67e8f9]" : "bg-white/10"}`} />)}</div>
          </div>
          <button onClick={() => setPaused(v => !v)} disabled={done} className="rounded-xl border border-white/15 bg-white/10 px-2 py-3 text-xs font-bold text-white disabled:opacity-40">{paused ? "▶ SEGUIR" : "Ⅱ PAUSA"}</button>
        </aside>
      </div>

      {!done && <div className="mt-4 space-y-2">
        <div className="flex gap-2">
          <button className={control} aria-label="Mover a la izquierda" onClick={() => move(-1, 0)}>◀</button>
          <button className={control} aria-label="Girar pieza" onClick={() => move(0, 0, true)}>⟳</button>
          <button className={control} aria-label="Mover a la derecha" onClick={() => move(1, 0)}>▶</button>
        </div>
        <div className="flex gap-2">
          <button className={control} aria-label="Bajar pieza" onClick={() => move(0, 1)}>▼ BAJAR</button>
          <button className={control + " !border-cyan-300/40 !bg-cyan-300 !text-slate-950"} aria-label="Caída rápida" onClick={drop}>⤓ CAÍDA</button>
        </div>
      </div>}

      <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[10px] text-slate-500">
        <span>← → mover · ↑ girar · espacio caída</span><span>PROGRESO GUARDADO ✓</span>
      </div>
    </div>
  );
}
