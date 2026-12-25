import type { DayKey } from "../../lib/day.ts";
import { DailySession, type GameResult } from "../../lib/session.ts";
import { starsFor, type Goals } from "../../lib/stars.ts";
import { ALPHABET, LENGTH, TRIES, evaluate, wordFor } from "./rules.ts";

export type SessionEvent = { type: "typed" | "guess" | "incomplete" };
export type SessionStatus = { typed: string; guessCount: number; won: boolean; lost: boolean };

const isWord = (text: unknown): text is string =>
  typeof text === "string" && text.length === LENGTH && [...text].every((letter) => ALPHABET.includes(letter));

export class Session extends DailySession<SessionStatus, SessionEvent> {
  readonly answer: string;
  readonly guesses: string[] = [];
  status: SessionStatus;
  private typed = "";

  constructor(day: DayKey, saved: unknown = null) {
    super(day);
    this.answer = wordFor(day);
    const old = (saved ?? {}) as { day?: DayKey; guesses?: unknown[] };
    if (old.day === day && Array.isArray(old.guesses)) {
      this.guesses.push(...old.guesses.filter(isWord).slice(0, TRIES));
    }
    this.status = this.computeStatus();
  }

  type(letter: string) {
    if (this.isOver() || this.typed.length === LENGTH || !ALPHABET.includes(letter)) return;
    this.typed += letter;
    this.emit({ type: "typed" });
  }

  erase() {
    if (this.typed === "") return;
    this.typed = this.typed.slice(0, -1);
    this.emit({ type: "typed" });
  }

  submit() {
    if (this.isOver()) return;
    if (this.typed.length < LENGTH) return this.emit({ type: "incomplete" });
    this.guesses.push(this.typed);
    this.typed = "";
    this.emit({ type: "guess" });
  }

  save() {
    return { day: this.day, guesses: this.guesses };
  }

  get goals(): Goals {
    return { three: 4, two: 5, text: (limit) => `En çok ${limit} tahmin` };
  }

  result(): GameResult | null {
    if (!this.isWon()) return null;
    const count = this.guesses.length;
    const squares = { correct: "🟩", present: "🟨", absent: "⬜" };
    return {
      day: this.day,
      title: this.answer,
      score: `${count}/${TRIES}`,
      scoreLabel: "Tahmin",
      summary: `kelimeyi ${count}. tahminde buldum`,
      stars: starsFor(count, this.goals),
      details: this.guesses
        .map((guess) => evaluate(guess, this.answer).map((mark) => squares[mark]).join(""))
        .join("\n"),
    };
  }

  private isWon() {
    return this.guesses.at(-1) === this.answer;
  }

  private isOver() {
    return this.isWon() || this.guesses.length === TRIES;
  }

  protected computeStatus(): SessionStatus {
    const won = this.isWon();
    return { typed: this.typed, guessCount: this.guesses.length, won, lost: !won && this.guesses.length === TRIES };
  }
}
