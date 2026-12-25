import { buddyShapes, type Buddy as BuddyData, type Mood } from "@/lib/buddies";

const LOCKED = "var(--star-off)";

type Props = { buddy: BuddyData; mood?: Mood; locked?: boolean; className?: string };

/** Bilye arkadaş. Kilitliyken yalnızca gölgesi görünür. */
export function Buddy({ buddy, mood = "happy", locked, className }: Props) {
  return (
    <svg viewBox="-1.5 -2.1 3 3.3" className={className} aria-hidden="true">
      <g strokeLinecap="round" strokeLinejoin="round">
        {buddyShapes(buddy, mood).map(({ d, fill = "none", stroke, width, opacity }, index) => (
          <path key={index} d={d} fill={locked && fill !== "none" ? LOCKED : fill} stroke={locked && stroke ? LOCKED : stroke} strokeWidth={width} opacity={locked ? 1 : opacity} />
        ))}
      </g>
    </svg>
  );
}
