import {
  AudioPreferencesStore,
  createBrowserAudioPreferencesStore,
} from './audioPreferences.js';
import type { RegionId } from './islandRegions.js';
import type { YueInstrument } from '../minigames/yue/yueMusicLogic.js';

export type BgmTrackId =
  | 'title'
  | 'island_naga'
  | 'island_fenghuang'
  | 'island_gui'
  | 'island_qilin'
  | 'minigame'
  | 'boss_duel'
  | 'ending'
  | 'silent';

export type SfxId =
  | 'menu_hover'
  | 'menu_click'
  | 'dialogue_blip'
  | 'step'
  | 'dash'
  | 'collect'
  | 'secret'
  | 'win'
  | 'lose'
  | 'dragon_transform'
  | 'form_switch'
  | 'hit_light'
  | 'hit_heavy'
  | 'block'
  | 'dash_warn'
  | 'ultimate'
  | 'ko';

interface BrowserAudioWindow {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
  addEventListener?: (
    type: string,
    listener: () => void,
    options?: { passive?: boolean; capture?: boolean },
  ) => void;
}

interface TrackStep {
  readonly lead?: number; // Hz (0 or undefined = rest)
  readonly harmony?: number; // Hz
  readonly bass?: number; // Hz
  readonly accent?: boolean;
}

interface BgmTrackDefinition {
  readonly stepMs: number;
  readonly leadWave: OscillatorType;
  readonly harmonyWave: OscillatorType;
  readonly bassWave: OscillatorType;
  readonly leadGain: number;
  readonly harmonyGain: number;
  readonly bassGain: number;
  readonly steps: readonly TrackStep[];
}

// Musical note frequencies (Hz) — Warm C/D/G pentatonic scales for 16-bit island atmosphere.
const N = {
  G2: 98.0,
  A2: 110.0,
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  G3: 196.0,
  A3: 220.0,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  G4: 392.0,
  A4: 440.0,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  G5: 783.99,
  A5: 880.0,
  C6: 1046.5,
} as const;

// Pentatonic pitches used by Yue (Guqin & Bronze Bell / Bianzhong)
const GUQIN_FREQUENCIES: readonly number[] = [N.C4, N.D4, N.E4, N.G4, N.A4];
const BELL_FREQUENCIES: readonly number[] = [N.G4, N.A4, N.C5, N.D5, N.E5];

const BGM_TRACKS: Readonly<Record<Exclude<BgmTrackId, 'silent'>, BgmTrackDefinition>> = {
  // Warm, cozy Stardew-Valley-inspired pentatonic morning theme for Title Screen
  title: {
    stepMs: 280,
    leadWave: 'triangle',
    harmonyWave: 'sine',
    bassWave: 'triangle',
    leadGain: 0.16,
    harmonyGain: 0.08,
    bassGain: 0.12,
    steps: [
      { lead: N.E5, harmony: N.C4, bass: N.C3, accent: true },
      { harmony: N.G4 },
      { lead: N.G5, harmony: N.E4 },
      { lead: N.E5, harmony: N.G4 },
      { lead: N.D5, harmony: N.A3, bass: N.G2, accent: true },
      { harmony: N.D4 },
      { lead: N.C5, harmony: N.G4 },
      { lead: N.D5, harmony: N.E4 },
      { lead: N.E5, harmony: N.C4, bass: N.A2, accent: true },
      { lead: N.G5, harmony: N.E4 },
      { lead: N.A5, harmony: N.C5 },
      { lead: N.G5, harmony: N.E4 },
      { lead: N.E5, harmony: N.D4, bass: N.G2, accent: true },
      { lead: N.D5, harmony: N.G4 },
      { lead: N.C5, harmony: N.E4, bass: N.C3 },
      { harmony: N.G4 },
    ],
  },

  // Wilayah Naga (Long): breezy jade bamboo & flowing turquoise river pentatonic
  island_naga: {
    stepMs: 255,
    leadWave: 'triangle',
    harmonyWave: 'sine',
    bassWave: 'triangle',
    leadGain: 0.14,
    harmonyGain: 0.07,
    bassGain: 0.11,
    steps: [
      { lead: N.G4, harmony: N.E4, bass: N.C3, accent: true },
      { lead: N.A4 },
      { lead: N.C5, harmony: N.G4 },
      { lead: N.D5 },
      { lead: N.E5, harmony: N.C5, bass: N.A2, accent: true },
      { lead: N.D5 },
      { lead: N.C5, harmony: N.G4 },
      { lead: N.A4 },
      { lead: N.G4, harmony: N.D4, bass: N.G2, accent: true },
      { lead: N.E4 },
      { lead: N.G4, harmony: N.C4 },
      { lead: N.A4 },
      { lead: N.C5, harmony: N.E4, bass: N.C3, accent: true },
      { lead: N.A4 },
      { lead: N.G4, harmony: N.D4 },
      {},
    ],
  },

  // Wilayah Burung Hong (Fenghuang): bright, festive flower-garden variation
  island_fenghuang: {
    stepMs: 230,
    leadWave: 'square',
    harmonyWave: 'triangle',
    bassWave: 'triangle',
    leadGain: 0.085,
    harmonyGain: 0.08,
    bassGain: 0.11,
    steps: [
      { lead: N.C5, harmony: N.G4, bass: N.C3, accent: true },
      { lead: N.D5 },
      { lead: N.E5, harmony: N.C5 },
      { lead: N.G5 },
      { lead: N.A5, harmony: N.E5, bass: N.A2, accent: true },
      { lead: N.G5 },
      { lead: N.E5, harmony: N.C5 },
      { lead: N.D5 },
      { lead: N.E5, harmony: N.G4, bass: N.G2, accent: true },
      { lead: N.D5 },
      { lead: N.C5, harmony: N.E4 },
      { lead: N.D5 },
      { lead: N.E5, harmony: N.C5, bass: N.C3, accent: true },
      { lead: N.G5 },
      { lead: N.E5, harmony: N.G4 },
      { lead: N.C5 },
    ],
  },

  // Wilayah Kura-kura (Gui): calm, deeper contemplative marsh & coastal lanterns
  island_gui: {
    stepMs: 315,
    leadWave: 'sine',
    harmonyWave: 'triangle',
    bassWave: 'sine',
    leadGain: 0.15,
    harmonyGain: 0.075,
    bassGain: 0.14,
    steps: [
      { lead: N.A4, harmony: N.E4, bass: N.A2, accent: true },
      {},
      { lead: N.G4, harmony: N.D4 },
      { lead: N.E4 },
      { lead: N.D4, harmony: N.A3, bass: N.G2, accent: true },
      {},
      { lead: N.E4, harmony: N.C4 },
      { lead: N.G4 },
      { lead: N.A4, harmony: N.E4, bass: N.A2, accent: true },
      { lead: N.C5 },
      { lead: N.A4, harmony: N.E4 },
      { lead: N.G4 },
      { lead: N.E4, harmony: N.C4, bass: N.C3, accent: true },
      {},
      { lead: N.D4, harmony: N.A3, bass: N.G2 },
      {},
    ],
  },

  // Wilayah Qilin: serene, noble golden academy terrace
  island_qilin: {
    stepMs: 265,
    leadWave: 'triangle',
    harmonyWave: 'sine',
    bassWave: 'triangle',
    leadGain: 0.145,
    harmonyGain: 0.085,
    bassGain: 0.12,
    steps: [
      { lead: N.D5, harmony: N.A4, bass: N.D3, accent: true },
      { lead: N.E5 },
      { lead: N.G5, harmony: N.D5 },
      { lead: N.E5 },
      { lead: N.D5, harmony: N.A4, bass: N.G2, accent: true },
      { lead: N.C5 },
      { lead: N.A4, harmony: N.E4 },
      { lead: N.C5 },
      { lead: N.D5, harmony: N.A4, bass: N.A2, accent: true },
      { lead: N.E5 },
      { lead: N.G5, harmony: N.D5 },
      { lead: N.A5 },
      { lead: N.G5, harmony: N.D5, bass: N.G2, accent: true },
      { lead: N.E5 },
      { lead: N.D5, harmony: N.A4, bass: N.D3 },
      {},
    ],
  },

  // Energetic 16-bit pentatonic tournament theme for mini-games
  minigame: {
    stepMs: 175,
    leadWave: 'square',
    harmonyWave: 'triangle',
    bassWave: 'triangle',
    leadGain: 0.085,
    harmonyGain: 0.075,
    bassGain: 0.13,
    steps: [
      { lead: N.C5, harmony: N.G4, bass: N.C3, accent: true },
      { lead: N.E5 },
      { lead: N.G5, bass: N.G3 },
      { lead: N.E5 },
      { lead: N.A5, harmony: N.E5, bass: N.A2, accent: true },
      { lead: N.G5 },
      { lead: N.E5, bass: N.E3 },
      { lead: N.D5 },
      { lead: N.C5, harmony: N.G4, bass: N.G2, accent: true },
      { lead: N.D5 },
      { lead: N.E5, bass: N.D3 },
      { lead: N.G5 },
      { lead: N.E5, harmony: N.C5, bass: N.C3, accent: true },
      { lead: N.D5 },
      { lead: N.C5, bass: N.G2 },
      { lead: N.G4 },
    ],
  },

  // Energetic 16-bit martial-honor pentatonic showdown theme for Final Boss Duel
  boss_duel: {
    stepMs: 145,
    leadWave: 'square',
    harmonyWave: 'triangle',
    bassWave: 'triangle',
    leadGain: 0.09,
    harmonyGain: 0.08,
    bassGain: 0.14,
    steps: [
      { lead: N.A4, harmony: N.E4, bass: N.A2, accent: true },
      { lead: N.C5 },
      { lead: N.D5, bass: N.A2 },
      { lead: N.E5, harmony: N.A4 },
      { lead: N.G5, harmony: N.D5, bass: N.G2, accent: true },
      { lead: N.E5 },
      { lead: N.D5, bass: N.G2 },
      { lead: N.C5 },
      { lead: N.A4, harmony: N.E4, bass: N.A2, accent: true },
      { lead: N.E5 },
      { lead: N.A5, harmony: N.E5, bass: N.E3, accent: true },
      { lead: N.G5 },
      { lead: N.E5, harmony: N.C5, bass: N.D3, accent: true },
      { lead: N.D5 },
      { lead: N.C5, harmony: N.G4, bass: N.E3 },
      { lead: N.E5 },
    ],
  },

  // Majestic uplifting pentatonic anthem for the Dragon Gate Ending cutscene
  ending: {
    stepMs: 300,
    leadWave: 'triangle',
    harmonyWave: 'sine',
    bassWave: 'triangle',
    leadGain: 0.17,
    harmonyGain: 0.1,
    bassGain: 0.14,
    steps: [
      { lead: N.C5, harmony: N.G4, bass: N.C3, accent: true },
      { lead: N.D5, harmony: N.G4 },
      { lead: N.E5, harmony: N.C5, bass: N.E3, accent: true },
      { lead: N.G5, harmony: N.C5 },
      { lead: N.A5, harmony: N.E5, bass: N.A2, accent: true },
      { harmony: N.C5 },
      { lead: N.G5, harmony: N.D5, bass: N.G2, accent: true },
      { lead: N.E5, harmony: N.C5 },
      { lead: N.D5, harmony: N.A4, bass: N.D3, accent: true },
      { lead: N.E5, harmony: N.A4 },
      { lead: N.G5, harmony: N.D5, bass: N.G2, accent: true },
      { lead: N.A5, harmony: N.E5 },
      { lead: N.C6, harmony: N.G5, bass: N.C3, accent: true },
      { harmony: N.E5 },
      { lead: N.G5, harmony: N.C5, bass: N.G2 },
      { lead: N.E5, harmony: N.C5, bass: N.C3 },
    ],
  },
};

export function regionToBgmTrack(regionId: RegionId): BgmTrackId {
  switch (regionId) {
    case 'naga':
      return 'island_naga';
    case 'fenghuang':
      return 'island_fenghuang';
    case 'gui':
      return 'island_gui';
    case 'qilin':
      return 'island_qilin';
  }
}

export class AudioManager {
  private readonly prefsStore: AudioPreferencesStore;
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private unlocked = false;
  private unlockListenersBound = false;

  private currentTrack: BgmTrackId = 'silent';
  private stepIndex = 0;
  private bgmTimer: ReturnType<typeof setInterval> | null = null;
  private lastStepSfxAt = 0;
  private muteListeners = new Set<(muted: boolean) => void>();

  constructor(prefsStore?: AudioPreferencesStore) {
    this.prefsStore = prefsStore ?? createBrowserAudioPreferencesStore();
    this.bindAutoUnlockListeners();
  }

  public isMuted(): boolean {
    return this.prefsStore.isMuted();
  }

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  public getCurrentTrack(): BgmTrackId {
    return this.currentTrack;
  }

  public onMuteChange(listener: (muted: boolean) => void): () => void {
    this.muteListeners.add(listener);
    return () => {
      this.muteListeners.delete(listener);
    };
  }

  public setMuted(muted: boolean): boolean {
    const next = this.prefsStore.setMuted(muted);
    this.applyGainSettings();
    if (!next.muted && this.unlocked && this.currentTrack !== 'silent' && !this.bgmTimer) {
      this.startBgmScheduler();
    }
    for (const listener of this.muteListeners) {
      listener(next.muted);
    }
    return next.muted;
  }

  public toggleMuted(): boolean {
    const nextMuted = !this.isMuted();
    if (!nextMuted) {
      this.unlock();
    }
    return this.setMuted(nextMuted);
  }

  public getBgmVolume(): number {
    return this.prefsStore.getBgmVolume();
  }

  public getSfxVolume(): number {
    return this.prefsStore.getSfxVolume();
  }

  public setBgmVolume(volume: number): number {
    const next = this.prefsStore.setBgmVolume(volume);
    this.applyGainSettings();
    return next.bgmVolume;
  }

  public setSfxVolume(volume: number): number {
    const next = this.prefsStore.setSfxVolume(volume);
    this.applyGainSettings();
    return next.sfxVolume;
  }

  /**
   * Safely unlocks/resumes Web Audio after a user gesture without throwing or logging
   * browser autoplay policy errors.
   */
  public unlock(): void {
    this.unlocked = true;
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }
    try {
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {
          // Browser still waiting for a direct gesture; ignore silently.
        });
      }
      this.applyGainSettings();
      if (this.currentTrack !== 'silent' && !this.bgmTimer) {
        this.startBgmScheduler();
      }
    } catch {
      // Fail gracefully in restricted audio contexts.
    }
  }

  public playBgm(track: BgmTrackId): void {
    if (this.currentTrack === track) {
      if (this.unlocked && track !== 'silent' && !this.bgmTimer) {
        this.startBgmScheduler();
      }
      return;
    }

    this.currentTrack = track;
    this.stepIndex = 0;
    this.stopBgmScheduler();

    if (track === 'silent') {
      return;
    }
    if (this.unlocked) {
      this.startBgmScheduler();
    }
  }

  public playRegionBgm(regionId: RegionId): void {
    this.playBgm(regionToBgmTrack(regionId));
  }

  public stopBgm(): void {
    this.currentTrack = 'silent';
    this.stopBgmScheduler();
  }

  public playSfx(sfx: SfxId): void {
    if (this.isMuted() || !this.unlocked) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || ctx.state !== 'running') {
      return;
    }

    const now = ctx.currentTime;
    try {
      switch (sfx) {
        case 'menu_hover':
          this.scheduleTone(ctx, this.sfxGain, 'triangle', 520, 440, now, 0.045, 0.09);
          break;
        case 'menu_click':
          // Crisp warm wooden block click (Stardew-like tactile feel)
          this.scheduleTone(ctx, this.sfxGain, 'triangle', 340, 210, now, 0.055, 0.22);
          this.scheduleTone(ctx, this.sfxGain, 'sine', 680, 520, now + 0.012, 0.045, 0.11);
          break;
        case 'dialogue_blip':
          this.scheduleTone(ctx, this.sfxGain, 'triangle', 460, 520, now, 0.05, 0.12);
          break;
        case 'step': {
          const nowMs = Date.now();
          if (nowMs - this.lastStepSfxAt < 240) {
            return;
          }
          this.lastStepSfxAt = nowMs;
          this.scheduleTone(ctx, this.sfxGain, 'triangle', 175, 130, now, 0.04, 0.07);
          break;
        }
        case 'dash':
          this.scheduleTone(ctx, this.sfxGain, 'sine', 320, 620, now, 0.12, 0.16);
          this.scheduleTone(ctx, this.sfxGain, 'triangle', 480, 760, now + 0.03, 0.09, 0.09);
          break;
        case 'collect':
          this.scheduleTone(ctx, this.sfxGain, 'triangle', N.E5, N.E5, now, 0.08, 0.18);
          this.scheduleTone(ctx, this.sfxGain, 'triangle', N.G5, N.G5, now + 0.07, 0.08, 0.18);
          this.scheduleTone(ctx, this.sfxGain, 'sine', N.C6, N.C6, now + 0.14, 0.18, 0.2);
          break;
        case 'secret':
          this.scheduleTone(ctx, this.sfxGain, 'sine', N.C5, N.C5, now, 0.12, 0.16);
          this.scheduleTone(ctx, this.sfxGain, 'sine', N.E5, N.E5, now + 0.09, 0.12, 0.16);
          this.scheduleTone(ctx, this.sfxGain, 'sine', N.G5, N.G5, now + 0.18, 0.14, 0.18);
          this.scheduleTone(ctx, this.sfxGain, 'triangle', N.C6, N.C6, now + 0.27, 0.3, 0.2);
          break;
        case 'win':
          this.scheduleTone(ctx, this.sfxGain, 'triangle', N.C5, N.C5, now, 0.1, 0.2);
          this.scheduleTone(ctx, this.sfxGain, 'triangle', N.E5, N.E5, now + 0.09, 0.1, 0.2);
          this.scheduleTone(ctx, this.sfxGain, 'triangle', N.G5, N.G5, now + 0.18, 0.12, 0.22);
          this.scheduleTone(ctx, this.sfxGain, 'square', N.C6, N.C6, now + 0.29, 0.34, 0.11);
          this.scheduleTone(ctx, this.sfxGain, 'triangle', N.C6, N.C6, now + 0.29, 0.38, 0.2);
          break;
        case 'lose':
          this.scheduleTone(ctx, this.sfxGain, 'triangle', N.E4, N.E4, now, 0.14, 0.18);
          this.scheduleTone(ctx, this.sfxGain, 'triangle', N.D4, N.D4, now + 0.13, 0.16, 0.16);
          this.scheduleTone(ctx, this.sfxGain, 'sine', N.C4, N.A3, now + 0.28, 0.28, 0.16);
          break;
        case 'dragon_transform': {
          // Rising pentatonic shimmer + resonant bronze bell chord for Dragon ascension
          const climb = [N.C4, N.D4, N.E4, N.G4, N.A4, N.C5, N.E5, N.G5, N.C6];
          climb.forEach((freq, idx) => {
            const t = now + idx * 0.075;
            this.scheduleTone(ctx, this.sfxGain!, 'triangle', freq, freq * 1.02, t, 0.22, 0.17);
            this.scheduleTone(ctx, this.sfxGain!, 'sine', freq * 2, freq * 2, t, 0.16, 0.07);
          });
          // Radiant chord swell at peak
          const peakT = now + climb.length * 0.075;
          this.scheduleTone(ctx, this.sfxGain, 'sine', N.C5, N.C5, peakT, 0.85, 0.18);
          this.scheduleTone(ctx, this.sfxGain, 'sine', N.G5, N.G5, peakT, 0.85, 0.15);
          this.scheduleTone(ctx, this.sfxGain, 'triangle', N.C6, N.C6, peakT, 0.95, 0.16);
          break;
        }
        case 'form_switch':
          this.scheduleTone(ctx, this.sfxGain, 'sine', N.G4, N.C5, now, 0.14, 0.16);
          this.scheduleTone(ctx, this.sfxGain, 'triangle', N.E5, N.G5, now + 0.07, 0.18, 0.16);
          break;
        case 'hit_light':
          this.scheduleTone(ctx, this.sfxGain, 'triangle', 420, 170, now, 0.065, 0.22);
          this.scheduleTone(ctx, this.sfxGain, 'square', 640, 260, now + 0.01, 0.045, 0.08);
          break;
        case 'hit_heavy':
          this.scheduleTone(ctx, this.sfxGain, 'triangle', 260, 88, now, 0.14, 0.28);
          this.scheduleTone(ctx, this.sfxGain, 'square', 480, 150, now, 0.09, 0.12);
          this.scheduleTone(ctx, this.sfxGain, 'sine', N.E5, N.G5, now + 0.02, 0.11, 0.12);
          break;
        case 'block':
          // Crisp jade/bronze chime deflect for Perisai Li guard
          this.scheduleTone(ctx, this.sfxGain, 'sine', N.G5, N.C6, now, 0.1, 0.18);
          this.scheduleTone(ctx, this.sfxGain, 'triangle', N.D5, N.G5, now + 0.015, 0.12, 0.16);
          break;
        case 'dash_warn':
          // Distinct 0.5s telegraph alert shimmer for Rival Natan's Shadow Dash
          this.scheduleTone(ctx, this.sfxGain, 'sawtooth', 310, 520, now, 0.16, 0.09);
          this.scheduleTone(ctx, this.sfxGain, 'triangle', 465, 620, now + 0.12, 0.18, 0.14);
          break;
        case 'ultimate': {
          // Resonant 5-tone Wu Chang pentatonic chord burst for Jurus Harmoni Lima Kebajikan
          const chord = [N.C5, N.D5, N.E5, N.G5, N.A5, N.C6];
          chord.forEach((freq, idx) => {
            const t = now + idx * 0.045;
            this.scheduleTone(ctx, this.sfxGain!, 'triangle', freq, freq * 1.03, t, 0.24, 0.18);
            this.scheduleTone(ctx, this.sfxGain!, 'sine', freq * 2, freq * 2, t, 0.16, 0.07);
          });
          this.scheduleTone(ctx, this.sfxGain, 'triangle', 196, 98, now + 0.22, 0.3, 0.26);
          break;
        }
        case 'ko':
          // Dramatic arcade ceremonial gong & chime K.O.
          this.scheduleTone(ctx, this.sfxGain, 'triangle', 164, 72, now, 0.52, 0.3);
          this.scheduleTone(ctx, this.sfxGain, 'sine', 328, 196, now, 0.45, 0.22);
          this.scheduleTone(ctx, this.sfxGain, 'sine', N.C5, N.G4, now + 0.08, 0.48, 0.16);
          break;
      }
    } catch {
      // Ignore Web Audio errors gracefully.
    }
  }

  /**
   * Plays authentic-feeling pentatonic Guqin plucks and Bronze Bell (Bianzhong) strikes
   * for the Yue Music mini-game, respecting the global mute preference.
   */
  public playYueInstrument(
    instrument: YueInstrument,
    pitchIndex: number,
    damped = false,
  ): void {
    this.unlock();
    if (this.isMuted()) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) {
      return;
    }

    try {
      const now = ctx.currentTime;
      const safeIdx = Math.max(0, Math.min(4, Math.floor(pitchIndex)));

      if (instrument === 'guqin') {
        const freq = (GUQIN_FREQUENCIES[safeIdx] ?? N.C4) * (damped ? 0.92 : 1);
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const gain = ctx.createGain();
        const overtoneGain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(freq * 2, now);

        const peak = damped ? 0.16 : 0.34;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + (damped ? 0.16 : 0.42));

        overtoneGain.gain.setValueAtTime(0.001, now);
        overtoneGain.gain.linearRampToValueAtTime(peak * 0.35, now + 0.01);
        overtoneGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.2);

        osc.connect(gain);
        overtone.connect(overtoneGain);
        gain.connect(this.sfxGain);
        overtoneGain.connect(this.sfxGain);

        osc.start(now);
        overtone.start(now);
        osc.stop(now + 0.46);
        overtone.stop(now + 0.24);
      } else {
        const freq = (BELL_FREQUENCIES[safeIdx] ?? N.G4) * (damped ? 0.9 : 1);
        const fundamental = ctx.createOscillator();
        const harmonic = ctx.createOscillator();
        const gain = ctx.createGain();
        const harmonicGain = ctx.createGain();

        fundamental.type = 'sine';
        fundamental.frequency.setValueAtTime(freq, now);
        harmonic.type = 'sine';
        harmonic.frequency.setValueAtTime(freq * 2.41, now);

        const peak = damped ? 0.14 : 0.32;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + (damped ? 0.18 : 0.62));

        harmonicGain.gain.setValueAtTime(0.001, now);
        harmonicGain.gain.linearRampToValueAtTime(peak * 0.32, now + 0.008);
        harmonicGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);

        fundamental.connect(gain);
        harmonic.connect(harmonicGain);
        gain.connect(this.sfxGain);
        harmonicGain.connect(this.sfxGain);

        fundamental.start(now);
        harmonic.start(now);
        fundamental.stop(now + 0.65);
        harmonic.stop(now + 0.32);
      }
    } catch {
      // Fail gracefully if Web Audio is unavailable.
    }
  }

  public dispose(): void {
    this.stopBgmScheduler();
    if (this.ctx) {
      void this.ctx.close().catch(() => {
        // Ignore close errors.
      });
      this.ctx = null;
      this.masterGain = null;
      this.bgmGain = null;
      this.sfxGain = null;
    }
  }

  private bindAutoUnlockListeners(): void {
    if (this.unlockListenersBound) {
      return;
    }
    this.unlockListenersBound = true;
    try {
      const win = globalThis as unknown as BrowserAudioWindow;
      if (typeof win.addEventListener !== 'function') {
        return;
      }
      const onFirstGesture = (): void => {
        this.unlock();
      };
      win.addEventListener('pointerdown', onFirstGesture, { passive: true, capture: true });
      win.addEventListener('keydown', onFirstGesture, { passive: true, capture: true });
    } catch {
      // Ignore in non-browser environments.
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) {
      return this.ctx;
    }
    if (!this.unlocked) {
      return null;
    }

    try {
      const win = globalThis as unknown as BrowserAudioWindow;
      const AudioCtor = win.AudioContext ?? win.webkitAudioContext;
      if (!AudioCtor) {
        return null;
      }
      const ctx = new AudioCtor();
      const master = ctx.createGain();
      const bgm = ctx.createGain();
      const sfx = ctx.createGain();

      // Gentle low-pass filter on BGM so square/triangle chiptune sounds warm like SNES/16-bit
      const bgmFilter = ctx.createBiquadFilter();
      bgmFilter.type = 'lowpass';
      bgmFilter.frequency.setValueAtTime(2200, ctx.currentTime);

      bgm.connect(bgmFilter);
      bgmFilter.connect(master);
      sfx.connect(master);
      master.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = master;
      this.bgmGain = bgm;
      this.sfxGain = sfx;
      this.applyGainSettings();
      return ctx;
    } catch {
      return null;
    }
  }

  private applyGainSettings(): void {
    if (!this.ctx || !this.masterGain || !this.bgmGain || !this.sfxGain) {
      return;
    }
    const prefs = this.prefsStore.getPreferences();
    const now = this.ctx.currentTime;
    try {
      this.masterGain.gain.setTargetAtTime(prefs.muted ? 0 : 1, now, 0.02);
      this.bgmGain.gain.setTargetAtTime(prefs.bgmVolume, now, 0.02);
      this.sfxGain.gain.setTargetAtTime(prefs.sfxVolume, now, 0.02);
    } catch {
      // Ignore audio param errors.
    }
  }

  private startBgmScheduler(): void {
    this.stopBgmScheduler();
    if (this.currentTrack === 'silent') {
      return;
    }
    const trackDef = BGM_TRACKS[this.currentTrack];
    if (!trackDef) {
      return;
    }

    this.playCurrentBgmStep(trackDef);
    this.bgmTimer = setInterval(() => {
      if (this.currentTrack === 'silent') {
        this.stopBgmScheduler();
        return;
      }
      const activeDef = BGM_TRACKS[this.currentTrack];
      if (!activeDef) {
        return;
      }
      this.playCurrentBgmStep(activeDef);
    }, trackDef.stepMs);
  }

  private stopBgmScheduler(): void {
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private playCurrentBgmStep(trackDef: BgmTrackDefinition): void {
    if (this.isMuted() || !this.unlocked) {
      this.stepIndex = (this.stepIndex + 1) % trackDef.steps.length;
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmGain || ctx.state !== 'running') {
      return;
    }

    const step = trackDef.steps[this.stepIndex % trackDef.steps.length];
    this.stepIndex = (this.stepIndex + 1) % trackDef.steps.length;

    const now = ctx.currentTime + 0.015;
    const stepSec = trackDef.stepMs / 1000;
    const accentMult = step.accent ? 1.15 : 1;

    try {
      if (step.lead) {
        this.scheduleTone(
          ctx,
          this.bgmGain,
          trackDef.leadWave,
          step.lead,
          step.lead,
          now,
          stepSec * 0.92,
          trackDef.leadGain * accentMult,
        );
      }
      if (step.harmony) {
        this.scheduleTone(
          ctx,
          this.bgmGain,
          trackDef.harmonyWave,
          step.harmony,
          step.harmony,
          now,
          stepSec * 1.15,
          trackDef.harmonyGain,
        );
      }
      if (step.bass) {
        this.scheduleTone(
          ctx,
          this.bgmGain,
          trackDef.bassWave,
          step.bass,
          step.bass,
          now,
          stepSec * 1.4,
          trackDef.bassGain,
        );
      }
    } catch {
      // Fail gracefully without console noise.
    }
  }

  private scheduleTone(
    ctx: AudioContext,
    destination: GainNode,
    wave: OscillatorType,
    startFreq: number,
    endFreq: number,
    startTime: number,
    durationSec: number,
    peakGain: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(startFreq, startTime);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + durationSec);
    }

    const attack = Math.min(0.014, durationSec * 0.25);
    gain.gain.setValueAtTime(0.0005, startTime);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, peakGain), startTime + attack);
    gain.gain.exponentialRampToValueAtTime(0.0005, startTime + Math.max(attack + 0.02, durationSec));

    osc.connect(gain);
    gain.connect(destination);

    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.03);
  }
}

let sharedAudioManager: AudioManager | null = null;

export function getSharedAudioManager(): AudioManager {
  if (!sharedAudioManager) {
    sharedAudioManager = new AudioManager();
  }
  return sharedAudioManager;
}
