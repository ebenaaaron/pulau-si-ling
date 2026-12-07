import { getSharedAudioManager } from '../../game/audioManager.js';
import type { YueInstrument } from './yueMusicLogic.js';

/**
 * Thin wrapper around the centralized 16-bit AudioManager so Yue (Guqin & Bronze Bell)
 * shares the autoplay-safe Web Audio context and respects the global Mute preference.
 */
export class YuePentatonicSynth {
  public playInstrument(
    instrument: YueInstrument,
    pitchIndex: number,
    damped = false,
  ): void {
    getSharedAudioManager().playYueInstrument(instrument, pitchIndex, damped);
  }

  public dispose(): void {
    // Shared AudioManager manages AudioContext lifecycle across scenes.
  }
}
