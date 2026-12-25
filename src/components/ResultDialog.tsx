"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Oyun bitince açılan pencere. Odak düğmeye değil pencereye gider; basılı kalan tuş yanlışlıkla düğmeye basmaz. */
export function ResultDialog({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current!;
    if (!dialog.open) dialog.showModal();
    dialog.focus();
    dialog.querySelector("[data-next]")?.scrollIntoView({ block: "center" });
  }, []);

  return (
    <dialog ref={dialogRef} tabIndex={-1} aria-label="Sonuç" className="result-dialog" onClose={onClose}>
      <div className="result-leaf">{children}</div>
    </dialog>
  );
}
