import { MarbleIcon } from "./MarbleIcon";

/** Oyun dosyaları inerken tahtada zıplayan bilyeler. Bekleme yapay olarak uzatılmaz. */
export function LoadingMarbles() {
  return (
    <div className="absolute inset-0 grid place-items-center">
      <div className="text-center">
        <div className="flex justify-center gap-2 pt-6">
          {[0, 1, 2, 3, 4].map((index) => (
            <span key={index} className="marble-bounce" style={{ animationDelay: `${index * 90}ms` }}>
              <MarbleIcon index={index} className="size-9" />
            </span>
          ))}
        </div>
        <p className="mt-3 text-ink-soft">Bugünün bölümü hazırlanıyor</p>
      </div>
    </div>
  );
}

export function BoardLoading() {
  return (
    <>
      <div className="game-board">
        <LoadingMarbles />
      </div>
      <div className="mt-3 min-h-12" />
    </>
  );
}
