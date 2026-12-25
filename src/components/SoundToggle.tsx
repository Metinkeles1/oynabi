"use client";

import { SOUND_KEY, playSound } from "@/lib/sound";
import { useStored, writeStored } from "@/lib/storage";

export function SoundToggle() {
  const on = useStored(SOUND_KEY) === true;

  function toggle() {
    writeStored(SOUND_KEY, !on);
    if (!on) playSound("complete");
  }

  return (
    <button type="button" className="icon-button -mr-2.5" aria-pressed={on} aria-label="Ses" title={on ? "Sesi kapat" : "Sesi aç"} onClick={toggle}>
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />
        {on ? <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" /> : <path d="m16 9.5 5 5m0-5-5 5" />}
      </svg>
    </button>
  );
}
