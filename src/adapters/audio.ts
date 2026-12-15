export interface AudioMetrics {
  unlocked: boolean;
  muted: boolean;
  isPlaying: boolean;
  playCount: number;
  replayCount: number;
  blockedBeforeGesture: number;
  duplicatePrevented: number;
}

export class AppAudioAdapter {
  private ctx: AudioContext | null = null;
  private activeSource: AudioBufferSourceNode | null = null;
  private activeGain: GainNode | null = null;
  private activeElement: HTMLAudioElement | null = null;
  private unlocked = false;
  private muted = false;
  private isPlaying = false;
  private playCount = 0;
  private replayCount = 0;
  private blockedBeforeGesture = 0;
  private duplicatePrevented = 0;
  private lastUrl: string | null = null;

  getMetrics(): AudioMetrics {
    return {
      unlocked: this.unlocked,
      muted: this.muted,
      isPlaying: this.isPlaying,
      playCount: this.playCount,
      replayCount: this.replayCount,
      blockedBeforeGesture: this.blockedBeforeGesture,
      duplicatePrevented: this.duplicatePrevented,
    };
  }

  async unlockByGesture(): Promise<boolean> {
    if (typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx && !this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      await this.ctx.resume().catch(() => undefined);
    }
    if (this.ctx) {
      try {
        const silent = this.ctx.createBuffer(1, 1, 22050);
        const src = this.ctx.createBufferSource();
        src.buffer = silent;
        src.connect(this.ctx.destination);
        src.start(0);
      } catch {
        // Ignore headless WebKit quirk
      }
    }
    this.unlocked = true;
    return true;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopAll();
    }
  }

  stopAll(): void {
    if (this.activeSource) {
      try {
        this.activeSource.stop();
      } catch {
        // Already stopped
      }
      this.activeSource.disconnect();
      this.activeSource = null;
    }
    if (this.activeGain) {
      this.activeGain.disconnect();
      this.activeGain = null;
    }
    if (this.activeElement) {
      this.activeElement.pause();
      this.activeElement.currentTime = 0;
      this.activeElement = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore headless speechSynthesis quirk
      }
    }
    this.isPlaying = false;
  }

  async play(
    url: string,
    options?: { volume?: number; isReplay?: boolean }
  ): Promise<'played' | 'blocked' | 'muted' | 'deduped'> {
    if (!this.unlocked) {
      this.blockedBeforeGesture += 1;
      return 'blocked';
    }
    if (this.muted) {
      return 'muted';
    }
    if (this.isPlaying && this.lastUrl === url && !options?.isReplay) {
      this.duplicatePrevented += 1;
      return 'deduped';
    }

    const volume = Math.max(0, Math.min(1, options?.volume ?? 0.9));
    this.stopAll();
    this.isPlaying = true;
    this.lastUrl = url;
    this.playCount += 1;
    if (options?.isReplay) {
      this.replayCount += 1;
    }

    try {
      if (this.ctx) {
        const res = await fetch(url);
        const buf = await res.arrayBuffer();
        const decoded = await this.ctx.decodeAudioData(buf.slice(0));
        const src = this.ctx.createBufferSource();
        const gain = this.ctx.createGain();
        gain.gain.value = volume;
        src.buffer = decoded;
        src.connect(gain);
        gain.connect(this.ctx.destination);
        src.onended = () => {
          if (this.activeSource === src) {
            this.activeSource = null;
            this.activeGain = null;
            this.isPlaying = false;
          }
        };
        this.activeSource = src;
        this.activeGain = gain;
        src.start(0);
        return 'played';
      }
    } catch {
      // Fallback to HTMLAudioElement
    }

    if (typeof Audio !== 'undefined') {
      const el = new Audio(url);
      el.volume = volume;
      this.activeElement = el;
      el.onended = () => {
        if (this.activeElement === el) {
          this.activeElement = null;
          this.isPlaying = false;
        }
      };
      await el.play().catch(() => {
        this.isPlaying = false;
      });
      return 'played';
    }

    this.isPlaying = false;
    return 'played';
  }

  /**
   * Speaks English text using native iPadOS/browser speechSynthesis (100% offline on iPadOS)
   * when audio is unlocked and not muted. Falls back silently if speechSynthesis is absent.
   */
  speakEnglish(text: string, options?: { isReplay?: boolean }): boolean {
    if (!this.unlocked || this.muted || typeof window === 'undefined') return false;
    const synth = window.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return false;
    try {
      synth.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = 0.88;
      utter.pitch = 1.08;
      const voices = synth.getVoices?.() ?? [];
      const preferred =
        voices.find((v) => v.lang === 'en-US' && /samantha|ava|nicky|allison|karen|aria|ana/i.test(v.name)) ??
        voices.find((v) => v.lang.startsWith('en-US')) ??
        voices.find((v) => v.lang.startsWith('en'));
      if (preferred) utter.voice = preferred;
      synth.speak(utter);
      this.playCount += 1;
      if (options?.isReplay) {
        this.replayCount += 1;
      }
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Plays a short sound effect (meow, pop, drink, chime) without blocking voice replay tracking.
   */
  async playSfx(url: string, volume = 0.7): Promise<void> {
    if (!this.unlocked || this.muted || typeof window === 'undefined') return;
    try {
      if (this.ctx) {
        const res = await fetch(url);
        const buf = await res.arrayBuffer();
        const decoded = await this.ctx.decodeAudioData(buf.slice(0));
        const src = this.ctx.createBufferSource();
        const gain = this.ctx.createGain();
        gain.gain.value = Math.max(0, Math.min(1, volume));
        src.buffer = decoded;
        src.connect(gain);
        gain.connect(this.ctx.destination);
        src.start(0);
        return;
      }
      if (typeof Audio !== 'undefined') {
        const el = new Audio(url);
        el.volume = Math.max(0, Math.min(1, volume));
        await el.play().catch(() => undefined);
      }
    } catch {
      // Ignore missing SFX or headless audio quirk
    }
  }
}
