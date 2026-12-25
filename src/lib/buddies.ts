/** Yıldızlarla açılan bilye arkadaşlar. Çizim yalnızca yollardan oluşur; sayfa ve oyun sahnesi aynısını kullanır. */
export type Mood = "happy" | "wow" | "sad" | "sleep";
export type Shape = { d: string; fill?: string; stroke?: string; width?: number; opacity?: number };
export type Buddy = { id: string; name: string; stars: number; color: string; extra: (Shape | "face")[]; behind?: Shape[] };

const oval = (x: number, y: number, rx: number, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
const star = (x: number, y: number, r: number) =>
  `M${Array.from({ length: 10 }, (_, i) => {
    const [size, angle] = [i % 2 === 0 ? r : r * 0.45, (i * Math.PI) / 5 - Math.PI / 2];
    return `${(x + Math.cos(angle) * size).toFixed(3)} ${(y + Math.sin(angle) * size).toFixed(3)}`;
  }).join("L")}Z`;

const DARK = "#2a1a3e";
const petals = Array.from({ length: 6 }, (_, i) => oval(0.62 + Math.cos((i * Math.PI) / 3) * 0.2, -0.92 + Math.sin((i * Math.PI) / 3) * 0.2, 0.14)).join("");

export const buddies: Buddy[] = [
  { id: "pitir", name: "Pıtır", stars: 0, color: "#e8433c", extra: ["face"] },
  { id: "boncuk", name: "Boncuk", stars: 3, color: "#2f7de1", extra: ["face", { d: "M-.1 -1.02C-.55 -1.45 -.75 -1.05 -.6 -.82Q-.35 -.78 -.1 -1.02ZM.1 -1.02C.55 -1.45 .75 -1.05 .6 -.82Q.35 -.78 .1 -1.02Z", fill: "#ff8fc2" }, { d: oval(0, -1.02, 0.16), fill: "#e0559a" }] },
  { id: "limon", name: "Limon", stars: 8, color: "#ffc928", extra: ["face", { d: "M0 -.95Q-.05 -1.3 .1 -1.5", stroke: "#5b7d2a", width: 0.12 }, { d: "M.08 -1.3Q.5 -1.7 .8 -1.3Q.45 -1.05 .08 -1.3Z", fill: "#4db05a" }] },
  { id: "mirnav", name: "Mırnav", stars: 15, color: "#ff9440", behind: [{ d: "M-.92 -.45L-.85 -1.4L-.2 -.95ZM.92 -.45L.85 -1.4L.2 -.95Z", fill: "#f07a1e" }, { d: "M-.78 -.7L-.75 -1.15L-.42 -.92ZM.78 -.7L.75 -1.15L.42 -.92Z", fill: "#ffc7dc" }], extra: ["face", { d: "M-.6 .3L-1.1 .2M-.6 .42L-1.08 .5M.6 .3L1.1 .2M.6 .42L1.08 .5", stroke: DARK, width: 0.05 }] },
  { id: "fistik", name: "Fıstık", stars: 24, color: "#3fae5a", extra: ["face", { d: "M-.85 -.5Q-.8 -1.25 0 -1.25Q.8 -1.25 .85 -.5Z", fill: "#e8433c" }, { d: "M.3 -.62Q.9 -.72 1.35 -.42Q.95 -.38 .6 -.46Z", fill: "#b92a24" }, { d: oval(0, -1.25, 0.11), fill: "#ffffff" }] },
  { id: "pofuduk", name: "Pofuduk", stars: 36, color: "#f7f3ff", behind: [{ d: "M-.55 -.7C-1 -1.9 -.35 -2.05 -.1 -.85ZM.55 -.7C1 -1.9 .35 -2.05 .1 -.85Z", fill: "#e4daf7" }, { d: "M-.48 -.85C-.72 -1.65 -.4 -1.7 -.24 -.9ZM.48 -.85C.72 -1.65 .4 -1.7 .24 -.9Z", fill: "#ffb3d1" }], extra: ["face"] },
  { id: "cicek", name: "Çiçek", stars: 50, color: "#ff86b8", extra: ["face", { d: petals, fill: "#ffffff" }, { d: oval(0.62, -0.92, 0.13), fill: "#ffc928" }] },
  { id: "kaptan", name: "Kaptan", stars: 70, color: "#37c0d0", extra: ["face", { d: "M.1 -.25A.28 .3 0 1 1 .62 0A.28 .3 0 0 1 .1 -.25Z", fill: DARK }, { d: "M-.95 -.3L.95 -.42", stroke: DARK, width: 0.07 }, { d: "M-1.1 -.55Q0 -1.95 1.1 -.55Q0 -.95 -1.1 -.55Z", fill: DARK }, { d: star(0, -1.08, 0.2), fill: "#ffffff" }] },
  { id: "sef", name: "Şef", stars: 95, color: "#f3a56b", extra: ["face", { d: "M-.6 -.7V-1.05C-1.15 -1.15 -.95 -1.75 -.5 -1.6C-.35 -1.95 .35 -1.95 .5 -1.6C.95 -1.75 1.15 -1.15 .6 -1.05V-.7Q0 -.92 -.6 -.7Z", fill: "#ffffff", stroke: "#cfd6e6", width: 0.05 }] },
  { id: "robo", name: "Robo", stars: 125, color: "#9fb2c8", behind: [{ d: "M0 -.9V-1.45", stroke: "#5c6c82", width: 0.1 }, { d: oval(0, -1.5, 0.17), fill: "#e8433c" }, { d: "M-1.22 -.25H-.9V.25H-1.22ZM.9 -.25H1.22V.25H.9Z", fill: "#5c6c82" }], extra: ["face", { d: "M-.5 -.72H.5", stroke: "#5c6c82", width: 0.07 }] },
  { id: "dino", name: "Dino", stars: 160, color: "#6cc644", behind: [{ d: "M-1.02 -.2L-1.25 -.7L-.72 -.68L-.8 -1.25L-.28 -.94L0 -1.5L.28 -.94L.8 -1.25L.72 -.68L1.25 -.7L1.02 -.2Z", fill: "#ff9440" }], extra: ["face"] },
  { id: "sihir", name: "Sihir", stars: 200, color: "#8a55d7", extra: ["face", { d: "M-.72 -.72L.18 -2L.72 -.72Q0 -1 -.72 -.72Z", fill: "#3b2a8c" }, { d: "M-1.05 -.6Q0 -1.12 1.05 -.6Q0 -.78 -1.05 -.6Z", fill: "#ffc928" }, { d: star(0.1, -1.25, 0.2), fill: "#ffc928" }] },
  { id: "astro", name: "Astro", stars: 250, color: "#ffb52e", behind: [{ d: oval(0, -0.05, 1.28), fill: "#dfe8f5" }], extra: ["face", { d: oval(0, -0.05, 1.2), stroke: "#8fa3c4", width: 0.12 }, { d: "M-.85 -.65Q-.5 -1.02 -.1 -1.05", stroke: "#ffffff", width: 0.12 }] },
  { id: "muzik", name: "Ritim", stars: 310, color: "#1fb58f", behind: [{ d: "M-1 0Q-1.05 -1.35 0 -1.35Q1.05 -1.35 1 0", stroke: DARK, width: 0.16 }], extra: ["face", { d: "M-1.3 -.3Q-.82 -.4 -.85 0Q-.82 .4 -1.3 .3ZM1.3 -.3Q.82 -.4 .85 0Q.82 .4 1.3 .3Z", fill: "#e8433c" }] },
  { id: "kral", name: "Kral", stars: 380, color: "#d93a7c", extra: ["face", { d: "M-.72 -.68L-.85 -1.5L-.38 -1.12L0 -1.7L.38 -1.12L.85 -1.5L.72 -.68Q0 -.92 -.72 -.68Z", fill: "#ffc928", stroke: "#d99a00", width: 0.05 }, { d: oval(0, -1.02, 0.12), fill: "#e8433c" }] },
  { id: "gokkusagi", name: "Gökkuşağı", stars: 450, color: "#5aa9ff", behind: ["#e8433c", "#ff9440", "#ffc928", "#3fae5a", "#8a55d7"].map((stroke, i) => ({ d: `M${-1.45 + i * 0.12} .1A${1.45 - i * 0.12} ${1.6 - i * 0.12} 0 0 1 ${1.45 - i * 0.12} .1`, stroke, width: 0.13 })), extra: ["face", { d: star(0, -0.72, 0.18), fill: "#ffc928" }] },
];

function face(mood: Mood): Shape[] {
  const eyes: Shape[] =
    mood === "sleep"
      ? [{ d: "M-.55 -.1Q-.34 .1 -.13 -.1M.13 -.1Q.34 .1 .55 -.1", stroke: DARK, width: 0.09 }]
      : [
          { d: oval(-0.34, -0.14, 0.25, 0.3) + oval(0.34, -0.14, 0.25, 0.3), fill: "#ffffff" },
          { d: oval(-0.29, -0.1, 0.15, 0.18) + oval(0.29, -0.1, 0.15, 0.18), fill: DARK },
          { d: oval(-0.34, -0.17, 0.055) + oval(0.24, -0.17, 0.055), fill: "#ffffff" },
        ];
  const mouth: Shape[] = {
    happy: [{ d: "M-.32 .28Q0 .36 .32 .28Q.24 .72 0 .72Q-.24 .72 -.32 .28Z", fill: DARK }, { d: "M-.17 .6Q0 .46 .17 .6Q.09 .72 0 .72Q-.09 .72 -.17 .6Z", fill: "#ff7b8f" }],
    wow: [{ d: oval(0, 0.48, 0.16, 0.2), fill: DARK }],
    sad: [{ d: "M-.24 .56Q0 .32 .24 .56", stroke: DARK, width: 0.09 }],
    sleep: [{ d: oval(0, 0.42, 0.1, 0.08), fill: DARK }],
  }[mood];
  return [...eyes, { d: oval(-0.66, 0.22, 0.15, 0.1) + oval(0.66, 0.22, 0.15, 0.1), fill: "#ff5f8a", opacity: 0.45 }, ...mouth];
}

export const findBuddy = (id: unknown) => buddies.find((buddy) => buddy.id === id) ?? buddies[0];

/** Arkadan öne çizilecek şekiller; merkez (0, 0), gövdenin yarıçapı 1. */
export function buddyShapes({ color, behind = [], extra }: Buddy, mood: Mood): Shape[] {
  return [
    ...behind,
    { d: oval(-0.42, 0.98, 0.3, 0.17) + oval(0.42, 0.98, 0.3, 0.17), fill: color },
    { d: oval(-0.42, 0.98, 0.3, 0.17) + oval(0.42, 0.98, 0.3, 0.17), fill: "#000000", opacity: 0.3 },
    { d: oval(0, 0, 1), fill: color },
    { d: "M-1 0A1 1 0 0 0 1 0A1.2 .9 0 0 1 -1 0Z", fill: "#000000", opacity: 0.12 },
    { d: oval(-0.45, -0.66, 0.24, 0.12), fill: "#ffffff", opacity: 0.6 },
    ...extra.flatMap((shape) => (shape === "face" ? face(mood) : [shape])),
  ];
}

/** Bir sonraki açılacak arkadaş; hepsi açıldıysa null. */
export const nextBuddy = (stars: number) => buddies.find((buddy) => buddy.stars > stars) ?? null;
export const unlockedBetween = (before: number, after: number) =>
  buddies.filter(({ stars }) => stars > before && stars <= after).at(-1) ?? null;
