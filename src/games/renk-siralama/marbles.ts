export type Marble = { color: string; mark: string; path: string };

const star = Array.from({ length: 10 }, (_, i) => {
  const radius = i % 2 === 0 ? 0.62 : 0.27;
  const angle = (i * Math.PI) / 5 - Math.PI / 2;
  return `${(Math.cos(angle) * radius).toFixed(3)} ${(Math.sin(angle) * radius).toFixed(3)}`;
}).join("L");

/**
 * Her rengin ayrı sembolü vardır; oyun renk ayırt etmeden de oynanır.
 * Semboller, yarıçapı 1 olan daireye göre SVG yolu olarak yazılır; sahne ve sayfa aynısını çizer.
 */
export const marbles: Marble[] = [
  { color: "#c2302a", mark: "#ffffff", path: "M0 -0.55L0.55 0.4H-0.55Z" },
  { color: "#1d5fae", mark: "#ffffff", path: "M-0.4 -0.4H0.4V0.4H-0.4Z" },
  { color: "#f2bc1f", mark: "#182230", path: `M${star}Z` },
  {
    color: "#2b8a52",
    mark: "#ffffff",
    path: "M-0.16 -0.52H0.16V-0.16H0.52V0.16H0.16V0.52H-0.16V0.16H-0.52V-0.16H-0.16Z",
  },
  {
    color: "#7a48b0",
    mark: "#ffffff",
    path: "M-0.52 0A0.52 0.52 0 1 0 0.52 0A0.52 0.52 0 1 0 -0.52 0ZM-0.28 0A0.28 0.28 0 1 1 0.28 0A0.28 0.28 0 1 1 -0.28 0Z",
  },
  { color: "#f0842c", mark: "#182230", path: "M0 -0.62L0.44 0L0 0.62L-0.44 0Z" },
  { color: "#45bfd1", mark: "#182230", path: "M-0.48 -0.36H0.48V-0.1H-0.48ZM-0.48 0.1H0.48V0.36H-0.48Z" },
  {
    color: "#f093be",
    mark: "#182230",
    path: "M0 0.55C-0.95 -0.1 -0.5 -0.75 0 -0.25C0.5 -0.75 0.95 -0.1 0 0.55Z",
  },
];
