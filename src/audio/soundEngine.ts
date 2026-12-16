/**
 * Tactical Web Audio & Voice Synthesizer
 * Generates all game sound effects procedurally with zero external dependencies.
 */
import { getAudioOutputGains, normalizeAudioVolume } from "./audioUtils.js";
import { attachAudioLifecycle } from "./audioLifecycle.js";

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicScene: 'title' | 'gameplay' = 'title';
  private musicDesired = false;
  private hostBackgrounded = false;
  private audioLifecycleCleanup: (() => void) | null = null;
  private musicStep = 0;
  private isMuted: boolean = false;
  private masterVol: number = 0.8;
  private sfxVol: number = 0.85;

  private installAudioLifecycle() {
    if (this.audioLifecycleCleanup || typeof window === 'undefined' || typeof document === 'undefined') return;
    this.audioLifecycleCleanup = attachAudioLifecycle({
      windowRef: window,
      documentRef: document,
      shouldResumeMusic: () => this.musicDesired,
      stopAudio: () => {
        this.hostBackgrounded = true;
        this.stopMusicTimer();
        // Silence already-scheduled short notes as well as the timer. AudioContext
        // time can freeze while suspended, so old nodes must stay inaudible if
        // the user stops music before the next foreground resume.
        if (this.musicGain && this.ctx) this.musicGain.gain.setValueAtTime(0, this.ctx.currentTime);
        if (this.sfxGain && this.ctx) this.sfxGain.gain.setValueAtTime(0, this.ctx.currentTime);
        try { window.speechSynthesis?.cancel(); } catch { /* speech fallback */ }
        if (this.ctx?.state === 'running') void this.ctx.suspend().catch(() => undefined);
      },
      onForeground: () => {
        this.hostBackgrounded = false;
        // Detach pre-background one-shot nodes so they cannot play on resume.
        this.resetSfxBus();
      },
      resumeMusic: () => this.startMusic(this.musicScene),
    });
  }

  /** Replace the SFX bus; old scheduled nodes remain attached to a silent bus. */
  private resetSfxBus() {
    if (!this.ctx || !this.masterGain) return;
    try { this.sfxGain?.disconnect(); } catch { /* already detached */ }
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.setValueAtTime(this.hostBackgrounded ? 0 : this.sfxVol, this.ctx.currentTime);
    this.sfxGain.connect(this.masterGain);
  }

  /** Replace the music bus so previously scheduled notes cannot leak into a new track. */
  private resetMusicBus() {
    if (!this.ctx || !this.masterGain) return;
    try { this.musicGain?.disconnect(); } catch { /* already detached */ }
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.setValueAtTime(this.isMuted || !this.musicDesired || this.hostBackgrounded ? 0 : 0.055, this.ctx.currentTime);
    this.musicGain.connect(this.masterGain);
  }

  private initContext() {
    // Do not create/resume an AudioContext while the host is backgrounded.
    // This also protects SFX paths, not just the music scheduler.
    if (this.hostBackgrounded || (typeof document !== 'undefined' && document.visibilityState === 'hidden')) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.masterGain.connect(this.ctx.destination);
        this.sfxGain.connect(this.masterGain);
        this.musicGain.gain.value = this.isMuted ? 0 : 0.055;
        this.musicGain.connect(this.masterGain);
        this.updateVolumes(this.masterVol, this.sfxVol);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
  }

  /** Start the original 16-bit tactical soundtrack at a deliberately low mix level. */
  public startMusic(scene: 'title' | 'gameplay') {
    this.musicScene = scene;
    this.musicDesired = true;
    this.installAudioLifecycle();
    // pagehide can fire before visibilityState changes; do not restart audio
    // until the host's pageshow/visible transition is observed.
    if (this.hostBackgrounded || (typeof document !== 'undefined' && document.visibilityState === 'hidden')) return;
    this.initContext();
    if (!this.ctx || !this.musicGain) return;
    this.musicStep = 0;
    this.resetMusicBus();
    if (this.musicTimer !== null) window.clearInterval(this.musicTimer);
    const title = [392, 493.88, 587.33, 698.46, 783.99, 698.46, 587.33, 493.88,
      440, 523.25, 659.25, 783.99, 698.46, 587.33, 493.88, 392];
    const gameplay = [146.83, 196, 220, 293.66, 261.63, 220, 196, 164.81,
      146.83, 174.61, 220, 261.63, 220, 196, 174.61, 146.83];
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.isMuted || this.ctx.state !== 'running') return;
      const notes = this.musicScene === 'title' ? title : gameplay;
      const step = this.musicStep++ % notes.length;
      const now = this.ctx.currentTime;
      const note = notes[step];
      const lead = this.ctx.createOscillator();
      const leadGain = this.ctx.createGain();
      lead.type = 'square';
      lead.frequency.setValueAtTime(note, now);
      leadGain.gain.setValueAtTime(0.0001, now);
      leadGain.gain.linearRampToValueAtTime(0.028, now + 0.012);
      leadGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      lead.connect(leadGain); leadGain.connect(this.musicGain);
      lead.start(now); lead.stop(now + 0.27);
      if (step % 2 === 0) {
        const bass = this.ctx.createOscillator();
        const bassGain = this.ctx.createGain();
        bass.type = 'triangle';
        bass.frequency.setValueAtTime(note / 2, now);
        bassGain.gain.setValueAtTime(0.0001, now);
        bassGain.gain.linearRampToValueAtTime(0.022, now + 0.01);
        bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
        bass.connect(bassGain); bassGain.connect(this.musicGain);
        bass.start(now); bass.stop(now + 0.34);
      }
    }, 300);
  }

  private stopMusicTimer() {
    if (this.musicTimer !== null && typeof window !== 'undefined') window.clearInterval(this.musicTimer);
    this.musicTimer = null;
  }

  public stopMusic() {
    this.musicDesired = false;
    this.stopMusicTimer();
    if (this.musicGain && this.ctx) this.musicGain.gain.setValueAtTime(0, this.ctx.currentTime);
  }

  public updateVolumes(master: number, sfx: number) {
    const gains = getAudioOutputGains(master, sfx, this.isMuted, this.hostBackgrounded, this.masterVol, this.sfxVol);
    this.masterVol = gains.normalizedMaster;
    this.sfxVol = gains.normalizedSfx;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(gains.master, this.ctx.currentTime);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(gains.sfx, this.ctx.currentTime);
    }
  }

  public setMute(mute: boolean) {
    this.isMuted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(mute || this.hostBackgrounded ? 0 : this.masterVol, this.ctx.currentTime);
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(mute || !this.musicDesired || this.hostBackgrounded ? 0 : 0.055, this.ctx.currentTime);
    }
  }

  /**
   * Powerful tactical explosion sound with white noise burst and deep resonant body
   */
  public playExplosion(intensity: number = 1.0) {
    try {
      this.initContext();
      if (this.hostBackgrounded || !this.ctx || !this.sfxGain) return;

      const now = this.ctx.currentTime;
      // Bound caller-supplied intensity so overlapping cinematic blasts do
      // not create excessive peak gain or unbounded audio-buffer work.
      const safeIntensity = Number.isFinite(intensity)
        ? Math.max(0.25, Math.min(2.5, intensity))
        : 1.0;
      const duration = 0.8 + safeIntensity * 0.9;

      // 1. Noise buffer for explosion crunch
      const bufferSize = this.ctx.sampleRate * duration;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.25));
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      // Lowpass filter for deep blast
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(450 * safeIntensity, now);
      filter.frequency.exponentialRampToValueAtTime(40, now + duration);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(Math.min(0.7 * safeIntensity, 0.85), now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.sfxGain);

      noise.start(now);
      noise.stop(now + duration);

      // 2. Sub-bass punch oscillator
      const subOsc = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(140 * safeIntensity, now);
      subOsc.frequency.exponentialRampToValueAtTime(32, now + 0.4);

      subGain.gain.setValueAtTime(Math.min(0.9 * safeIntensity, 0.95), now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

      subOsc.connect(subGain);
      subGain.connect(this.sfxGain);

      subOsc.start(now);
      subOsc.stop(now + 0.5);
    } catch {
      // Audio fallback silent
    }
  }

  /**
   * Jet aircraft fast flyby swoosh
   */
  public playJetFlyby() {
    try {
      this.initContext();
      if (this.hostBackgrounded || !this.ctx || !this.sfxGain) return;

      const now = this.ctx.currentTime;
      const duration = 1.4;

      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      filter.type = 'bandpass';
      filter.Q.value = 3;

      // Doppler shift effect
      filter.frequency.setValueAtTime(350, now);
      filter.frequency.linearRampToValueAtTime(1200, now + 0.6);
      filter.frequency.exponentialRampToValueAtTime(250, now + duration);

      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.35, now + 0.55);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + duration);
    } catch {
      // Audio fallback
    }
  }

  /**
   * Tactical salvage / bounty collection chime
   */
  public playLootChime(rarity: 'common' | 'rare' | 'legendary' | 'mythic') {
    try {
      this.initContext();
      if (this.hostBackgrounded || !this.ctx || !this.sfxGain) return;

      const now = this.ctx.currentTime;
      const frequencies = rarity === 'mythic' ? [523.25, 659.25, 783.99, 1046.50] :
                          rarity === 'legendary' ? [440, 554.37, 659.25] :
                          rarity === 'rare' ? [392, 493.88] : [330];

      frequencies.forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);

        gain.gain.setValueAtTime(0.25, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.9);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.9);
      });
    } catch {
      // Audio fallback
    }
  }

  /**
   * Cash pickup / reward register ring
   */
  public playCashEarned() {
    try {
      this.initContext();
      if (this.hostBackgrounded || !this.ctx || !this.sfxGain) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(987.77, now); // B5
      osc.frequency.setValueAtTime(1318.51, now + 0.08); // E6

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + 0.35);
    } catch {
      // Audio fallback
    }
  }

  /**
   * Thunder Bomb alarm siren / reactor forge launch klaxon
   */
  public playThunderAlarm() {
    try {
      this.initContext();
      if (this.hostBackgrounded || !this.ctx || !this.sfxGain) return;

      const now = this.ctx.currentTime;
      const duration = 2.4;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      // Siren pitch cycle
      for (let t = 0; t < duration; t += 0.6) {
        osc.frequency.setValueAtTime(440, now + t);
        osc.frequency.linearRampToValueAtTime(880, now + t + 0.3);
        osc.frequency.linearRampToValueAtTime(440, now + t + 0.6);
      }

      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + duration);
    } catch {
      // Audio fallback
    }
  }

  /**
   * Tactical radio squelch / confirm beep
   */
  public playRadioClick() {
    try {
      this.initContext();
      if (this.hostBackgrounded || !this.ctx || !this.sfxGain) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(1400, now);
      osc.frequency.setValueAtTime(1800, now + 0.03);

      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + 0.09);
    } catch {
      // Audio fallback
    }
  }


  /** Short metallic ram/collision thud (jsfxr-style, synthesized: no sample files). */
  public playRamImpact(intensity: number = 1.0) {
    try {
      this.initContext();
      if (this.hostBackgrounded || !this.ctx || !this.sfxGain) return;
      const now = this.ctx.currentTime;
      const safeIntensity = Number.isFinite(intensity)
        ? Math.max(0.25, Math.min(2.0, intensity))
        : 1.0;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(180 * safeIntensity, now);
      osc.frequency.exponentialRampToValueAtTime(45, now + 0.22);
      gain.gain.setValueAtTime(Math.min(0.5 * safeIntensity, 0.85), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain); gain.connect(this.sfxGain);
      osc.start(now); osc.stop(now + 0.25);
    } catch { /* Audio fallback */ }
  }

  /** Two-tone hull-critical alarm. */
  public playHullAlarm() {
    try {
      this.initContext();
      if (this.hostBackgrounded || !this.ctx || !this.sfxGain) return;
      const now = this.ctx.currentTime;
      [0, 0.18].forEach((off, i) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(i ? 660 : 880, now + off);
        gain.gain.setValueAtTime(0.08, now + off);
        gain.gain.exponentialRampToValueAtTime(0.001, now + off + 0.16);
        osc.connect(gain); gain.connect(this.sfxGain!);
        osc.start(now + off); osc.stop(now + off + 0.16);
      });
    } catch { /* Audio fallback */ }
  }

  /** Rising three-note victory fanfare. */
  public playVictoryFanfare() {
    try {
      this.initContext();
      if (this.hostBackgrounded || !this.ctx || !this.sfxGain) return;
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.14);
        gain.gain.setValueAtTime(0.18, now + i * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.45);
        osc.connect(gain); gain.connect(this.sfxGain!);
        osc.start(now + i * 0.14); osc.stop(now + i * 0.14 + 0.45);
      });
    } catch { /* Audio fallback */ }
  }

  /**
   * Direct Commander Voice Dispatch using Web Speech API
   */
  public speakCommanderOrder(text: string, enabled: boolean = true, volume: number = 0.9) {
    if (this.hostBackgrounded || (typeof document !== 'undefined' && document.visibilityState === 'hidden') || !enabled || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel(); // Cancel any ongoing speech
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.05; // Confident, brisk delivery
      utterance.pitch = 0.88; // Lower commander tone
      utterance.volume = volume;

      const voices = window.speechSynthesis.getVoices();
      // Look for authoritative English voices
      const preferredVoice = voices.find(v => 
        v.lang.startsWith('en') && 
        (v.name.includes('David') || v.name.includes('Male') || v.name.includes('Natural') || v.name.includes('US'))
      );
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      window.speechSynthesis.speak(utterance);
    } catch {
      // Speech fallback
    }
  }
}

export const soundEngine = new SoundEngine();