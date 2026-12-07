import type Phaser from 'phaser';
import { getSharedAudioManager, type AudioManager } from './audioManager.js';
import { SCENE_KEYS, TILE_SIZE } from './config.js';
import type { PlayerForm } from './dragonGate.js';
import { PLAYER_SPAWN_TILE } from './islandMapData.js';
import type { RegionId } from './islandRegions.js';
import type {
  CollectibleId,
  CollectibleKind,
  SecretAreaId,
} from './islandWorldData.js';
import {
  PROGRESS_STORAGE_KEY,
  createBrowserProgressStore,
  type ProgressStore,
} from './progressStore.js';

export const REGISTRY_KEYS = {
  PROGRESS_STORE: 'progressStore',
  AUDIO_MANAGER: 'audioManager',
  QUIZ_SCORE: 'quizScore',
  SPAWN_X: 'spawnX',
  SPAWN_Y: 'spawnY',
  ACTIVE_REGION: 'activeRegion',
} as const;

export interface DefaultIslandSpawn {
  readonly x: number;
  readonly y: number;
  readonly regionId: RegionId;
}

export function getDefaultIslandSpawn(): DefaultIslandSpawn {
  return {
    x: PLAYER_SPAWN_TILE.col * TILE_SIZE + TILE_SIZE / 2,
    y: PLAYER_SPAWN_TILE.row * TILE_SIZE + TILE_SIZE / 2,
    regionId: 'naga',
  };
}

export function createCleanIslandStartData(): {
  readonly playerX: number;
  readonly playerY: number;
  readonly newlyEarnedVirtue: null;
  readonly newlyEarnedBonusBadge: null;
  readonly returnedFromEnding: false;
} {
  const spawn = getDefaultIslandSpawn();
  return {
    playerX: spawn.x,
    playerY: spawn.y,
    newlyEarnedVirtue: null,
    newlyEarnedBonusBadge: null,
    returnedFromEnding: false,
  };
}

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
  const defaultSpawn = getDefaultIslandSpawn();
  game.registry.set(REGISTRY_KEYS.PROGRESS_STORE, store);
  game.registry.set(REGISTRY_KEYS.AUDIO_MANAGER, audio);
  game.registry.set(REGISTRY_KEYS.QUIZ_SCORE, store.getBestQuizScore());
  game.registry.set(REGISTRY_KEYS.SPAWN_X, defaultSpawn.x);
  game.registry.set(REGISTRY_KEYS.SPAWN_Y, defaultSpawn.y);
  game.registry.set(REGISTRY_KEYS.ACTIVE_REGION, defaultSpawn.regionId);
  audio.onMuteChange((muted) => {
    game.events.emit(GAME_EVENTS.AUDIO_MUTE_CHANGED, muted);
  });
  return store;
}

/**
 * Membersihkan 100% seluruh progres permainan pada localStorage, Phaser Registry,
 * ProgressStore, serta cached scene data & scene aktif dunia agar restart bersih
 * di titik spawn awal default Wilayah 1 (Naga).
 */
export function resetAllGameProgress(scene: Phaser.Scene): void {
  const store = getProgressStore(scene);
  store.reset();

  // Bersihkan seluruh kunci progres di browser localStorage secara menyeluruh
  try {
    const maybeStorage = (
      globalThis as {
        localStorage?: {
          length?: number;
          key?: (index: number) => string | null;
          removeItem: (key: string) => void;
        };
      }
    ).localStorage;
    if (maybeStorage) {
      maybeStorage.removeItem(PROGRESS_STORAGE_KEY);
      if (typeof maybeStorage.length === 'number' && typeof maybeStorage.key === 'function') {
        const keysToRemove: string[] = [];
        for (let i = 0; i < maybeStorage.length; i += 1) {
          const k = maybeStorage.key(i);
          if (k && k.startsWith('pulau_si_ling_progress')) {
            keysToRemove.push(k);
          }
        }
        for (const k of keysToRemove) {
          maybeStorage.removeItem(k);
        }
      }
    }
  } catch {
    // Ignore restricted browser storage access errors.
  }

  // Reset Phaser Registry ke nilai awal default Wilayah 1 & quizScore = 0
  const defaultSpawn = getDefaultIslandSpawn();
  scene.registry.set(REGISTRY_KEYS.PROGRESS_STORE, store);
  scene.registry.set(REGISTRY_KEYS.QUIZ_SCORE, 0);
  scene.registry.set(REGISTRY_KEYS.SPAWN_X, defaultSpawn.x);
  scene.registry.set(REGISTRY_KEYS.SPAWN_Y, defaultSpawn.y);
  scene.registry.set(REGISTRY_KEYS.ACTIVE_REGION, defaultSpawn.regionId);

  // Hapus sisa data scene (termasuk koordinat terakhir playerX/playerY) & hentikan scene dunia lama
  const scenesToClean = [
    SCENE_KEYS.HUD,
    SCENE_KEYS.ISLAND,
    SCENE_KEYS.DRAGON_GATE_QUIZ,
    SCENE_KEYS.BOSS_DUEL,
    SCENE_KEYS.DRAGON_GATE_ENDING,
  ] as const;

  for (const key of scenesToClean) {
    const target = scene.scene.get(key);
    if (target?.sys?.settings) {
      target.sys.settings.data = {};
    }
    if (
      scene.scene.isActive(key) ||
      scene.scene.isPaused(key) ||
      scene.scene.isSleeping(key)
    ) {
      scene.scene.stop(key);
    }
  }

  scene.game.events.emit(GAME_EVENTS.PROGRESS_UPDATED);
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
