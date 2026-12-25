import { isSoundOn } from "./sound";

/** Motor uğultusu ve lastik sesi. Ses kapalıysa hiçbir şey açılmaz. */
export function createEngine() {
  let audio: AudioContext | null = null;
  let hum: OscillatorNode;
  let humGain: GainNode;
  let tireGain: GainNode;

  function open() {
    audio = new AudioContext();
    const filter = audio.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 520;
    humGain = audio.createGain();
    humGain.gain.value = 0;
    hum = audio.createOscillator();
    hum.type = "sawtooth";
    hum.frequency.value = 60;
    hum.connect(filter).connect(humGain).connect(audio.destination);
    hum.start();

    const noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const tires = audio.createBufferSource();
    tires.buffer = noise;
    tires.loop = true;
    const band = audio.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 1300;
    tireGain = audio.createGain();
    tireGain.gain.value = 0;
    tires.connect(band).connect(tireGain).connect(audio.destination);
    tires.start();
  }

  return {
    /** Her karede çağrılır; çağrı kesilince (sekme değişince, tur bitince) ses kendiliğinden susar. */
    set(speed: number, skid = 0) {
      if (!isSoundOn()) return;
      try {
        if (!audio) open();
        const now = audio!.currentTime;
        if (audio!.state === "suspended") void audio!.resume();
        hum.frequency.setTargetAtTime(52 + 105 * speed, now, 0.08);
        for (const [gain, volume] of [[humGain, 0.05 + 0.05 * speed], [tireGain, 0.12 * skid]] as const) {
          gain.gain.cancelScheduledValues(now);
          gain.gain.setTargetAtTime(volume, now, 0.05);
          gain.gain.setTargetAtTime(0, now + 0.2, 0.06);
        }
      } catch {
        // Ses açılamazsa oyun sessiz sürer.
      }
    },
    close() {
      void audio?.close().catch(() => {});
      audio = null;
    },
  };
}
