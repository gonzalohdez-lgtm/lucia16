import { useMemo, useState } from "react";
import { z } from "zod";
import { useSavedGame } from "@/lib/game-storage";
const puzzleSchema = z.object({ order: z.array(z.number().int().min(0).max(24)).length(25).refine(a => new Set(a).size === 25), moves: z.number().int().min(0) });

const COLS = 5;
const ROWS = 5;
const N = COLS * ROWS;

function shuffled(): number[] {
  const a = Array.from({ length: N }, (_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  // Evita que salga ya resuelto
  if (a.every((v, i) => v === i)) [a[0], a[1]] = [a[1]!, a[0]!];
  return a;
}

export function JigsawPuzzle({ image, reward }: { image: string; reward: string }) {
  const [saved, setSaved] = useSavedGame("lg-game-jigsaw", puzzleSchema, () => ({ order: shuffled(), moves: 0 }));
  const { order, moves } = saved;
  const [picked, setPicked] = useState<number | null>(null);

  const solved = useMemo(() => order.every((v, i) => v === i), [order]);

  const tap = (slot: number) => {
    if (solved) return;
    if (picked === null) { setPicked(slot); return; }
    if (picked === slot) { setPicked(null); return; }
    setSaved((o) => {
      const n = [...o.order];
      [n[picked], n[slot]] = [n[slot]!, n[picked]!];
      return { order: n, moves: o.moves + 1 };
    });
    setPicked(null);
  };

  return (
    <div>
      {solved ? (
        <div className="animate-in fade-in zoom-in duration-700">
          <img
            src={image}
            alt="La foto completa"
            className="w-full rounded-2xl border border-border object-cover shadow-lg"
          />
          <p className="mt-4 rounded-2xl bg-secondary p-4 text-center text-lg">{reward}</p>
          <p className="mt-3 text-sm text-muted-foreground">
            Lo has resuelto en {moves} {moves === 1 ? "movimiento" : "movimientos"}.
          </p>
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Toca dos piezas para intercambiarlas y reconstruir la foto.
          </p>
          <div
            className="mt-3 grid gap-1 rounded-2xl border border-border bg-secondary p-1"
            style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}
          >
            {order.map((piece, slot) => {
              const col = piece % COLS;
              const row = Math.floor(piece / COLS);
              return (
                <button
                  key={slot}
                  onClick={() => tap(slot)}
                  aria-label={`Pieza ${slot + 1}`}
                  className={`aspect-square rounded-md transition ${picked === slot ? "ring-2 ring-ring ring-offset-2 ring-offset-card scale-95" : piece === slot ? "ring-[3px] ring-inset ring-[oklch(0.72_0.19_145)]" : ""} active:scale-95`}
                  style={{
                    backgroundImage: `url(${image})`,
                    backgroundSize: `${COLS * 100}% ${ROWS * 100}%`,
                    backgroundPosition: `${(col / (COLS - 1)) * 100}% ${(row / (ROWS - 1)) * 100}%`,
                  }}
                />
              );
            })}
          </div>
          <p className="mt-3 text-sm text-muted-foreground">Movimientos: {moves}</p>
        </>
      )}
    </div>
  );
}
