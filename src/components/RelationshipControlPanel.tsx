import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { createControlRequest, listControlRequests, updateControlRequest, resetControlRequests } from "@/lib/progress.functions";

type Profile = "lucia" | "gonzalo";
type Action = "hug" | "silence" | "love" | "dinner" | "kisses" | "attention" | "pamper";
type RequestItem = { id: string; action: Action; title: string; emoji: string; message: string; createdAt: string; readAt: string | null; attendedAt: string | null };
const ACTIONS: { id: Action; emoji: string; title: string; subtitle: string }[] = [
  { id: "hug", emoji: "🫂", title: "Abrazo urgente", subtitle: "Gonzalo, se te necesita" },
  { id: "silence", emoji: "🤫", title: "Modo silencio", subtitle: "Tengo razón yo. Fin." },
  { id: "love", emoji: "💌", title: "Dime cuánto me quieres", subtitle: "Una dosis extra de amor" },
  { id: "dinner", emoji: "🍕", title: "Cena gratis", subtitle: "Emitir cupón oficial" },
  { id: "kisses", emoji: "💋", title: "Lluvia de besos", subtitle: "Activar protocolo romántico" },
  { id: "attention", emoji: "🎮", title: "Necesito atención", subtitle: "Interrumpe lo que estés haciendo" },
  { id: "pamper", emoji: "🥺", title: "Estoy mimosa", subtitle: "Mimos sin límite" },
];
function sessionToken(profile: Profile) {
  try {
    const session = JSON.parse(localStorage.getItem("lg-profile") || "null");
    return session?.profile === profile && typeof session.token === "string" ? session.token : null;
  } catch { return null; }
}
function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-ES", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Madrid" }).format(new Date(value));
}
export function RelationshipControlPanel({ profile }: { profile: Profile }) {
  const createRequest = useServerFn(createControlRequest);
  const loadRequests = useServerFn(listControlRequests);
  const updateRequest = useServerFn(updateControlRequest);
  const resetRequests = useServerFn(resetControlRequests);
  const [token, setToken] = useState<string | null>(null);
  const [result, setResult] = useState<{ action: Action; title: string } | null>(null);
  const [countdown, setCountdown] = useState(10);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<"all" | "pending" | "attended">("all");
  useEffect(() => { setToken(sessionToken(profile)); }, [profile]);
  const refresh = useCallback(async () => {
    if (!token || profile !== "gonzalo") return;
    setLoading(true);
    try {
      const data = await loadRequests({ data: { profile: "gonzalo", token } });
      setRequests(data.requests as RequestItem[]);
      setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo cargar el buzón."); }
    finally { setLoading(false); }
  }, [loadRequests, profile, token]);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    if (result?.action !== "hug" || countdown <= 0) return;
    const timer = window.setTimeout(() => setCountdown(value => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [result, countdown]);
  const send = async (action: Action) => {
    setResult({ action, title: ACTIONS.find(item => item.id === action)?.title ?? "Petición enviada" });
    setCountdown(10);
    setError("");
    if (!token) { setError("No se ha podido recuperar la sesión. Cambia de perfil y vuelve a entrar."); return; }
    setSaving(true);
    try {
      await createRequest({ data: { profile: "lucia", token, action } });
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo enviar el aviso."); }
    finally { setSaving(false); }
  };
  const setStatus = async (item: RequestItem, status: "read" | "attended") => {
    if (!token) return;
    try {
      const data = await updateRequest({ data: { profile: "gonzalo", token, requestId: item.id, status } });
      setRequests(data.requests as RequestItem[]);
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo actualizar la petición."); }
  };
  const resetInbox = async () => {
    if (!token || profile !== "gonzalo" || !window.confirm("¿Vaciar por completo el buzón? Se borrarán todos los avisos y no se podrán recuperar.")) return;
    setLoading(true);
    try { await resetRequests({ data: { profile: "gonzalo", token } }); setRequests([]); setFilter("all"); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "No se pudo reiniciar el buzón."); }
    finally { setLoading(false); }
  };
  const unread = requests.filter(item => !item.readAt && !item.attendedAt).length;
  const visible = useMemo(() => requests.filter(item => filter === "all" || (filter === "pending" ? !item.attendedAt : !!item.attendedAt)), [filter, requests]);

  if (profile === "lucia") return <section className="relative overflow-hidden rounded-[2rem] border border-cyan-300/30 bg-[#071426] p-4 text-cyan-50 shadow-[0_20px_70px_rgba(8,47,73,.25)] sm:p-6">
    <div className="pointer-events-none absolute inset-0 opacity-30" style={{ backgroundImage: "linear-gradient(rgba(34,211,238,.12) 1px, transparent 1px),linear-gradient(90deg,rgba(34,211,238,.12) 1px,transparent 1px)", backgroundSize: "26px 26px" }} />
    <div className="relative">
      <div className="flex items-center justify-between gap-3">
        <div><p className="font-mono text-[10px] tracking-[.32em] text-cyan-300">L&G · LOVE CONTROL SYSTEM</p><h3 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">CABINA DE LUCÍA</h3><p className="mt-1 text-xs text-cyan-100/60">Selecciona tu petición y Gonzalo recibirá un aviso secreto.</p></div>
        <div className="rounded-2xl border border-cyan-300/30 bg-cyan-300/10 p-3 text-3xl">🛸</div>
      </div>
      <div className="my-5 flex items-center justify-between rounded-xl border border-cyan-300/20 bg-black/30 px-4 py-3 font-mono text-[10px] tracking-widest text-cyan-300"><span>CONEXIÓN CON GONZALO</span><span className="flex items-center gap-2"><i className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" /> ONLINE</span></div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {ACTIONS.map((item, index) => <button key={item.id} type="button" disabled={saving} onClick={() => void send(item.id)} className="group min-h-32 rounded-2xl border border-cyan-300/25 bg-gradient-to-br from-slate-800 to-slate-950 p-3 text-left shadow-[inset_0_1px_0_rgba(255,255,255,.08)] transition hover:-translate-y-1 hover:border-pink-300/70 hover:shadow-[0_0_24px_rgba(34,211,238,.16)] active:scale-95 disabled:opacity-60">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-200/20 bg-cyan-300/10 text-2xl group-hover:bg-pink-300/15">{item.emoji}</span>
          <span className="mt-3 block text-sm font-bold leading-tight">{item.title}</span><span className="mt-1 block text-[10px] leading-snug text-cyan-100/50">{item.subtitle}</span>
          <span className="mt-3 block font-mono text-[9px] tracking-[.2em] text-cyan-400">BOTÓN 0{index + 1} · ACTIVO</span>
        </button>)}
      </div>
      {result && <div className="mt-5 rounded-2xl border border-pink-300/40 bg-gradient-to-br from-pink-950/70 to-slate-950 p-5 text-center shadow-[0_0_35px_rgba(244,114,182,.12)]" role="status">
        <div className="mb-2 text-5xl">{result.action === "hug" ? "🫂💗" : result.action === "dinner" ? "🍕🎟️" : result.action === "love" ? "💌🩵" : result.action === "silence" ? "🤫🔒" : result.action === "kisses" ? "💋💋" : result.action === "attention" ? "🎮✨" : "🥺🩵"}</div>
        <p className="font-mono text-[10px] tracking-[.25em] text-pink-200">PETICIÓN ACTIVADA</p><h4 className="mt-2 text-xl font-bold">{result.title}</h4>
        {result.action === "hug" && <p className="mt-2 text-sm text-pink-100">Gonzalo en camino… {countdown > 0 ? countdown + " s" : "¡ABRAZO PENDIENTE!"}</p>}
        {result.action === "dinner" && <div className="mx-auto mt-4 max-w-xs rotate-[-1deg] border-2 border-dashed border-amber-200/70 bg-amber-50 p-4 text-left font-mono text-slate-900"><p className="text-center text-xs font-black tracking-widest">L&G · CUPÓN OFICIAL</p><div className="my-3 border-t border-dashed border-slate-400" /><p className="text-center text-2xl font-black">CENA GRATIS</p><p className="mt-2 text-xs">Titular: Lucía</p><p className="text-xs">Fecha: {formatDate(new Date().toISOString())}</p><p className="mt-3 text-center text-[10px]">CANJEABLE CON UN BESO 🩵</p></div>}
        {result.action === "love" && <p className="mt-3 font-serif text-lg leading-relaxed">Eres mi persona favorita, mi lugar seguro y una de las cosas más bonitas que me han pasado. Te quiero muchísimo, Lucía. 🩵</p>}
        {result.action === "silence" && <p className="mt-3 text-sm">🔒 Protocolo activado: Lucía tiene razón. Debate cerrado por unanimidad.</p>}
        {result.action === "kisses" && <p className="mt-3 text-2xl tracking-widest">💋 💗 💋 💗 💋</p>}
        {result.action === "attention" && <p className="mt-3 text-sm">Se ha enviado una señal prioritaria al centro de operaciones de Gonzalo.</p>}
        {result.action === "pamper" && <p className="mt-3 text-sm">Modo mimos activado. Se recomienda responder con cariño y muchos abrazos.</p>}
        <div className="mt-4 flex flex-wrap justify-center gap-2 text-xl" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <span key={i} className="animate-bounce" style={{ animationDelay: i * 70 + "ms" }}>💗</span>)}</div>
        <button type="button" onClick={() => setResult(null)} className="mt-4 rounded-full border border-pink-200/30 px-4 py-2 text-xs text-pink-100">Volver a la cabina</button>
      </div>}
      {error && <p className="mt-3 rounded-xl bg-rose-950/60 p-3 text-xs text-rose-200" role="alert">{error}</p>}
      <p className="mt-5 text-center font-mono text-[9px] tracking-[.22em] text-cyan-100/35">SISTEMA PRIVADO · LUCÍA 🩵 × GONZALO 🤍</p>
    </div>
  </section>;

  return <section className="rounded-[2rem] border border-sky-200/70 bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 p-4 text-slate-100 shadow-xl sm:p-6">
    <div className="flex items-center justify-between gap-3"><div><p className="font-mono text-[10px] tracking-[.3em] text-cyan-300">L&G · PRIVATE INBOX</p><h3 className="mt-2 text-2xl font-black">CENTRO DE AVISOS</h3><p className="mt-1 text-xs text-slate-400">Peticiones enviadas desde la cabina de Lucía.</p></div><div className="relative rounded-2xl border border-cyan-300/30 bg-cyan-300/10 p-3 text-3xl">🔔{unread > 0 && <span className="absolute -right-2 -top-2 grid h-6 min-w-6 place-items-center rounded-full bg-rose-600 px-1 text-xs font-black text-white">{unread}</span>}</div></div>
    <div className="mt-5 flex flex-wrap gap-2">{(["all", "pending", "attended"] as const).map(value=><button key={value} type="button" onClick={()=>setFilter(value)} className={"rounded-full px-3 py-2 text-xs "+(filter===value?"bg-cyan-300 text-slate-950":"border border-white/15 bg-white/5 text-slate-300")}>{value==="all"?"Todas":value==="pending"?"Pendientes":"Atendidas"}</button>)}<button type="button" onClick={()=>void refresh()} className="ml-auto rounded-full border border-white/15 px-3 py-2 text-xs text-cyan-200">{loading?"Actualizando…":"↻ Actualizar"}</button><button type="button" disabled={loading || requests.length===0} onClick={()=>void resetInbox()} className="rounded-full border border-rose-300/30 px-3 py-2 text-xs text-rose-200 disabled:opacity-40">Vaciar buzón</button></div>
    {error && <p className="mt-3 rounded-xl bg-rose-950/60 p-3 text-xs text-rose-200" role="alert">{error}</p>}
    <div className="mt-4 space-y-3">
      {visible.length===0 ? <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center"><div className="text-4xl">📭</div><p className="mt-3 font-semibold">{loading?"Cargando peticiones…":"Todavía no hay avisos"}</p><p className="mt-1 text-xs text-slate-400">Cuando Lucía pulse un botón, aparecerá aquí.</p></div> : visible.map(item=><article key={item.id} className="rounded-2xl border border-white/10 bg-white/[.06] p-4">
        <div className="flex items-start gap-3"><span className="text-3xl">{item.emoji}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h4 className="font-bold">{item.title}</h4>{item.attendedAt?<span className="rounded-full bg-emerald-400/15 px-2 py-1 text-[10px] text-emerald-300">Atendida ✓</span>:!item.readAt?<span className="rounded-full bg-rose-400/15 px-2 py-1 text-[10px] text-rose-300">Nueva</span>:<span className="rounded-full bg-amber-300/15 px-2 py-1 text-[10px] text-amber-200">Leída</span>}</div><p className="mt-1 text-sm text-slate-300">{item.message}</p><p className="mt-2 font-mono text-[10px] text-slate-500">{formatDate(item.createdAt)}</p></div></div>
        {!item.attendedAt && <div className="mt-3 flex flex-wrap justify-end gap-2">{!item.readAt&&<button type="button" onClick={()=>void setStatus(item,"read")} className="rounded-full border border-white/20 px-3 py-2 text-xs">Marcar leída</button>}<button type="button" onClick={()=>void setStatus(item,"attended")} className="rounded-full bg-emerald-400 px-3 py-2 text-xs font-bold text-slate-950">Atendida ✓</button></div>}
      </article>)}
    </div>
    <p className="mt-5 text-center font-mono text-[9px] tracking-[.2em] text-slate-500">SOLO VISIBLE EN EL PERFIL DE GONZALO 🤍</p>
  </section>;
}
