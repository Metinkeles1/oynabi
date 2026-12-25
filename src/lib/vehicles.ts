import type { Shape } from "./buddies.ts";

/**
 * Tepe Yolu ve Günün Pisti'nin ortak garajı. Araçlar yalnızca görünüşte farklıdır; hepsi aynı hızda gider.
 * Yandan görünüşte (0, 0) gövdenin merkezi, tekerlekler x = ±0.95 ve y = 0.42'dedir, burun sağa bakar.
 * Üstten görünüş x = -1.1 … 1.1 ve y = -0.55 … 0.55 arasındadır.
 */
export type Vehicle = {
  id: string;
  name: string;
  /** Açılması için gereken yıldız */
  stars: number;
  /** Tekerlek büyüklüğü: arka, ön */
  wheels: [number, number];
  /** Sürücünün yeri ve büyüklüğü; gövdenin arkasına çizilir. */
  driver: { x: number; y: number; size: number };
  behind?: Shape[];
  side: Shape[];
  top: Shape[];
  /** Egzozdan çıkan rengi */
  smoke: string;
};

const DARK = "#1d2a3a";
const GLASS = "#bfe9ff";
const LIGHT = "#fff3b0";
const SHINE = "#ffffff";

const rect = (x: number, y: number, w: number, h: number, r = 0.08) =>
  `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
const oval = (x: number, y: number, rx: number, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
const star = (x: number, y: number, r: number) =>
  `M${Array.from({ length: 10 }, (_, i) => {
    const [size, angle] = [i % 2 === 0 ? r : r * 0.45, (i * Math.PI) / 5 - Math.PI / 2];
    return `${(x + Math.cos(angle) * size).toFixed(3)} ${(y + Math.sin(angle) * size).toFixed(3)}`;
  }).join("L")}Z`;

const fill = (d: string, color: string, opacity?: number): Shape => ({ d, fill: color, opacity });
const line = (d: string, stroke: string, width: number): Shape => ({ d, stroke, width });
/** Gövdenin altındaki gölge, tekerlek yuvaları ve farlar. */
const base = (rear = 1, front = 1): Shape[] => [
  fill(oval(-0.95, 0.4, 0.5 * rear) + oval(0.95, 0.4, 0.5 * front), DARK),
];
const lamps = (y = 0.02, x = 1.4): Shape[] => [fill(oval(x, y, 0.09, 0.12), LIGHT), fill(rect(-1.5, y - 0.1, 0.09, 0.2, 0.03), "#ff5a4d")];
/** Tavanı ve direkleri olan açık kabin; içindeki sürücü görünür. */
const cabin = (from: number, to: number, top: number, bottom: number, color: string): Shape[] => [
  fill(rect(from, top, to - from, bottom - top, 0.1), GLASS, 0.35),
  line(`M${from + 0.06} ${bottom}V${top + 0.05}M${to - 0.02} ${bottom}L${to - 0.12} ${top + 0.05}`, color, 0.12),
  fill(rect(from - 0.05, top - 0.08, to - from + 0.06, 0.17, 0.07), color),
];

/** Üstten: tekerlekler, gövde ve camlar */
const topBody = (color: string, nose = 0.3): Shape[] => [
  fill(rect(-0.86, -0.54, 0.42, 1.08, 0.06) + rect(0.42, -0.54, 0.42, 1.08, 0.06), "#141b24"),
  fill(`M-1.08 -.34Q-1.08 -.46 -.95 -.46H${1.08 - nose}Q1.08 -.42 1.08 0Q1.08 .42 ${1.08 - nose} .46H-.95Q-1.08 .46 -1.08 .34Z`, color),
  fill(rect(0.93, -0.36, 0.1, 0.18, 0.04) + rect(0.93, 0.18, 0.1, 0.18, 0.04), LIGHT),
  fill(rect(-0.95, -0.41, 1.75, 0.06, 0.03), SHINE, 0.35),
];
const topRoof = (color: string, from = -0.6, to = 0.4): Shape[] => [
  fill(rect(from, -0.37, to - from, 0.74, 0.14), DARK),
  fill(rect(from + 0.14, -0.33, to - from - 0.36, 0.66, 0.1), color),
];

export const vehicles: Vehicle[] = [
  {
    id: "yildirim", name: "Yıldırım", stars: 0, wheels: [1, 1], smoke: "#ffffff", driver: { x: -0.2, y: -0.5, size: 0.48 },
    side: [
      fill("M-1.5 -.62H-.98V-.5H-1.12L-1.05 -.2H-1.25L-1.32 -.5H-1.5Z", "#a81d25"),
      fill("M.52 -.24L.2 -.72L.3 -.76L.78 -.24Z", GLASS, 0.85),
      ...base(),
      fill("M-1.48 .34V-.02Q-1.44 -.26 -1.1 -.28H.5Q1.2 -.24 1.44 .02Q1.54 .14 1.48 .34Z", "#e8433c"),
      fill("M-1.46 .1H1.48V.2H-1.47Z", SHINE),
      fill("M.12 -.2L-.12 .06H.04L-.06 .3L.3 -.02H.12L.28 -.2Z", "#ffc928"),
      ...lamps(-0.02, 1.36),
    ],
    top: [
      ...topBody("#e8433c", 0.45), fill(rect(-1.05, -0.09, 2.1, 0.18, 0.02), SHINE), ...topRoof("#e8433c", -0.55, 0.3),
      fill(rect(-1.12, -0.5, 0.16, 1, 0.05), "#a81d25"),
    ],
  },
  {
    id: "kamyonet", name: "Kamyonet", stars: 0, wheels: [1.12, 1.12], smoke: "#e6e6e6", driver: { x: 0.12, y: -0.5, size: 0.42 },
    behind: [fill(rect(-0.3, -0.6, 0.2, 0.6, 0.06), "#15407f")],
    side: [
      fill(oval(-1.1, -0.36, 0.24) + oval(-0.72, -0.4, 0.28), "#ff9440"),
      fill(oval(-1.17, -0.43, 0.08) + oval(-0.8, -0.5, 0.09), SHINE, 0.6),
      ...cabin(-0.3, 0.62, -0.92, -0.1, "#2f7de1"),
      ...base(1.1, 1.1),
      fill("M-1.5 .34V-.2H-.32V-.14H.62Q1.3 -.12 1.44 .04Q1.52 .14 1.5 .34Z", "#2f7de1"),
      fill(rect(-1.5, -0.24, 1.2, 0.09, 0.04), "#15407f"),
      fill(rect(0.1, 0, 0.2, 0.06, 0.03), "#15407f"),
      ...lamps(0.04),
    ],
    top: [
      ...topBody("#2f7de1", 0.16), fill(rect(-1, -0.36, 0.85, 0.72, 0.05), "#15407f"),
      fill(oval(-0.78, -0.12, 0.2) + oval(-0.42, 0.12, 0.21), "#ff9440"), fill(oval(-0.84, -0.18, 0.06) + oval(-0.48, 0.05, 0.06), SHINE, 0.6),
      ...topRoof("#2f7de1", -0.1, 0.52),
    ],
  },
  {
    id: "dolmus", name: "Dolmuş", stars: 0, wheels: [0.95, 0.95], smoke: "#e6e6e6", driver: { x: 0.86, y: -0.42, size: 0.36 },
    side: [
      ...cabin(0.5, 1.36, -0.94, -0.1, "#ffc928"),
      ...base(),
      fill("M-1.5 .36V-.82Q-1.5 -1.02 -1.3 -1.02H.56V-.12H1.3Q1.5 -.08 1.5 .12V.36Z", "#ffc928"),
      fill(rect(-1.36, -0.8, 0.52, 0.5) + rect(-0.76, -0.8, 0.52, 0.5) + rect(-0.16, -0.8, 0.52, 0.5), GLASS),
      fill("M-1.3 -.36L-1.05 -.76H-.95L-1.2 -.36ZM-.7 -.36L-.45 -.76H-.35L-.6 -.36ZM-.1 -.36L.15 -.76H.25L0 -.36Z", SHINE, 0.6),
      fill("M-1.5 -.08H1.46V.04H-1.5Z", "#2f7de1"),
      fill(rect(-0.75, -1.2, 0.8, 0.2, 0.06), SHINE),
      fill(rect(-0.65, -1.14, 0.6, 0.08, 0.03), "#e8433c"),
      ...lamps(0.12, 1.42),
    ],
    top: [
      ...topBody("#ffc928", 0.12), fill(rect(0.62, -0.38, 0.26, 0.76, 0.06), DARK),
      fill(rect(-0.98, -0.38, 1.5, 0.76, 0.08), "#ffdc70"), fill(rect(-0.98, -0.08, 1.5, 0.16, 0.02), "#2f7de1"),
      fill(rect(-0.45, -0.3, 0.3, 0.6, 0.05), SHINE),
    ],
  },
  {
    id: "polis", name: "Polis", stars: 6, wheels: [1, 1], smoke: "#ffffff", driver: { x: -0.05, y: -0.42, size: 0.4 },
    side: [
      ...cabin(-0.62, 0.56, -0.84, -0.1, "#ffffff"),
      fill(rect(-0.28, -1.1, 0.26, 0.2, 0.06), "#e8433c"), fill(rect(0, -1.1, 0.26, 0.2, 0.06), "#2f7de1"),
      ...base(),
      fill("M-1.5 .34V0Q-1.48 -.18 -1.2 -.2L-.62 -.24H.56Q1.24 -.18 1.42 .02Q1.52 .12 1.5 .34Z", "#ffffff"),
      fill("M-.6 -.24H.52V.34H-.6Z", "#1b3a7a"),
      fill(star(-0.04, 0.05, 0.2), "#ffc928"),
      line("M-1.48 .3H1.48", "#1b3a7a", 0.08),
      ...lamps(0.02),
    ],
    top: [
      ...topBody("#ffffff", 0.3), fill(rect(-0.62, -0.46, 1.04, 0.92, 0.04), "#1b3a7a"), ...topRoof("#ffffff", -0.55, 0.4),
      fill(rect(-0.2, -0.32, 0.18, 0.3, 0.05), "#e8433c"), fill(rect(-0.2, 0.02, 0.18, 0.3, 0.05), "#2f7de1"),
    ],
  },
  {
    id: "traktor", name: "Traktör", stars: 15, wheels: [1.5, 0.85], smoke: "#8b8f99", driver: { x: -0.42, y: -0.66, size: 0.42 },
    behind: [fill(rect(-1, -0.7, 0.16, 0.6, 0.06), DARK)],
    side: [
      line("M-1 -.3V-1.24M.08 -.2L-.04 -1.24", "#2a7a3f", 0.09),
      fill(rect(-1.16, -1.36, 1.3, 0.16, 0.07), "#ffc928"),
      line("M.78 -.4V-.92", "#5c6c82", 0.12), fill(rect(0.68, -1.02, 0.2, 0.14, 0.04), "#5c6c82"),
      fill("M-1.05 .3V-.1Q-1.02 -.24 -.85 -.24H.1V-.36Q.1 -.46 .2 -.46H1.2Q1.4 -.44 1.42 -.2V.3Z", "#3fae5a"),
      line("M.95 -.32V.08M1.1 -.32V.08M1.25 -.3V.08", "#2a7a3f", 0.06),
      fill("M-1.6 -.02Q-1.5 -.42 -.95 -.42Q-.36 -.42 -.24 .06L-.4 .1Q-.5 -.26 -.95 -.26Q-1.38 -.26 -1.46 .02Z", "#2a7a3f"),
      fill(oval(1.42, -0.12, 0.08, 0.1), LIGHT),
    ],
    top: [
      fill(rect(-1.02, -0.58, 0.66, 0.26, 0.06) + rect(-1.02, 0.32, 0.66, 0.26, 0.06) + rect(0.55, -0.46, 0.36, 0.18, 0.05) + rect(0.55, 0.28, 0.36, 0.18, 0.05), "#141b24"),
      line("M-.98 -.45H-.4M-.98 .45H-.4", "#ffc928", 0.05),
      fill(rect(-0.2, -0.22, 1.28, 0.44, 0.12), "#3fae5a"), line("M.6 -.14V.14M.75 -.14V.14M.9 -.14V.14", "#2a7a3f", 0.06),
      fill(rect(-0.95, -0.34, 0.86, 0.68, 0.1), "#ffc928"), fill(rect(-0.85, -0.24, 0.66, 0.48, 0.07), "#ffdc70"), fill(oval(0.3, -0.12, 0.08), "#5c6c82"),
    ],
  },
  {
    id: "dondurma", name: "Dondurmacı", stars: 30, wheels: [0.95, 0.95], smoke: "#ffd3e6", driver: { x: 0.9, y: -0.4, size: 0.35 },
    side: [
      ...cabin(0.52, 1.36, -0.86, -0.08, "#ff86b8"),
      ...base(),
      fill("M-.72 -1.02L-.42 -.5L-.12 -1.02Z", "#e0a050"),
      fill(oval(-0.42, -1.2, 0.34, 0.28), "#ff86b8"), fill(oval(-0.42, -1.42, 0.25, 0.22), "#fff6e0"), fill(oval(-0.42, -1.63, 0.09), "#e8433c"),
      fill("M-1.5 .36V-.78Q-1.5 -.96 -1.3 -.96H.6V-.1H1.3Q1.5 -.06 1.5 .12V.36Z", "#fff6e0"),
      fill("M-1.5 .36V.06H1.5V.36Z", "#ff86b8"),
      fill(rect(-1.16, -0.56, 1.2, 0.46, 0.05), DARK, 0.8),
      fill(oval(-0.86, -0.18, 0.1) + oval(-0.3, -0.18, 0.1), "#ff86b8"), fill(oval(-0.58, -0.18, 0.1), "#6fdc8c"),
      ...[0, 1, 2, 3, 4, 5].map((i) => fill(`M${-1.28 + i * 0.24} -.76H${-1.04 + i * 0.24}V-.54Q${-1.16 + i * 0.24} -.42 ${-1.28 + i * 0.24} -.54Z`, i % 2 === 0 ? "#37c0d0" : SHINE)),
      ...lamps(0.14, 1.42),
    ],
    top: [
      ...topBody("#ff86b8", 0.12), fill(rect(0.62, -0.38, 0.26, 0.76, 0.06), DARK), fill(rect(-1, -0.4, 1.52, 0.8, 0.08), "#fff6e0"),
      fill(rect(-1, 0.24, 1.52, 0.16, 0.04), "#37c0d0"), fill(oval(-0.3, -0.06, 0.28), "#e0a050"), fill(oval(-0.3, -0.06, 0.23), "#ff86b8"),
      fill(oval(-0.3, -0.06, 0.13), SHINE), fill(oval(-0.3, -0.06, 0.06), "#e8433c"),
    ],
  },
  {
    id: "itfaiye", name: "İtfaiye", stars: 50, wheels: [1.08, 1.08], smoke: "#e6e6e6", driver: { x: 0.88, y: -0.46, size: 0.38 },
    side: [
      ...cabin(0.48, 1.4, -0.94, -0.1, "#e8433c"),
      fill(rect(0.7, -1.2, 0.3, 0.18, 0.07), "#4fa8ff"),
      ...base(1.08, 1.08),
      fill("M-1.52 .36V-.56H.52V-.12H1.36Q1.52 -.1 1.52 .1V.36Z", "#e8433c"),
      fill(rect(-1.52, 0.06, 3.04, 0.1, 0.02), SHINE),
      fill(rect(-1.36, -0.44, 0.5, 0.38, 0.04) + rect(-0.76, -0.44, 0.5, 0.38, 0.04), "#c9d3de"),
      line("M-1.3 -.32H-.92M-1.3 -.2H-.92M-.7 -.32H-.32M-.7 -.2H-.32", "#8e9bab", 0.04),
      fill(oval(0.12, -0.24, 0.2), "#ffc928"), fill(oval(0.12, -0.24, 0.1), "#e8433c"),
      line("M-1.62 -.96L.6 -.66M-1.6 -.78L.58 -.5", "#dfe6ee", 0.07),
      line("M-1.4 -.93L-1.38 -.75M-1.05 -.88L-1.03 -.7M-.7 -.84L-.68 -.66M-.35 -.79L-.33 -.61M0 -.74L.02 -.56M.35 -.7L.37 -.52", "#dfe6ee", 0.05),
      ...lamps(0.02, 1.44),
    ],
    top: [
      ...topBody("#e8433c", 0.1), fill(rect(0.5, -0.4, 0.42, 0.8, 0.08), DARK), fill(rect(0.44, -0.36, 0.28, 0.72, 0.06), "#e8433c"),
      fill(rect(0.5, -0.24, 0.14, 0.48, 0.05), "#4fa8ff"), line("M-1.04 -.16H.36M-1.04 .16H.36", "#eef2f6", 0.07),
      line("M-.9 -.16V.16M-.66 -.16V.16M-.42 -.16V.16M-.18 -.16V.16M.06 -.16V.16M.28 -.16V.16", "#eef2f6", 0.05),
    ],
  },
  {
    id: "dino", name: "Dino Araba", stars: 80, wheels: [1.05, 1.05], smoke: "#c9f5a8", driver: { x: -0.35, y: -0.52, size: 0.45 },
    behind: [fill("M-1.2 -.1L-2.02 -.62L-1.86 -.12L-1.2 .24Z", "#4fa62c")],
    side: [
      ...base(1.05, 1.05),
      fill("M-1.5 .34V0Q-1.46 -.26 -1.1 -.28H.28Q.4 -.92 .92 -.96Q1.56 -.94 1.62 -.52Q1.62 -.3 1.42 -.26L1.5 .34Z", "#6cc644"),
      fill("M-1.36 -.24L-1.24 -.56L-1.04 -.28ZM-1.06 -.28L-.92 -.56L-.76 -.28ZM.3 -.36L.12 -.62L.42 -.66ZM.4 -.68L.34 -.98L.66 -.9Z", "#ff9440"),
      fill("M-1.46 .34L-1.44 .14Q0 .3 1.46 .12L1.5 .34Z", "#c9f5a8"),
      fill(oval(1.02, -0.66, 0.17, 0.19), SHINE), fill(oval(1.08, -0.64, 0.09, 0.11), DARK), fill(oval(1.11, -0.68, 0.03), SHINE),
      line("M1.12 -.36Q1.34 -.3 1.56 -.42", DARK, 0.05),
      fill("M1.24 -.34L1.3 -.22L1.36 -.34ZM1.42 -.36L1.48 -.24L1.53 -.4Z", SHINE), fill(oval(1.52, -0.66, 0.035), DARK),
      fill(oval(-0.9, 0, 0.1) + oval(-0.2, -0.06, 0.12) + oval(0.32, 0.02, 0.08), "#4fa62c"),
    ],
    top: [
      ...topBody("#6cc644", 0.5), fill("M-1.06 -.2L-1.38 0L-1.06 .2Z", "#4fa62c"),
      fill("M-1 -.12L-.86 0L-1 .12L-.72 0ZM-.74 -.16L-.5 0L-.74 .16ZM-.46 -.16L-.22 0L-.46 .16Z", "#ff9440"),
      fill(oval(0.05, 0, 0.26, 0.3), DARK), fill(oval(0.62, -0.26, 0.13) + oval(0.62, 0.26, 0.13), SHINE), fill(oval(0.67, -0.26, 0.07) + oval(0.67, 0.26, 0.07), DARK),
      fill(oval(0.98, -0.08, 0.03) + oval(0.98, 0.08, 0.03), DARK),
    ],
  },
  {
    id: "canavar", name: "Canavar", stars: 120, wheels: [1.55, 1.55], smoke: "#8b8f99", driver: { x: 0, y: -0.86, size: 0.42 },
    side: [
      ...cabin(-0.5, 0.56, -1.28, -0.5, "#8a55d7"),
      line("M-.95 .3L-.4 -.2M.95 .3L.4 -.2M-.95 .3H.95", "#5c6c82", 0.1),
      fill("M-1.5 -.14V-.42Q-1.48 -.6 -1.24 -.62H.6Q1.3 -.58 1.46 -.38Q1.54 -.28 1.52 -.12Q0 .04 -1.5 -.14Z", "#8a55d7"),
      fill("M1.5 -.14Q1.1 -.5 .5 -.34Q.8 -.3 .84 -.22Q.3 -.44 -.2 -.26Q.1 -.24 .2 -.12Q-.3 -.2 -.62 -.08H1.5Z", "#ff9440"),
      fill("M1.5 -.14Q1.16 -.38 .8 -.28Q1.02 -.22 1.06 -.12H1.5Z", "#ffc928"),
      line("M-1.12 -.6V-1.16M-1.28 -.6V-1.06", "#c9d3de", 0.09),
      ...lamps(-0.34, 1.42),
    ],
    top: [
      fill(rect(-1.02, -0.62, 0.62, 0.32, 0.07) + rect(-1.02, 0.3, 0.62, 0.32, 0.07) + rect(0.36, -0.62, 0.62, 0.32, 0.07) + rect(0.36, 0.3, 0.62, 0.32, 0.07), "#141b24"),
      fill(rect(-1.06, -0.36, 2.14, 0.72, 0.16), "#8a55d7"), fill("M1.06 -.2Q.6 -.3 .4 -.16Q.6 -.14 .62 0Q.6 .14 .4 .16Q.6 .3 1.06 .2Z", "#ff9440"),
      ...topRoof("#8a55d7", -0.56, 0.32), fill(rect(-1, -0.24, 0.12, 0.12, 0.04) + rect(-1, 0.12, 0.12, 0.12, 0.04), "#c9d3de"),
    ],
  },
  {
    id: "roket", name: "Roket", stars: 170, wheels: [0.9, 0.9], smoke: "#ffb52e", driver: { x: 0.05, y: -0.5, size: 0.42 },
    behind: [fill("M-1.42 -.18L-2.1 .02L-1.42 .2Z", "#ffb52e"), fill("M-1.42 -.1L-1.8 .02L-1.42 .12Z", "#fff3b0")],
    side: [
      fill("M-.62 -.24Q-.6 -1.12 .06 -1.12Q.74 -1.1 .74 -.24Z", GLASS, 0.4), line("M-.42 -.6Q-.34 -.92 -.06 -.98", SHINE, 0.07),
      fill("M-1.42 -.2L-1.62 -.9L-1.3 -.86L-.72 -.24Z", "#e8433c"),
      ...base(0.92, 0.92),
      fill("M-1.46 .3V-.2Q-1.4 -.3 -1.2 -.3H.8Q1.4 -.24 1.7 .06Q1.5 .32 1.2 .34H-1.4Z", "#e9eef5"),
      fill("M1.06 -.26Q1.44 -.18 1.7 .06Q1.5 .32 1.2 .34H1.02Q1.16 .04 1.06 -.26Z", "#e8433c"),
      fill(rect(-1.56, -0.22, 0.2, 0.46, 0.05), "#5c6c82"),
      fill(oval(-0.72, 0, 0.13) + oval(-0.3, 0, 0.13) + oval(0.12, 0, 0.13), "#37c0d0"),
      fill("M-1.36 .2H1.1V.27H-1.36Z", "#37c0d0"),
    ],
    top: [
      fill("M-1.06 -.12L-1.46 0L-1.06 .12Z", "#ffb52e"),
      fill("M-1 -.26L-1.1 -.58L-.56 -.36ZM-1 .26L-1.1 .58L-.56 .36Z", "#e8433c"),
      fill(rect(-0.7, -0.48, 0.34, 0.96, 0.05) + rect(0.4, -0.46, 0.3, 0.92, 0.05), "#141b24"),
      fill("M-1.06 -.24Q-1 -.36 -.8 -.36H.4Q.9 -.3 1.14 0Q.9 .3 .4 .36H-.8Q-1 .36 -1.06 .24Z", "#e9eef5"),
      fill("M.62 -.33Q.98 -.22 1.14 0Q.98 .22 .62 .33Q.74 0 .62 -.33Z", "#e8433c"),
      fill(oval(-0.02, 0, 0.34, 0.26), "#37c0d0"), fill(oval(-0.1, -0.1, 0.12, 0.06), SHINE, 0.7), fill(oval(-0.72, 0, 0.11), "#37c0d0"),
    ],
  },
];

export const findVehicle = (id: unknown) => vehicles.find((vehicle) => vehicle.id === id) ?? vehicles[0];

/** Yandan görünüşte iki tekerlek; büyük tekerlek de yere basar. */
export const wheelPlaces = ({ wheels }: Vehicle) =>
  wheels.map((size, i) => ({ x: i === 0 ? -0.95 : 0.95, y: 0.84 - 0.42 * size, r: 0.42 * size }));
