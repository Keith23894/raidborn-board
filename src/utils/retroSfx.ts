class RetroSfx {
  private enabled = true;
  private ctx: AudioContext | null = null;

  public setEnabled(val: boolean) {
    this.enabled = val;
  }

  public isEnabled() {
    return this.enabled;
  }

  private getCtx(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx?.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, duration: number, type: OscillatorType = 'square', gainVal = 0.04, delay = 0) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
    gain.gain.setValueAtTime(gainVal, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + duration);
  }

  click() {
    this.tone(540, 0.045, 'square', 0.03);
  }

  add() {
    this.tone(440, 0.06, 'square', 0.035, 0);
    this.tone(660, 0.08, 'square', 0.035, 0.055);
  }

  connect() {
    this.tone(330, 0.05, 'triangle', 0.05, 0);
    this.tone(494, 0.05, 'triangle', 0.05, 0.05);
    this.tone(659, 0.09, 'triangle', 0.05, 0.1);
  }

  exportOk() {
    this.tone(523, 0.07, 'square', 0.035, 0);
    this.tone(659, 0.07, 'square', 0.035, 0.07);
    this.tone(784, 0.07, 'square', 0.035, 0.14);
    this.tone(1046, 0.16, 'square', 0.035, 0.21);
  }

  delete() {
    this.tone(240, 0.07, 'sawtooth', 0.03, 0);
    this.tone(160, 0.1, 'sawtooth', 0.03, 0.06);
  }
}

export const retroSfx = new RetroSfx();
