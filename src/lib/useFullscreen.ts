"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Oyunu tam ekran yapar. Oyun alanı her tarayıcıda CSS ile bütün sayfayı kaplar;
 * tarayıcı izin verirse adres çubuğu da gizlenir. iPhone'da ikincisi olmayabilir.
 */
export function useFullscreen() {
  const [full, setFull] = useState(false);
  const areaRef = useRef<HTMLDivElement>(null);

  const enter = useCallback(() => {
    setFull(true);
    // Düğme kaybolunca odak oyun alanına geçer; boşluk tuşu oyunda kalır.
    areaRef.current?.focus({ preventScroll: true });
    // Bütün belge büyür; bölüm değişince tam ekran kapanmaz.
    document.documentElement.requestFullscreen?.({ navigationUI: "hide" }).catch(() => {});
  }, []);

  const exit = useCallback(() => {
    setFull(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, []);

  useEffect(() => {
    if (!full) return;
    // Esc veya telefonun geri tuşu tarayıcının tam ekranını kapatır.
    const change = () => !document.fullscreenElement && setFull(false);
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector("dialog[open]")) exit();
    };
    document.addEventListener("fullscreenchange", change);
    window.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("fullscreenchange", change);
      window.removeEventListener("keydown", key);
    };
  }, [full, exit]);

  // Başka sayfaya geçince tam ekran açık kalmaz.
  useEffect(
    () => () => {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    },
    [],
  );

  return { full, areaRef, enter, exit };
}
