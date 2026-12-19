export type SoundscapeMode = "off" | "rain" | "brown" | "fireplace";

/**
 * Zero-asset Web Audio API ambient soundscape synthesizer for deep focus.
 * Generates seamless looped procedural buffers for Soft Rain, Warm Brown Noise,
 * and Fireplace Crackle with click-free fade-in/out gain envelopes.
 */
export class AmbientSoundscapeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeSources: AudioScheduledSourceNode[] = [];
  private currentMode: SoundscapeMode = "off";
  private volume = 0.45;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private stopActiveSources(): void {
    for (const src of this.activeSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    for (const node of this.activeNodes) {
      try {
        node.disconnect();
      } catch {
        // Ignore already-disconnected nodes
      }
    }
    this.activeSources = [];
    this.activeNodes = [];
  }

  private createSeamlessLoopBuffer(
    ctx: AudioContext,
    durationSec: number,
    generator: (sampleIndex: number, totalSamples: number) => number
  ): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const buffer = ctx.createBuffer(2, length, sampleRate);
    const fadeLen = Math.min(Math.floor(sampleRate * 0.25), Math.floor(length / 8));

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = generator(i, length);
      }
      // Crossfade edges for clickless seamless looping
      for (let i = 0; i < fadeLen; i++) {
        const t = i / fadeLen;
        data[i] = data[i] * t + data[length - fadeLen + i] * (1 - t);
      }
    }
    return buffer;
  }

  private buildRainGraph(ctx: AudioContext, dest: GainNode): void {
    // Pink noise approximation (Paul Kellet's filter) for warm raindrop texture
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    const buffer = this.createSeamlessLoopBuffer(ctx, 4.5, () => {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
      b6 = white * 0.115926;
      return pink;
    });

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const highpass = ctx.createBiquadFilter();
    highpass.type = "highpass";
    highpass.frequency.value = 260;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 1850;
    lowpass.Q.value = 0.7;

    // Ultra-slow subtle breeze modulation on the rain filter
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.09;
    lfoGain.gain.value = 320;
    lfo.connect(lfoGain);
    lfoGain.connect(lowpass.frequency);

    const trim = ctx.createGain();
    trim.gain.value = 0.75;

    source.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(trim);
    trim.connect(dest);

    source.start();
    lfo.start();
    this.activeSources.push(source, lfo);
    this.activeNodes.push(highpass, lowpass, lfoGain, trim);
  }

  private buildBrownNoiseGraph(ctx: AudioContext, dest: GainNode): void {
    let lastOut = 0;
    const buffer = this.createSeamlessLoopBuffer(ctx, 5.0, () => {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.02 * white) / 1.02;
      return lastOut * 2.4;
    });

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 420;

    const trim = ctx.createGain();
    trim.gain.value = 0.85;

    source.connect(lowpass);
    lowpass.connect(trim);
    trim.connect(dest);

    source.start();
    this.activeSources.push(source);
    this.activeNodes.push(lowpass, trim);
  }

  private buildFireplaceGraph(ctx: AudioContext, dest: GainNode): void {
    // 1. Deep warm hearth rumble
    let lastOut = 0;
    const rumbleBuffer = this.createSeamlessLoopBuffer(ctx, 4.0, () => {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.018 * white) / 1.018;
      return lastOut * 2.2;
    });

    const rumbleSource = ctx.createBufferSource();
    rumbleSource.buffer = rumbleBuffer;
    rumbleSource.loop = true;

    const rumbleFilter = ctx.createBiquadFilter();
    rumbleFilter.type = "lowpass";
    rumbleFilter.frequency.value = 190;

    const rumbleGain = ctx.createGain();
    rumbleGain.gain.value = 0.78;

    rumbleSource.connect(rumbleFilter);
    rumbleFilter.connect(rumbleGain);
    rumbleGain.connect(dest);

    // 2. Organic soft wood-ember crackle buffer
    let crackleEnv = 0;
    const crackleBuffer = this.createSeamlessLoopBuffer(ctx, 6.0, () => {
      if (Math.random() < 0.00045) {
        crackleEnv = 0.28 + Math.random() * 0.55;
      }
      crackleEnv *= 0.965;
      return (Math.random() * 2 - 1) * crackleEnv;
    });

    const crackleSource = ctx.createBufferSource();
    crackleSource.buffer = crackleBuffer;
    crackleSource.loop = true;

    const crackleFilter = ctx.createBiquadFilter();
    crackleFilter.type = "bandpass";
    crackleFilter.frequency.value = 2200;
    crackleFilter.Q.value = 1.4;

    const crackleGain = ctx.createGain();
    crackleGain.gain.value = 0.42;

    crackleSource.connect(crackleFilter);
    crackleFilter.connect(crackleGain);
    crackleGain.connect(dest);

    rumbleSource.start();
    crackleSource.start();
    this.activeSources.push(rumbleSource, crackleSource);
    this.activeNodes.push(
      rumbleFilter,
      rumbleGain,
      crackleFilter,
      crackleGain
    );
  }

  public setMode(mode: SoundscapeMode): void {
    if (mode === this.currentMode) return;
    this.currentMode = mode;

    if (mode === "off") {
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(
          Math.max(0.0001, this.masterGain.gain.value),
          now
        );
        this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.25);
        window.setTimeout(() => {
          if (this.currentMode === "off") {
            this.stopActiveSources();
          }
        }, 280);
      } else {
        this.stopActiveSources();
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.stopActiveSources();

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(0.0001, now);

    if (mode === "rain") {
      this.buildRainGraph(ctx, this.masterGain);
    } else if (mode === "brown") {
      this.buildBrownNoiseGraph(ctx, this.masterGain);
    } else if (mode === "fireplace") {
      this.buildFireplaceGraph(ctx, this.masterGain);
    }

    const targetGain = Math.max(0.0001, this.volume * 0.35);
    this.masterGain.gain.linearRampToValueAtTime(targetGain, now + 0.45);
  }

  public setVolume(nextVolume: number): void {
    this.volume = Math.max(0, Math.min(1, nextVolume));
    if (this.ctx && this.masterGain && this.currentMode !== "off") {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.linearRampToValueAtTime(
        Math.max(0.0001, this.volume * 0.35),
        now + 0.12
      );
    }
  }

  public dispose(): void {
    this.currentMode = "off";
    this.stopActiveSources();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
