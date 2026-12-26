/** Hepsi anonim veya telif süresi dolmuş ezgilerdir. "C4/2", iki birim süren do sesidir. */
export type Song = {
  id: string;
  name: string;
  by: string;
  /** Başlangıç hızı: saniyede kaç birim */
  speed: number;
  /** 1 kolay, 3 zor */
  level: 1 | 2 | 3;
  colors: [string, string];
  notes: string;
};

const twinkleA = "C4 C4 G4 G4 A4 A4 G4/2 F4 F4 E4 E4 D4 D4 C4/2";
const twinkleB = "G4 G4 F4 F4 E4 E4 D4/2";
const odeA = "E4/2 E4/2 F4/2 G4/2 G4/2 F4/2 E4/2 D4/2 C4/2 C4/2 D4/2 E4/2";
const bells = "E4/2 E4/2 E4/4 E4/2 E4/2 E4/4 E4/2 G4/2 C4/3 D4 E4/8 F4/2 F4/2 F4/3 F4 F4/2 E4/2 E4/2 E4 E4";
const eliseA = "E5 D#5 E5 D#5 E5 B4 D5 C5 A4/3 C4 E4 A4 B4/3 E4 G#4 B4 C5/3 E4";
const eliseEnd = "E5 D#5 E5 D#5 E5 B4 D5 C5 A4/3 C4 E4 A4 B4/3 E4 C5 B4";
const cancan = "D4 F4 E4 D4 G4/2 G4/2 G4 A4 E4 F4 D4/2 D4/2 D4 F4 E4 D4";

export const songs: Song[] = [
  { id: "yildiz", name: "Küçük Yıldız", by: "Halk ezgisi", speed: 2.3, level: 1, colors: ["#5b6bff", "#b06be8"], notes: `${twinkleA} ${twinkleB} ${twinkleB} ${twinkleA}` },
  { id: "nese", name: "Neşeye Övgü", by: "Beethoven", speed: 3.7, level: 1, colors: ["#ff8a3d", "#ff4d8d"], notes: `${odeA} E4/3 D4 D4/4 ${odeA} D4/3 C4 C4/4 D4/2 D4/2 E4/2 C4/2 D4/2 E4 F4 E4/2 C4/2 D4/2 E4 F4 E4/2 D4/2 C4/2 D4/2 G3/4 ${odeA} D4/3 C4 C4/4` },
  { id: "yakup", name: "Uykucu Yakup", by: "Halk ezgisi", speed: 3.6, level: 1, colors: ["#1fb58f", "#2f7de1"], notes: "C4/2 D4/2 E4/2 C4/2 C4/2 D4/2 E4/2 C4/2 E4/2 F4/2 G4/4 E4/2 F4/2 G4/4 G4 A4 G4 F4 E4/2 C4/2 G4 A4 G4 F4 E4/2 C4/2 C4/2 G3/2 C4/4 C4/2 G3/2 C4/4" },
  { id: "cingirak", name: "Çıngıraklar", by: "J. Pierpont", speed: 4.4, level: 2, colors: ["#d8322c", "#177d36"], notes: `${bells} E4/2 D4/2 D4/2 E4/2 D4/4 G4/4 ${bells} G4/2 G4/2 F4/2 D4/2 C4/8` },
  { id: "elise", name: "Elise İçin", by: "Beethoven", speed: 4.2, level: 2, colors: ["#8a55d7", "#e0559a"], notes: `${eliseA} ${eliseEnd} A4/3 B4 C5 D5 E5/3 G4 F5 E5 D5/3 F4 E5 D5 C5/3 E4 D5 C5 B4/3 E4 E5/2 ${eliseA} ${eliseEnd} A4/6` },
  { id: "kankan", name: "Kankan", by: "Offenbach", speed: 4.9, level: 3, colors: ["#ff4d8d", "#ffb52e"], notes: `C4/4 ${cancan} C4 C5 B4 A4 G4 F4 E4 D4 C4/4 ${cancan} C4 G4 D4 E4 C4/2 C4/2` },
  { id: "turk", name: "Türk Marşı", by: "Mozart", speed: 5.2, level: 3, colors: ["#cf2b33", "#ff9440"], notes: "B4 A4 G#4 A4 C5/4 D5 C5 B4 C5 E5/4 F5 E5 D#5 E5 B5 A5 G#5 A5 B5 A5 G#5 A5 C6/4 A5/2 C6/2 B5/2 A5/2 G5/2 A5/2 B5/2 A5/2 G5/2 A5/2 B5/2 A5/2 G5/2 F#5/2 E5/4" },
];

const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function parseNotes(notes: string): { midi: number; length: number }[] {
  return notes.split(" ").map((token) => {
    const match = /^([A-G])(#?)(\d)(?:\/(\d+))?$/.exec(token);
    if (!match) throw new Error(`Okunamayan nota: ${token}`);
    const [, name, sharp, octave, length] = match;
    return { midi: 12 * (Number(octave) + 1) + STEPS[name] + (sharp ? 1 : 0), length: Number(length ?? 1) };
  });
}
