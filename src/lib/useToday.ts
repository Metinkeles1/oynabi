"use client";

import { useSyncExternalStore } from "react";
import { dayKey, type DayKey } from "./day";

// Sayfa gece yarısı açık kalırsa takvim yeni güne geçer.
function subscribe(onChange: () => void) {
  const timer = window.setInterval(onChange, 30_000);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
}

/** Site statik üretildiği için tarih ancak tarayıcıda bellidir; öncesinde null döner. */
export function useToday(): DayKey | null {
  return useSyncExternalStore<DayKey | null>(subscribe, () => dayKey(), () => null);
}
