// @ts-nocheck -- legacy day games rely on index access; strict noUncheckedIndexedAccess errors here are known-safe.
import { MomentsBlocks } from "@/components/MomentsBlocks";
import { BlockBlastDay92 } from "@/components/BlockBlastDay92";
// @ts-nocheck -- juegos portados de la web original
import { useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import { useSavedGame } from "@/lib/game-storage";
import type { Day } from "@/lib/days";
import { JigsawPuzzle } from "@/components/JigsawPuzzle";
import { SeekLuciaDay3 } from "@/components/SeekLuciaDay3";
import { WrappedDay12 } from "@/components/WrappedDay12";
import { VogueDay17 } from "@/components/VogueDay17";
import { PhotoDates } from "@/components/PhotoDates";
import { CoupleQuestions } from "@/components/CoupleQuestions";
import { FortuneCookie } from "@/components/FortuneCookie";
import { SecretSafe } from "@/components/SecretSafe";
import { RelationshipClock } from "@/components/RelationshipClock";
import { LoveCompass } from "@/components/LoveCompass";
import { SurpriseMachine } from "@/components/SurpriseMachine";
import { Day5Cooking } from "@/components/Day5Cooking";
import { RelationshipControlPanel } from "@/components/RelationshipControlPanel";
import { photos, stickerPhotos } from "@/lib/media";

const btn = "pill-button pill-dark";
const option = "w-full rounded-2xl border border-border bg-background px-4 py-3 text-left transition hover:bg-secondary";

function Reward({ text }: { text: string }) {
  return <p className="mt-5 rounded-2xl bg-secondary p-4 text-center text-lg animate-in fade-in zoom-in">{text}</p>;
}

export function DayContent({ day, profile, onLastSurprise }: { day: Day; profile: "lucia" | "gonzalo"; onLastSurprise: () => void }) {
  return (
    <div>
      <h2 className="font-serif text-2xl md:text-3xl">{day.title}</h2>
      <div className="mt-5">{render(day, onLastSurprise, profile)}</div>
    </div>
  );
}

function render(day: Day, onLastSurprise: () => void, profile: "lucia" | "gonzalo") {
  switch (day.type) {
    case "worldmap": return <SeekLuciaDay3 />;
    case "wrapped": return <WrappedDay12 />;
    case "vogue": return <VogueDay17 />;
    case "controlpanel": return <RelationshipControlPanel profile={profile} />;
    case "message": return <p className="whitespace-pre-line text-lg leading-relaxed">{day.text}</p>;
    case "quiz": return <Quiz day={day} />;
    case "scratch": return <Scratch prize={day.prize} />;
    case "memory": return <Memory emojis={day.emojis} reward={day.reward} />;
    case "photomemory": return <PhotoMemory reward={day.reward} />;
    case "photodates": return <PhotoDates />;
    case "cupido": return <CupidMission />;
    case "datesim": return <DateSimulator />;
    case "surprisemachine": return <SurpriseMachine />;
    case "blocks": return <MomentsBlocks />;
    case "blockblast": return <BlockBlastDay92 profile={profile} />;
    case "bossbattle": return <ChaosBoss />;
    case "stickeralbum": return <StickerAlbum />;
    case "memorymuseum": return <MemoryMuseum />;
    case "surprisechoice": return <SurpriseChoice />;
    case "roulette": return <SurpriseRoulette />;
    case "couplequestions": return <CoupleQuestions />;
    case "puzzle": return <JigsawPuzzle image={day.image} reward={day.reward} />;
    case "gift": return <Gift inside={day.inside} />;
    case "riddle": return <Riddle day={day} />;
    case "reasons": return <Reasons reasons={day.reasons} />;
    case "coupon": return <Coupon coupon={day.coupon} detail={day.detail} />;
    case "letter": return <Letter21 onLastSurprise={onLastSurprise} />;
    case "journey": return <LuciaJourney />;
    case "wordsearch": return <WordSearch />;
    case "cooking": return <Day5Cooking />;
    case "fortunecookie": return <FortuneCookie message={day.message} />;
    case "safe": return <SecretSafe code={day.code} message={day.message} />;
    case "relationshipclock": return <RelationshipClock />;
    case "lovecompass": return <LoveCompass />;
    case "cipher": return <CipherMission />;
  }
}



function StickerAlbum() {
  const storageKey = "lucia-sticker-album-v1";
  const stickerIds = Array.from({ length: 15 }, (_, i) => i + 1);
  const [openedPacks, setOpenedPacks] = useState<number[]>(() => { try { return JSON.parse(window.localStorage.getItem(storageKey) || "{}").openedPacks || []; } catch { return []; } });
  const [placed, setPlaced] = useState<Record<string, number>>(() => { try { return JSON.parse(window.localStorage.getItem(storageKey) || "{}").placed || {}; } catch { return {}; } });
  const [show, setShow] = useState(false);
  const [tab, setTab] = useState<"album" | "sobres">("album");
  const [coverOpen, setCoverOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [flip, setFlip] = useState<{ from: number; dir: "next" | "prev"; k: number } | null>(null);
  const [activeSlot, setActiveSlot] = useState<number | null>(null);
  const [pickFeedback, setPickFeedback] = useState<"wrong" | "correct" | null>(null);
  const [packAnim, setPackAnim] = useState<{ pack: number; stage: "tear" | "cards" } | null>(null);
  const acquired = openedPacks.flatMap(pack => [pack * 3 - 2, pack * 3 - 1, pack * 3]);
  const placedIds = Object.values(placed);
  const available = acquired.filter(id => !placedIds.includes(id));
  const persist = (nextPacks: number[], nextPlaced: Record<string, number>) => { try { window.localStorage.setItem(storageKey, JSON.stringify({ openedPacks: nextPacks, placed: nextPlaced })); } catch {} };
  const openPack = (pack: number) => {
    if (openedPacks.includes(pack) || packAnim) return;
    setPackAnim({ pack, stage: "tear" });
    window.setTimeout(() => { const next = [...openedPacks, pack]; setOpenedPacks(next); persist(next, placed); setPackAnim({ pack, stage: "cards" }); }, 1300);
  };
  const chooseSticker = (id: number) => {
    if (activeSlot === null || placedIds.includes(id)) return;
    if (id !== activeSlot) {
      setPickFeedback("wrong");
      return;
    }
    const next = { ...placed, [String(activeSlot)]: id };
    setPlaced(next);
    persist(openedPacks, next);
    setPickFeedback("correct");
    window.setTimeout(() => { setActiveSlot(null); setPickFeedback(null); }, 550);
  };
  const goPage = (n: number) => {
    if (n < 1 || n > 5 || n === page || flip) return;
    const f = { from: page, dir: n > page ? "next" as const : "prev" as const, k: Date.now() };
    setFlip(f); setPage(n);
    window.setTimeout(() => setFlip(null), 800);
  };
  const openAlbum = () => { setShow(true); setTab("album"); setCoverOpen(false); window.setTimeout(() => setCoverOpen(true), 400); };
  const totalPlaced = Object.keys(placed).length;
  const num = (id: number) => String(id).padStart(2, "0");

  const stickerStats: Record<number, { felicidad: number; sueño: number; risas: number }> = {
    1: { felicidad: 100, sueño: 20, risas: 50 },
    2: { felicidad: 85, sueño: 50, risas: 70 },
    3: { felicidad: 80, sueño: 100, risas: 80 },
    4: { felicidad: 95, sueño: 50, risas: 80 },
    5: { felicidad: 75, sueño: 90, risas: 80 },
    6: { felicidad: 70, sueño: 100, risas: 60 },
    7: { felicidad: 100, sueño: 30, risas: 80 },
    8: { felicidad: 80, sueño: 75, risas: 80 },
    9: { felicidad: 90, sueño: 40, risas: 80 },
    10: { felicidad: 80, sueño: 80, risas: 80 },
    11: { felicidad: 95, sueño: 60, risas: 85 },
    12: { felicidad: 100, sueño: 40, risas: 90 },
    13: { felicidad: 90, sueño: 30, risas: 85 },
    14: { felicidad: 95, sueño: 60, risas: 90 },
    15: { felicidad: 85, sueño: 70, risas: 95 },
  };
  const Card = ({ id }: { id: number }) => <div className="fc-card">
    {stickerPhotos[id] ? <img src={stickerPhotos[id]} alt={"Cromo " + id} /> : <div className="grid h-full place-items-center text-3xl">🩵</div>}
    <span className="fc-card-num">{num(id)}</span>
    <span className="fc-card-band">L ♥ G · 2026</span>
    {stickerStats[id] && <div className="fc-card-stats">
      <span>Felicidad <b>{stickerStats[id].felicidad}%</b></span>
      <span>Sueño <b>{stickerStats[id].sueño}%</b></span>
      <span>Risas <b>{stickerStats[id].risas}%</b></span>
    </div>}
  </div>;

  const PageContent = ({ p }: { p: number }) => <div className="fc-page">
    <div className="fc-page-head"><span>PÁG. {p}</span><span>⚽ LIGA L&G</span></div>
    <div className="fc-slots">{[1, 2, 3].map(o => { const slot = (p - 1) * 3 + o; const s = placed[String(slot)]; return <button key={slot} type="button" disabled={!!s} onClick={() => { if (!s) { setPickFeedback(null); setActiveSlot(slot); } }} className={"fc-slot " + (s ? "is-filled" : "")}>{s ? <div className="fc-stick"><Card id={s} /></div> : <><span className="fc-slot-num">{num(slot)}</span><span className="fc-slot-hint">Pegar cromo</span></>}</button>; })}</div>
  </div>;

  return <div className="mt-4 space-y-4">
    <button type="button" onClick={openAlbum} className="fc-launch">
      <span className="text-5xl">⚽</span>
      <span className="mt-2 block text-xl font-black">Abrir el álbum</span>
      <span className="mt-1 block text-xs opacity-80">{totalPlaced}/15 cromos pegados · {openedPacks.length}/5 sobres abiertos</span>
    </button>

    {show && <div className="fc-screen" role="dialog" aria-modal="true" aria-label="Álbum de cromos">
      <header className="fc-top">
        <div className="fc-tabs">
          <button type="button" className={tab === "album" ? "is-on" : ""} onClick={() => setTab("album")}>📖 Álbum</button>
          <button type="button" className={tab === "sobres" ? "is-on" : ""} onClick={() => setTab("sobres")}>📦 Sobres <b>{5 - openedPacks.length}</b></button>
        </div>
        <button type="button" aria-label="Cerrar álbum" onClick={() => setShow(false)} className="fc-close">✕</button>
      </header>

      {tab === "album" && <div className="fc-stage">
        <div className="fc-book">
          {flip && <div key={flip.k} className={"fc-leaf " + (flip.dir === "next" ? "fc-leaf-next" : "fc-leaf-prev")}><PageContent p={flip.from} /></div>}
          <PageContent p={page} />
          <div className={"fc-cover " + (coverOpen ? "is-open" : "")}>
            <p className="fc-cover-small">COLECCIÓN OFICIAL</p>
            <p className="fc-cover-title">LIGA<br />LUCÍA ♥ GONZALO</p>
            <p className="fc-cover-ball">⚽</p>
            <p className="fc-cover-small">TEMPORADA 2026 · 15 CROMOS</p>
          </div>
        </div>
        <div className="fc-nav flex-col gap-3">
          <div className="flex items-center justify-center gap-3">
            {[1, 2, 3, 4, 5].map(n => <button key={n} type="button" aria-label={"Ir a la página " + n} aria-current={page === n ? "page" : undefined} onClick={() => goPage(n)} className={page === n ? "ring-2 ring-white ring-offset-2 ring-offset-[var(--fc-pitch)]" : ""}>{n}</button>)}
          </div>
          <span className="text-xs">PÁGINA {page} DE 5 · {totalPlaced}/15 CROMOS</span>
        </div>
        {totalPlaced === 15 && <p className="fc-done">🏆 ¡ÁLBUM COMPLETADO! 🩵</p>}
      </div>}

      {tab === "sobres" && <div className="fc-stage">
        <div className="fc-packs">{[1, 2, 3, 4, 5].map(pack => <button key={pack} type="button" disabled={openedPacks.includes(pack)} onClick={() => openPack(pack)} className={"fc-pack " + (openedPacks.includes(pack) ? "is-used" : "")}>
          <span className="fc-pack-top" /><span className="fc-pack-logo">⚽</span><span className="fc-pack-name">SOBRE {pack}</span><span className="fc-pack-sub">{openedPacks.includes(pack) ? "Abierto" : "3 cromos"}</span>
        </button>)}</div>
        <p className="fc-sub">Mis cromos</p>
        <div className="fc-mine">{stickerIds.map(id => <div key={id} className={"fc-mini " + (acquired.includes(id) ? "" : "is-missing")}>{acquired.includes(id) && stickerPhotos[id] ? <img src={stickerPhotos[id]} alt={"Cromo " + id} /> : <span>{num(id)}</span>}{acquired.includes(id) && placedIds.includes(id) && <i>✓</i>}</div>)}</div>
      </div>}

      {packAnim && <div className="fc-open-layer">
        {packAnim.stage === "tear" ? <div className="fc-pack fc-pack-big is-tearing"><span className="fc-pack-top" /><span className="fc-pack-logo">⚽</span><span className="fc-pack-name">SOBRE {packAnim.pack}</span></div> :
          <div className="text-center">
            <div className="fc-reveal">{[0, 1, 2].map(i => { const id = packAnim.pack * 3 - 2 + i; return <div key={id} className="fc-flip" style={{ animationDelay: i * 0.35 + "s" }}><div className="fc-flip-back">⚽</div><div className="fc-flip-front"><Card id={id} /></div></div>; })}</div>
            <button type="button" className="fc-btn" onClick={() => { setPackAnim(null); setTab("album"); setCoverOpen(true); }}>Pegar en el álbum</button>
          </div>}
      </div>}

      {activeSlot !== null && <div className="fc-open-layer" onClick={() => setActiveSlot(null)}>
        <div className="fc-picker" onClick={e => e.stopPropagation()}>
          <p className="text-lg font-black">¿Qué cromo va en el hueco {num(activeSlot)}?</p>
          <p className="mt-1 text-xs text-slate-500">Selecciona el número que coincide con el hueco.</p>
          {pickFeedback === "wrong" && <p className="mt-3 rounded-xl bg-rose-100 p-2 text-sm font-bold text-rose-700">Ese no es. Fíjate en la numeración y vuelve a probar.</p>}
          {pickFeedback === "correct" && <p className="mt-3 rounded-xl bg-emerald-100 p-2 text-sm font-bold text-emerald-700">¡Correcto! Colocando el cromo…</p>}
          {available.length ? <div className="mt-3 grid grid-cols-3 gap-3">{available.map(id => <button key={id} type="button" onClick={() => chooseSticker(id)} className={id === activeSlot ? "rounded-lg ring-2 ring-emerald-500" : "rounded-lg"}><Card id={id} /><span className="mt-1 block text-xs font-bold text-slate-700">Cromo {num(id)}</span></button>)}</div> : <p className="mt-3 text-sm">No tienes cromos sin pegar. ¡Abre un sobre! 📦</p>}
          <button type="button" className="fc-btn mt-4" onClick={() => { setActiveSlot(null); setPickFeedback(null); }}>Cerrar</button>
        </div>
      </div>}
    </div>}
  </div>;
}

function CipherMission() {
  const storageKey = "lucia-archivo-020-v2";
  const clues = [
    { day: "DÍA 5", title: "La palabra", riddle: "Está escondida en la sopa de letras y resume lo que siento por ti. Son dos palabras juntas.", hint: "Escribe la palabra secreta", icon: "⌁", answers: ["TEAMO", "TE AMO"] },
    { day: "DÍA 6", title: "La fecha", riddle: "Es el día y el mes en que empezamos nuestra historia. Escríbelo como día/mes.", hint: "DD/MM", icon: "◷", answers: ["13/03", "13-03", "13.03", "1303", "13 MARZO", "13 DE MARZO"] },
    { day: "DÍA 9", title: "El número", riddle: "Es el número de la nueva vuelta al sol que estás a punto de celebrar.", hint: "Escribe el número", icon: "#", answers: ["16", "DIECISÉIS", "DIECISEIS"] },
    { day: "DÍA 16", title: "La sorpresa", riddle: "Vuelve al día 16, mira la sorpresa que elegiste en la ruleta y escribe su nombre.", hint: "Nombre de tu sorpresa elegida", icon: "✧", answers: [] },
    { day: "DÍA 19", title: "El código", riddle: "Abre la caja fuerte del día 19: el mismo código de cuatro cifras es la última llave.", hint: "Código de cuatro cifras", icon: "▣", answers: ["1303"] },
  ];
  const [values, setValues] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) return JSON.parse(saved).values || ["", "", "", "", ""];
    } catch {}
    return ["", "", "", "", ""];
  });
  const [completed, setCompleted] = useState<number[]>(() => {
    try { return JSON.parse(window.localStorage.getItem(storageKey) || "{}").completed || []; } catch { return []; }
  });
  const [active, setActive] = useState(() => {
    try { return JSON.parse(window.localStorage.getItem(storageKey) || "{}").active || 0; } catch { return 0; }
  });
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);
  const [unlocked, setUnlocked] = useState(() => {
    try { return JSON.parse(window.localStorage.getItem(storageKey) || "{}").unlocked === true; } catch { return false; }
  });

  const persist = (nextValues: string[], nextCompleted: number[], nextActive: number, nextUnlocked: boolean) => {
    try { window.localStorage.setItem(storageKey, JSON.stringify({ values: nextValues, completed: nextCompleted, active: nextActive, unlocked: nextUnlocked })); } catch {}
  };
  const updateValue = (value: string) => {
    const next = values.map((v, i) => i === active ? value : v);
    setValues(next);
    setFeedback(null);
    persist(next, completed, active, false);
  };
  const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9/]/g, "");
  const checkAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    const clue = clues[active];
    let accepted = clue.answers;
    if (active === 3) {
      try {
        const roulette = JSON.parse(window.localStorage.getItem("lucia-roulette-v6") || "{}");
        const chosen = Number.isInteger(roulette.finalChoice) ? roulette.finalChoice : null;
        if (chosen !== null && roulettePrizes[chosen]) accepted = [roulettePrizes[chosen].label, roulettePrizes[chosen].id, roulettePrizes[chosen].icon];
      } catch {}
    }
    if (!values[active].trim() || !accepted.some(answer => normalize(answer) === normalize(values[active]))) {
      setFeedback("wrong");
      return;
    }
    const nextCompleted = Array.from(new Set([...completed, active]));
    const nextActive = active + 1;
    const nextUnlocked = nextCompleted.length === clues.length;
    setCompleted(nextCompleted);
    setFeedback("correct");
    if (nextUnlocked) {
      setUnlocked(true);
      persist(values, nextCompleted, active, true);
    } else {
      window.setTimeout(() => {
        setActive(nextActive);
        setFeedback(null);
        persist(values, nextCompleted, nextActive, false);
      }, 850);
      persist(values, nextCompleted, active, false);
    }
  };
  const reset = () => {
    const empty = ["", "", "", "", ""];
    setValues(empty);
    setCompleted([]);
    setActive(0);
    setFeedback(null);
    setUnlocked(false);
    persist(empty, [], 0, false);
  };

  return (
    <div className="relative overflow-hidden rounded-[1.75rem] border border-cyan-300/20 bg-[#07111f] p-5 text-slate-100 shadow-2xl sm:p-8">
      <div className="pointer-events-none absolute inset-0 opacity-20" style={{ backgroundImage: "linear-gradient(rgba(103,232,249,.12) 1px, transparent 1px), linear-gradient(90deg, rgba(103,232,249,.12) 1px, transparent 1px)", backgroundSize: "28px 28px" }} />
      <div className="relative">
        <div className="flex items-center justify-between gap-3 border-b border-cyan-100/15 pb-4">
          <div>
            <p className="font-mono text-[10px] tracking-[.35em] text-cyan-300 sm:text-xs">L&G // ARCHIVO 020</p>
            <h3 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">La última transmisión</h3>
          </div>
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-cyan-300/30 bg-cyan-300/10 text-2xl">📡</div>
        </div>
        {!unlocked ? (
          <>
            <div className="my-5 rounded-2xl border border-cyan-300/20 bg-cyan-300/[0.06] p-4">
              <p className="font-mono text-xs uppercase tracking-widest text-cyan-200">Transmisión interceptada</p>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">Resuelve la adivinanza de cada archivo. Si aciertas, la respuesta se marcará en verde y pasarás automáticamente al siguiente día. Si fallas, solo tendrás que repetir esa prueba.</p>
              <div className="mt-4 flex items-center gap-2">
                {clues.map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${completed.includes(i) ? "bg-emerald-400" : i === active ? "bg-cyan-300" : "bg-slate-700"}`} />)}
                <span className="ml-1 whitespace-nowrap font-mono text-xs text-cyan-200">{completed.length}/5</span>
              </div>
            </div>
            <div className="mb-3 flex gap-2">
              {clues.map((clue, i) => <div key={clue.day} className={`flex-1 rounded-xl border px-1 py-2 text-center text-[10px] sm:text-xs ${completed.includes(i) ? "border-emerald-400/50 bg-emerald-400/10 text-emerald-300" : i === active ? "border-cyan-300/50 bg-cyan-300/10 text-cyan-100" : "border-slate-700 text-slate-500"}`}>{clue.day}<div className="mt-1">{completed.includes(i) ? "✓" : i === active ? "EN CURSO" : "🔒"}</div></div>)}
            </div>
            <form onSubmit={checkAnswer} className="space-y-4">
              <div className={`rounded-2xl border p-4 transition ${feedback === "correct" ? "border-emerald-400 bg-emerald-400/10" : feedback === "wrong" ? "border-rose-400 bg-rose-400/10" : "border-slate-700 bg-slate-900/70"}`}>
                <p className="font-mono text-xs tracking-[.2em] text-cyan-300">{clues[active].day} · {clues[active].title}</p>
                <p className="mt-3 text-base leading-relaxed text-slate-100">{clues[active].riddle}</p>
                <label className="mt-4 block">
                  <span className="mb-2 block text-xs text-slate-400">TU RESPUESTA</span>
                  <input autoFocus key={active} value={values[active]} onChange={e => updateValue(e.target.value)} placeholder={clues[active].hint} aria-label={clues[active].title}
                    className={`w-full rounded-xl border bg-slate-950/80 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:ring-2 ${feedback === "wrong" ? "border-rose-400 focus:ring-rose-400/30" : feedback === "correct" ? "border-emerald-400 focus:ring-emerald-400/30" : "border-slate-700 focus:border-cyan-300 focus:ring-cyan-300/20"}`} />
                </label>
                {feedback === "wrong" && <p className="mt-3 text-sm font-semibold text-rose-300">✕ No es esa. Prueba otra vez: solo tienes que repetir esta adivinanza.</p>}
                {feedback === "correct" && <p className="mt-3 text-sm font-semibold text-emerald-300">✓ ¡Correcto! Abriendo el siguiente archivo…</p>}
              </div>
              <button type="submit" disabled={feedback === "correct"} className={`w-full rounded-2xl px-5 py-4 font-mono text-sm font-bold tracking-[.12em] transition active:scale-[.99] disabled:opacity-70 ${feedback === "wrong" ? "bg-rose-500 text-white hover:bg-rose-400" : "bg-cyan-300 text-slate-950 hover:bg-cyan-200"}`}>{feedback === "wrong" ? "REINTENTAR ESTA ADIVINANZA" : "COMPROBAR RESPUESTA ⟶"}</button>
              <p className="text-center font-mono text-[10px] tracking-wider text-slate-500">CONEXIÓN CIFRADA · SOLO PARA LUCÍA</p>
            </form>
          </>
        ) : (
          <DecryptedMessage />
        )}
      </div>
    </div>
  );
}

function SurpriseChoice() {
  const storageKey = "lucia-day7-surprise-choice";
  const surprises = [
    "Te debo un masaje 🩵",
    "Ver una peli juntos. No negociable. 🎬",
    "Te compro algo que te haga ilusión 🎁",
    "Durante un día, hacemos todo lo que tú quieras 👑",
  ];
  const [chosen, setChosen] = useState<number | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved !== null && Number.isInteger(Number(saved)) && Number(saved) >= 0 && Number(saved) < surprises.length) {
        setChosen(Number(saved));
      }
    } catch {}
  }, []);

  const choose = (index: number) => {
    if (chosen !== null) return;
    try { window.localStorage.setItem(storageKey, String(index)); } catch {}
    setChosen(index);
  };

  return (
    <div className="space-y-4">
      <p className="text-center text-sm text-muted-foreground">Hay 4 sorpresas, pero solo puedes elegir una… 🤫🩵</p>
      <div className="grid grid-cols-2 gap-3">
        {surprises.map((surprise, index) => (
          <button key={index} type="button" onClick={() => choose(index)} disabled={chosen !== null}
            className={`aspect-square rounded-2xl border-2 p-3 text-center transition ${chosen === index ? "border-primary bg-secondary" : "border-border bg-primary text-primary-foreground"} ${chosen !== null && chosen !== index ? "opacity-50" : "hover:scale-[1.02]"}`}>
            {chosen === index ? (
              <span className="flex h-full flex-col items-center justify-center gap-2">
                <span className="text-3xl">🩵</span>
                <span className="text-sm font-semibold">{surprise}</span>
              </span>
            ) : (
              <span className="flex h-full flex-col items-center justify-center gap-2">
                <span className="text-4xl">❓</span>
                <span className="text-sm font-medium">Sorpresa {index + 1}</span>
              </span>
            )}
          </button>
        ))}
      </div>
      {chosen !== null && <p className="rounded-2xl bg-secondary p-4 text-center text-sm">¡Esta es tu sorpresa! Las otras tres ya se quedan guardadas para siempre… cerradas 🤭</p>}
    </div>
  );
}

function Letter21({ onLastSurprise }: { onLastSurprise: () => void }) {
  useEffect(() => {
    // Tras la falsa pantalla de error, avanzar automáticamente a la sorpresa final.
    const timer = window.setTimeout(onLastSurprise, 10000);
    return () => window.clearTimeout(timer);
  }, [onLastSurprise]);

  return (
    <div className="fixed inset-0 z-[100] flex min-h-screen items-center justify-center bg-[#0078d7] p-6 text-white animate-in fade-in duration-500">
      <div className="w-full max-w-2xl font-mono">
        <p className="text-6xl font-light sm:text-8xl">:(</p>
        <h2 className="mt-8 text-2xl font-semibold sm:text-4xl">¡Vaya! Algo ha salido demasiado romántico.</h2>
        <p className="mt-5 text-base sm:text-xl">ERROR 404: NOVIO DEMASIADO ENAMORADO 🩵</p>
        <p className="mt-3 text-sm text-white/90 sm:text-base">No te preocupes, Lucía. Esto es un falso error y no le ha pasado nada a tu dispositivo.</p>
        <div className="mt-8 h-2 w-full overflow-hidden rounded-full bg-white/25">
          <div className="h-full origin-left animate-[error-countdown_10s_linear_forwards] bg-white" />
        </div>
        <p className="mt-3 text-sm text-white/90">Reiniciando el amor… y llevándote a la última sorpresa en 5 segundos.</p>
      </div>
      <style>{`@keyframes error-countdown { from { transform: scaleX(1); } to { transform: scaleX(0); } }`}</style>
    </div>
  );
}

function Quiz({ day }: { day: Extract<Day, { type: "quiz" }> }) {
  const [i, setI] = useSavedGame("lg-game-quiz-index", z.number().int().min(0).max(day.questions.length), () => 0);
  const [score, setScore] = useSavedGame("lg-game-quiz-score", z.number().int().min(0).max(day.questions.length), () => 0);
  const [picked, setPicked] = useState<number | null>(null);
  if (i >= day.questions.length)
    return (
      <div>
        <p>Has acertado {score} de {day.questions.length}.</p>
        {score === day.questions.length ? <Reward text={day.reward} /> : <button className={`${btn} mt-4`} onClick={() => { setI(0); setScore(0); }}>Otra vez</button>}
      </div>
    );
  const q = day.questions[i];
  return (
    <div className="space-y-3">
      <p className="text-xs uppercase tracking-widest text-muted-foreground">Pregunta {i + 1}/{day.questions.length}</p>
      <p className="text-lg">{q.q}</p>
      {q.options.map((o, k) => (
        <button key={k} disabled={picked !== null}
          className={`${option} ${picked !== null && k === q.answer ? "!bg-primary text-primary-foreground" : ""} ${picked === k && k !== q.answer ? "!bg-destructive/20" : ""}`}
          onClick={() => { setPicked(k); if (k === q.answer) setScore((s) => s + 1); setTimeout(() => { setPicked(null); setI((n) => n + 1); }, 900); }}>
          {o}
        </button>
      ))}
    </div>
  );
}

function Scratch({ prize }: { prize: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useSavedGame("lg-game-scratch", z.boolean(), () => false);
  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    c.width = c.offsetWidth; c.height = c.offsetHeight;
    const s = getComputedStyle(document.documentElement);
    ctx.fillStyle = s.getPropertyValue("--secondary") || "silver";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = s.getPropertyValue("--muted-foreground") || "gray";
    ctx.font = "600 18px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("Rasca aquí ✨", c.width / 2, c.height / 2 + 6);
    ctx.globalCompositeOperation = "destination-out";
  }, []);
  const scratch = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.buttons !== 1 && e.pointerType === "mouse") return;
    const c = ref.current!; const r = c.getBoundingClientRect(); const ctx = c.getContext("2d")!;
    ctx.beginPath(); ctx.arc(e.clientX - r.left, e.clientY - r.top, 22, 0, Math.PI * 2); ctx.fill();
    if (Math.random() < 0.15) {
      const d = ctx.getImageData(0, 0, c.width, c.height).data; let n = 0;
      for (let k = 3; k < d.length; k += 64) if (d[k] === 0) n++;
      if (n / (d.length / 64) > 0.5) setDone(true);
    }
  };
  return (
    <div className="relative grid h-40 place-items-center overflow-hidden rounded-2xl border border-border bg-card p-4 text-center text-lg font-medium select-none">
      <span>{prize}</span>
      <canvas ref={ref} onPointerMove={scratch} onPointerDown={scratch} className={`absolute inset-0 h-full w-full touch-none transition-opacity duration-700 ${done ? "pointer-events-none opacity-0" : ""}`} />
    </div>
  );
}

function shuffle<T>(a: T[]) { const t = [...a]; for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } return t; }

function Memory({ emojis, reward }: { emojis: string[]; reward: string }) {
  const [cards] = useSavedGame("lg-game-memory-cards", z.array(z.string()).length(emojis.length * 2), () => shuffle([...emojis, ...emojis]));
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useSavedGame("lg-game-memory-found", z.array(z.string()), () => []);
  const [tries, setTries] = useSavedGame("lg-game-memory-tries", z.number().int().min(0), () => 0);
  const flip = (i: number) => {
    if (open.length === 2 || open.includes(i) || found.includes(cards[i])) return;
    const n = [...open, i]; setOpen(n);
    if (n.length === 2) {
      setTries((t) => t + 1);
      if (cards[n[0]] === cards[n[1]]) { setFound((f) => [...f, cards[i]]); setOpen([]); }
      else setTimeout(() => setOpen([]), 800);
    }
  };
  return (
    <div>
      <div className="grid grid-cols-4 gap-2">
        {cards.map((e, i) => { const show = open.includes(i) || found.includes(e); return (
          <button key={i} onClick={() => flip(i)} className={`aspect-square rounded-xl border border-border text-2xl transition ${show ? "bg-background" : "bg-primary"}`}>{show ? e : ""}</button>
        ); })}
      </div>
      <p className="mt-3 text-sm text-muted-foreground">Intentos: {tries}</p>
      {found.length === emojis.length && <Reward text={reward} />}
    </div>
  );
}


function PhotoMemory({ reward }: { reward: string }) {
  const [images] = useSavedGame("lg-game-photomemory-cards", z.array(z.object({ id: z.string(), src: z.string() })).length(12), () => shuffle([
    { id: "p01", src: photos.p01 }, { id: "p02", src: photos.p02 },
    { id: "p03", src: photos.p03 }, { id: "p04", src: photos.p04 },
    { id: "p05", src: photos.p05 }, { id: "p06", src: photos.p06 },
    { id: "p01", src: photos.p01 }, { id: "p02", src: photos.p02 },
    { id: "p03", src: photos.p03 }, { id: "p04", src: photos.p04 },
    { id: "p05", src: photos.p05 }, { id: "p06", src: photos.p06 },
  ]));
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useSavedGame("lg-game-photomemory-found", z.array(z.string()), () => []);
  const [tries, setTries] = useSavedGame("lg-game-photomemory-tries", z.number().int().min(0), () => 0);
  const [locked, setLocked] = useState(false);
  const flip = (i: number) => {
    if (locked || open.includes(i) || found.includes(images[i].id)) return;
    const next = [...open, i];
    setOpen(next);
    if (next.length === 2) {
      setTries(t => t + 1);
      if (images[next[0]].id === images[next[1]].id) {
        setFound(f => [...f, images[i].id]);
        setOpen([]);
      } else {
        setLocked(true);
        setTimeout(() => { setOpen([]); setLocked(false); }, 850);
      }
    }
  };
  return (
    <div>
      <p className="mb-4 text-center text-sm text-muted-foreground">Encuentra las 6 parejas de nuestras fotos 🩵</p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {images.map((card, i) => {
          const show = open.includes(i) || found.includes(card.id);
          return (
            <button key={i} onClick={() => flip(i)} aria-label={show ? "Foto descubierta" : "Descubrir foto"}
              className={`aspect-square overflow-hidden rounded-2xl border border-border transition-all ${show ? "bg-background" : "bg-primary text-3xl text-primary-foreground hover:scale-[1.02]"}`}>
              {show ? <img src={card.src} alt="Recuerdo de Lucía y Gonzalo" className="h-full w-full object-cover" /> : "🩵"}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-center text-sm text-muted-foreground">Parejas: {found.length}/6 · Intentos: {tries}</p>
      {found.length === 6 && <Reward text={reward} />}
    </div>
  );
}

function Gift({ inside }: { inside: string }) {
  const [n, setN] = useSavedGame("lg-game-gift", z.number().int().min(0).max(3), () => 0);
  return (
    <div className="text-center">
      {n >= 3 ? (
        <div className="animate-in zoom-in"><div className="text-6xl">✨💝✨</div><Reward text={inside} /></div>
      ) : (
        <>
          <button onClick={() => setN((x) => x + 1)} className="text-8xl transition active:scale-90" style={{ transform: `rotate(${n % 2 ? 8 : -8}deg) scale(${1 + n * 0.08})` }} aria-label="Abrir regalo">🎁</button>
          <p className="mt-3 text-sm text-muted-foreground">Toca el regalo {3 - n} {3 - n === 1 ? "vez" : "veces"} más</p>
        </>
      )}
    </div>
  );
}

function Riddle({ day }: { day: Extract<Day, { type: "riddle" }> }) {
  const [v, setV] = useState("");
  const [state, setState] = useSavedGame("lg-game-riddle", z.enum(["none", "ok", "bad"]), () => "none");
  const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/^(el|la)\s+/, "").trim();
  return (
    <form onSubmit={(e) => { e.preventDefault(); setState(norm(v) === norm(day.answer) ? "ok" : "bad"); }}>
      <p className="text-lg">{day.riddle}</p>
      {state !== "ok" && (
        <div className="mt-4 flex gap-2">
          <input value={v} onChange={(e) => setV(e.target.value)} placeholder="Tu respuesta" className="flex-1 rounded-full border border-border bg-background px-4 py-2 outline-none focus:ring-2 focus:ring-ring" />
          <button className={btn}>Probar</button>
        </div>
      )}
      {state === "bad" && <p className="mt-2 text-sm text-destructive">Nop… piénsalo otra vez 🤭</p>}
      {state === "ok" && <Reward text={day.reward} />}
    </form>
  );
}

function Reasons({ reasons }: { reasons: string[] }) {
  const [seen, setSeen] = useSavedGame("lg-game-reasons", z.array(z.number().int().min(0).max(reasons.length - 1)), () => []);
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {reasons.map((r, i) => (
        <button key={i} onClick={() => setSeen((s) => [...s, i])} className={`min-h-20 rounded-2xl border border-border p-3 text-sm transition ${seen.includes(i) ? "bg-secondary" : "bg-primary text-primary-foreground"}`}>
          {seen.includes(i) ? r : `💌 ${i + 1}`}
        </button>
      ))}
    </div>
  );
}

function Coupon({ coupon, detail }: { coupon: string; detail: string }) {
  const [used, setUsed] = useSavedGame("lg-game-coupon", z.boolean(), () => false);
  return (
    <div className="rounded-2xl border-2 border-dashed border-primary bg-secondary p-6 text-center">
      <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Cupón</p>
      <p className="mt-2 font-serif text-2xl">{coupon}</p>
      <p className="mt-3 text-sm">{detail}</p>
      <button className={`${btn} mt-5`} onClick={() => setUsed(true)} disabled={used}>{used ? "Canjeado ✔ (enséñaselo a Gonzalo)" : "Canjear"}</button>
    </div>
  );
}


function LuciaJourney() {
  const [step, setStep] = useSavedGame("lg-game-journey-step", z.number().int().min(0).max(5), () => 0);
  const [lost, setLost] = useSavedGame("lg-game-journey-lost", z.boolean(), () => false);
  const [won, setWon] = useSavedGame("lg-game-journey-won", z.boolean(), () => false);

  const stages = [
    { prompt: "¿Qué camino eliges?", options: ["Conocer a Gonzalo", "No conocer a Gonzalo"], correct: 0, loseText: "Has perdido" },
    { prompt: "¿Qué haces ahora?", options: ["Hablar con él", "No tener contacto con él", "Esperar a que él te hable"], correct: 0, loseText: "Has perdido" },
    { prompt: "¿Qué quieres?", options: ["Quiero que sea mi novio", "No quiero que sea mi novio"], correct: 0, loseText: "Has perdido" },
    { prompt: "¿Cuánto queréis durar?", options: ["Dejarlo al poco tiempo", "Durar un año con él", "Durar toda la vida"], correct: 2, loseText: "Habrás perdido" },
    { prompt: "¿Qué os gustaría tener?", options: ["Tener dos hijos", "Tener un hijo", "No tener nada"], correct: 0, loseText: "Has perdido" },
    { prompt: "¿Y al final?", options: ["Casarse", "No casarse"], correct: 0, loseText: "Has perdido" },
  ];

  const choose = (index: number) => {
    if (index !== stages[step].correct) {
      setLost(true);
      return;
    }
    if (step === stages.length - 1) setWon(true);
    else setStep((current) => current + 1);
  };

  const restart = () => { setStep(0); setLost(false); setWon(false); };

  return (
    <div className="space-y-5">
      {!won && !lost && (
        <>
          <p className="text-center text-sm text-muted-foreground">Una aventura de decisiones · Paso {step + 1} de {stages.length}</p>
          <div className="rounded-3xl border border-border bg-gradient-to-b from-secondary/70 to-background p-5 text-center">
            <p className="mb-2 font-serif text-xl font-semibold">Lucía</p>
            <div className="mx-auto grid h-28 w-28 place-items-center rounded-full border border-border bg-card text-6xl shadow-sm" aria-label="Lucía, personaje del juego">👩🏻</div>
            {step === 0 ? (
              <div className="mt-5 grid grid-cols-2 gap-3">
                <button className={option} onClick={() => choose(0)}>↙️ <span className="block mt-2">Conocer a Gonzalo</span></button>
                <button className={option} onClick={() => choose(1)}>↘️ <span className="block mt-2">No conocer a Gonzalo</span></button>
              </div>
            ) : (
              <>
                <p className="mt-5 text-lg font-medium">{stages[step].prompt}</p>
                <div className="mt-3 space-y-2">
                  {stages[step].options.map((text, index) => (
                    <button key={text} className={option} onClick={() => choose(index)}>{text}</button>
                  ))}
                </div>
              </>
            )}
          </div>
        </>
      )}

      {lost && (
        <div className="animate-in zoom-in rounded-3xl border border-border bg-secondary/60 p-6 text-center">
          <div className="text-5xl">🥺</div>
          <h3 className="mt-3 font-serif text-3xl">Has perdido</h3>
          <p className="mt-2 text-muted-foreground">¡Vuelve a intentarlo! Seguro que encuentras el camino correcto 🩵</p>
          <button className={`${btn} mt-4`} onClick={restart}>Volver a jugar</button>
        </div>
      )}

      {won && (
        <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-b from-secondary to-background p-5 text-center">
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            {Array.from({ length: 18 }, (_, i) => <span key={i} className="absolute animate-bounce text-xl" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 23) % 90}%`, animationDelay: `${(i % 6) * 0.15}s` }}>{["✨", "🩵", "🎉", "💖"][i % 4]}</span>)}
          </div>
          <div className="relative animate-in fade-in zoom-in">
            <p className="eyebrow text-muted-foreground">Meta alcanzada</p>
            <h3 className="mt-2 font-serif text-3xl md:text-4xl">¡Felicidades, has ganado!</h3>
            <p className="mt-2 text-muted-foreground">Elegiste el camino de una vida juntos 🩵</p>
            <div className="my-6 flex items-end justify-center gap-2 sm:gap-4" aria-label="Lucía, Gonzalo y sus dos hijos cruzan la meta">
              <span className="text-5xl sm:text-6xl">👩🏻</span>
              <span className="text-5xl sm:text-6xl">👨🏻</span>
              <span className="text-3xl sm:text-4xl">🧒🏻</span>
              <span className="text-3xl sm:text-4xl">👧🏻</span>
            </div>
            <div className="mx-auto h-2 max-w-xs overflow-hidden rounded-full bg-background">
              <div className="h-full w-full origin-left animate-[finish-line_1.4s_ease-out_forwards] rounded-full bg-primary" />
            </div>
            <p className="mt-4 text-sm">Lucía + Gonzalo + dos peques = para siempre 💍</p>
            <button className={`${btn} mt-4`} onClick={restart}>Jugar otra vez</button>
          </div>
        </div>
      )}
    </div>
  );
}


const SEARCH_WORDS = ["LUCIA", "HAMBURGUESA", "TEAMO", "HALLOWEEN", "CARNAVALES", "SECTA", "13MARZO"];
const GRID_SIZE = 15;

function makeWordGrid() {
  const directions = [[0,1],[1,0],[0,-1],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]];
  for (let attempt = 0; attempt < 300; attempt++) {
    const grid = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(""));
    let success = true;
    for (const word of [...SEARCH_WORDS].sort((a,b) => b.length-a.length)) {
      let placed = false;
      for (let tries = 0; tries < 500 && !placed; tries++) {
        const [dr,dc] = directions[Math.floor(Math.random()*directions.length)];
        const r = Math.floor(Math.random()*GRID_SIZE), col = Math.floor(Math.random()*GRID_SIZE);
        const er = r + dr*(word.length-1), ec = col + dc*(word.length-1);
        if (er < 0 || er >= GRID_SIZE || ec < 0 || ec >= GRID_SIZE) continue;
        let fits = true;
        for (let k=0;k<word.length;k++) if (grid[r+dr*k][col+dc*k] && grid[r+dr*k][col+dc*k] !== word[k]) fits=false;
        if (!fits) continue;
        for (let k=0;k<word.length;k++) grid[r+dr*k][col+dc*k]=word[k];
        placed=true;
      }
      if (!placed) { success=false; break; }
    }
    if (success) {
      const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
      return grid.map(row => row.map(ch => ch || letters[Math.floor(Math.random()*letters.length)]));
    }
  }
  return Array.from({length:GRID_SIZE},()=>Array.from({length:GRID_SIZE},()=>"A"));
}

function WordSearch() {
  const [grid] = useSavedGame("lg-game-wordsearch-grid", z.array(z.array(z.string().length(1)).length(15)).length(15), makeWordGrid);
  const [start, setStart] = useState<[number,number] | null>(null);
  const [end, setEnd] = useState<[number,number] | null>(null);
  const [found, setFound] = useSavedGame("lg-game-wordsearch-found", z.array(z.string()), () => []);
  const [trail, setTrail] = useState<{cells:[number,number][]; ok:boolean} | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const getCell = (target: EventTarget | null): [number,number] | null => {
    const el = target instanceof Element ? target.closest("[data-word-cell]") : null;
    if (!el) return null;
    return [Number(el.getAttribute("data-row")), Number(el.getAttribute("data-col"))];
  };
  const lineCells = (a:[number,number], b:[number,number]) => {
    const dr=b[0]-a[0], dc=b[1]-a[1];
    if (!(dr===0 || dc===0 || Math.abs(dr)===Math.abs(dc))) return [];
    const steps=Math.max(Math.abs(dr),Math.abs(dc));
    const sr=Math.sign(dr), sc=Math.sign(dc);
    return Array.from({length:steps+1},(_,i):[number,number]=>[a[0]+sr*i,a[1]+sc*i]);
  };
  const finish = (cell:[number,number] | null) => {
    if (!start || !cell) { setStart(null); setEnd(null); return; }
    const cells=lineCells(start,cell);
    const word=cells.map(([r,col])=>grid[r][col]).join("");
    const reverse=[...word].reverse().join("");
    const match=SEARCH_WORDS.find(w=>w===word || w===reverse);
    const ok=!!match && !found.includes(match);
    setTrail({cells,ok});
    if (ok && match) setFound(prev=>[...prev,match]);
    if (timer.current) clearTimeout(timer.current);
    timer.current=setTimeout(()=>setTrail(null), ok ? 1000 : 750);
    setStart(null); setEnd(null);
  };
  const trailCells = trail?.cells ?? (start && end ? lineCells(start,end) : []);
  const trailSet = new Set(trailCells.map(([r,col])=>r+"-"+col));
  const done=found.length===SEARCH_WORDS.length;
  return <div className="space-y-4">
    <p className="text-sm text-muted-foreground">Encuentra las 7 palabras. Arrastra el cursor o el dedo desde la primera letra hasta la última; pueden estar en horizontal, vertical o diagonal.</p>
    <div className="grid grid-cols-15 gap-0.5 select-none touch-none rounded-xl border border-border bg-card p-1"
      style={{gridTemplateColumns:"repeat(15,minmax(0,1fr))"}}
      onPointerDown={e=>{const cell=getCell(e.target); if(cell){if(timer.current)clearTimeout(timer.current);setTrail(null);setStart(cell);setEnd(cell);(e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);}}}
      onPointerMove={e=>{if(!start)return;const cell=getCell(document.elementFromPoint(e.clientX,e.clientY));if(cell)setEnd(cell);}}
      onPointerUp={e=>{if(start){const cell=getCell(document.elementFromPoint(e.clientX,e.clientY));finish(cell);}}}
      onPointerCancel={()=>{setStart(null);setEnd(null);}}>
      {grid.map((row,r)=>row.map((letter,col)=>{
        const key=r+"-"+col, isTrail=trailSet.has(key);
        const isFound=found.some(w=>false) || false;
        const color=isTrail ? (trail ? (trail.ok ? "bg-emerald-500 text-white" : "bg-red-500 text-white") : "bg-primary/30") : "";
        return <div key={key} data-word-cell="true" data-row={r} data-col={col}
          className={`aspect-square flex items-center justify-center rounded-sm text-[clamp(8px,2.3vw,14px)] sm:text-sm font-semibold ${color || (isFound ? "bg-emerald-500 text-white" : "bg-background")} `}
          aria-label={letter}>{letter}</div>;
      }))}
    </div>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {SEARCH_WORDS.map(word=><div key={word} className={`rounded-xl border border-border px-3 py-2 text-center text-sm font-semibold tracking-wider ${found.includes(word) ? "bg-emerald-500/15 text-emerald-700 line-through" : "bg-background"}`}>{word}</div>)}
    </div>
    {trail && <p className={`text-center text-sm font-medium ${trail.ok ? "text-emerald-600" : "text-red-500"}`}>{trail.ok ? "¡Palabra correcta! 🟢" : "Esa palabra no es correcta. 🔴"}</p>}
    {done && <Reward text="¡Las has encontrado todas! 🩵" />}
  </div>;
}


const roulettePrizes = [
  { id: "letter", label: "Carta escrita por mí", icon: "💌", color: "#F6A6B8" },
  { id: "video", label: "Un vídeo nuestro", icon: "🎬", color: "#8EC5FC" },
  { id: "photo", label: "Una foto especial", icon: "📸", color: "#B8A1E3" },
  { id: "gift", label: "Un regalo sorpresa", icon: "🎁", color: "#F6C66D" },
  { id: "secret", label: "Un mensaje secreto", icon: "🤫", color: "#8FD6C1" },
  { id: "karts", label: "Una actividad juntos", icon: "🏎️", color: "#F39A78" },
];

function SurpriseRoulette() {
  const testMode = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("ruleta-test") === "1";
  const storageKey = testMode ? "lucia-roulette-test-v6" : "lucia-roulette-v6";
  const [spins, setSpins] = useState<number[]>([]);
  const [finalChoice, setFinalChoice] = useState<number | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const data = JSON.parse(saved);
        if (Array.isArray(data.spins)) setSpins(data.spins);
        if (Number.isInteger(data.finalChoice) && data.finalChoice >= 0 && data.finalChoice < roulettePrizes.length) setFinalChoice(data.finalChoice);
        // Compatibilidad con datos anteriores: no mostrar una sorpresa antigua por defecto.
      }
    } catch {}
  }, []);

  const persist = (nextSpins: number[], choice: number | null) => {
    try { window.localStorage.setItem(storageKey, JSON.stringify({ spins: nextSpins, finalChoice: choice })); } catch {}
  };

  const spin = () => {
    if (spinning || spins.length >= 2 || finalChoice !== null) return;
    const available = roulettePrizes.map((_, i) => i).filter(i => !spins.includes(i));
    const result = available[Math.floor(Math.random() * available.length)];
    const next = [...spins, result];
    setSpins(next);
    persist(next, null);
    setSpinning(true);
    const segment = 360 / roulettePrizes.length;
    const target = rotation + 360 * 5 + (360 - (result * segment + segment / 2));
    setRotation(target);
    window.setTimeout(() => setSpinning(false), 4200);
  };

  const choose = (index: number) => {
    if (spins.length !== 2 || finalChoice !== null || spinning) return;
    setFinalChoice(index);
    persist(spins, index);
  };

  const prize = finalChoice === null ? null : roulettePrizes[finalChoice];
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="rounded-3xl border border-pink-200/70 bg-gradient-to-br from-rose-50 via-white to-sky-50 p-4 sm:p-6">
        <p className="text-center text-sm font-medium text-rose-500">SOLO 2 GIROS · ELIGE BIEN 🩵</p>
        <p className="mx-auto mt-2 max-w-md text-center text-sm text-slate-600">Tienes dos tiradas para conseguir dos opciones. No podrás ver qué hay dentro hasta que termines las dos y elijas una. 🎁</p>
        <div className="relative mx-auto mt-6 aspect-square w-full max-w-[340px]">
          <div className="absolute -top-2 left-1/2 z-20 -translate-x-1/2 text-3xl drop-shadow">▼</div>
          <div className="absolute inset-0 rounded-full border-[7px] border-white shadow-xl transition-transform duration-[4200ms] ease-[cubic-bezier(0.12,0.75,0.08,1)]" style={{ transform: `rotate(${rotation}deg)`, background: `conic-gradient(${roulettePrizes.map((p, i) => `${p.color} ${i * 60}deg ${(i + 1) * 60}deg`).join(", ")})` }}>
            {roulettePrizes.map((p, i) => <div key={p.id} className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center text-2xl sm:text-3xl" style={{ transform: `translate(-50%, -50%) rotate(${i * 60 + 30}deg) translateY(-105px) rotate(-${i * 60 + 30}deg)` }}><span aria-label={p.label} title={p.label}>{p.icon}</span></div>)}
          </div>
          <div className="absolute left-1/2 top-1/2 z-10 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-white bg-white text-2xl shadow">🩵</div>
        </div>
        <div className="mx-auto mt-5 grid max-w-md grid-cols-2 gap-2 sm:grid-cols-3">
          {roulettePrizes.map((p) => <div key={p.id} className="flex min-h-12 items-center gap-2 rounded-xl border bg-white/80 px-2 py-2 text-xs font-semibold text-slate-700 sm:text-sm" style={{ borderColor: p.color }}><span className="text-lg">{p.icon}</span><span>{p.label}</span></div>)}
        </div>
        <div className="mt-6 text-center">
          <p className="text-sm text-slate-600">Tiradas realizadas: <strong>{spins.length}/2</strong></p>
          <button type="button" onClick={spin} disabled={spinning || spins.length >= 2 || finalChoice !== null} className="mt-3 rounded-full bg-rose-500 px-7 py-3 font-semibold text-white shadow-lg transition hover:scale-105 hover:bg-rose-600 disabled:cursor-not-allowed disabled:opacity-50">{spinning ? "Girando… ✨" : spins.length >= 2 ? "DOS GIROS COMPLETADOS 🔒" : "GIRAR LA RULETA 🎡"}</button>
        </div>
      </div>

      {spins.length > 0 && <div className="grid gap-3 sm:grid-cols-2">
        {spins.map((index, i) => {
          const p = roulettePrizes[index];
          const discarded = finalChoice !== null && finalChoice !== index;
          const chosen = finalChoice === index;
          return <div key={`${index}-${i}`} className={`rounded-2xl border p-4 text-center transition ${discarded ? "opacity-50 grayscale" : ""}`} style={{ borderColor: p.color, backgroundColor: p.color + "22" }}>
            <p className="text-xs uppercase tracking-wider text-slate-600">Opción {i + 1}</p>
            {finalChoice === null ? <div className="mt-2 flex min-h-16 flex-col items-center justify-center gap-1"><span className="text-3xl">{p.icon}</span><p className="font-semibold">{p.label}</p><p className="text-xs text-slate-600">El contenido sigue siendo un secreto 🤫</p></div> : <div className="mt-2 flex min-h-16 flex-col items-center justify-center gap-1"><span className="text-3xl">{discarded ? "❌" : p.icon}</span><p className={`font-semibold ${discarded ? "line-through" : ""}`}>{discarded ? "Opción descartada" : chosen ? p.label : "Sorpresa cerrada"}</p>{chosen && <p className="text-xs text-slate-600">¡Has elegido esta! 🩵</p>}</div>}
            {spins.length === 2 && finalChoice === null && <button type="button" onClick={() => choose(index)} disabled={spinning} className="mt-3 w-full rounded-full bg-rose-500 px-4 py-2 font-semibold text-white transition hover:bg-rose-600 disabled:opacity-50">Elegir opción {i + 1} 🩵</button>}
          </div>
        })}
      </div>}

      {spins.length === 2 && finalChoice === null && <p className="rounded-2xl bg-rose-50 p-4 text-center font-medium text-slate-700">Ya están las dos opciones. Elige solo una: cuando la abras, la otra quedará descartada para siempre. 🤭</p>}
      {prize && <div className="rounded-3xl border-2 bg-background p-5 text-center shadow-lg animate-in fade-in zoom-in" style={{ borderColor: prize.color }}>
        <p className="text-4xl">{prize.icon}</p><h3 className="mt-2 font-serif text-2xl">{prize.label}</h3>
        <div className="mt-4 text-left">
          {prize.id === "letter" && <div className="rounded-2xl bg-rose-50 p-5 leading-relaxed text-slate-700">Si alguna vez te preguntas si eres importante para mí, quiero que recuerdes que sí, muchísimo. Me importan tus cosas, tus preocupaciones, tus ilusiones y hasta esos cotilleos que empiezas a contarme diciendo "no sabes lo que ha pasado". Me gusta escucharte porque me gusta conocerte cada vez más. Y aunque a veces no sepa qué responder, te prometo que estoy prestando atención. Bueno, casi siempre. Si me estás hablando mientras juego, repítemelo, por favor JAJAJA.</div>}
          {prize.id === "video" && <div><video controls playsInline preload="metadata" className="w-full rounded-2xl" src="/media/ruleta-video.mp4">Tu navegador no puede reproducir este vídeo.</video><p className="mt-3 text-center text-sm text-muted-foreground">Este es mi video favorito, porque fue el 13 de marzo</p></div>}
          {prize.id === "photo" && <div><img src="/media/ruleta-foto.jpeg" alt="Nuestra foto especial" className="mx-auto max-h-[520px] w-full rounded-2xl object-contain" /><p className="mt-3 text-center text-sm text-muted-foreground">Esta es mi foto favorita, porque es el día que "creíamos que cumplimos 6 meses" y la primera vez que te regalé flores</p></div>}
          {prize.id === "gift" && <p className="rounded-2xl bg-amber-50 p-5 text-center text-lg text-slate-700">Recuérdame la próxima vez que te vea que te dé este regalo. 🎁</p>}
          {prize.id === "secret" && <p className="rounded-2xl bg-emerald-50 p-5 text-center text-2xl font-semibold text-slate-700">Me pones 🩵</p>}
          {prize.id === "karts" && <div className="rounded-2xl bg-orange-50 p-5 text-center"><p className="text-4xl">🏎️</p><p className="mt-2 text-lg font-semibold text-slate-700">Vale por una actividad juntos</p><p className="mt-1 text-slate-600">¡Nos vamos a los karts! 🏁</p></div>}
        </div>
        <p className="mt-5 text-sm text-muted-foreground">Esta es la única sorpresa que has elegido. La otra opción queda descartada para siempre 🤭🩵</p>
      </div>}
    </div>
  );
}


function DecryptedMessage() {
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState(0);
  const [showMessage, setShowMessage] = useState(false);

  useEffect(() => {
    const messages = [
      { at: 0, text: "Iniciando protocolo de desencriptación..." },
      { at: 18, text: "Buscando clave de acceso..." },
      { at: 38, text: "Identidad verificada ✓" },
      { at: 61, text: "Descifrando archivo personal..." },
      { at: 82, text: "Acceso concedido ✓" },
      { at: 100, text: "MENSAJE DESENCRIPTADO" },
    ];
    const started = Date.now();
    const duration = 5200;
    const timer = window.setInterval(() => {
      const next = Math.min(100, Math.round(((Date.now() - started) / duration) * 100));
      setProgress(next);
      const currentStage = messages.reduce((found, item, i) => next >= item.at ? i : found, 0);
      setStage(currentStage);
      if (next >= 100) {
        window.clearInterval(timer);
        window.setTimeout(() => setShowMessage(true), 700);
      }
    }, 70);
    // Small computer-style beeps; audio starts only after the user's click to check the final answer.
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        const audio = new AudioContextClass();
        [0, 0.45, 1.1, 1.85, 2.65, 3.55, 4.45].forEach((delay, i) => {
          window.setTimeout(() => {
            const oscillator = audio.createOscillator();
            const gain = audio.createGain();
            oscillator.type = "square";
            oscillator.frequency.value = i === 6 ? 880 : 440 + (i % 3) * 110;
            gain.gain.value = 0.025;
            oscillator.connect(gain);
            gain.connect(audio.destination);
            oscillator.start();
            oscillator.stop(audio.currentTime + 0.07);
          }, delay * 1000);
        });
        window.setTimeout(() => audio.close(), 6000);
      }
    } catch {}
    return () => window.clearInterval(timer);
  }, []);

  const statusMessages = [
    "Iniciando protocolo de desencriptación...",
    "Buscando clave de acceso...",
    "Identidad verificada ✓",
    "Descifrando archivo personal...",
    "Acceso concedido ✓",
    "MENSAJE DESENCRIPTADO",
  ];

  return (
    <div className="fixed inset-0 z-[200] flex min-h-screen items-center justify-center overflow-y-auto bg-black p-5 text-cyan-100">
      <div className="pointer-events-none absolute inset-0 opacity-20" style={{ backgroundImage: "linear-gradient(rgba(34,211,238,.14) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,.14) 1px, transparent 1px)", backgroundSize: "30px 30px" }} />
      <button type="button" onClick={() => { window.location.href = "/"; }} className="absolute left-4 top-4 z-10 inline-flex items-center gap-2 rounded-full border border-cyan-300/30 bg-slate-950/80 px-4 py-2 font-mono text-xs text-cyan-100 transition hover:bg-cyan-300/10 sm:left-6 sm:top-6">
        <span aria-hidden="true">←</span> VOLVER AL CALENDARIO
      </button>
      {!showMessage ? (
        <div className="relative w-full max-w-xl font-mono">
          <p className="text-center text-xs tracking-[.35em] text-cyan-400">L&G // SECURE SYSTEM</p>
          <div className="my-8 text-center text-5xl sm:text-7xl">⌁</div>
          <h3 className="text-center text-xl font-bold tracking-[.18em] sm:text-2xl">DESENCRIPTANDO ARCHIVO 020</h3>
          <p className="mt-5 min-h-6 text-center text-sm text-emerald-300">{statusMessages[stage]}</p>
          <div className="mt-6 h-3 overflow-hidden rounded-full border border-cyan-300/40 bg-slate-900">
            <div className="h-full bg-cyan-300 shadow-[0_0_18px_rgba(103,232,249,.9)] transition-[width] duration-100" style={{ width: progress + "%" }} />
          </div>
          <div className="mt-2 flex justify-between text-xs text-cyan-400"><span>PROCESANDO</span><span>{progress}%</span></div>
          <p className="mt-10 text-center text-[10px] tracking-widest text-slate-500">NO CIERRES ESTA VENTANA · CONEXIÓN SEGURA</p>
        </div>
      ) : (
        <div className="relative w-full max-w-2xl animate-in fade-in zoom-in duration-700">
          <p className="text-center font-mono text-xs tracking-[.35em] text-emerald-300">✓ ACCESO CONCEDIDO · ARCHIVO DESENCRIPTADO</p>
          <div className="mt-6 rounded-3xl border border-cyan-300/30 bg-slate-950/90 p-6 shadow-[0_0_70px_rgba(34,211,238,.12)] sm:p-10">
            <div className="mb-6 text-center text-4xl">🩵</div>
            <p className="whitespace-pre-line text-lg leading-relaxed text-slate-100 sm:text-xl">Ya estamos casi llegando al final del calendario y espero que te haya gustado abrir estos jueguecitos. Quería hacerte algo diferente, algo que pudieras guardar y releer cuando te apeteciera. Porque a veces un "te quiero" por WhatsApp se queda corto para todo lo que quiero decirte. Así que aquí tienes la prueba escrita de lo romántico que puedo llegar a ser y todo lo que significas para miii. 🩵</p>
          </div>
        </div>
      )}
    </div>
  );
}


function MiniShell({ emoji, subtitle, children }: { emoji: string; subtitle: string; children: any }) {
  return <div className="mt-4 rounded-3xl border border-pink-200/70 bg-gradient-to-br from-pink-50 via-white to-sky-50 p-5 text-slate-800 shadow-sm sm:p-7"><div className="text-center text-4xl">{emoji}</div><p className="mt-2 text-center text-sm text-rose-500">{subtitle}</p><div className="mt-5">{children}</div></div>;
}

function CupidMission() {
  const [step, setStep] = useState(0);
  const [found, setFound] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const clues = [
    { emoji: "🧸", label: "El testigo blandito", text: "Confiesa que la persona más importante de esta historia se llama Lucía." },
    { emoji: "🍟", label: "La prueba crujiente", text: "Alguien se ha comido las patatas. Sospechoso principal: yo. Sin comentarios." },
    { emoji: "💌", label: "La carta secreta", text: "La pista final dice que el supuesto ladrón solo quería una excusa para darte cariño." },
    { emoji: "🧦", label: "La huella misteriosa", text: "Una huella de calcetín lleva directamente hasta el sofá… donde probablemente estoy haciendo el tonto." },
    { emoji: "🩵", label: "El corazón desaparecido", text: "Caso resuelto: el ladrón soy yo. Me declaro culpable de robarte sonrisas y querer estar contigo." },
  ];
  return <MiniShell emoji="🕵️‍♀️" subtitle="CASO 012 · Encuentra las 5 pistas para resolver el misterio">
    {!done ? <><p className="text-center font-semibold">¿Quién ha robado los besos de esta historia?</p><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{clues.map((clue,i)=><button key={clue.label} onClick={()=>{if(!found.includes(i)){setFound(v=>[...v,i]);setStep(i)}}} className={`rounded-2xl border p-4 text-center transition hover:-translate-y-1 ${found.includes(i)?"border-rose-300 bg-pink-100":"border-slate-200 bg-white"}`}><span className="block text-3xl">{found.includes(i)?clue.emoji:"❔"}</span><span className="mt-2 block text-sm">{found.includes(i)?clue.label:"Pista escondida"}</span></button>)}</div>{found.length>0&&<p className="mt-4 rounded-2xl bg-white p-4 text-sm">{clues[step].text}</p>}<p className="mt-3 text-center text-sm text-slate-500">Pistas descubiertas: {found.length}/5</p>{found.length===5&&<button className={btn+" mt-4 w-full"} onClick={()=>setDone(true)}>Resolver el caso</button>}</>:<Reward text="CASO CERRADO 🔎 Culpable: yo, por quererte muchísimo y por deberte una montaña de besos. 🩵"/>}
  </MiniShell>;
}

function DateSimulator() {
  const [choices,setChoices] = useState<string[]>([]);
  const [done,setDone] = useState(false);
  const scenes = [
    {q:"Primera decisión: ¿qué hacemos?",opts:["Cita de comida 🍔","Paseo al atardecer 🌅","Noche de pelis 🍿"]},
    {q:"Ups… ha empezado a llover. ¿Qué hacemos?",opts:["Compartir paraguas ☔","Correr como NPCs 🏃","Declarar la lluvia culpable 😂"]},
    {q:"Última decisión: ¿qué no puede faltar?",opts:["Risas tontas 🤭","Abrazos 🩵","Estar juntos 💗"]},
  ];
  const current=scenes[choices.length];
  return <MiniShell emoji="🎮" subtitle="SIMULADOR 013 · Tres decisiones, una cita">
    {!done&&current?<><p className="text-center text-lg font-semibold">{current.q}</p><div className="mt-4 grid gap-3">{current.opts.map(o=><button key={o} className={option} onClick={()=>{const next=[...choices,o];setChoices(next);if(next.length===3)setDone(true)}}>{o}</button>)}</div><p className="mt-4 text-center text-xs text-slate-500">ESCENA {choices.length+1}/3</p></>:<><div className="rounded-2xl bg-white p-4"><p className="font-semibold">Así sería vuestra cita:</p>{choices.map((x,i)=><p key={i} className="mt-2 text-sm">{i+1}. {x}</p>)}</div><Reward text="Final desbloqueado: da igual el plan, mi parte favorita sería estar contigo. 🩵"/><button className={btn+" mt-4 w-full"} onClick={()=>{setChoices([]);setDone(false)}}>Volver a jugar</button></>}
  </MiniShell>;
}

function ChaosBoss() {
  const [round,setRound] = useState(0);
  const [hearts,setHearts] = useState(0);
  const [won,setWon] = useState(false);
  const tasks = [
    {q:"El monstruo del aburrimiento aparece. ¡Carga el corazón!",opts:["💗","🍕","🧦"],correct:0},
    {q:"El caos pregunta: «¿Qué cenamos?»",opts:["No sé 😂","Lo que tú quieras 😈","Las tres opciones a la vez"],correct:2},
    {q:"Última prueba: elige tu poder especial.",opts:["Hacer reír 🤭","Dar abrazos 🩵","Todo lo anterior ✨"],correct:2},
  ];
  const t=tasks[round]!;
  return <MiniShell emoji="👾" subtitle="JEFE FINAL 015 · Derrota al monstruo del aburrimiento">
    {!won?<><div className="mb-4 flex justify-center gap-2">{[0,1,2].map(i=><span key={i} className={`text-2xl ${i<hearts?"opacity-100":"opacity-25"}`}>💗</span>)}</div><p className="text-center font-semibold">{t.q}</p><div className="mt-4 grid gap-3">{t.opts.map((o,i)=><button key={o} className={option} onClick={()=>{if(i===t.correct){const h=hearts+1;setHearts(h);if(round===2)setWon(true);else setRound(round+1)}else setHearts(h=>Math.max(0,h-1))}}>{o}</button>)}</div><p className="mt-3 text-center text-xs text-slate-500">Fase {round+1}/3 · Si fallas, vuelve a intentarlo.</p></>:<><div className="text-center text-5xl">🏆</div><Reward text="¡HAS GANADO! Rango desbloqueado: Experta oficial en aguantarme. Premio: elegir nuestro próximo plan juntos. Y sí, también te quiero muchísimo. 🩵"/><button className={btn+" mt-4 w-full"} onClick={()=>{setRound(0);setHearts(0);setWon(false)}}>Revancha</button></>}
  </MiniShell>;
}

function MemoryMuseum() {
  const [opened,setOpened] = useState<number[]>([]);
  const [capsule,setCapsule] = useState<string[]>([]);
  const [done,setDone] = useState(false);
  const rooms = [
    {name:"Sala de las risas",emoji:"😂",text:"Mis momentos favoritos son esos en los que nos entra la risa por cualquier tontería."},
    {name:"Sala de los detalles",emoji:"🌷",text:"Me encantan esas pequeñas cosas tuyas que quizá tú ni siquiera notas."},
    {name:"Sala de equipo",emoji:"🤝",text:"No hace falta tener siempre un día perfecto: me gusta que podamos escucharnos y apoyarnos."},
    {name:"Sala del futuro",emoji:"🚀",text:"Todavía nos quedan un montón de primeras veces, planes improvisados y recuerdos por crear."},
  ];
  const tokens=["Un viaje juntos ✈️","Una tarde de risas 😂","Un abrazo infinito 🩵"];
  return <MiniShell emoji="🖼️" subtitle="MUSEO 017 · Abre las salas y prepara una cápsula del tiempo">
    {!done?<><div className="grid gap-3 sm:grid-cols-2">{rooms.map((r,i)=><button key={r.name} onClick={()=>setOpened(v=>v.includes(i)?v:[...v,i])} className={`rounded-2xl border p-4 text-left transition ${opened.includes(i)?"border-pink-300 bg-pink-100":"border-slate-200 bg-white"}`}><span className="text-2xl">{opened.includes(i)?r.emoji:"🔒"}</span><p className="mt-2 font-semibold">{r.name}</p>{opened.includes(i)&&<p className="mt-2 text-sm">{r.text}</p>}</button>)}</div>{opened.length===4&&<div className="mt-5 rounded-2xl bg-white p-4"><p className="font-semibold">Elige qué guardar en nuestra cápsula del tiempo:</p>{tokens.map(t=><label key={t} className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={capsule.includes(t)} onChange={e=>setCapsule(v=>e.target.checked?[...v,t]:v.filter(x=>x!==t))}/>{t}</label>)}<button disabled={capsule.length===0} className={btn+" mt-4 w-full disabled:opacity-40"} onClick={()=>setDone(true)}>Sellar cápsula</button></div>}</>:<><div className="text-center text-5xl">✨</div><Reward text={`Cápsula sellada con: ${capsule.join(" · ")}. Ojalá podamos vivir todo esto y muchísimo más. Gracias por formar parte de mi historia, Lucía. 🩵`}/><button className={btn+" mt-4 w-full"} onClick={()=>{setOpened([]);setCapsule([]);setDone(false)}}>Visitar el museo otra vez</button></>}
  </MiniShell>;
}
