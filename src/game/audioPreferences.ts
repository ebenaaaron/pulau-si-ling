import { createMemoryStorage, type StorageLike } from './progressStore.js';

export interface AudioPreferences {
  readonly version: number;
  readonly muted: boolean;
  readonly bgmVolume: number;
  readonly sfxVolume: number;
}

export const AUDIO_PREFS_STORAGE_KEY = 'pulau_si_ling_audio_v1';
export const AUDIO_PREFS_SCHEMA_VERSION = 1;

export const DEFAULT_AUDIO_PREFERENCES: AudioPreferences = {
  version: AUDIO_PREFS_SCHEMA_VERSION,
  muted: false,
  bgmVolume: 0.34,
  sfxVolume: 0.45,
};

function clampVolume(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.max(0, Math.min(1, value));
}

function sanitizeAudioPreferences(raw: unknown): AudioPreferences {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_AUDIO_PREFERENCES };
  }
  const candidate = raw as Record<string, unknown>;
  return {
    version: AUDIO_PREFS_SCHEMA_VERSION,
    muted: typeof candidate.muted === 'boolean' ? candidate.muted : DEFAULT_AUDIO_PREFERENCES.muted,
    bgmVolume: clampVolume(candidate.bgmVolume, DEFAULT_AUDIO_PREFERENCES.bgmVolume),
    sfxVolume: clampVolume(candidate.sfxVolume, DEFAULT_AUDIO_PREFERENCES.sfxVolume),
  };
}

export class AudioPreferencesStore {
  private readonly storage: StorageLike;
  private readonly key: string;
  private cached: AudioPreferences;

  constructor(storage: StorageLike, key: string = AUDIO_PREFS_STORAGE_KEY) {
    this.storage = storage;
    this.key = key;
    this.cached = this.load();
  }

  public load(): AudioPreferences {
    try {
      const serialized = this.storage.getItem(this.key);
      if (!serialized) {
        this.cached = { ...DEFAULT_AUDIO_PREFERENCES };
        return this.cached;
      }
      const parsed: unknown = JSON.parse(serialized);
      this.cached = sanitizeAudioPreferences(parsed);
      return this.cached;
    } catch {
      this.cached = { ...DEFAULT_AUDIO_PREFERENCES };
      return this.cached;
    }
  }

  public getPreferences(): AudioPreferences {
    return this.cached;
  }

  public isMuted(): boolean {
    return this.cached.muted;
  }

  public setMuted(muted: boolean): AudioPreferences {
    const current = this.load();
    const next: AudioPreferences = {
      ...current,
      version: AUDIO_PREFS_SCHEMA_VERSION,
      muted: Boolean(muted),
    };
    this.save(next);
    return next;
  }

  public toggleMuted(): AudioPreferences {
    return this.setMuted(!this.load().muted);
  }

  public getBgmVolume(): number {
    return this.cached.bgmVolume;
  }

  public getSfxVolume(): number {
    return this.cached.sfxVolume;
  }

  public setBgmVolume(volume: number): AudioPreferences {
    const current = this.load();
    const next: AudioPreferences = {
      ...current,
      version: AUDIO_PREFS_SCHEMA_VERSION,
      bgmVolume: clampVolume(volume, current.bgmVolume),
    };
    this.save(next);
    return next;
  }

  public setSfxVolume(volume: number): AudioPreferences {
    const current = this.load();
    const next: AudioPreferences = {
      ...current,
      version: AUDIO_PREFS_SCHEMA_VERSION,
      sfxVolume: clampVolume(volume, current.sfxVolume),
    };
    this.save(next);
    return next;
  }

  public reset(): AudioPreferences {
    const defaults = { ...DEFAULT_AUDIO_PREFERENCES };
    this.cached = defaults;
    try {
      this.storage.removeItem(this.key);
    } catch {
      // Ignore storage errors in restricted environments.
    }
    return defaults;
  }

  private save(prefs: AudioPreferences): void {
    this.cached = prefs;
    try {
      this.storage.setItem(this.key, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota/privacy-mode errors.
    }
  }
}

export function createBrowserAudioPreferencesStore(): AudioPreferencesStore {
  try {
    const maybeStorage = (globalThis as { localStorage?: StorageLike }).localStorage;
    if (maybeStorage) {
      const probeKey = '__pulau_si_ling_audio_probe__';
      maybeStorage.setItem(probeKey, '1');
      maybeStorage.removeItem(probeKey);
      return new AudioPreferencesStore(maybeStorage);
    }
  } catch {
    // Fallback below when localStorage is unavailable.
  }
  return new AudioPreferencesStore(createMemoryStorage());
}
