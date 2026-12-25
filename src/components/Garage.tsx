"use client";

import { writeStored } from "@/lib/storage";
import { VEHICLE_KEY, useStars } from "@/lib/useStars";
import { vehicles } from "@/lib/vehicles";
import { StarIcon } from "./Stars";
import { VehicleIcon } from "./VehicleIcon";

/** Araba oyunlarının ortak garajı. Seçilen araç iki oyunda da kullanılır. */
export function Garage() {
  const { total, vehicle: chosen } = useStars();
  return (
    <section className="mt-5">
      <h2 className="mb-2 font-display text-2xl leading-none">Aracını seç</h2>
      <ul className="more-games">
        {vehicles.map((vehicle) => {
          const locked = vehicle.stars > total;
          return (
            <li key={vehicle.id}>
              <button
                type="button"
                className="level h-full bg-paper! p-2"
                aria-pressed={vehicle.id === chosen.id}
                aria-current={vehicle.id === chosen.id ? "true" : undefined}
                disabled={locked}
                onClick={() => writeStored(VEHICLE_KEY, vehicle.id)}
              >
                <VehicleIcon vehicle={vehicle} locked={locked} className="w-full" />
                <span className="leading-tight">{vehicle.name}</span>
                {locked && (
                  <span className="flex items-center gap-1 text-sm">
                    <StarIcon className="size-4" /> {vehicle.stars}
                    <span className="sr-only">yıldızla açılır</span>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
