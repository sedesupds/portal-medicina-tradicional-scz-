import type { AtlasRegionId } from '../data/atlas';

/**
 * Paisaje sonoro ambiental sutil 100 % sintetizado en el navegador (Web Audio API).
 * Cero descargas externas, cero errores 404, silenciado por defecto hasta que el usuario pulsa.
 */
interface AudioMood {
  filterFreq: number;
  q: number;
  droneHz: number;
  gain: number;
  lfoHz: number;
}

const REGION_MOODS: Record<AtlasRegionId, AudioMood> = {
  guarayos: { filterFreq: 520, q: 1.4, droneHz: 110, gain: 0.055, lfoHz: 0.14 },
  chiquitania: { filterFreq: 760, q: 1.1, droneHz: 130.8, gain: 0.045, lfoHz: 0.09 },
  ayoreo: { filterFreq: 420, q: 0.9, droneHz: 98, gain: 0.05, lfoHz: 0.07 },
  guarani: { filterFreq: 640, q: 1.8, droneHz: 146.8, gain: 0.04, lfoHz: 0.12 },
};

class AmbientSoundscape {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private drone: OscillatorNode | null = null;
  private lfo: OscillatorNode | null = null;
  private playing = false;

  start(regionId: AtlasRegionId): void {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);

      // Ruido rosa filtrado = brisa natural / río suave
      const bufferSize = ctx.sampleRate * 3;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const out = noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        out[i] = (b0 + b1 + b2 + white * 0.02) * 0.35;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 600;
      filter.Q.value = 1.2;

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.1;
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const drone = ctx.createOscillator();
      const droneGain = ctx.createGain();
      drone.type = 'sine';
      drone.frequency.value = 130;
      droneGain.gain.value = 0.18;
      drone.connect(droneGain);
      droneGain.connect(master);

      noise.connect(filter);
      filter.connect(master);

      noise.start();
      lfo.start();
      drone.start();

      this.ctx = ctx;
      this.masterGain = master;
      this.filter = filter;
      this.drone = drone;
      this.lfo = lfo;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    this.playing = true;
    this.setRegion(regionId);
  }

  setRegion(regionId: AtlasRegionId): void {
    if (!this.ctx || !this.masterGain || !this.filter || !this.drone || !this.lfo) return;
    const mood = REGION_MOODS[regionId];
    const now = this.ctx.currentTime;
    this.filter.frequency.setTargetAtTime(mood.filterFreq, now, 0.9);
    this.filter.Q.setTargetAtTime(mood.q, now, 0.9);
    this.drone.frequency.setTargetAtTime(mood.droneHz, now, 1.1);
    this.lfo.frequency.setTargetAtTime(mood.lfoHz, now, 0.8);
    if (this.playing) {
      this.masterGain.gain.setTargetAtTime(mood.gain, now, 0.8);
    }
  }

  stop(): void {
    this.playing = false;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.35);
    }
  }
}

export const ambientSoundscape = new AmbientSoundscape();
