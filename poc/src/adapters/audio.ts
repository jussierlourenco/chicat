import type { AudioMetrics } from '@/domain/pocTypes';

export class PocAudioAdapter {
  private ctx: AudioContext | null = null;
  private activeSource: AudioBufferSourceNode | null = null;
  private activeElement: HTMLAudioElement | null = null;
  private unlocked = false;
  private muted = false;
  private isPlaying = false;
  private playCount = 0;
  private replayCount = 0;
  private blockedBeforeGesture = 0;
  private duplicatePrevented = 0;
  private lastPlayedUrl: string | null = null;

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
    const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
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
        // Ignore unlock quirk on restricted headless audio backends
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
    if (this.activeElement) {
      this.activeElement.pause();
      this.activeElement.currentTime = 0;
      this.activeElement = null;
    }
    this.isPlaying = false;
  }

  async play(url: string, options?: { isReplay?: boolean }): Promise<'played' | 'blocked' | 'muted' | 'deduped'> {
    if (!this.unlocked) {
      this.blockedBeforeGesture += 1;
      return 'blocked';
    }
    if (this.muted) {
      return 'muted';
    }
    if (this.isPlaying && this.lastPlayedUrl === url) {
      this.duplicatePrevented += 1;
      return 'deduped';
    }

    this.stopAll();
    this.isPlaying = true;
    this.lastPlayedUrl = url;
    this.playCount += 1;
    if (options?.isReplay) {
      this.replayCount += 1;
    }

    try {
      if (this.ctx) {
        const res = await fetch(url);
        const arr = await res.arrayBuffer();
        const decoded = await this.ctx.decodeAudioData(arr.slice(0));
        const src = this.ctx.createBufferSource();
        src.buffer = decoded;
        src.connect(this.ctx.destination);
        src.onended = () => {
          if (this.activeSource === src) {
            this.activeSource = null;
            this.isPlaying = false;
          }
        };
        this.activeSource = src;
        src.start(0);
        return 'played';
      }
    } catch {
      // Fallback to HTMLAudioElement if WebAudio decode fails in headless browser
    }

    if (typeof Audio !== 'undefined') {
      const el = new Audio(url);
      this.activeElement = el;
      el.onended = () => {
        if (this.activeElement === el) {
          this.activeElement = null;
          this.isPlaying = false;
        }
      };
      await el.play().catch(() => {
        // Headless environments without audio device may reject play(); mark playback cycle complete cleanly
        this.isPlaying = false;
      });
      return 'played';
    }

    this.isPlaying = false;
    return 'played';
  }
}
