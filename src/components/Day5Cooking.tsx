import { useRef } from "react";

export function Day5Cooking() {
  const gameFrame = useRef<HTMLDivElement>(null);

  const openFullscreen = async () => {
    const frame = gameFrame.current;
    if (frame?.requestFullscreen) {
      try {
        await frame.requestFullscreen();
        return;
      } catch {
        // Si el navegador bloquea el modo inmersivo, abrimos el juego directamente.
      }
    }
    window.open("/cocina-loca-deluxe.html", "_blank", "noopener,noreferrer");
  };

  return (
    <section className="space-y-3">
      <div className="rounded-2xl border border-amber-300/30 bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950 px-4 py-3 text-white shadow-lg">
        <p className="text-[10px] font-black tracking-[.28em] text-amber-300">L&G · WORLD CHEF</p>
        <h3 className="mt-1 text-xl font-black sm:text-2xl">Cocina Loca Deluxe</h3>
        <p className="mt-1 text-sm text-slate-300">Cinco restaurantes, niveles, monedas y mejoras. ¡Que empiece el servicio!</p>
      </div>

      <style>{`
        .day5-game-frame:fullscreen {
          width: 100vw;
          height: 100dvh;
          max-width: none;
          aspect-ratio: auto;
          border-radius: 0;
          background: #120703;
        }
        .day5-game-frame:fullscreen iframe {
          width: 100%;
          height: 100%;
        }
      `}</style>

      <div
        ref={gameFrame}
        className="day5-game-frame relative aspect-video w-full overflow-hidden rounded-2xl border border-amber-300/40 bg-slate-950 shadow-2xl"
      >
        <iframe
          title="Cocina Loca Deluxe — juego del día 5"
          src="/cocina-loca-deluxe.html"
          className="absolute inset-0 block h-full w-full border-0"
          allow="autoplay; fullscreen"
          allowFullScreen
          loading="eager"
        />
      </div>

      <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
        <p className="text-xs text-muted-foreground">
          Partida, monedas, clientes y niveles guardados automáticamente en este dispositivo.
        </p>
        <button
          type="button"
          onClick={openFullscreen}
          className="shrink-0 rounded-full bg-amber-400 px-5 py-2.5 text-xs font-black text-slate-950 shadow transition hover:brightness-105 active:scale-95"
        >
          ⛶ JUGAR A PANTALLA COMPLETA
        </button>
      </div>
    </section>
  );
}
