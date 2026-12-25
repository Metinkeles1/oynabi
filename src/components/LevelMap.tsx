import { openLevels } from "@/lib/stars";
import { StarRow } from "./Stars";

type Props = { levels: number[]; count: number; current: number | null; next?: number | null; onPick: (level: number) => void };

/** Bölüm seçme ekranı: yıldızlar, sıradaki ve kilitli bölümler. */
export function LevelMap({ levels, count, current, next, onPick }: Props) {
  const open = openLevels(levels, count);
  return (
    <section aria-label="Bölümler" className="level-map">
      <ol className="grid grid-cols-5 gap-2 sm:grid-cols-6 lg:grid-cols-10">
        {Array.from({ length: count }, (_, i) => i + 1).map((level) => {
          const stars = levels[level - 1] ?? 0;
          const locked = level > open;
          return (
            <li key={level}>
              <button
                type="button"
                className="level"
                data-done={stars > 0 || undefined}
                data-next={level === next || undefined}
                aria-current={level === current ? "step" : undefined}
                aria-label={locked ? `Bölüm ${level}, kilitli` : `Bölüm ${level}, ${stars} yıldız`}
                disabled={locked}
                onClick={() => onPick(level)}
              >
                {locked ? (
                  <svg viewBox="0 0 24 24" className="size-6" fill="currentColor" aria-hidden="true">
                    <path d="M7 10V8a5 5 0 0 1 10 0v2h1a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zm2.4 0h5.2V8a2.6 2.6 0 0 0-5.2 0z" />
                  </svg>
                ) : (
                  <>
                    <span className="font-display text-2xl leading-none">{level}</span>
                    <StarRow stars={stars} className="size-3" />
                  </>
                )}
              </button>
            </li>
          );
        })}
      </ol>
      {open < count && <p className="mt-2 text-center">Sıradaki bölümü bitir, yenisi açılsın!</p>}
    </section>
  );
}
