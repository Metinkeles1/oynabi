import { marbles } from "./renk-siralama/marbles";

/** Bütün oyunlarda aynı sekiz renk kullanılır. */
export const palette = marbles.map(({ color, mark }) => ({ color, mark }));
export const paletteColors = palette.map(({ color }) => color);
