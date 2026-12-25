"use client";

import { useMemo, useSyncExternalStore } from "react";

// Gizli sekmede veya depolama doluyken localStorage hata verebilir; oyun yine de çalışmalı.
// Yazılamayan değerler sayfa açık kaldığı sürece bellekte tutulur.
const PREFIX = "oynabi:v1:";
const fallback = new Map<string, string>();
const listeners = new Set<() => void>();

function readRaw(key: string): string | null {
  const kept = fallback.get(key);
  if (kept !== undefined) return kept;
  try {
    return window.localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

function parse(raw: string | null): unknown {
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function readStored(key: string): unknown {
  return parse(readRaw(key));
}

export function writeStored(key: string, value: unknown) {
  const raw = JSON.stringify(value);
  if (raw === readRaw(key)) return;
  try {
    window.localStorage.setItem(PREFIX + key, raw);
    fallback.delete(key);
  } catch {
    fallback.set(key, raw);
  }
  for (const listener of listeners) listener();
}

export function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Birden çok kaydı birlikte izler; sonuçlar anahtarlarla aynı sıradadır. */
export function useStoredList(keys: string[]): unknown[] {
  const raw = useSyncExternalStore(
    subscribe,
    () => JSON.stringify(keys.map(readRaw)),
    () => null,
  );
  return useMemo(() => (raw === null ? [] : (JSON.parse(raw) as (string | null)[]).map(parse)), [raw]);
}

export function useStored(key: string): unknown {
  const raw = useSyncExternalStore(subscribe, () => readRaw(key), () => null);
  return useMemo(() => parse(raw), [raw]);
}
