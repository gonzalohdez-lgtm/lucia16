import { useEffect, useMemo, useRef, useState } from "react";

const SIZE = 8;
const TARGET = 100000;
const REVEAL_PHOTO = "https://d2ol7oe51mr4n9.cloudfront.net/user_3Jba5ZniYw6lkKw3eBUZQS4yu7A/1ede0605-c31f-458c-a30a-e383b741eadd.jpg";
const SHAPES = [
  [[1]], [[1,1]], [[1],[1]], [[1,1,1]], [[1],[1],[1]],
  [[1,1,1,1]], [[1],[1],[1],[1]], [[1,1],[1,1]],
  [[1,1,1],[1,0,0]], [[1,1,1],[0,0,1]], [[1,0],[1,1],[1,0]],
  [[0,1],[1,1],[0,1]], [[1,1,0],[0,1,1]], [[0,1,1],[1,1,0]],
  [[1,1,1],[0,1,0]], [[0,1,0],[1,1,1]], [[1,1],[1,0]],
  [[1,1],[0,1]], [[1,0],[1,1]], [[0,1],[1,1]],
  [[1,1,1],[1,1,1],[1,1,1]],
  [[1,0,0],[1,0,0],[1,1,1]],
];
const COLORS = ["#D8B66A", "#35C6D4", "#F28A55", "#A78BFA", "#E96F9A", "#78C98B", "#F0C94E"];
const BLOCK_PAINTS = [
  { background: "linear-gradient(145deg,#fff0b0 0%,#d8b66a 43%,#8d642e 100%)", shadow: "inset 1px 1px 3px #fff8d8,inset -2px -2px 3px #70491e,0 3px 4px #160a0755" },
  { background: "linear-gradient(145deg,#b8fbff 0%,#35c6d4 45%,#087b91 100%)", shadow: "inset 1px 1px 3px #e1ffff,inset -2px -2px 3px #075d70,0 3px 4px #160a0755" },
  { background: "linear-gradient(145deg,#ffd0a8 0%,#f28a55 45%,#a83f2b 100%)", shadow: "inset 1px 1px 3px #fff0df,inset -2px -2px 3px #87351f,0 3px 4px #160a0755" },
  { background: "linear-gradient(145deg,#e4d7ff 0%,#a78bfa 45%,#6042b3 100%)", shadow: "inset 1px 1px 3px #f7efff,inset -2px -2px 3px #4d3597,0 3px 4px #160a0755" },
  { background: "linear-gradient(145deg,#ffc5dc 0%,#e96f9a 45%,#a93665 100%)", shadow: "inset 1px 1px 3px #ffe8f2,inset -2px -2px 3px #8f2854,0 3px 4px #160a0755" },
  { background: "linear-gradient(145deg,#d2ffdb 0%,#78c98b 45%,#367b4c 100%)", shadow: "inset 1px 1px 3px #effff1,inset -2px -2px 3px #28613b,0 3px 4px #160a0755" },
  { background: "linear-gradient(145deg,#fff2a8 0%,#f0c94e 45%,#ad791c 100%)", shadow: "inset 1px 1px 3px #fffbd5,inset -2px -2px 3px #936313,0 3px 4px #160a0755" },
];
type Shape = number[][];
type Game = { board: number[][]; pieces: (Shape | null)[]; score: number; over: boolean };
type Drag = { index: number; x: number; y: number; row: number; col: number; valid: boolean; color: number };
const emptyBoard = () => Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
const previewHeightOffset = (shape: Shape, _previewCell: number) => Math.max(0, shape.length - 1) * 3;
const randomShape = (): Shape => SHAPES[Math.floor(Math.random() * SHAPES.length)]!;
const newGame = (): Game => ({ board: emptyBoard(), pieces: [randomShape(), randomShape(), randomShape()], score: 0, over: false });
const fits = (board: number[][], shape: Shape, row: number, col: number) =>
  shape.every((line, y) => line.every((v, x) => !v || (row + y >= 0 && row + y < SIZE && col + x >= 0 && col + x < SIZE && board[row + y]?.[col + x] === 0)));
const canPlaceAnywhere = (board: number[][], shape: Shape) =>
  board.some((line, y) => line.some((_, x) => fits(board, shape, y, x)));

export function BlockBlastDay92({ profile }: { profile: "lucia" | "gonzalo" }) {
  const gameKey = profile === "lucia" ? "lg-block-blast-92-lucia" : "lg-block-blast-92";
  const bestKey = profile === "lucia" ? "lg-block-blast-92-best-lucia" : "lg-block-blast-92-best";
  const presetKey = "lg-block-blast-92-lucia-49990-preset";
  const [game, setGame] = useState<Game>(() => {
    try {
      const raw = localStorage.getItem(gameKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Game;
        if (parsed.board?.length === SIZE && Array.isArray(parsed.pieces) && parsed.pieces.length === 3) return parsed;
      }
    } catch {}
    return newGame();
  });
  useEffect(() => {
    if (profile !== "lucia" || localStorage.getItem(presetKey) === "true") return;
    try {
      const raw = localStorage.getItem(gameKey);
      const current = raw ? JSON.parse(raw) as Game : newGame();
      const preset = { ...current, score: 49990, over: false };
      localStorage.setItem(gameKey, JSON.stringify(preset));
      localStorage.setItem(bestKey, String(Math.max(49990, Number(localStorage.getItem(bestKey) || 0))));
      localStorage.setItem(presetKey, "true");
      setGame(preset);
    } catch {}
  }, []);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [hint, setHint] = useState("Arrastra una pieza al tablero y suéltala donde quieras.");
  const [clearing, setClearing] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const boardRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Drag | null>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      rootRef.current?.scrollIntoView({ block: "start", behavior: "auto" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);
  const pendingPointer = useRef<{ x: number; y: number } | null>(null);
  const moveFrame = useRef<number | null>(null);
  const won = game.score >= TARGET;
  const best = useMemo(() => {
    try { return Number(localStorage.getItem(bestKey) || 0); } catch { return 0; }
  }, [game.score]);
  const save = (next: Game) => {
    setGame(next);
    try {
      localStorage.setItem(gameKey, JSON.stringify(next));
      localStorage.setItem(bestKey, String(Math.max(best, next.score)));
    } catch {}
  };

  const commitPlacement = (index: number, row: number, col: number, color: number) => {
    if (won || game.over || busy) return;
    const shape = game.pieces[index];
    if (!shape) return;
    if (!fits(game.board, shape, row, col)) {
      setHint("¡Prueba en otro hueco!");
      return;
    }
    const board = game.board.map(line => [...line]);
    shape.forEach((line, y) => line.forEach((v, x) => { if (v) board[row + y]![col + x] = color; }));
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
    // El centro de la figura flotante es el punto real de colocación:
    // se calcula con el mismo desplazamiento que usa la previsualización sobre el dedo.
    const previewCell = Math.max(20, Math.min(34, rect.width / SIZE * .82));
    const previewHeight = shape.length * previewCell + Math.max(0, shape.length - 1) * 3;
    const lift = 86;
    const silhouetteCenterX = clientX;
    const silhouetteCenterY = clientY - lift - previewHeight / 2;
    const col = Math.floor((silhouetteCenterX - rect.left) / cell - (Math.max(...shape.map(r => r.length)) - 1) / 2);
    const row = Math.floor((silhouetteCenterY - rect.top) / cell - (shape.length - 1) / 2);
    const color = dragRef.current?.index === index ? dragRef.current.color : Math.floor(Math.random() * COLORS.length) + 1;
    const next = { index, x: clientX, y: clientY, row, col, valid: fits(game.board, shape, row, col), color };
    dragRef.current = next;
    setDrag(next);
  };

  useEffect(() => {
    if (!drag) return;

    // En iPhone Safari el rebote de la página puede mover el documento incluso
    // con touch-action:none. Fijamos el body durante todo el arrastre.
    const scrollY = window.scrollY;
    const body = document.body;
    const html = document.documentElement;
    const previous = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
      overflow: body.style.overflow,
      touchAction: body.style.touchAction,
      htmlOverflow: html.style.overflow,
      htmlOverscroll: html.style.overscrollBehavior,
    };
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    body.style.overflow = "hidden";
    body.style.touchAction = "none";
    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";

    const stopPageMovement = (event: TouchEvent | WheelEvent) => event.preventDefault();
    document.addEventListener("touchmove", stopPageMovement, { passive: false, capture: true });
    document.addEventListener("wheel", stopPageMovement, { passive: false, capture: true });

    // Agrupa los movimientos del dedo: como máximo un render por frame.
    const move = (event: PointerEvent) => {
      pendingPointer.current = { x: event.clientX, y: event.clientY };
      if (moveFrame.current === null) {
        moveFrame.current = window.requestAnimationFrame(() => {
          moveFrame.current = null;
          const point = pendingPointer.current;
          const current = dragRef.current;
          if (point && current) updateDrag(current.index, point.x, point.y);
        });
      }
    };
    const up = (event: PointerEvent) => {
      if (moveFrame.current !== null) {
        window.cancelAnimationFrame(moveFrame.current);
        moveFrame.current = null;
      }
      pendingPointer.current = null;
      const current = dragRef.current;
      if (current) {
        const rect = boardRef.current?.getBoundingClientRect();
        const shape = game.pieces[current.index];
        if (rect && shape) {
          const cell = rect.width / SIZE;
          const previewCell = Math.max(20, Math.min(34, rect.width / SIZE * .82));
          const previewHeight = shape.length * previewCell + Math.max(0, previewHeightOffset(shape, previewCell));
          const centerY = event.clientY - 86 - previewHeight / 2;
          const col = Math.floor((event.clientX - rect.left) / cell - (Math.max(...shape.map(r => r.length)) - 1) / 2);
          const row = Math.floor((centerY - rect.top) / cell - (shape.length - 1) / 2);
          commitPlacement(current.index, row, col, current.color);
        }
      }
      setDrag(null);
      dragRef.current = null;
    };
    const cancel = () => {
      if (moveFrame.current !== null) window.cancelAnimationFrame(moveFrame.current);
      moveFrame.current = null;
      pendingPointer.current = null;
      setDrag(null);
      dragRef.current = null;
    };
    const stopTouchScroll = (event: TouchEvent) => {
      if (dragRef.current) event.preventDefault();
    };
    window.addEventListener("touchmove", stopTouchScroll, { passive: false });
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    return () => {
      window.removeEventListener("touchmove", stopTouchScroll);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      document.removeEventListener("touchmove", stopPageMovement, true);
      document.removeEventListener("wheel", stopPageMovement, true);
      body.style.position = previous.position;
      body.style.top = previous.top;
      body.style.left = previous.left;
      body.style.right = previous.right;
      body.style.width = previous.width;
      body.style.overflow = previous.overflow;
      body.style.touchAction = previous.touchAction;
      html.style.overflow = previous.htmlOverflow;
      html.style.overscrollBehavior = previous.htmlOverscroll;
      window.scrollTo(0, scrollY);
      if (moveFrame.current !== null) window.cancelAnimationFrame(moveFrame.current);
      moveFrame.current = null;
    };
  }, [drag?.index, game.board, game.pieces, game.over, busy, won]);

  const retryAfterLoss = () => {
    const next: Game = { ...newGame(), score: game.score, over: false };
    save(next);
    setDrag(null);
    dragRef.current = null;
    setClearing([]);
    setBusy(false);
    setHint("Nueva oportunidad. ¡Tus puntos se mantienen! Sigue desde tu puntuación anterior.");
  };

  const restart = () => {
    const next = newGame();
    save(next);
    setDrag(null);
    dragRef.current = null;
    setClearing([]);
    setBusy(false);
    setHint("¡Nueva partida! Llega a 100.000 puntos para descubrir la foto.");
  };
  const dragShape = drag ? game.pieces[drag.index] : null;
  const previewCells = new Set<string>();
  if (drag && dragShape) dragShape.forEach((line, y) => line.forEach((v, x) => {
    if (v && drag.row + y >= 0 && drag.row + y < SIZE && drag.col + x >= 0 && drag.col + x < SIZE) previewCells.add((drag.row + y) + ":" + (drag.col + x));
  }));

  return <div ref={rootRef} className={`bb-wood mx-auto w-full max-w-[620px] scroll-mt-2 overflow-hidden rounded-[24px] border border-[#75452c] p-2.5 text-[#f4dca8] shadow-[0_24px_70px_rgba(24,10,3,.48)] sm:rounded-[30px] sm:p-5 ${drag ? "bb-dragging" : ""}`} style={drag ? { touchAction: "none", overscrollBehavior: "none" } : undefined}>
    <style>{`
      @keyframes bb-pop { 0%{transform:scale(.72);opacity:.55} 65%{transform:scale(1.13);opacity:1} 100%{transform:scale(1);opacity:1} }
      @keyframes bb-clear { 0%{transform:scale(1);filter:brightness(1)} 45%{transform:scale(1.12);filter:brightness(2.1)} 100%{transform:scale(.15);opacity:0;filter:brightness(2.8)} }
      @keyframes bb-float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-5px)} }
      .bb-block{animation:bb-pop .18s ease-out both}
      .bb-clearing{animation:bb-clear .4s ease-in both;z-index:2}
      .bb-piece{touch-action:none!important;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;cursor:grab}\n      .bb-dragging,.bb-dragging *{touch-action:none!important;overscroll-behavior:none!important}\n      .bb-dragging{overflow:hidden}
      .bb-piece:active{cursor:grabbing}
      .bb-wood{background-color:#56321f;background-image:radial-gradient(ellipse at 50% 0%,rgba(190,123,65,.25),transparent 58%),repeating-linear-gradient(3deg,rgba(20,8,2,.10) 0px,rgba(20,8,2,.10) 2px,rgba(255,199,125,.025) 3px,transparent 9px),linear-gradient(135deg,#69412a,#452719 55%,#59331f)}
      .bb-gold{background:linear-gradient(145deg,#f3d994 0%,#d7b66c 42%,#9f783b 100%);box-shadow:inset 1px 1px 2px #fff0b8,inset -2px -2px 3px #755126,0 2px 3px #1e0e0755}
      .bb-cell{background:linear-gradient(145deg,#3b2117,#452719);box-shadow:inset 1px 1px 2px #1d0d08, inset -1px -1px 1px #70462d}\n      .bb-piece{contain:layout paint}\n      .bb-board-cell{contain:layout paint;will-change:background,box-shadow}
    `}</style>
    <div className="text-center">
      <p className="text-[9px] font-bold tracking-[.3em] text-[#c99c5a]">L&G ARCADE · DÍA 9.2</p>
      <h3 className="mt-0.5 text-2xl font-black tracking-[-.06em] text-[#f0d18a] drop-shadow-[0_3px_4px_#1c0c06] sm:text-4xl">BLOCK BLAST</h3>
      <p className="mt-0.5 text-xs text-[#c7a77b]">Arrastra · Encaja · Completa</p>
    </div>
    <div className="mt-2.5 flex items-center justify-between rounded-2xl border border-[#8b5c37] bg-[#3b2117]/80 px-4 py-3 shadow-inner">
      <div><p className="text-[9px] font-bold tracking-[.2em] text-[#c4a06d]">PUNTOS</p><p className="font-mono text-3xl font-black tabular-nums text-[#13c5c6] drop-shadow-[0_0_8px_#0c9fa7] sm:text-5xl">{game.score.toLocaleString("es-ES")}</p></div>
      <div className="text-right"><p className="text-[9px] font-bold tracking-[.2em] text-slate-400">OBJETIVO · 100.000</p><div className="mt-2 h-2 w-32 overflow-hidden rounded-full bg-[#24130d]"><div className="h-full rounded-full bg-[#17c6c6] transition-all duration-500" style={{width:Math.min(100,game.score/TARGET*100)+"%"}} /></div></div>
    </div>
    <div ref={boardRef} className="relative mx-auto mt-2.5 grid aspect-square w-full max-w-[min(100%,calc(100svh-300px))] grid-cols-8 gap-[3px] rounded-[9px] border-2 border-[#875637] bg-[#2b170f] p-[5px] shadow-[0_8px_18px_#1b0c07aa,inset_0_0_12px_#160a06] sm:gap-1 sm:p-2" style={{touchAction:"none"}}>
      {game.board.flatMap((line,y)=>line.map((value,x)=>{
        const key=y+":"+x;
        const preview=previewCells.has(key);
        const previewValid=drag?.valid ?? false;
        const paintValue=preview && previewValid ? drag!.color : value;
        const paint=paintValue ? BLOCK_PAINTS[paintValue-1] : null;
        return <div key={key} className={`bb-board-cell relative aspect-square min-w-0 overflow-hidden rounded-[5px] sm:rounded-[7px] ${clearing.includes(key)?"bb-clearing":""}`} style={{background:paint?.background ?? "transparent",boxShadow:paint?.shadow ?? "inset 1px 1px 2px #1c0d08,inset -1px -1px 1px #70462d",transition:"background .18s ease, box-shadow .18s ease"}}>
          {value>0 && <span className="pointer-events-none absolute inset-[1px] rounded-[4px] border border-white/30" />}
          {preview && <span className={`pointer-events-none absolute inset-0 rounded-[5px] border-2 ${previewValid?"border-white/90":"border-rose-400"}`} />}
        </div>;
      }))}

    </div>
    <p className="mt-1.5 min-h-5 text-center text-[11px] font-semibold text-[#d5b88c]">{busy ? "¡Bien hecho! Mira cómo desaparecen los bloques…" : hint}</p>
    {drag && dragShape && <div className="pointer-events-none fixed z-[100] -translate-x-1/2" style={{left:drag.x,top:Math.max(4,drag.y-(dragShape.length*Math.max(20,Math.min(34,(boardRef.current?.getBoundingClientRect().width ?? 320)/SIZE*.82))-0)-86)}}>
      <div className="drop-shadow-[0_8px_12px_rgba(0,0,0,.42)]">
        <div className="grid gap-[3px]" style={{gridTemplateColumns:`repeat(${Math.max(...dragShape.map(line=>line.length))}, ${Math.max(20,Math.min(34,(boardRef.current?.getBoundingClientRect().width ?? 320)/SIZE*.82))}px)`}}>
          {dragShape.flatMap((line,y)=>line.map((v,x)=><span key={y+"-"+x} className="block rounded-[6px]" style={{width:Math.max(20,Math.min(34,(boardRef.current?.getBoundingClientRect().width ?? 320)/SIZE*.82)),height:Math.max(20,Math.min(34,(boardRef.current?.getBoundingClientRect().width ?? 320)/SIZE*.82)),background:v?(drag.valid?BLOCK_PAINTS[drag.color-1].background:"#fb7185"):"transparent",boxShadow:v?(drag.valid?BLOCK_PAINTS[drag.color-1].shadow:"0 0 10px #fb7185"):"none",border:v?"1px solid #ffffff70":"none"}} />))}
        </div>
      </div>
    </div>}
    {!won && !game.over && <div className="mt-2 grid grid-cols-3 gap-2 rounded-2xl border border-[#805333] bg-[#321c13]/75 p-3 shadow-inner sm:p-4">
      {game.pieces.map((shape,i)=><div key={i} className="flex min-h-[76px] items-center justify-center">
        {shape && <button type="button" aria-label="Arrastrar pieza al tablero" disabled={busy} onPointerDown={e=>{e.preventDefault();updateDrag(i,e.clientX,e.clientY);}} className="bb-piece rounded-xl p-2 transition-transform hover:scale-105 active:scale-95 disabled:opacity-30">
          <div className="grid gap-[4px]" style={{gridTemplateColumns:`repeat(${Math.max(...shape.map(r=>r.length))}, clamp(15px,4.4vw,25px))`}}>
            {shape.flatMap((line,y)=>line.map((v,x)=><span key={y+"-"+x} className="block rounded-[5px]" style={{width:"clamp(15px,4.4vw,25px)",height:"clamp(15px,4.4vw,25px)",background:v?BLOCK_PAINTS[i%BLOCK_PAINTS.length].background:"transparent",boxShadow:v?BLOCK_PAINTS[i%BLOCK_PAINTS.length].shadow:"none"}} />))}
          </div>
        </button>}
      </div>)}
    </div>}
    {won ? <div className="mt-5 rounded-3xl bg-sky-50 p-4 text-center"><p className="text-2xl font-black text-sky-700">¡RECUERDO DESBLOQUEADO! 🩵</p><p className="mt-1 text-sm text-slate-600">Has conseguido los 100.000 puntos.</p><img src={REVEAL_PHOTO} alt="Foto especial desbloqueada" className="mt-4 max-h-[560px] w-full rounded-2xl object-contain" /><button onClick={restart} className="mt-4 rounded-full bg-slate-900 px-6 py-3 text-sm font-bold text-white">Volver a jugar</button></div> : game.over ? <div className="mt-4 rounded-2xl bg-rose-50 p-4 text-center"><p className="text-xl font-black">¡No quedan movimientos!</p><p className="mt-1 text-sm text-slate-600">Te faltan {Math.max(0,TARGET-game.score).toLocaleString("es-ES")} puntos para descubrir la foto.</p><button onClick={retryAfterLoss} className="mt-3 rounded-full bg-slate-900 px-5 py-2 font-bold text-white">Seguir con mis puntos</button></div> : <div className="mt-2 flex items-center justify-between"><p className="text-[10px] font-medium text-[#c4a06d]">RÉCORD · {Math.max(best,game.score).toLocaleString("es-ES")}</p><button onClick={restart} className="rounded-full border border-[#9a7047] bg-[#70462b] px-4 py-2 text-xs font-bold text-[#f4dca8] transition hover:bg-[#805333]">Reiniciar</button></div>}
    <p className="mt-4 text-center text-[9px] font-semibold tracking-[.18em] text-[#b58a5d]">DESLIZA LAS PIEZAS HASTA EL TABLERO</p>
  </div>;
}
