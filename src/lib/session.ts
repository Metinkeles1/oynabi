import type { DayKey } from "./day.ts";
import type { Stars } from "./stars.ts";

/** summary, "28 hamlede bitirdim" gibi paylaşılacak kısa cümledir. */
export type GameResult = {
  day: DayKey;
  title?: string;
  score: number | string;
  scoreLabel: string;
  summary: string;
  stars: Stars;
  /** Üç yıldız için ne gerektiği; çocuğun okuyacağı kısa cümle. */
  goal: string;
  /** Paylaşım metninin altına eklenen satırlar. */
  details?: string;
  /** Aynı gün yeniden oynanınca küçük olan sonuç kalır; yoksa ilk sonuç geçerlidir. */
  rank?: number;
};

/** Bir günün oynanışı. Sahne ve sayfadaki düğmeler aynı oturumu dinler. */
export abstract class DailySession<Status, Event> {
  readonly day: DayKey;
  abstract status: Status;
  private listeners = new Set<(event: Event) => void>();

  constructor(day: DayKey) {
    this.day = day;
  }

  subscribe = (listener: (event: Event) => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getStatus = () => this.status;

  protected emit(event: Event) {
    this.status = this.computeStatus();
    for (const listener of this.listeners) listener(event);
  }

  protected abstract computeStatus(): Status;
  abstract save(): unknown;
  /** Günün hedefi tamamlandıysa sonuç, yoksa null. */
  abstract result(): GameResult | null;
}
