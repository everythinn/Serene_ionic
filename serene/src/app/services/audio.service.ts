import { Injectable } from '@angular/core';
import { AmbientSound } from '../models/session.model';

/**
 * AudioService — procedurally generated ambient sounds and bell.
 *
 * Uses the Web Audio API exclusively. No external audio files required.
 */
@Injectable({ providedIn: 'root' })
export class AudioService {
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;

  private source: AudioBufferSourceNode | null = null;
  private lfo: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;

  private _currentSound: AmbientSound = 'silence';
  private _volume = 0.5;

  get currentSound(): AmbientSound {
    return this._currentSound;
  }

  get volume(): number {
    return this._volume;
  }

  // ---------------------------------------------------------------------------
  // Initialisation
  // ---------------------------------------------------------------------------

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.value = this._volume;
      this.gainNode.connect(this.ctx.destination);
    }
    // Resume if suspended (autoplay policy)
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  // ---------------------------------------------------------------------------
  // Bell (end-of-session)
  // ---------------------------------------------------------------------------

  playBell(): void {
    const ctx = this.ensureContext();
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.frequency.value = 880; // A5
    osc.type = 'sine';

    env.gain.setValueAtTime(0.3, ctx.currentTime);
    env.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2);

    osc.connect(env);
    env.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 2);
  }

  playGong(): void {
    const ctx = this.ensureContext();
    const oscs: OscillatorNode[] = [];
    const gainNode = ctx.createGain();

    // Gong frequencies (low resonant frequencies with subtle harmonics)
    const freqs = [180, 220, 330, 440, 550];
    const types: OscillatorType[] = ['sine', 'sine', 'triangle', 'sine', 'triangle'];
    const gains = [0.4, 0.3, 0.1, 0.05, 0.02];

    for (let i = 0; i < freqs.length; i++) {
      const osc = ctx.createOscillator();
      osc.frequency.value = freqs[i];
      osc.type = types[i];

      const oscGain = ctx.createGain();
      oscGain.gain.value = gains[i];

      osc.connect(oscGain);
      oscGain.connect(gainNode);
      oscs.push(osc);
    }

    // Filter sweeps down to damp the metallic high frequencies over time
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 4);

    gainNode.connect(filter);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.4, ctx.currentTime);
    env.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 4);

    filter.connect(env);
    env.connect(ctx.destination);

    oscs.forEach((osc) => {
      osc.start();
      osc.stop(ctx.currentTime + 4);
    });
  }

  // ---------------------------------------------------------------------------
  // Ambient sounds
  // ---------------------------------------------------------------------------

  play(sound: AmbientSound): void {
    this.stop();
    this._currentSound = sound;
    if (sound === 'silence') return;

    const ctx = this.ensureContext();
    const sampleRate = ctx.sampleRate;
    const loopDuration = 4; // 4 seconds loop
    const fadeDuration = 1; // 1 second crossfade
    const bufSize = sampleRate * loopDuration;
    const fadeSize = sampleRate * fadeDuration;
    const totalSize = bufSize + fadeSize;

    const tempArray = new Float32Array(totalSize);

    switch (sound) {
      case 'brown-noise':
        this.fillBrownNoise(tempArray);
        break;
      case 'white-noise':
        this.fillWhiteNoise(tempArray);
        break;
      case 'rain':
        this.fillRain(tempArray);
        break;
      case 'ocean':
        this.fillBrownNoise(tempArray);
        break;
    }

    this.source = ctx.createBufferSource();
    const buffer = ctx.createBuffer(1, bufSize, sampleRate);
    const data = buffer.getChannelData(0);

    // Copy the main part
    for (let i = 0; i < bufSize; i++) {
      data[i] = tempArray[i];
    }

    // Apply constant-power crossfade to the start part to blend seamlessly with the wrap-around end part
    for (let i = 0; i < fadeSize; i++) {
      const alpha = i / fadeSize;
      const gainStart = Math.sin(alpha * Math.PI / 2);
      const gainEnd = Math.cos(alpha * Math.PI / 2);
      data[i] = tempArray[i] * gainStart + tempArray[bufSize + i] * gainEnd;
    }

    this.source.buffer = buffer;
    this.source.loop = true;
    this.source.connect(this.gainNode!);
    this.source.start();

    // Ocean: LFO modulates the gain for a wave effect
    if (sound === 'ocean') {
      this.lfo = ctx.createOscillator();
      this.lfoGain = ctx.createGain();
      this.lfo.frequency.value = 0.1;
      this.lfoGain.gain.value = 0.3;
      this.lfo.connect(this.lfoGain);
      this.lfoGain.connect(this.gainNode!.gain);
      this.lfo.start();
    }
  }

  stop(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    try {
      this.source?.stop();
    } catch { /* already stopped */ }
    this.source?.disconnect();
    this.source = null;

    try {
      this.lfo?.stop();
    } catch { /* already stopped */ }
    this.lfo?.disconnect();
    this.lfo = null;

    this.lfoGain?.disconnect();
    this.lfoGain = null;

    this._currentSound = 'silence';
  }

  pause(): void {
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend();
    }
  }

  resume(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setVolume(v: number): void {
    this._volume = Math.max(0, Math.min(1, v));
    if (this.gainNode) {
      this.gainNode.gain.value = this._volume;
    }
  }

  // ---------------------------------------------------------------------------
  // Procedural sound generation
  // ---------------------------------------------------------------------------

  private fillWhiteNoise(data: Float32Array): void {
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  private fillBrownNoise(data: Float32Array): void {
    let val = 0;
    for (let i = 0; i < data.length; i++) {
      val += (Math.random() * 2 - 1) * 0.02;
      val = Math.max(-1, Math.min(1, val));
      data[i] = val * 0.3;
    }
  }

  private fillRain(data: Float32Array): void {
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    // Moving average filter — softens high frequencies
    for (let i = 1; i < data.length; i++) {
      data[i] = (data[i] + data[i - 1]) * 0.5;
    }
  }
}
