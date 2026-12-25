import { marbles } from "@/games/renk-siralama/marbles";

/** Oyundaki bilyenin sayfa içi çizimi. */
export function MarbleIcon({ index, className }: { index: number; className?: string }) {
  const { color, mark, path } = marbles[index];
  return (
    <svg viewBox="-1 -1 2 2" className={className} aria-hidden="true">
      <circle r="0.97" fill={color} />
      <path d="M-0.97 0A0.97 0.97 0 0 0 0.97 0A1.2 0.95 0 0 1 -0.97 0Z" fill="#000" opacity="0.2" />
      <path d={path} fill={mark} />
      <ellipse cx="-0.42" cy="-0.6" rx="0.26" ry="0.13" transform="rotate(-35 -0.42 -0.6)" fill="#fff" opacity="0.75" />
    </svg>
  );
}
