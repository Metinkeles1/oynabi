import type { Tune, TuneNote } from "./tune.ts";

export const MUSIC_KEY = "settings:music";

/** Müzik, oyun seslerinin altında kalır. */
const VOLUME = 0.8;
const FADE = 0.6;
const LOOKAHEAD = 1;

const VOICES: Record<TuneNote["voice"], { type: OscillatorType; volume: number; attack: number; pluck: boolean }> = {
  lead: { type: "triangle", volume: 0.2, attack: 0.02, pluck: true },
  bass: { type: "sine", volume: 0.24, attack: 0.03, pluck: true },
  pad: { type: "triangle", volume: 0.05, attack: 0.5, pluck: false },
  spark: { type: "sine", volume: 0.045, attack: 0.01, pluck: true },
};

/** Ezginin çıkışı: yumuşatma, hafif yankı ve ana ses düzeyi. */
export function createMixer(audio: BaseAudioContext) {
  const input = audio.createBiquadFilter();
  input.type = "lowpass";
  input.frequency.value = 2200;
  const master = audio.createGain();
  const echo = audio.createDelay(1);
  echo.delayTime.value = 0.36;
  const feedback = audio.createGain();
  feedback.gain.value = 0.28;
  input.connect(master);
  input.connect(echo);
  echo.connect(feedback).connect(echo);
  feedback.connect(master);
  master.connect(audio.destination);
  master.gain.setValueAtTime(0, audio.currentTime);
  master.gain.linearRampToValueAtTime(VOLUME, audio.currentTime + FADE);
  return { input, master };
}

export function scheduleNote(audio: BaseAudioContext, output: AudioNode, note: TuneNote, start: number, stepSeconds: number) {
  const { type, volume, attack, pluck } = VOICES[note.voice];
  const end = start + note.length * stepSeconds + (pluck ? 0.25 : 0.4);
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.value = 440 * 2 ** ((note.midi - 69) / 12);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + attack);
  if (pluck) {
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
  } else {
    gain.gain.setValueAtTime(volume, end - 0.6);
    gain.gain.linearRampToValueAtTime(0, end);
  }
  oscillator.connect(gain).connect(output);
  oscillator.start(start);
  oscillator.stop(end);
}

/** Ezgiyi döngüde çalar. Dönen işlev müziği kısarak durdurur. */
export function startMusic(tune: Tune): () => void {
  let audio: AudioContext;
  try {
    audio = new AudioContext();
  } catch {
    return () => {};
  }
  const { input, master } = createMixer(audio);
  let index = 0;
  let loopStart = audio.currentTime + 0.1;

  function fill() {
    if (audio.state !== "running") return;
    for (;;) {
      const note = tune.notes[index];
      const at = loopStart + note.step * tune.stepSeconds;
      if (at > audio.currentTime + LOOKAHEAD) return;
      scheduleNote(audio, input, note, Math.max(at, audio.currentTime), tune.stepSeconds);
      index += 1;
      if (index === tune.notes.length) {
        index = 0;
        loopStart += tune.steps * tune.stepSeconds;
      }
    }
  }

  // Tarayıcı, sayfaya dokunulmadan ses açtırmaz; sayfa arkadayken de müzik susar.
  function wake() {
    if (document.hidden) void audio.suspend().catch(() => {});
    else if (audio.state !== "running") void audio.resume().then(fill, () => {});
  }
  const events = ["pointerup", "click", "keydown"] as const;
  for (const name of events) document.addEventListener(name, wake, true);
  document.addEventListener("visibilitychange", wake);
  wake();
  fill();
  const timer = window.setInterval(fill, 250);

  return () => {
    window.clearInterval(timer);
    for (const name of events) document.removeEventListener(name, wake, true);
    document.removeEventListener("visibilitychange", wake);
    master.gain.cancelScheduledValues(audio.currentTime);
    master.gain.setTargetAtTime(0, audio.currentTime, 0.08);
    window.setTimeout(() => void audio.close().catch(() => {}), 400);
  };
}
