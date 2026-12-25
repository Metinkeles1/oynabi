"use client";

import { useEffect, useState } from "react";

/** Sayfa ekrana çizildikten sonra true olur; büyük dosyalar ilk görüntüyle yarışmaz. */
export function useAfterFirstPaint(): boolean {
  const [painted, setPainted] = useState(false);
  useEffect(() => {
    let timer = 0;
    // Çizim, animasyon karesinden hemen sonra yapılır; zamanlayıcı onun arkasına düşer.
    const frame = requestAnimationFrame(() => {
      timer = window.setTimeout(() => setPainted(true), 50);
    });
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, []);
  return painted;
}
