import type Phaser from 'phaser';
import { getSharedAudioManager, type AudioManager } from './audioManager.js';
import type { PlayerForm } from './dragonGate.js';
import type { RegionId } from './islandRegions.js';
import type {
  CollectibleId,
  CollectibleKind,
  SecretAreaId,
} from './islandWorldData.js';
import { createBrowserProgressStore, type ProgressStore } from './progressStore.js';

export const REGISTRY_KEYS = {
  PROGRESS_STORE: 'progressStore',
  AUDIO_MANAGER: 'audioManager',
} as const;

export const GAME_EVENTS = {
  PROGRESS_UPDATED: 'progress:updated',
  VIRTUE_EARNED: 'virtue:earned',
  BONUS_BADGE_EARNED: 'bonus:badge-earned',
  REGION_CHANGED: 'world:region-changed',
  PLAYER_POSITION_UPDATED: 'world:player-position',
  COLLECTIBLE_PICKED_UP: 'world:collectible-picked-up',
  SECRET_DISCOVERED: 'world:secret-discovered',
  PLAYER_FORM_CHANGED: 'player:form-changed',
  DRAGON_FORM_UNLOCKED: 'player:dragon-unlocked',
  AUDIO_MUTE_CHANGED: 'audio:mute-changed',
} as const;

export interface RegionChangedPayload {
  readonly regionId: RegionId;
  readonly previousRegionId: RegionId | null;
  readonly silent?: boolean;
  readonly fastTravel?: boolean;
}

export interface PlayerPositionPayload {
  readonly normalizedX: number;
  readonly normalizedY: number;
  readonly regionId: RegionId;
}

export interface CollectiblePickedUpPayload {
  readonly id: CollectibleId;
  readonly kind: CollectibleKind;
  readonly regionId: RegionId;
}

export interface SecretDiscoveredPayload {
  readonly id: SecretAreaId;
  readonly regionId: RegionId;
}

export interface PlayerFormChangedPayload {
  readonly form: PlayerForm;
}

export function initGameState(game: Phaser.Game): ProgressStore {
  const store = createBrowserProgressStore();
  const audio = getSharedAudioManager();
  game.registry.set(REGISTRY_KEYS.PROGRESS_STORE, store);
  game.registry.set(REGISTRY_KEYS.AUDIO_MANAGER, audio);
  audio.onMuteChange((muted) => {
    game.events.emit(GAME_EVENTS.AUDIO_MUTE_CHANGED, muted);
  });
  return store;
}

export function getProgressStore(scene: Phaser.Scene): ProgressStore {
  const existing = scene.registry.get(REGISTRY_KEYS.PROGRESS_STORE) as
    | ProgressStore
    | undefined;
  if (existing) {
    return existing;
  }
  const fallback = createBrowserProgressStore();
  scene.registry.set(REGISTRY_KEYS.PROGRESS_STORE, fallback);
  return fallback;
}

export function getAudioManager(scene: Phaser.Scene): AudioManager {
  const existing = scene.registry.get(REGISTRY_KEYS.AUDIO_MANAGER) as
    | AudioManager
    | undefined;
  if (existing) {
    return existing;
  }
  const fallback = getSharedAudioManager();
  scene.registry.set(REGISTRY_KEYS.AUDIO_MANAGER, fallback);
  return fallback;
}

export function bindMiniGameAudio(scene: Phaser.Scene, enableMiniGameBgm = true): void {
  const audio = getAudioManager(scene);
  if (enableMiniGameBgm) {
    audio.playBgm('minigame');
  } else {
    audio.stopBgm();
  }
  scene.input.keyboard?.on('keydown-M', () => {
    audio.toggleMuted();
    if (!audio.isMuted()) {
      audio.playSfx('menu_click');
    }
  });
}
