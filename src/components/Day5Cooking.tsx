import { useEffect, useMemo, useState } from "react";

type Dish = { id: string; name: string; emoji: string; price: number; prep: string[]; time: number };
type Customer = { id: number; dish: string; patience: number; max: number };
type Save = { coins: number; best: number; unlocked: number; served: number; upgrade: number };

const restaurants = [
  { name: "Burger House", subtitle: "La hamburguesería", emoji: "🍔", floor: "from-amber-100 to-orange-200", dishes: [
    { id: "burger", name: "Burger clásica", emoji: "🍔", price: 18, prep: ["🍞", "🥩", "🧀"], time: 3 },
    { id: "fries", name: "Patatas", emoji: "🍟", price: 10, prep: ["🥔", "🧂"], time: 2 },
    { id: "shake", name: "Batido", emoji: "🥤", price: 12, prep: ["🥛", "🍓"], time: 2 },
  ]},
  { name: "Pizza Bella", subtitle: "La pizzería italiana", emoji: "🍕", floor: "from-rose-100 to-red-200", dishes: [
    { id: "pizza", name: "Pizza margarita", emoji: "🍕", price: 24, prep: ["🫓", "🍅", "🧀"], time: 4 },
    { id: "pasta", name: "Pasta", emoji: "🍝", price: 20, prep: ["🍝", "🍅", "🧀"], time: 3 },
    { id: "gelato", name: "Gelato", emoji: "🍨", price: 12, prep: ["🍦", "🍓"], time: 2 },
  ]},
  { name: "Sushi Wave", subtitle: "El restaurante japonés", emoji: "🍣", floor: "from-cyan-100 to-blue-200", dishes: [
    { id: "sushi", name: "Bandeja sushi", emoji: "🍣", price: 30, prep: ["🍚", "🐟", "🥑"], time: 4 },
    { id: "ramen", name: "Ramen", emoji: "🍜", price: 26, prep: ["🍜", "🥚", "🥬"], time: 4 },
    { id: "mochi", name: "Mochi", emoji: "🍡", price: 14, prep: ["🍡", "🍓"], time: 2 },
  ]},
];

const faces = ["👩🏻", "👨🏽", "👩🏾", "🧑🏼", "👨🏻", "👩🏼", "🧑🏽"];
const initialSave: Save = { coins: 0, best: 0, unlocked: 0, served: 0, upgrade: 0 };

export function Day5Cooking() {
  const [save, setSave] = useState<Save>(() => {
    try { return typeof window === "undefined" ? initialSave : { ...initialSave, ...JSON.parse(window.localStorage.getItem("lucia-day5-cooking-v1") || "{}") }; } catch { return initialSave; }
  });
  const [restaurant, setRestaurant] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [seconds, setSeconds] = useState(90);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [prepared, setPrepared] = useState<string[]>([]);
  const [cooking, setCooking] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("¡A cocinar! Consigue monedas para abrir nuevos restaurantes.");
  const [roundCoins, setRoundCoins] = useState(0);
  const [combo, setCombo] = useState(0);
  const [upgrade, setUpgrade] = useState(save.upgrade || 0);
  const [showGuide, setShowGuide] = useState(false);

  const venue = restaurants[restaurant];
  const dishes = venue.dishes as Dish[];
  const saveNow = (next: Save) => { setSave(next); try { localStorage.setItem("lucia-day5-cooking-v1", JSON.stringify(next)); } catch {} };
  const makeCustomer = (id: number): Customer => {
    const dish = dishes[Math.floor(Math.random() * dishes.length)];
    const patience = Math.max(12, 25 + upgrade * 3);
    return { id, dish: dish.id, patience, max: patience };
  };
  const start = () => {
    setSeconds(90); setRoundCoins(0); setCombo(0); setPrepared([]); setCooking(null);
    setCustomers([makeCustomer(Date.now()), makeCustomer(Date.now() + 1)]);
    setPlaying(true); setFeedback("¡Que empiece el servicio!");
  };

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setSeconds(s => {
        if (s <= 1) { setPlaying(false); setFeedback("¡Turno terminado! Tus monedas se han guardado."); return 0; }
        return s - 1;
      });
      setCustomers(old => {
        const next = old.map(c => ({ ...c, patience: c.patience - 1 })).filter(c => c.patience > 0);
        if (next.length < old.length) { setCombo(0); setFeedback("¡Un cliente se ha marchado! Intenta servir más rápido."); }
        if (next.length < 3 && Math.random() > 0.38) next.push(makeCustomer(Date.now() + Math.random()));
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [playing, restaurant, upgrade]);

  useEffect(() => {
    if (seconds === 0 && !playing) {
      const next = { ...save, best: Math.max(save.best, roundCoins), served: save.served };
      saveNow(next);
    }
  }, [seconds, playing]);

  const cook = (dish: Dish) => {
    if (!playing || cooking) return;
    setCooking(dish.id);
    setFeedback("Preparando " + dish.name + "…");
    window.setTimeout(() => {
      setPrepared(old => [...old, dish.id]);
      setCooking(null);
      setFeedback(dish.emoji + " ¡Listo para servir!");
    }, Math.max(700, (dish.time - upgrade * 0.2) * 450));
  };

  const serve = (customer: Customer) => {
    if (!playing) return;
    const idx = prepared.indexOf(customer.dish);
    if (idx < 0) { setFeedback("Primero prepara el pedido correcto en la cocina."); setCombo(0); return; }
    const dish = dishes.find(d => d.id === customer.dish)!;
    const speedBonus = Math.ceil(customer.patience / customer.max * 5);
    const comboNext = combo + 1;
    const earned = dish.price + speedBonus + Math.min(comboNext * 2, 12);
    const nextPrepared = [...prepared]; nextPrepared.splice(idx, 1); setPrepared(nextPrepared);
    setCustomers(old => old.filter(c => c.id !== customer.id));
    setCombo(comboNext); setRoundCoins(v => v + earned);
    saveNow({ ...save, coins: save.coins + earned, best: Math.max(save.best, roundCoins + earned), served: save.served + 1, unlocked: Math.min(2, Math.max(save.unlocked, save.coins + earned >= 220 ? 2 : save.coins + earned >= 80 ? 1 : 0)) });
    setFeedback("+" + earned + " monedas · ¡Pedido perfecto!");
  };

  const buyUpgrade = () => {
    const cost = 60 + upgrade * 60;
    if (save.coins < cost || upgrade >= 3) return;
    saveNow({ ...save, coins: save.coins - cost, upgrade: upgrade + 1 });
    setUpgrade(v => v + 1);
    setFeedback("¡Cocina mejorada! Prepararás más rápido y los clientes tendrán más paciencia.");
  };

  const unlockRestaurant = (index: number) => {
    if (index <= save.unlocked) { setRestaurant(index); setPlaying(false); setPrepared([]); setCustomers([]); setFeedback("Restaurante seleccionado. ¡A por el siguiente nivel!"); }
  };

  return <div className="space-y-4">
    <div className="overflow-hidden rounded-[1.5rem] bg-[#19243b] text-white shadow-xl">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
        <div><p className="text-[10px] font-black tracking-[.25em] text-amber-300">L&G COOKING TOUR</p><p className="text-lg font-black">DÍA 5 · CHEF POR UN DÍA</p></div>
        <div className="rounded-full bg-amber-300 px-3 py-1.5 text-sm font-black text-[#33210b]">🪙 {save.coins}</div>
      </div>
      <div className={`bg-gradient-to-br ${venue.floor} px-4 pb-4 pt-3 text-slate-900`}>
        <div className="flex items-center justify-between">
          <div><p className="text-xs font-bold uppercase tracking-widest opacity-70">Restaurante {restaurant + 1}/3</p><h3 className="text-2xl font-black">{venue.name}</h3><p className="text-xs font-semibold opacity-70">{venue.subtitle}</p></div>
          <span className="text-5xl drop-shadow-md">{venue.emoji}</span>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {restaurants.map((r, i) => <button key={r.name} onClick={() => unlockRestaurant(i)} disabled={i > save.unlocked} className={`rounded-xl border-2 px-2 py-2 text-center transition ${i === restaurant ? "border-slate-900 bg-white/80 shadow-lg" : "border-white/60 bg-white/40"} ${i > save.unlocked ? "opacity-55" : "active:scale-95"}`}><span className="block text-2xl">{i > save.unlocked ? "🔒" : r.emoji}</span><span className="mt-1 block text-[10px] font-black leading-tight">{r.name}</span></button>)}
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 bg-[#111a2b] px-3 py-3 text-center">
        <div><p className="text-[10px] uppercase tracking-wider text-slate-400">Tiempo</p><p className={`text-xl font-black tabular-nums ${seconds <= 15 ? "text-rose-400" : "text-white"}`}>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</p></div>
        <div><p className="text-[10px] uppercase tracking-wider text-slate-400">Turno</p><p className="text-xl font-black text-amber-300">🪙 {roundCoins}</p></div>
        <div><p className="text-[10px] uppercase tracking-wider text-slate-400">Racha</p><p className="text-xl font-black text-emerald-300">×{combo}</p></div>
      </div>
      {!playing ? <div className="space-y-3 bg-[#19243b] p-4 text-center">
        <p className="text-sm text-slate-300">{feedback}</p>
        <button onClick={start} className="w-full rounded-2xl bg-gradient-to-r from-amber-300 to-orange-400 px-5 py-3.5 text-base font-black text-slate-900 shadow-lg transition hover:brightness-105 active:scale-[.98]">▶ {seconds === 0 ? "JUGAR OTRA VEZ" : "EMPEZAR TURNO"}</button>
      </div> : <div className="space-y-4 bg-[#19243b] p-3 sm:p-4">
        <div className="flex items-center justify-between"><p className="text-xs font-black uppercase tracking-widest text-slate-300">Clientes esperando</p><span className="rounded-full bg-white/10 px-2 py-1 text-xs">{customers.length}/3</span></div>
        <div className="grid grid-cols-3 gap-2">
          {customers.map(c => {
            const dish = dishes.find(d => d.id === c.dish)!;
            const pct = c.patience / c.max * 100;
            return <button key={c.id} onClick={() => serve(c)} className="relative min-h-32 overflow-hidden rounded-2xl border border-white/15 bg-[#283650] p-2 text-center transition hover:-translate-y-1 active:scale-95">
              <span className="block text-3xl">{faces[c.id % faces.length]}</span><span className="mt-1 block text-[10px] font-bold text-slate-300">QUIERE</span><span className="block text-sm font-black text-white">{dish.emoji} {dish.name}</span>
              <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-white/15"><span className={`block h-full rounded-full ${pct < 30 ? "bg-rose-400" : "bg-emerald-400"}`} style={{ width: pct + "%" }} /></span>
              <span className="mt-1 block text-[9px] text-slate-400">Toca para servir</span>
            </button>;
          })}
          {customers.length === 0 && <div className="col-span-3 rounded-xl bg-white/5 p-4 text-center text-sm text-slate-300">¡Enseguida llegan más clientes!</div>}
        </div>
        <div className="rounded-2xl bg-[#283650] p-3">
          <div className="mb-2 flex items-center justify-between"><p className="text-xs font-black uppercase tracking-widest text-amber-200">Tu cocina</p><span className="text-[10px] text-slate-400">Prepara y sirve</span></div>
          <div className="grid grid-cols-3 gap-2">
            {dishes.map(d => <button key={d.id} disabled={!!cooking || prepared.length >= 4} onClick={() => cook(d)} className="rounded-xl border border-white/10 bg-white/5 p-2 text-center transition hover:bg-white/10 active:scale-95 disabled:opacity-40"><span className="block text-3xl">{d.emoji}</span><span className="mt-1 block text-[10px] font-bold text-white">{d.name}</span><span className="mt-1 block text-[9px] text-amber-200">+{d.price} 🪙</span></button>)}
          </div>
          {cooking && <p className="mt-3 animate-pulse text-center text-sm font-bold text-amber-200">🔥 Cocinando…</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2"><span className="text-[10px] font-bold uppercase text-slate-400">Bandeja:</span>{prepared.length ? prepared.map((id, i) => <span key={id + i} className="rounded-lg bg-emerald-300/15 px-2 py-1 text-lg">{dishes.find(d => d.id === id)?.emoji}</span>) : <span className="text-xs text-slate-500">Vacía</span>}</div>
        </div>
        <p className="min-h-6 text-center text-xs font-semibold text-amber-200" aria-live="polite">{feedback}</p>
      </div>}
    </div>
    <div className="grid grid-cols-2 gap-3">
      <div className="rounded-2xl border border-border bg-card p-3"><p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Mejor turno</p><p className="mt-1 text-2xl font-black">🪙 {save.best}</p></div>
      <div className="rounded-2xl border border-border bg-card p-3"><p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Clientes servidos</p><p className="mt-1 text-2xl font-black">🍽️ {save.served}</p></div>
    </div>
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2"><div><p className="font-black">Mejoras de cocina</p><p className="text-xs text-muted-foreground">Nivel {upgrade}/3 · Más velocidad y paciencia</p></div><button onClick={buyUpgrade} disabled={upgrade >= 3 || save.coins < 60 + upgrade * 60} className="rounded-xl bg-amber-400 px-3 py-2 text-xs font-black text-slate-900 disabled:opacity-40">{upgrade >= 3 ? "MÁXIMO" : `Mejorar · ${60 + upgrade * 60} 🪙`}</button></div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-amber-400 transition-all" style={{ width: (upgrade / 3 * 100) + "%" }} /></div>
      <p className="mt-3 text-xs text-muted-foreground">Desbloquea Pizza Bella con 80 monedas y Sushi Wave con 220. Tu progreso y tus monedas se guardan automáticamente.</p>
    </div>
    <button onClick={() => setShowGuide(v => !v)} className="w-full rounded-xl border border-border bg-card px-4 py-3 text-sm font-bold">❔ ¿Cómo se juega?</button>
    {showGuide && <div className="rounded-xl bg-secondary p-4 text-sm leading-relaxed"><p>1. Pulsa un plato para prepararlo en la cocina.</p><p>2. Cuando esté listo, toca al cliente que lo ha pedido para servirlo.</p><p>3. Atiende rápido para ganar propinas y multiplicadores de racha.</p><p>4. Ahorra monedas para abrir restaurantes y mejorar tu cocina.</p></div>}
    <p className="text-center text-xs text-muted-foreground">Un juego original hecho para el calendario de Lucía 🩵</p>
  </div>;
}
