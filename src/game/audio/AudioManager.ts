/**
 * AudioManager procedural leve em WebAudio (SV-017).
 * - Trilha em camadas: base cálida de violão/piano elétrico + camada percussiva sutil
 *   que entra quando o Ritmo da Microárea >= 1.5.
 * - SFX táteis (carimbo, clique do tablet, foco limpo, porta, latido, café/água).
 * - Totalmente seguro em navegadores headless (Playwright) sem arquivos externos quebrados.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private muted = false;
  private rhythmLevel = 1.0;
  private musicVolume = 0.7;
  private sfxVolume = 0.85;
  private musicTimer: number | null = null;
  private stepIndex = 0;

  // Acordes suaves de MPB/Bossa brasileira (Dmaj7 -> Bm7 -> Em7 -> A7)
  private readonly chords: readonly number[][] = [
    [293.66, 369.99, 440.0, 554.37],
    [246.94, 293.66, 369.99, 440.0],
    [329.63, 392.0, 493.88, 587.33],
    [220.0, 277.18, 329.63, 392.0],
  ];

  public unlockAndStartMusic(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }
    if (this.musicTimer === null) {
      this.musicTimer = window.setInterval(() => this.playMusicBeat(), 650);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted && this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    } else if (!this.muted) {
      this.unlockAndStartMusic();
    }
    return this.muted;
  }

  public setRhythmMultiplier(rhythm: number): void {
    this.rhythmLevel = rhythm;
  }

  public setMusicVolume(volume: number): void {
    this.musicVolume = Math.max(0, Math.min(1, volume));
  }

  public setSfxVolume(volume: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
  }

  public playSfx(
    kind: 'click' | 'stamp' | 'success' | 'error' | 'door' | 'bark' | 'water' | 'clap',
  ): void {
    if (this.muted || this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const v = this.sfxVolume;
    if (kind === 'click') {
      this.tone(ctx, 520, 'triangle', 0.04, 0.05 * v, now);
    } else if (kind === 'stamp') {
      this.tone(ctx, 140, 'square', 0.07, 0.09 * v, now);
      this.tone(ctx, 440, 'triangle', 0.08, 0.06 * v, now + 0.05);
    } else if (kind === 'success') {
      this.tone(ctx, 440, 'triangle', 0.09, 0.07 * v, now);
      this.tone(ctx, 554.37, 'triangle', 0.09, 0.07 * v, now + 0.07);
      this.tone(ctx, 659.25, 'triangle', 0.14, 0.08 * v, now + 0.14);
    } else if (kind === 'error') {
      this.tone(ctx, 220, 'sawtooth', 0.1, 0.05 * v, now);
      this.tone(ctx, 185, 'sawtooth', 0.12, 0.05 * v, now + 0.09);
    } else if (kind === 'door') {
      this.tone(ctx, 260, 'sine', 0.08, 0.05 * v, now);
      this.tone(ctx, 320, 'sine', 0.08, 0.04 * v, now + 0.06);
    } else if (kind === 'bark') {
      this.tone(ctx, 310, 'sawtooth', 0.06, 0.06 * v, now);
      this.tone(ctx, 210, 'sawtooth', 0.07, 0.05 * v, now + 0.07);
    } else if (kind === 'water') {
      this.tone(ctx, 600, 'sine', 0.06, 0.05 * v, now);
      this.tone(ctx, 780, 'sine', 0.07, 0.04 * v, now + 0.05);
    } else if (kind === 'clap') {
      this.clapBurst(ctx, 0.09 * v, now);
      this.clapBurst(ctx, 0.095 * v, now + 0.13);
      this.clapBurst(ctx, 0.085 * v, now + 0.26);
    }
  }

  private clapBurst(ctx: AudioContext, gainLevel: number, startTime: number): void {
    const duration = 0.065;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      const env = Math.pow(1 - i / sampleCount, 2.6);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150, startTime);
    filter.Q.setValueAtTime(1.4, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainLevel, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(startTime);
    source.stop(startTime + duration + 0.01);
  }

  private playMusicBeat(): void {
    if (this.muted || this.musicVolume <= 0.01 || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const chordIdx = Math.floor(this.stepIndex / 4) % this.chords.length;
    const noteIdx = this.stepIndex % 4;
    const chord = this.chords[chordIdx];
    const freq = chord?.[noteIdx];
    if (freq) {
      // Camada base: violão / Rhodes suave
      this.tone(this.ctx, freq, 'triangle', 0.24, 0.028 * this.musicVolume, now);
    }
    // Camada de Ritmo da Microárea: pandeiro/percussão discreta quando Ritmo >= 1.5
    if (this.rhythmLevel >= 1.5 && this.stepIndex % 2 === 0) {
      this.tone(this.ctx, noteIdx === 0 ? 180 : 920, 'sine', 0.03, 0.024 * this.musicVolume, now);
    }
    this.stepIndex += 1;
  }

  private tone(
    ctx: AudioContext,
    freq: number,
    type: OscillatorType,
    durationSec: number,
    gainLevel: number,
    startTime: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(gainLevel, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.02);
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      this.ctx = new AudioCtx();
    } catch {
      return null;
    }
    return this.ctx;
  }
}
