import { useEffect, useMemo, useRef, useState } from "react";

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
const COLORS = ["#42B9E8", "#F28CB5", "#9B86EA", "#F2B84B", "#62C99B", "#F18B73", "#7198F5"];
type Shape = number[][];
type Game = { board: number[][]; pieces: (Shape | null)[]; score: number; over: boolean };
type Drag = { index: number; x: number; y: number; row: number; col: number; valid: boolean };
const emptyBoard = () => Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
const randomShape = (): Shape => SHAPES[Math.floor(Math.random() * SHAPES.length)]!;
const newGame = (): Game => ({ board: emptyBoard(), pieces: [randomShape(), randomShape(), randomShape()], score: 0, over: false });
const fits = (board: number[][], shape: Shape, row: number, col: number) =>
  shape.every((line, y) => line.every((v, x) => !v || (row + y >= 0 && row + y < SIZE && col + x >= 0 && col + x < SIZE && board[row + y]?.[col + x] === 0)));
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
  const [drag, setDrag] = useState<Drag | null>(null);
  const [hint, setHint] = useState("Arrastra una pieza al tablero y suéltala donde quieras.");
  const [clearing, setClearing] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const boardRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Drag | null>(null);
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

  const commitPlacement = (index: number, row: number, col: number) => {
    if (won || game.over || busy) return;
    const shape = game.pieces[index];
    if (!shape) return;
    if (!fits(game.board, shape, row, col)) {
      setHint("¡Prueba en otro hueco!");
      return;
    }
    const board = game.board.map(line => [...line]);
    shape.forEach((line, y) => line.forEach((v, x) => { if (v) board[row + y]![col + x] = (index % COLORS.length) + 1; }));
    const fullRows = board.map((line, i) => line.every(Boolean) ? i : -1).filter(i => i >= 0);
    const fullCols = Array.from({ length: SIZE }, (_, x) => x).filter(x => board.every(line => line[x] !== 0));
    const cleared = new Set<string>();
    fullRows.forEach(y => { for (let x = 0; x < SIZE; x++) cleared.add(y + ":" + x); });
    fullCols.forEach(x => { for (let y = 0; y < SIZE; y++) cleared.add(y + ":" + x); });
    const gained = shape.flat().filter(Boolean).length * 10 + cleared.size * 15 + (fullRows.length + fullCols.length) * 50;
    const pieces = [...game.pieces];
    pieces[index] = null;
    const refilled = pieces.every(p => p === null) ? [randomShape(), randomShape(), randomShape()] : pieces;
    const next: Game = { board, pieces: refilled, score: game.score + gained, over: false };
    const finish = () => {
      const finalBoard = board.map(line => [...line]);
      cleared.forEach(key => {
        const [y, x] = key.split(":").map(Number);
        if (y === undefined || x === undefined) return;
        const line = finalBoard[y];
        if (line) line[x] = 0;
      });
      next.board = finalBoard;
      next.over = !refilled.some(p => p && canPlaceAnywhere(finalBoard, p)) && next.score < TARGET;
      save(next);
      setClearing([]);
      setBusy(false);
      setHint(cleared.size ? `¡Línea completada! +${gained} puntos ✨` : `+${gained} puntos. ¡Sigue!`);
    };
    if (cleared.size) {
      setBusy(true);
      setClearing([...cleared]);
      setHint(fullRows.length && fullCols.length ? "¡COMBO! ¡Fila y columna!" : fullRows.length ? "¡FILA COMPLETADA!" : "¡COLUMNA COMPLETADA!");
      window.setTimeout(finish, 420);
    } else finish();
    setDrag(null);
    dragRef.current = null;
  };

  const updateDrag = (index: number, clientX: number, clientY: number) => {
    const rect = boardRef.current?.getBoundingClientRect();
    const shape = game.pieces[index];
    if (!rect || !shape) return;
    const cell = rect.width / SIZE;
    const col = Math.floor((clientX - rect.left) / cell - (Math.max(...shape.map(r => r.length)) - 1) / 2);
    const row = Math.floor((clientY - rect.top) / cell - (shape.length - 1) / 2);
    const next = { index, x: clientX, y: clientY, row, col, valid: fits(game.board, shape, row, col) };
    dragRef.current = next;
    setDrag(next);
  };

  useEffect(() => {
    if (!drag) return;
    const move = (event: PointerEvent) => updateDrag(drag.index, event.clientX, event.clientY);
    const up = (event: PointerEvent) => {
      const current = dragRef.current;
      if (current) commitPlacement(current.index, current.row, current.col);
      setDrag(null);
      dragRef.current = null;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  });

  const restart = () => {
    const next = newGame();
    save(next);
    setDrag(null);
    dragRef.current = null;
    setClearing([]);
    setBusy(false);
    setHint("¡Nueva partida! Llega a 1.000 puntos para descubrir la foto.");
  };
  const dragShape = drag ? game.pieces[drag.index] : null;
  const previewCells = new Set<string>();
  if (drag && dragShape) dragShape.forEach((line, y) => line.forEach((v, x) => {
    if (v && drag.row + y >= 0 && drag.row + y < SIZE && drag.col + x >= 0 && drag.col + x < SIZE) previewCells.add((drag.row + y) + ":" + (drag.col + x));
  }));

  return <div className="mx-auto w-full max-w-[620px] overflow-hidden rounded-[30px] border border-white/70 bg-white p-4 text-slate-900 shadow-[0_24px_70px_rgba(27,54,93,.16)] sm:p-6">
    <style>{`
      @keyframes bb-pop { 0%{transform:scale(.72);opacity:.55} 65%{transform:scale(1.13);opacity:1} 100%{transform:scale(1);opacity:1} }
      @keyframes bb-clear { 0%{transform:scale(1);filter:brightness(1)} 45%{transform:scale(1.12);filter:brightness(2.1)} 100%{transform:scale(.15);opacity:0;filter:brightness(2.8)} }
      @keyframes bb-float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-5px)} }
      .bb-block{animation:bb-pop .18s ease-out both}
      .bb-clearing{animation:bb-clear .4s ease-in both;z-index:2}
      .bb-piece{touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab}
      .bb-piece:active{cursor:grabbing}
    `}</style>
    <div className="text-center">
      <p className="text-[10px] font-bold tracking-[.34em] text-sky-600">L&G ARCADE · DÍA 9.2</p>
      <h3 className="mt-1 text-3xl font-black tracking-[-.06em] text-slate-900 sm:text-4xl">BLOCK BLAST</h3>
      <p className="mt-1 text-sm text-slate-500">Arrastra · Encaja · Completa</p>
    </div>
    <div className="mt-5 flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
      <div><p className="text-[9px] font-bold tracking-[.2em] text-slate-400">PUNTOS</p><p className="font-mono text-3xl font-black tabular-nums">{game.score.toLocaleString("es-ES")}</p></div>
      <div className="text-right"><p className="text-[9px] font-bold tracking-[.2em] text-slate-400">OBJETIVO · 1.000</p><div className="mt-2 h-2 w-32 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-sky-500 transition-all duration-500" style={{width:Math.min(100,game.score/TARGET*100)+"%"}} /></div></div>
    </div>
    <div ref={boardRef} className="relative mt-4 grid aspect-square w-full grid-cols-8 gap-[3px] rounded-[24px] bg-slate-100 p-2 shadow-inner sm:gap-1 sm:p-3" style={{touchAction:"none"}}>
      {game.board.flatMap((line,y)=>line.map((value,x)=>{
        const key=y+":"+x;
        const preview=previewCells.has(key);
        const previewValid=drag?.valid ?? false;
        const color=preview && previewValid ? COLORS[drag!.index%COLORS.length] : value ? COLORS[value-1] : "";
        return <div key={key} className={`relative aspect-square min-w-0 overflow-hidden rounded-[5px] sm:rounded-[7px] ${clearing.includes(key)?"bb-clearing":""}`} style={{background:color? `linear-gradient(145deg,${color},${color}bb)` : "#e4eaf1",boxShadow:color?"inset 0 1px 2px #ffffffaa,0 2px 3px #64748b25":"inset 0 1px 2px #cbd5e1",transition:"background .12s ease"}}>
          {value>0 && <span className="pointer-events-none absolute inset-[1px] rounded-[4px] border border-white/30" />}
          {preview && <span className={`pointer-events-none absolute inset-0 rounded-[5px] border-2 ${previewValid?"border-white/90":"border-rose-400"}`} />}
        </div>;
      }))}

    </div>
    <p className="mt-3 min-h-6 text-center text-xs font-medium text-slate-500">{busy ? "¡Bien hecho! Mira cómo desaparecen los bloques…" : hint}</p>
    {drag && dragShape && <div className="pointer-events-none fixed z-[100] -translate-x-1/2" style={{left:drag.x,top:Math.max(8,drag.y-(dragShape.length*Math.max(20,Math.min(34,(boardRef.current?.getBoundingClientRect().width ?? 320)/SIZE*.82))-30))}}>
      <div className="rounded-2xl border border-white/80 bg-slate-900/90 p-2.5 shadow-[0_12px_35px_rgba(15,23,42,.38)] backdrop-blur-sm">
        <div className="grid gap-[3px]" style={{gridTemplateColumns:`repeat(${Math.max(...dragShape.map(line=>line.length))}, ${Math.max(20,Math.min(34,(boardRef.current?.getBoundingClientRect().width ?? 320)/SIZE*.82))}px)`}}>
          {dragShape.flatMap((line,y)=>line.map((v,x)=><span key={y+"-"+x} className="block rounded-[5px]" style={{width:Math.max(20,Math.min(34,(boardRef.current?.getBoundingClientRect().width ?? 320)/SIZE*.82)),height:Math.max(20,Math.min(34,(boardRef.current?.getBoundingClientRect().width ?? 320)/SIZE*.82)),background:v?(drag.valid?COLORS[drag.index%COLORS.length]:"#fb7185"):"transparent",boxShadow:v?"inset 0 1px 2px #ffffffbb,0 3px 7px #00000035":"none",border:v?"1px solid #ffffff55":"none"}} />))}
        </div>
      </div>
    </div>}
    {!won && !game.over && <div className="mt-3 grid grid-cols-3 gap-3 rounded-2xl bg-slate-50 p-3 sm:p-4">
      {game.pieces.map((shape,i)=><div key={i} className="flex min-h-[104px] items-center justify-center">
        {shape && <button type="button" aria-label="Arrastrar pieza al tablero" disabled={busy} onPointerDown={e=>{e.preventDefault();updateDrag(i,e.clientX,e.clientY);}} className="bb-piece rounded-xl p-2 transition-transform hover:scale-105 active:scale-95 disabled:opacity-30">
          <div className="grid gap-[4px]" style={{gridTemplateColumns:`repeat(${Math.max(...shape.map(r=>r.length))}, clamp(15px,4.4vw,25px))`}}>
            {shape.flatMap((line,y)=>line.map((v,x)=><span key={y+"-"+x} className="block rounded-[5px]" style={{width:"clamp(15px,4.4vw,25px)",height:"clamp(15px,4.4vw,25px)",background:v?COLORS[i%COLORS.length]:"transparent",boxShadow:v?"inset 0 1px 2px #ffffffaa,0 2px 4px #64748b30":"none"}} />))}
          </div>
        </button>}
      </div>)}
    </div>}
    {won ? <div className="mt-5 rounded-3xl bg-sky-50 p-4 text-center"><p className="text-2xl font-black text-sky-700">¡RECUERDO DESBLOQUEADO! 🩵</p><p className="mt-1 text-sm text-slate-600">Has conseguido los 1.000 puntos.</p><img src={REVEAL_PHOTO} alt="Foto especial desbloqueada" className="mt-4 max-h-[560px] w-full rounded-2xl object-contain" /><button onClick={restart} className="mt-4 rounded-full bg-slate-900 px-6 py-3 text-sm font-bold text-white">Volver a jugar</button></div> : game.over ? <div className="mt-4 rounded-2xl bg-rose-50 p-4 text-center"><p className="text-xl font-black">¡No quedan movimientos!</p><p className="mt-1 text-sm text-slate-600">Te faltan {Math.max(0,TARGET-game.score)} puntos para descubrir la foto.</p><button onClick={restart} className="mt-3 rounded-full bg-slate-900 px-5 py-2 font-bold text-white">Reintentar</button></div> : <div className="mt-4 flex items-center justify-between"><p className="text-[10px] font-medium text-slate-400">RÉCORD · {Math.max(best,game.score).toLocaleString("es-ES")}</p><button onClick={restart} className="rounded-full bg-slate-100 px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-200">Reiniciar</button></div>}
    <p className="mt-4 text-center text-[9px] font-semibold tracking-[.18em] text-slate-300">DESLIZA LAS PIEZAS HASTA EL TABLERO</p>
  </div>;
}
