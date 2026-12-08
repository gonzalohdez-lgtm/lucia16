import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { loadGameProgress, saveGameProgress } from "@/lib/progress.functions";
import { PROFILE_KEY, clearProgress, snapshotProgress } from "@/lib/progress-keys";

type Profile = "lucia" | "gonzalo";
type Session = { profile: Profile; pin: string };
const NAMES: Record<Profile, string> = { lucia: "Lucía 🩵", gonzalo: "Gonzalo 🤍" };

export function ProfileGate({ children }: { children: ReactNode }) {
  const load = useServerFn(loadGameProgress);
  const save = useServerFn(saveGameProgress);
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [picked, setPicked] = useState<Profile | null>(null);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const last = useRef("");

  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem(PROFILE_KEY) ?? "null") as Session | null; if (s?.profile) setSession(s); } catch { /* sin perfil */ }
    setReady(true);
  }, []);

  const push = useCallback(async (s: Session) => {
    const snap = snapshotProgress(localStorage);
    const text = JSON.stringify(snap);
    if (text === last.current) return;
    last.current = text;
    try { await save({ data: { ...s, progress: snap } }); } catch { last.current = ""; }
  }, [save]);

  useEffect(() => {
    if (!session) return;
    last.current = JSON.stringify(snapshotProgress(localStorage));
    const timer = window.setInterval(() => void push(session), 5000);
    const onHide = () => { if (document.visibilityState === "hidden") void push(session); };
    document.addEventListener("visibilitychange", onHide);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", onHide); };
  }, [session, push]);

  const enter = async () => {
    if (!picked) return;
    setBusy(true); setError("");
    try {
      const s = { profile: picked, pin };
      const { data } = await load({ data: s });
      if (Object.keys(data).length) { clearProgress(localStorage); Object.entries(data).forEach(([k, v]) => localStorage.setItem(k, v)); }
      else await save({ data: { ...s, progress: snapshotProgress(localStorage) } });
      localStorage.setItem(PROFILE_KEY, JSON.stringify(s));
      window.location.reload();
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo entrar."); setBusy(false); }
  };

  const logout = async () => {
    if (session) await push(session);
    clearProgress(localStorage); localStorage.removeItem(PROFILE_KEY);
    window.location.reload();
  };

  if (!ready) return null;
  if (session) return <>
    <button type="button" onClick={logout} className="fixed left-4 top-4 z-40 rounded-full border border-border bg-card px-3 py-2 text-xs text-muted-foreground shadow-sm sm:left-6 sm:top-6">Jugando como {NAMES[session.profile]} · Cambiar</button>
    {children}
  </>;

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 text-foreground">
      <div className="w-full max-w-sm text-center">
        <p className="eyebrow text-muted-foreground">21 · 12 · 2026</p>
        <h1 className="mt-3 font-serif text-4xl">¿Quién eres?</h1>
        <p className="mt-2 text-sm text-muted-foreground">Tu progreso en los juegos se guardará en tu perfil.</p>
        <div className="mt-8 grid grid-cols-2 gap-3">
          {(Object.keys(NAMES) as Profile[]).map(p => (
            <button key={p} type="button" onClick={() => { setPicked(p); setError(""); }} aria-pressed={picked === p}
              className={`rounded-2xl border px-4 py-6 font-serif text-xl shadow-sm transition ${picked === p ? "border-primary bg-primary/10" : "border-border bg-card"}`}>{NAMES[p]}</button>
          ))}
        </div>
        {picked && <form className="mt-6 space-y-3" onSubmit={e => { e.preventDefault(); void enter(); }}>
          <label className="block text-sm text-muted-foreground" htmlFor="pin">PIN de 4 números (opcional; la primera vez lo eliges tú)</label>
          <input id="pin" inputMode="numeric" pattern="\d{4}" maxLength={4} value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, ""))}
            className="w-full rounded-xl border border-border bg-card px-4 py-3 text-center text-2xl tracking-[0.5em]" />
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <button type="submit" disabled={busy || (pin.length !== 0 && pin.length !== 4)} className="w-full rounded-xl bg-primary px-4 py-3 font-medium text-primary-foreground disabled:opacity-50">{busy ? "Entrando…" : "Entrar"}</button>
        </form>}
      </div>
    </main>
  );
}
