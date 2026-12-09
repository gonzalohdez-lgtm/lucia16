import { useMemo, useState } from "react";

const SIZE = 8;
const TARGET = 1000;
const REVEAL_PHOTO = "https://d2ol7oe51mr4n9.cloudfront.net/user_3Jba5ZniYw6lkKw3eBUZQS4yu7A/1ede0605-c31f-458c-a30a-e383b741eadd.jpg";
const SHAPES = [
  [[1]], [[1,1]], [[1],[1]], [[1,1,1]], [[1],[1],[1]],
  [[1,1,1,1]], [[1],[1],[1],[1]], [[1,1],[1,1]],
  [[1,1,1],[1,0,0]], [[1,1,1],[0,0,1]], [[1,0],[1,1],[1,0]],
  [[0,1],[1,1],[0,1]], [[1,1,0],[0,1,1]], [[0,1,1],[1,1,0]],
  [[1,1,1],[0,1,0]], [[0,1,0],[1,1,1]], [[1,1],[1,0]],
  [[1,1],[0,1]], [[1,0],[1,1]], [[0,1],[1,1]],
];
const COLORS = ["#55c8f2", "#ff8ab2", "#a78bfa", "#f7bd55", "#65d6a0", "#fb9275", "#6f9cff"];
type Shape = number[][];
type Game = { board: number[][]; pieces: (Shape | null)[]; score: number; over: boolean };
const emptyBoard = () => Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
const randomShape = (): Shape => SHAPES[Math.floor(Math.random() * SHAPES.length)]!;
const newGame = (): Game => ({ board: emptyBoard(), pieces: [randomShape(), randomShape(), randomShape()], score: 0, over: false });
const fits = (board: number[][], shape: Shape, row: number, col: number) =>
  shape.every((line, y) => line.every((v, x) => !v || (row + y < SIZE && col + x < SIZE && !!board[row + y]?.[col + x] === false)));
const canPlaceAnywhere = (board: number[][], shape: Shape) =>
  board.some((line, y) => line.some((_, x) => fits(board, shape, y, x)));

export function BlockBlastDay92() {
  const [game, setGame] = useState<Game>(() => {
    try {
      const raw = localStorage.getItem("lg-block-blast-92");
      if (raw) {
        const parsed = JSON.parse(raw) as Game;
        if (parsed.board?.length === SIZE && Array.isArray(parsed.pieces) && parsed.pieces.length === 3) return parsed;
      }
    } catch {}
    return newGame();
  });
  const [selected, setSelected] = useState<number | null>(null);
  const [hint, setHint] = useState("Elige una pieza y toca una zona del tablero para colocarla.");
  const won = game.score >= TARGET;
  const best = useMemo(() => {
    try { return Number(localStorage.getItem("lg-block-blast-92-best") || 0); } catch { return 0; }
  }, [game.score]);
  const save = (next: Game) => {
    setGame(next);
    try {
      localStorage.setItem("lg-block-blast-92", JSON.stringify(next));
      localStorage.setItem("lg-block-blast-92-best", String(Math.max(best, next.score)));
    } catch {}
  };
  const place = (row: number, col: number) => {
    if (won || game.over || selected === null) return;
    const shape = game.pieces[selected];
    if (!shape) return;
    if (!fits(game.board, shape, row, col)) {
      setHint("Ahí no cabe. Prueba otra posición ✨");
      return;
    }
    const board = game.board.map(line => [...line]);
    shape.forEach((line, y) => line.forEach((v, x) => { if (v) board[row + y]![col + x] = (selected % COLORS.length) + 1; }));
    const fullRows = board.map((line, i) => line.every(Boolean) ? i : -1).filter(i => i >= 0);
    const fullCols = Array.from({ length: SIZE }, (_, x) => x).filter(x => board.every(line => line[x] !== 0));
    const cleared = new Set<string>();
    fullRows.forEach(y => { for (let x = 0; x < SIZE; x++) cleared.add(y + ":" + x); });
    fullCols.forEach(x => { for (let y = 0; y < SIZE; y++) cleared.add(y + ":" + x); });
    cleared.forEach(key => { const [y, x] = key.split(":").map(Number); board[y]![x] = 0; });
    const gained = shape.flat().filter(Boolean).length * 10 + cleared.size * 15 + (fullRows.length + fullCols.length) * 50;
    const pieces = [...game.pieces];
    pieces[selected] = null;
    const refilled = pieces.every(p => p === null) ? [randomShape(), randomShape(), randomShape()] : pieces;
    const next: Game = { board, pieces: refilled, score: game.score + gained, over: false };
    next.over = !won && !refilled.some(p => p && canPlaceAnywhere(board, p)) && next.score < TARGET;
    save(next);
    setSelected(null);
    setHint(cleared.size ? `¡Limpieza! +${gained} puntos 🎉` : `+${gained} puntos. ¡Sigue!`);
  };
  const restart = () => { save(newGame()); setSelected(null); setHint("¡Nueva partida! Llega a 1.000 puntos para descubrir la foto."); };

  return <div className="mx-auto w-full max-w-[520px] rounded-[28px] border border-sky-200/30 bg-gradient-to-br from-[#101d3c] via-[#172b50] to-[#0c1830] p-4 text-white shadow-2xl sm:p-5">
    <div className="text-center">
      <p className="text-[10px] font-black tracking-[.35em] text-sky-300">L&G MINI ARCADE · 009.2</p>
      <h3 className="mt-1 text-3xl font-black tracking-tight">BLOCK BLAST</h3>
      <p className="mt-1 text-sm text-sky-100/70">Completa filas y columnas. ¡Cada bloque cuenta!</p>
    </div>
    <div className="mt-4 flex items-center justify-between rounded-2xl border border-white/10 bg-white/10 px-4 py-3">
      <div><p className="text-[9px] tracking-widest text-sky-200">PUNTUACIÓN</p><p className="font-mono text-3xl font-black tabular-nums">{game.score.toLocaleString("es-ES")}</p></div>
      <div className="text-right"><p className="text-[9px] tracking-widest text-sky-200">OBJETIVO</p><p className="text-xl font-black">1.000</p><div className="mt-1 h-2 w-28 overflow-hidden rounded-full bg-black/30"><div className="h-full rounded-full bg-emerald-300 transition-all" style={{width: Math.min(100, game.score / TARGET * 100) + "%"}} /></div></div>
    </div>
    <div className="mt-4 grid grid-cols-8 gap-1 rounded-2xl border border-white/10 bg-[#071226] p-2">
      {game.board.flatMap((line, y) => line.map((value, x) => <button key={y + "-" + x} type="button" aria-label={`Fila ${y + 1}, columna ${x + 1}`} onClick={() => place(y, x)} className="aspect-square min-w-0 rounded-[5px] border border-white/[.07] transition active:scale-90" style={{background: value ? `linear-gradient(145deg, ${COLORS[value - 1]}, #26385d)` : "rgba(255,255,255,.055)", boxShadow: value ? "inset 0 1px 2px #ffffff80, 0 2px 5px #0008" : "none"}} />))}
    </div>
    <p className="mt-3 min-h-10 text-center text-xs text-sky-100/80">{hint}</p>
    {!won && !game.over && <div className="mt-2 grid grid-cols-3 gap-2">
      {game.pieces.map((shape, i) => <button key={i} type="button" disabled={!shape} onClick={() => setSelected(selected === i ? null : i)} className={`flex min-h-[104px] items-center justify-center rounded-2xl border p-2 transition ${selected === i ? "border-amber-300 bg-amber-300/20 ring-2 ring-amber-300/40" : "border-white/10 bg-white/[.07]"} disabled:opacity-20`}>
        {shape && <div className="grid gap-[3px]" style={{gridTemplateColumns:`repeat(${Math.max(...shape.map(r=>r.length))}, 17px)`}}>{shape.flatMap((line,y)=>line.map((v,x)=><span key={y+"-"+x} className="h-[17px] w-[17px] rounded-[4px]" style={{background:v?COLORS[i%COLORS.length]:"transparent",boxShadow:v?"inset 0 1px 2px #ffffff88,0 2px 4px #0008":"none"}} />))}</div>}
      </button>)}
    </div>}
    {won ? <div className="mt-5 rounded-3xl border border-emerald-200/30 bg-emerald-300/10 p-4 text-center">
      <p className="text-2xl font-black text-emerald-200">¡FOTO DESBLOQUEADA! 🩵</p>
      <p className="mt-1 text-sm text-white/80">Has llegado a los 1.000 puntos. Este recuerdo es para ti.</p>
      <img src={REVEAL_PHOTO} alt="Foto especial desbloqueada" className="mt-4 max-h-[560px] w-full rounded-2xl object-contain" />
      <button onClick={restart} className="mt-4 rounded-full bg-white px-5 py-2 text-sm font-bold text-slate-900">Volver a jugar</button>
    </div> : game.over ? <div className="mt-4 rounded-2xl border border-rose-200/30 bg-rose-400/10 p-4 text-center"><p className="text-xl font-black">¡No quedan movimientos!</p><p className="mt-1 text-sm text-white/75">Te faltan {Math.max(0,TARGET-game.score)} puntos para descubrir la foto.</p><button onClick={restart} className="mt-3 rounded-full bg-white px-5 py-2 font-bold text-slate-900">Reintentar</button></div> : <div className="mt-4 flex items-center justify-between gap-3"><p className="text-[10px] text-sky-100/55">Récord: {Math.max(best, game.score).toLocaleString("es-ES")}</p><button onClick={restart} className="rounded-full border border-white/20 px-4 py-2 text-xs font-bold text-white">Reiniciar</button></div>}
    <p className="mt-4 text-center text-[9px] tracking-wider text-sky-100/40">TOCA UNA PIEZA · TOCA EL TABLERO · COMPLETA FILAS Y COLUMNAS</p>
  </div>;
}
