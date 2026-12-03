export function Day5Cooking() {
  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-amber-300/30 bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950 px-4 py-4 text-white shadow-lg">
        <p className="text-[10px] font-black tracking-[.28em] text-amber-300">L&G · WORLD CHEF</p>
        <h3 className="mt-1 text-xl font-black sm:text-2xl">Cocina Loca Deluxe</h3>
        <p className="mt-1 text-sm text-slate-300">Cinco restaurantes, niveles, monedas y mejoras. ¡Que empiece el servicio!</p>
      </div>

      <div className="overflow-hidden rounded-3xl border border-amber-300/30 bg-slate-950 shadow-2xl">
        <iframe
          title="Cocina Loca Deluxe — juego del día 5"
          src="/cocina-loca-deluxe.html"
          className="block w-full border-0"
          style={{ height: "min(72vh, 560px)" }}
          allow="autoplay"
          loading="eager"
        />
      </div>

      <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-4 text-center sm:flex-row sm:justify-between sm:text-left">
        <p className="text-xs leading-relaxed text-muted-foreground">
          El juego guarda automáticamente tus monedas, restaurantes desbloqueados y niveles en este dispositivo.
        </p>
        <a
          href="/cocina-loca-deluxe.html"
          target="_blank"
          rel="noreferrer"
          className="shrink-0 rounded-full bg-amber-400 px-4 py-2 text-xs font-black text-slate-950 shadow transition hover:brightness-105 active:scale-95"
        >
          Abrir a pantalla completa ↗
        </a>
      </div>
    </section>
  );
}
