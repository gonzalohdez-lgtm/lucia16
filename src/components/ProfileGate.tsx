import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { loginGameProfile, loadGameProgress, saveGameProgress, logoutGameProfile } from "@/lib/progress.functions";
import { Button } from "@/components/ui/button";
import { listControlRequests } from "@/lib/progress.functions";
import { RelationshipControlPanel } from "@/components/RelationshipControlPanel";
import { PROFILE_KEY, clearProgress, snapshotProgress, progressChanges, mergeProgress } from "@/lib/progress-keys";
type Profile = "lucia" | "gonzalo";
type Session = { profile: Profile; token: string; baseline: Record<string, string> };
const NAMES: Record<Profile, string> = { lucia: "Lucía 🩵", gonzalo: "Gonzalo 🤍" };
function restore(progress: Record<string, string>) {
  clearProgress(localStorage);
  Object.entries(mergeProgress({}, progress)).forEach(([k,v]) => localStorage.setItem(k,v));
}
export function ProfileGate({ children }: { children: (profile: Profile) => ReactNode }) {
  const login = useServerFn(loginGameProfile), load = useServerFn(loadGameProgress), save = useServerFn(saveGameProgress), logout = useServerFn(logoutGameProfile);\n  const loadControlRequests = useServerFn(listControlRequests);
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [picked, setPicked] = useState<Profile | null>(null);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Guardado en la nube");
  const [controlUnread, setControlUnread] = useState(0);
  const [controlInboxOpen, setControlInboxOpen] = useState(false);
  const baseline = useRef<Record<string, string>>({});
  const saving = useRef(false);
  const saveLocalSession = (s: Session, data: Record<string,string>) => localStorage.setItem(PROFILE_KEY, JSON.stringify({ ...s, baseline: data }));
  useEffect(() => {
    let active = true;
    async function resume() {
      try {
        const s = JSON.parse(localStorage.getItem(PROFILE_KEY) ?? "null") as Session | null;
        if (s && (s.profile === "lucia" || s.profile === "gonzalo") && typeof s.token === "string") {
          const local = snapshotProgress(localStorage);
          const pending = progressChanges(s.baseline ?? local, local);
          const cloud = await load({ data: { profile: s.profile, token: s.token } });
          if (Object.keys(pending).length) await save({ data: { profile: s.profile, token: s.token, patch: pending } });
          const merged = mergeProgress(cloud.progress, pending);
          restore(merged); baseline.current = merged; saveLocalSession(s, merged);
          if (active) setSession(s);
        }
      } catch { if (active) setError("No se pudo recuperar la sesión. Vuelve a entrar; tus avances siguen en este dispositivo."); }
      if (active) setReady(true);
    }
    void resume();
    return () => { active = false; };
  }, [load, save]);
  const push = useCallback(async (s: Session) => {
    if (saving.current) return false;
    const snap = snapshotProgress(localStorage);
    const patch = progressChanges(baseline.current, snap);
    if (!Object.keys(patch).length) return true;
    saving.current = true; setStatus("Guardando…");
    try {
      await save({ data: { profile: s.profile, token: s.token, patch } });
      baseline.current = snap; saveLocalSession(s, snap); setStatus("Guardado en la nube");
      return true;
    } catch { setStatus("Sin sincronizar · Reintentar"); return false; }
    finally { saving.current = false; }
  }, [save]);
  useEffect(() => {
    if (!session || session.profile !== "gonzalo") { setControlUnread(0); return; }
    let active = true;
    const refreshInbox = async () => {
      try {
        const result = await loadControlRequests({ data: { profile: "gonzalo", token: session.token } });
        if (active) setControlUnread(result.requests.filter(item => !item.readAt && !item.attendedAt).length);
      } catch { /* The inbox can be refreshed manually from day 18.1. */ }
    };
    void refreshInbox();
    const timer = window.setInterval(() => void refreshInbox(), 15000);
    return () => { active = false; window.clearInterval(timer); };
  }, [session, loadControlRequests]);
  useEffect(() => {
    if (!session) return;
    const timer = window.setInterval(() => void push(session), 2000);
    const onHide = () => { if (document.visibilityState === "hidden") void push(session); };
    const onOnline = () => void push(session);
    document.addEventListener("visibilitychange", onHide); window.addEventListener("online", onOnline);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", onHide); window.removeEventListener("online", onOnline); };
  }, [session, push]);
  const enter = async () => {
    if (!picked) return;
    setBusy(true); setError("");
    try {
      const result = await login({ data: { profile: picked, pin } });
      // Import existing browser progress only into a new/empty profile.
      const pendingSession = localStorage.getItem(PROFILE_KEY);
      const local = snapshotProgress(localStorage);
      let progress = Object.keys(result.progress).length ? result.progress : !pendingSession ? local : {};
      if (pendingSession) {
        const cached = JSON.parse(pendingSession) as Session;
        if (cached.profile === picked) {
          const pending = progressChanges(cached.baseline ?? local, local);
          if (Object.keys(pending).length) {
            await save({ data: { profile: picked, token: result.token, patch: pending } });
            progress = mergeProgress(result.progress, pending);
          }
        }
      }
      if (!Object.keys(result.progress).length && Object.keys(progress).length) await save({ data: { profile: picked, token: result.token, patch: progress } });
      restore(progress); baseline.current = progress;
      const s: Session = { profile: picked, token: result.token, baseline: progress };
      saveLocalSession(s, progress); setSession(s); setPin(""); setStatus("Guardado en la nube");
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo entrar."); }
    finally { setBusy(false); }
  };
  const change = async () => {
    if (!session) return;
    setBusy(true);
    try {
      if (!await push(session)) { setError("Espera a que se guarde el progreso antes de cambiar."); return; }
      await logout({ data: { profile: session.profile, token: session.token } });
      clearProgress(localStorage); localStorage.removeItem(PROFILE_KEY);
      setSession(null); setPicked(null); setError("");
    } catch { setError("No se pudo cerrar la sesión. Inténtalo de nuevo."); }
    finally { setBusy(false); }
  };
  if (!ready) return <main className="grid min-h-screen place-items-center bg-background text-muted-foreground"><p role="status">Recuperando tu progreso…</p></main>;
  if (session) return <>
    <div className="flex flex-wrap items-center justify-center gap-2 border-b border-border bg-card px-3 py-2 text-xs text-muted-foreground">
      <span>Jugando como {NAMES[session.profile]}</span>
      {session.profile === "gonzalo" && <Button variant="outline" size="sm" onClick={() => setControlInboxOpen(true)} aria-label="Abrir buzón de Lucía">🔔 {controlUnread > 0 ? controlUnread : ""}</Button>}
      <Button variant="ghost" size="sm" onClick={() => void push(session)} aria-label="Guardar progreso">{status}</Button>
      <Button variant="outline" size="sm" disabled={busy} onClick={() => void change()}>Cambiar perfil</Button>
      {error && <p role="alert" className="w-full text-center text-destructive">{error}</p>}
    </div>
    {children(session.profile)}
    {controlInboxOpen && session.profile === "gonzalo" && <div role="dialog" aria-modal="true" aria-label="Buzón privado de Lucía" className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-slate-950/75 p-3 pt-16 backdrop-blur-sm sm:p-6 sm:pt-20">
      <div className="relative my-auto w-full max-w-2xl">
        <Button variant="outline" size="sm" onClick={() => setControlInboxOpen(false)} className="mb-3 ml-auto flex">Cerrar buzón ✕</Button>
        <RelationshipControlPanel profile="gonzalo" />
      </div>
    </div>}
  </>;
  return <main className="flex min-h-screen items-center justify-center bg-background px-5 text-foreground">
    <div className="w-full max-w-sm text-center">
      <p className="eyebrow text-muted-foreground">21 · 12 · 2026</p>
      <h1 className="mt-3 font-serif text-4xl">¿Quién eres?</h1>
      <div className="mt-8 grid grid-cols-2 gap-3">
        {(["lucia", "gonzalo"] as const).map(p => <Button key={p} variant={picked === p ? "secondary" : "outline"} onClick={() => { setPicked(p); setError(""); }} aria-pressed={picked === p} className="h-24 whitespace-normal font-serif text-xl">{NAMES[p]}</Button>)}
      </div>
      {picked && <form className="mt-6 space-y-3" onSubmit={e => { e.preventDefault(); void enter(); }}>
        <label className="block text-sm text-muted-foreground" htmlFor="pin">PIN opcional · 4 números</label>
        <input id="pin" type="password" autoComplete="off" inputMode="numeric" pattern="\d{4}" maxLength={4} value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, ""))} className="w-full rounded-md border border-border bg-card px-4 py-3 text-center text-2xl" />
        <p className="text-xs text-muted-foreground">La primera vez eliges el PIN. Sin PIN, cualquiera puede entrar en ese perfil.</p>
        <Button type="submit" disabled={busy || (pin.length !== 0 && pin.length !== 4)} className="w-full">{busy ? "Entrando…" : "Entrar"}</Button>
      </form>}
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    </div>
  </main>;
}
