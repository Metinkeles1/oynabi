import type { Shape } from "@/lib/buddies";
import { wheelPlaces, type Vehicle } from "@/lib/vehicles";

const draw = (shapes: Shape[]) =>
  shapes.map(({ d, fill = "none", stroke, width, opacity }, i) => (
    <path key={i} d={d} fill={fill} stroke={stroke} strokeWidth={width} opacity={opacity} strokeLinecap="round" strokeLinejoin="round" />
  ));

export function VehicleIcon({ vehicle, locked, className }: { vehicle: Vehicle; locked: boolean; className: string }) {
  return (
    <svg viewBox="-2.15 -1.75 4.3 2.65" className={className} aria-hidden="true" style={locked ? { filter: "brightness(0)", opacity: 0.35 } : undefined}>
      {draw(vehicle.behind ?? [])}
      {draw(vehicle.side)}
      {wheelPlaces(vehicle).map(({ x, y, r }) => (
        <g key={x}>
          <circle cx={x} cy={y} r={r} fill="#141b24" />
          <circle cx={x} cy={y} r={r * 0.55} fill="#cdd8de" />
        </g>
      ))}
    </svg>
  );
}
