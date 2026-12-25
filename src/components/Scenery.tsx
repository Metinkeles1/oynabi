const CLOUD = "M20 44a14 14 0 0 1 3-27 20 20 0 0 1 38-4 16 16 0 0 1 21 14 9 9 0 0 1 0 17z";

/** Sayfanın üstündeki bulutlar; yalnızca süs. */
export function Clouds() {
  return (
    <svg className="cloud pointer-events-none absolute inset-x-0 top-0 h-80 w-full" aria-hidden="true">
      {[["62%", 8, 0.9], ["88%", 70, 1.2], ["-4%", 120, 1.1], ["40%", 190, 0.8]].map(([x, y, scale], i) => (
        <svg key={i} x={x} y={y} overflow="visible">
          <path d={CLOUD} transform={`scale(${scale})`} opacity="0.75" />
        </svg>
      ))}
    </svg>
  );
}

/** Sayfa çimenli tepelerle biter. */
export function Hills() {
  return (
    <svg viewBox="0 0 1200 80" preserveAspectRatio="none" className="-mb-px block h-12 w-full fill-grass" aria-hidden="true">
      <path d="M0 80V46Q150 0 330 34T680 30T1000 26T1200 44V80Z" />
    </svg>
  );
}
