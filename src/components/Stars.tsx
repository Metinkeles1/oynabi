const STAR = "M12 1.8l3.1 6.4 7 1-5.1 4.9 1.2 7L12 17.8l-6.2 3.3 1.2-7L1.9 9.2l7-1z";

export function StarIcon({ on = true, className = "size-6" }: { on?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d={STAR} className={on ? "star-on" : "star-off"} strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

/** Üç yıldızdan kaçı alındı. */
export function StarRow({ stars, className, pop }: { stars: number; className?: string; pop?: boolean }) {
  return (
    <span role="img" aria-label={`3 yıldızdan ${stars} tanesi`} className="flex justify-center gap-0.5">
      {[1, 2, 3].map((n) => (
        <span key={n} className={pop && n <= stars ? "star-pop" : undefined} style={{ animationDelay: `${n * 220}ms` }}>
          <StarIcon on={n <= stars} className={className} />
        </span>
      ))}
    </span>
  );
}
