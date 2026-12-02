export type SoundKind =
  | 'move'
  | 'capture'
  | 'check'
  | 'castle'
  | 'promote'
  | 'blunder'
  | 'success'
  | 'gameEnd';

class SoundManager {
  private ctx: AudioContext | null = null;
  private enabled = true;

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  play(kind: SoundKind) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    switch (kind) {
      case 'move':
        this.woodTap(ctx, now, 185, 0.08, 0.14);
        break;
      case 'capture':
        this.woodTap(ctx, now, 130, 0.09, 0.18);
        this.noiseSnap(ctx, now, 0.045, 0.12);
        break;
      case 'castle':
        this.woodTap(ctx, now, 185, 0.07, 0.13);
        this.woodTap(ctx, now + 0.075, 165, 0.07, 0.12);
        break;
      case 'check':
        this.woodTap(ctx, now, 220, 0.07, 0.13);
        this.tone(ctx, now, 587.33, 0.14, 0.08, 'triangle');
        break;
      case 'promote':
        this.tone(ctx, now, 440, 0.1, 0.09, 'triangle');
        this.tone(ctx, now + 0.08, 659.25, 0.16, 0.1, 'triangle');
        break;
      case 'blunder':
        this.tone(ctx, now, 260, 0.14, 0.08, 'sawtooth');
        this.tone(ctx, now + 0.09, 196, 0.2, 0.08, 'sawtooth');
        break;
      case 'success':
        this.tone(ctx, now, 523.25, 0.11, 0.09, 'sine');
        this.tone(ctx, now + 0.09, 659.25, 0.16, 0.1, 'sine');
        this.tone(ctx, now + 0.18, 783.99, 0.22, 0.1, 'sine');
        break;
      case 'gameEnd':
        this.tone(ctx, now, 392.0, 0.14, 0.09, 'triangle');
        this.tone(ctx, now + 0.12, 523.25, 0.28, 0.11, 'triangle');
        break;
    }
  }

  private woodTap(
    ctx: AudioContext,
    startTime: number,
    freq: number,
    duration: number,
    gainVal: number
  ) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    osc.frequency.exponentialRampToValueAtTime(55, startTime + duration);

    gain.gain.setValueAtTime(gainVal, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }

  private noiseSnap(ctx: AudioContext, startTime: number, duration: number, gainVal: number) {
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1100;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(startTime);
  }

  private tone(
    ctx: AudioContext,
    startTime: number,
    freq: number,
    duration: number,
    gainVal: number,
    type: OscillatorType
  ) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(gainVal, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }
}

export const soundManager = new SoundManager();
