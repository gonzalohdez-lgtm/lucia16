import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { days, dayIcons } from "@/lib/days";
import { DayContent } from "@/components/DayContent";
import { RiverScene } from "@/components/RiverScene";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { ProfileGate } from "@/components/ProfileGate";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Calendario de adviento para Lucía 🩵" },
      { name: "description", content: "Una casilla cada día hasta el 21 de diciembre, el cumpleaños de Lucía." },
      { property: "og:title", content: "Calendario de adviento para Lucía 🩵" },
      { property: "og:description", content: "Una casilla cada día hasta el 21 de diciembre." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ProfileGate>{profile => <Advent profile={profile} />}</ProfileGate>,
});

function Advent({ profile }: { profile: "lucia" | "gonzalo" }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [santaLuciaOpen, setSantaLuciaOpen] = useState(() => {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Madrid",
      year: "numeric", month: "numeric", day: "numeric",
    }).formatToParts(new Date());
    const date = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return Number(date.year) === 2026 && Number(date.month) === 12 && Number(date.day) === 13;
  });
  const [, setClock] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const [river, setRiver] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const closeRiver = useCallback(() => setRiver(false), []);
  const isAvailable = (i: number) => {
    // El perfil de Gonzalo tiene todos los días abiertos.
    if (profile === "gonzalo") return true;

    // Aperturas manuales para ambos perfiles.
    if (i === 14) return true; // Día 15
    if (i === 16) return true; // Día 17
    if (i === 11) return true; // Día 12 abierto solo para Lucía
    if (i === 12) return true; // Día 13 abierto solo para Lucía

    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Madrid",
      year: "numeric", month: "numeric", day: "numeric",
      hour: "numeric", minute: "numeric", hourCycle: "h23",
    }).formatToParts(new Date());
    const date = Object.fromEntries(parts.map(part => [part.type, part.value]));
    const year = Number(date["year"]), month = Number(date["month"]), day = Number(date["day"]);
    const hour = Number(date["hour"]), minute = Number(date["minute"]);

    // El 9.2 permanece cerrado hasta el 11 de diciembre de 2026 a las 06:30 (hora peninsular).
    if (i === 23) {
      return year > 2026 || (year === 2026 && (
        month > 12 || (month === 12 && (
          day > 11 || (day === 11 && (hour > 6 || (hour === 6 && minute >= 30)))
        ))
      ));
    }

    // El día añadido 18.1 sigue la disponibilidad del día 18.\n    if (i === 24) i = 17;\n\n    // Los días añadidos 7.1 y 9.1 siguen la disponibilidad de sus días principales.
    if (i === 21) i = 6;
    if (i === 22) i = 8;

    // Apertura manual: los días 1-7 y el 9 quedan disponibles aunque aún no haya llegado su fecha.
    if (i <= 6 || i === 8) return true;
    return year > 2026 || (year === 2026 && month === 12 && day >= i + 1);
  };
  const open = (i: number) => setSelected(i);
  const extra: Record<number, { label: string; after: number }> = {
    21: { label: "7.1", after: 6 },
    22: { label: "9.1", after: 8 },
    23: { label: "9.2", after: 8 },\n    24: { label: "18.1", after: 17 },
  };
  const calendarItems = days.map((day, index) => ({ day, index, label: String(index + 1) }))
    .filter(item => !extra[item.index])
    .flatMap(item => [item, ...Object.entries(extra)
      .filter(([, value]) => value.after === item.index)
      .map(([key, value]) => ({ day: days[Number(key)]!, index: Number(key), label: value.label }))]);
  const selectedLabel = selected !== null && extra[selected] ? extra[selected]!.label : String((selected ?? 0) + 1);

  return (
    <main className="relative min-h-screen bg-background px-5 py-14 text-foreground">
      {santaLuciaOpen && (
        <div role="dialog" aria-modal="true" aria-label="Feliz Santa Lucía" className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/60 p-5 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-3xl border border-sky-200 bg-white px-7 py-10 text-center shadow-2xl">
            <div className="mb-4 text-5xl" aria-hidden="true">🩵</div>
            <h2 className="font-serif text-3xl font-semibold tracking-wide text-sky-700 sm:text-4xl">FELIZ SANTA LUCIA AMORRR 🩵</h2>
            <button type="button" onClick={() => setSantaLuciaOpen(false)} className="mt-8 rounded-full bg-sky-600 px-7 py-3 font-medium text-white shadow-md transition hover:bg-sky-700">Continuar</button>
          </div>
        </div>
      )}
      <button type="button" onClick={() => setNoteOpen(v => !v)} aria-expanded={noteOpen} className="fixed right-4 top-4 z-40 rounded-bl-2xl rounded-br-2xl rounded-tl-2xl border border-pink-200 bg-pink-100 px-4 py-3 text-sm font-medium text-rose-700 shadow-md transition hover:-translate-y-0.5 hover:bg-pink-200 sm:right-6 sm:top-6">💌 Nota secreta</button>
      {noteOpen && <div role="status" className="fixed right-4 top-16 z-40 w-[min(300px,calc(100vw-2rem))] rounded-2xl border border-pink-200 bg-white p-5 text-center text-rose-700 shadow-xl sm:right-6 sm:top-20"><button type="button" aria-label="Cerrar nota" onClick={() => setNoteOpen(false)} className="absolute right-3 top-2 text-lg text-rose-400 hover:text-rose-700">×</button><p className="pt-2 font-serif text-xl">pd: te quiero muchisimo 🩵</p></div>}
      <div className="mx-auto max-w-4xl">
        <p className="eyebrow text-muted-foreground">21 · 12 · 2026</p>
        <h1 className="mt-3 font-serif text-4xl md:text-6xl">Tienes que entrar aquí 1 vez al día hasta el día 21 de diciembre</h1>
        <p className="mt-4 text-muted-foreground">Para Lucía. Cada día se abre una casilla nueva 🩵</p>

        <div className="mt-10 grid grid-cols-3 gap-3 sm:grid-cols-5 md:grid-cols-7">
          {calendarItems.map(({ day: d, index: i, label }) => {
            const available = isAvailable(i);
            return (
              <button key={label} onClick={() => { if (available) open(i); }} aria-disabled={!available}
                className={`flex aspect-square flex-col items-center justify-center gap-1 rounded-2xl border border-border font-serif text-3xl shadow-sm transition ${i === 20 ? "bg-accent" : "bg-card"} ${available ? "cursor-pointer hover:-translate-y-1 hover:bg-secondary" : "cursor-not-allowed opacity-45"}`}>
                {label}
                <span className="text-base">{available ? dayIcons[d.type] : "🔒"}</span>
              </button>
            );
          })}
        </div>
      </div>

      {selected !== null && days[selected]?.type === "pou" && (
        <section role="dialog" aria-modal="true" aria-label="Día 3: Pou Romántico" className="fixed inset-0 z-50 flex flex-col bg-background">
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4 py-2">
            <p className="text-sm font-medium">Día 3 · 🤎 Pou Romántico</p>
            <Button variant="outline" size="icon" aria-label="Cerrar juego" title="Cerrar juego" onClick={() => setSelected(null)}><X /></Button>
          </header>
          <iframe src={`/pou.html?profile=${profile}`} title="Pou Romántico" className="min-h-0 w-full flex-1 border-0" />
        </section>
      )}

      {selected !== null && days[selected]?.type === "racing" && (
        <section role="dialog" aria-modal="true" aria-label="Día 4: Lucía ♥ Gonzalo Racing" className="fixed inset-0 z-50 flex flex-col bg-background">
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4 py-2">
            <p className="text-sm font-medium">Día 4 · 🏎️ Lucía ♥ Gonzalo</p>
            <Button variant="outline" size="icon" aria-label="Cerrar juego" title="Cerrar juego" onClick={() => setSelected(null)}><X /></Button>
          </header>
          <iframe src={days[selected].type === "racing" ? days[selected].url : undefined} title="Lucía ♥ Gonzalo Racing" allow="autoplay; fullscreen; gamepad" allowFullScreen className="min-h-0 w-full flex-1 border-0" />
        </section>
      )}

      {selected !== null && days[selected]?.type === "cooking" && (
        <section role="dialog" aria-modal="true" aria-label={`Día ${selectedLabel}: L&G Cooking Tour`} className="fixed inset-0 z-50 flex flex-col bg-background">
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4 py-2">
            <p className="text-sm font-medium">Día {selectedLabel} · 👨‍🍳 L&G Cooking Tour</p>
            <Button variant="outline" size="icon" aria-label="Cerrar juego" title="Cerrar juego" onClick={() => setSelected(null)}><X /></Button>
          </header>
          <div className="flex flex-1 flex-col items-center justify-center gap-5 overflow-y-auto p-6 text-center">
            <div className="text-7xl" aria-hidden="true">👩‍🍳</div>
            <h2 className="font-serif text-3xl">Cooking Luci 🍳</h2>
            <p className="max-w-sm text-muted-foreground">Hoy la chef eres tú, mi amor. Tu propio restaurante en 3D te espera: cocina, sirve a los clientes y demuestra quién manda en la cocina 🩵</p>
            <a href="https://www.playdrop.ai/@amber-tiger-1120/chef-ciudad-3d?from=5HiKhFJhNsAH" target="_blank" rel="noopener noreferrer" className="pill-button bg-primary px-6 py-3 text-lg text-primary-foreground">¡Jugar a Cooking Luci! 🍽️</a>
            <p className="text-xs text-muted-foreground">Se abre en una pestaña nueva. Cuando termines, vuelve aquí.</p>
          </div>
        </section>
      )}

      {selected !== null && days[selected]?.type !== "racing" && days[selected]?.type !== "pou" && days[selected]?.type !== "cooking" && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-foreground/40 p-4" onClick={() => setSelected(null)}>
          <div className={`my-6 w-full ${(selected === 2 || selected === 16) ? "max-w-6xl p-2 sm:p-5" : "max-w-md p-6 md:p-8"} rounded-3xl bg-card shadow-xl`} onClick={(e) => e.stopPropagation()}>
            <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Día {selectedLabel}</p>
            <div className="mt-3">
              {days[selected] && <DayContent key={selected} day={days[selected]} profile={profile} onLastSurprise={() => { setSelected(null); setRiver(true); }} />}
            </div>
            <button onClick={() => setSelected(null)} className="pill-button mt-6 border border-border">Cerrar</button>
          </div>
        </div>
      )}

      <RiverScene open={river} onClose={closeRiver} />
    </main>
  );
}
