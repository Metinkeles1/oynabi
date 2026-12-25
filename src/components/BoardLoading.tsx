import { buddies } from "@/lib/buddies";
import { Buddy } from "./Buddy";

/** Oyun dosyaları inerken tahtada zıplayan arkadaşlar. Bekleme yapay olarak uzatılmaz. */
export function LoadingMarbles() {
  return (
    <div className="absolute inset-0 grid place-items-center">
      <div className="text-center">
        <div className="flex justify-center gap-1 pt-6">
          {buddies.slice(0, 3).map((buddy, index) => (
            <span key={buddy.id} className="marble-bounce" style={{ animationDelay: `${index * 140}ms` }}>
              <Buddy buddy={buddy} className="size-16" />
            </span>
          ))}
        </div>
        <p className="mt-2 font-bold">Hemen geliyor!</p>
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
