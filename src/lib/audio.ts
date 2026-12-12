class ArenaAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.muted = window.localStorage.getItem('brainarena_muted') === '1';
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('brainarena_muted', this.muted ? '1' : '0');
    }
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(freq: number, durationSec: number, type: OscillatorType = 'sine', gainVal = 0.06, delaySec = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public playFlip() {
    this.playTone(420, 0.08, 'triangle', 0.05);
  }

  public playMove() {
    this.playTone(320, 0.06, 'sine', 0.045);
  }

  public playMatch() {
    this.playTone(523.25, 0.12, 'triangle', 0.07, 0);
    this.playTone(659.25, 0.16, 'triangle', 0.07, 0.06);
  }

  public playError() {
    this.playTone(190, 0.16, 'sawtooth', 0.045, 0);
    this.playTone(150, 0.18, 'sawtooth', 0.04, 0.08);
  }

  public playNode(index: number) {
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
    const freq = scale[index % scale.length];
    this.playTone(freq, 0.18, 'sine', 0.07);
  }

  public playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, 'triangle', 0.075, idx * 0.08);
    });
  }
}

export const arenaAudio = new ArenaAudioEngine();
