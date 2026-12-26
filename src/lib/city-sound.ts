// Rain, a distant city and thunder, all made in the browser. Nothing is downloaded.

export function createRain() {
  const audio = new AudioContext();
  const noise = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  const master = audio.createGain();
  master.gain.value = 0;
  master.connect(audio.destination);

  /** Filtered noise. Rain is the high part and the city is the low part. */
  const layer = (type: BiquadFilterType, frequency: number, volume: number) => {
    const source = new AudioBufferSourceNode(audio, { buffer: noise, loop: true });
    const filter = new BiquadFilterNode(audio, { type, frequency, Q: 0.4 });
    const gain = new GainNode(audio, { gain: volume });
    source.connect(filter).connect(gain).connect(master);
    source.start(0, Math.random() * 3);
    return gain;
  };
  layer("bandpass", 5200, 0.05);
  layer("bandpass", 1100, 0.028);
  layer("lowpass", 110, 0.16);

  const fade = (volume: number) => master.gain.setTargetAtTime(volume, audio.currentTime, 0.35);
  const hush = () => void (document.hidden ? audio.suspend() : audio.resume());
  document.addEventListener("visibilitychange", hush);

  return {
    setOn(on: boolean) {
      void audio.resume();
      fade(on ? 0.8 : 0);
    },
    /** A low rumble a few seconds after the flash, as if the storm were far away. */
    thunder() {
      const start = audio.currentTime + 1.6;
      const source = new AudioBufferSourceNode(audio, { buffer: noise, loop: true });
      const filter = new BiquadFilterNode(audio, { type: "lowpass", frequency: 95 });
      const gain = new GainNode(audio, { gain: 0 });
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.75, start + 0.5);
      gain.gain.linearRampToValueAtTime(0.4, start + 1.1);
      gain.gain.linearRampToValueAtTime(0.55, start + 1.5);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 5);
      source.connect(filter).connect(gain).connect(master);
      source.start(start, Math.random() * 3);
      source.stop(start + 5.1);
    },
    destroy() {
      document.removeEventListener("visibilitychange", hush);
      void audio.close();
    },
  };
}
