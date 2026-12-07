import {
  getMissingVirtues,
  isDragonGateUnlocked,
  type PlayerForm,
} from './dragonGate.js';
import {
  COLLECTIBLE_ORDER,
  SECRET_AREA_ORDER,
  VALID_COLLECTIBLE_IDS,
  VALID_SECRET_AREA_IDS,
  getCollectibleSummary,
  getSecretDiscoverySummary,
  type CollectibleId,
  type SecretAreaId,
} from './islandWorldData.js';
import { REGION_ORDER, type RegionId } from './islandRegions.js';
import {
  STORY_STEP_ORDER,
  VALID_STORY_STEPS,
  type StoryStepId,
} from './storyContent.js';
import { SHE_VIRTUE_REWARD, VIRTUE_ORDER, type VirtueId } from './virtues.js';
import {
  BONUS_MINI_GAME_IDS,
  MINI_GAME_IDS,
  type BonusMiniGameId,
  type MiniGameId,
  type MiniGameResult,
} from '../minigames/types.js';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface GameProgress {
  readonly version: number;
  readonly virtues: readonly VirtueId[];
  readonly bestScores: Readonly<Partial<Record<MiniGameId, number>>>;
  readonly completedMiniGames: readonly MiniGameId[];
  readonly completedBonusMiniGames: readonly BonusMiniGameId[];
  readonly bonusBestScores: Readonly<Partial<Record<BonusMiniGameId, number>>>;
  readonly collectedItems: readonly CollectibleId[];
  readonly visitedRegions: readonly RegionId[];
  readonly discoveredSecrets: readonly SecretAreaId[];
  readonly dragonFormUnlocked: boolean;
  readonly activeForm: PlayerForm;
  readonly completedStorySteps: readonly StoryStepId[];
  readonly bestQuizScore: number;
}

export const PROGRESS_STORAGE_KEY = 'pulau_si_ling_progress_v1';
export const PROGRESS_SCHEMA_VERSION = 7;

const VALID_VIRTUES = new Set<string>(VIRTUE_ORDER);
const VALID_MINI_GAMES = new Set<string>(MINI_GAME_IDS);
const VALID_BONUS_MINI_GAMES = new Set<string>(BONUS_MINI_GAME_IDS);
const VALID_REGIONS = new Set<string>(REGION_ORDER);

export function createEmptyProgress(): GameProgress {
  return {
    version: PROGRESS_SCHEMA_VERSION,
    virtues: [],
    bestScores: {},
    completedMiniGames: [],
    completedBonusMiniGames: [],
    bonusBestScores: {},
    collectedItems: [],
    visitedRegions: ['naga'],
    discoveredSecrets: [],
    dragonFormUnlocked: false,
    activeForm: 'koi',
    completedStorySteps: [],
    bestQuizScore: 0,
  };
}

function sanitizeProgress(raw: unknown): GameProgress {
  if (!raw || typeof raw !== 'object') {
    return createEmptyProgress();
  }

  const candidate = raw as Record<string, unknown>;
  const virtuesSet = new Set<VirtueId>();

  if (Array.isArray(candidate.virtues)) {
    for (const entry of candidate.virtues) {
      if (typeof entry === 'string' && VALID_VIRTUES.has(entry)) {
        virtuesSet.add(entry as VirtueId);
      }
    }
  }

  const bestScores: Partial<Record<MiniGameId, number>> = {};
  if (candidate.bestScores && typeof candidate.bestScores === 'object') {
    const rawScores = candidate.bestScores as Record<string, unknown>;
    for (const [key, value] of Object.entries(rawScores)) {
      if (
        VALID_MINI_GAMES.has(key) &&
        typeof value === 'number' &&
        Number.isFinite(value) &&
        value >= 0
      ) {
        bestScores[key as MiniGameId] = Math.round(value);
      }
    }
  }

  const completedSet = new Set<MiniGameId>();
  if (Array.isArray(candidate.completedMiniGames)) {
    for (const entry of candidate.completedMiniGames) {
      if (typeof entry === 'string' && VALID_MINI_GAMES.has(entry)) {
        completedSet.add(entry as MiniGameId);
      }
    }
  } else if (virtuesSet.has(SHE_VIRTUE_REWARD)) {
    // Backward-compatible migration from Stage 1 & 2 v1 progress data.
    completedSet.add('she_archery');
  }

  const completedBonusSet = new Set<BonusMiniGameId>();
  if (Array.isArray(candidate.completedBonusMiniGames)) {
    for (const entry of candidate.completedBonusMiniGames) {
      if (typeof entry === 'string' && VALID_BONUS_MINI_GAMES.has(entry)) {
        completedBonusSet.add(entry as BonusMiniGameId);
      }
    }
  }

  const bonusBestScores: Partial<Record<BonusMiniGameId, number>> = {};
  if (candidate.bonusBestScores && typeof candidate.bonusBestScores === 'object') {
    const rawBonusScores = candidate.bonusBestScores as Record<string, unknown>;
    for (const [key, value] of Object.entries(rawBonusScores)) {
      if (
        VALID_BONUS_MINI_GAMES.has(key) &&
        typeof value === 'number' &&
        Number.isFinite(value) &&
        value >= 0
      ) {
        bonusBestScores[key as BonusMiniGameId] = Math.round(value);
      }
    }
  }

  const collectedSet = new Set<CollectibleId>();
  if (Array.isArray(candidate.collectedItems)) {
    for (const entry of candidate.collectedItems) {
      if (typeof entry === 'string' && VALID_COLLECTIBLE_IDS.has(entry)) {
        collectedSet.add(entry as CollectibleId);
      }
    }
  }

  const visitedSet = new Set<RegionId>();
  if (Array.isArray(candidate.visitedRegions)) {
    for (const entry of candidate.visitedRegions) {
      if (typeof entry === 'string' && VALID_REGIONS.has(entry)) {
        visitedSet.add(entry as RegionId);
      }
    }
  }
  // Xiao Li always begins in Wilayah Naga; keep 'naga' unlocked even on migrated v1/v2 saves.
  visitedSet.add('naga');

  const discoveredSecretsSet = new Set<SecretAreaId>();
  if (Array.isArray(candidate.discoveredSecrets)) {
    for (const entry of candidate.discoveredSecrets) {
      if (typeof entry === 'string' && VALID_SECRET_AREA_IDS.has(entry)) {
        discoveredSecretsSet.add(entry as SecretAreaId);
      }
    }
  }

  const orderedVirtues = VIRTUE_ORDER.filter((v) => virtuesSet.has(v));
  const orderedCompleted = MINI_GAME_IDS.filter((id) => completedSet.has(id));
  const orderedCompletedBonus = BONUS_MINI_GAME_IDS.filter((id) =>
    completedBonusSet.has(id),
  );
  const orderedCollected = COLLECTIBLE_ORDER.filter((id) => collectedSet.has(id));
  const orderedVisited = REGION_ORDER.filter((id) => visitedSet.has(id));
  const orderedSecrets = SECRET_AREA_ORDER.filter((id) => discoveredSecretsSet.has(id));

  const dragonFormUnlocked = candidate.dragonFormUnlocked === true;
  const activeForm: PlayerForm =
    dragonFormUnlocked && candidate.activeForm === 'dragon' ? 'dragon' : 'koi';

  const storyStepSet = new Set<StoryStepId>();
  if (Array.isArray(candidate.completedStorySteps)) {
    for (const entry of candidate.completedStorySteps) {
      if (typeof entry === 'string' && VALID_STORY_STEPS.has(entry)) {
        storyStepSet.add(entry as StoryStepId);
      }
    }
  }
  const orderedStorySteps = STORY_STEP_ORDER.filter((step) => storyStepSet.has(step));
  const rawQuizScore = candidate.bestQuizScore;
  const bestQuizScore =
    typeof rawQuizScore === 'number' && Number.isFinite(rawQuizScore) && rawQuizScore >= 0
      ? Math.min(5, Math.round(rawQuizScore))
      : 0;

  return {
    version: PROGRESS_SCHEMA_VERSION,
    virtues: orderedVirtues,
    bestScores,
    completedMiniGames: orderedCompleted,
    completedBonusMiniGames: orderedCompletedBonus,
    bonusBestScores,
    collectedItems: orderedCollected,
    visitedRegions: orderedVisited,
    discoveredSecrets: orderedSecrets,
    dragonFormUnlocked,
    activeForm,
    completedStorySteps: orderedStorySteps,
    bestQuizScore,
  };
}

export class ProgressStore {
  private readonly storage: StorageLike;
  private readonly key: string;
  private cached: GameProgress;

  constructor(storage: StorageLike, key: string = PROGRESS_STORAGE_KEY) {
    this.storage = storage;
    this.key = key;
    this.cached = this.load();
  }

  public load(): GameProgress {
    try {
      const serialized = this.storage.getItem(this.key);
      if (!serialized) {
        this.cached = createEmptyProgress();
        return this.cached;
      }
      const parsed: unknown = JSON.parse(serialized);
      this.cached = sanitizeProgress(parsed);
      return this.cached;
    } catch {
      this.cached = createEmptyProgress();
      return this.cached;
    }
  }

  public getProgress(): GameProgress {
    return this.cached;
  }

  public hasVirtue(virtue: VirtueId): boolean {
    return this.cached.virtues.includes(virtue);
  }

  public getVirtueCount(): number {
    return this.cached.virtues.length;
  }

  public isDragonGateUnlocked(): boolean {
    return isDragonGateUnlocked(this.cached.virtues);
  }

  public getMissingVirtues(): readonly VirtueId[] {
    return getMissingVirtues(this.cached.virtues);
  }

  public isDragonFormUnlocked(): boolean {
    return this.cached.dragonFormUnlocked;
  }

  public getActiveForm(): PlayerForm {
    return this.cached.dragonFormUnlocked ? this.cached.activeForm : 'koi';
  }

  public unlockDragonForm(): GameProgress {
    const current = this.load();
    const nextProgress: GameProgress = {
      ...current,
      version: PROGRESS_SCHEMA_VERSION,
      dragonFormUnlocked: true,
      activeForm: 'dragon',
    };
    this.save(nextProgress);
    return nextProgress;
  }

  public setActiveForm(form: PlayerForm): GameProgress {
    const current = this.load();
    const resolvedForm: PlayerForm =
      form === 'dragon' && current.dragonFormUnlocked ? 'dragon' : 'koi';
    if (resolvedForm === current.activeForm && current.dragonFormUnlocked) {
      return current;
    }
    const nextProgress: GameProgress = {
      ...current,
      version: PROGRESS_SCHEMA_VERSION,
      activeForm: resolvedForm,
    };
    this.save(nextProgress);
    return nextProgress;
  }

  public togglePlayerForm(): PlayerForm {
    const current = this.load();
    if (!current.dragonFormUnlocked) {
      return 'koi';
    }
    const nextForm: PlayerForm = current.activeForm === 'dragon' ? 'koi' : 'dragon';
    this.setActiveForm(nextForm);
    return nextForm;
  }

  public hasSavedProgress(): boolean {
    const p = this.cached;
    if (
      p.virtues.length > 0 ||
      p.completedMiniGames.length > 0 ||
      p.completedBonusMiniGames.length > 0 ||
      p.collectedItems.length > 0 ||
      p.discoveredSecrets.length > 0 ||
      p.visitedRegions.length > 1 ||
      p.dragonFormUnlocked ||
      p.bestQuizScore > 0 ||
      p.completedStorySteps.some((step) => step !== 'wilayah1_intro')
    ) {
      return true;
    }
    for (const score of Object.values(p.bestScores)) {
      if (typeof score === 'number' && score > 0) {
        return true;
      }
    }
    for (const score of Object.values(p.bonusBestScores)) {
      if (typeof score === 'number' && score > 0) {
        return true;
      }
    }
    return false;
  }

  public hasWonMiniGame(miniGameId: MiniGameId): boolean {
    return this.cached.completedMiniGames.includes(miniGameId);
  }

  public getCompletedMiniGames(): readonly MiniGameId[] {
    return this.cached.completedMiniGames;
  }

  public getBestScore(miniGameId: MiniGameId): number {
    return this.cached.bestScores[miniGameId] ?? 0;
  }

  public hasWonBonusMiniGame(bonusId: BonusMiniGameId): boolean {
    return this.cached.completedBonusMiniGames.includes(bonusId);
  }

  public getCompletedBonusMiniGames(): readonly BonusMiniGameId[] {
    return this.cached.completedBonusMiniGames;
  }

  public getBonusBestScore(bonusId: BonusMiniGameId): number {
    return this.cached.bonusBestScores[bonusId] ?? 0;
  }

  public getBonusBadgeCount(): number {
    return this.cached.completedBonusMiniGames.length;
  }

  public hasCompletedAllBonusSixArts(): boolean {
    return this.cached.completedBonusMiniGames.length >= BONUS_MINI_GAME_IDS.length;
  }

  public hasCollectedItem(itemId: CollectibleId): boolean {
    return this.cached.collectedItems.includes(itemId);
  }

  public getCollectedItems(): readonly CollectibleId[] {
    return this.cached.collectedItems;
  }

  public getCollectibleCounts(): {
    readonly coins: number;
    readonly scrolls: number;
    readonly total: number;
    readonly maxCoins: number;
    readonly maxScrolls: number;
    readonly maxTotal: number;
  } {
    return getCollectibleSummary(this.cached.collectedItems);
  }

  public collectItem(itemId: CollectibleId): {
    readonly added: boolean;
    readonly progress: GameProgress;
  } {
    const current = this.load();
    if (!VALID_COLLECTIBLE_IDS.has(itemId) || current.collectedItems.includes(itemId)) {
      return { added: false, progress: current };
    }

    const collectedSet = new Set<CollectibleId>(current.collectedItems);
    collectedSet.add(itemId);

    const nextProgress: GameProgress = {
      ...current,
      version: PROGRESS_SCHEMA_VERSION,
      collectedItems: COLLECTIBLE_ORDER.filter((id) => collectedSet.has(id)),
    };

    this.save(nextProgress);
    return { added: true, progress: nextProgress };
  }

  public hasVisitedRegion(regionId: RegionId): boolean {
    return this.cached.visitedRegions.includes(regionId);
  }

  public getVisitedRegions(): readonly RegionId[] {
    return this.cached.visitedRegions;
  }

  public markRegionVisited(regionId: RegionId): {
    readonly added: boolean;
    readonly progress: GameProgress;
  } {
    const current = this.load();
    if (!VALID_REGIONS.has(regionId)) {
      return { added: false, progress: current };
    }

    const alreadyVisited = current.visitedRegions.includes(regionId);
    if (alreadyVisited && this.storage.getItem(this.key) !== null) {
      return { added: false, progress: current };
    }

    const visitedSet = new Set<RegionId>(current.visitedRegions);
    visitedSet.add('naga');
    visitedSet.add(regionId);

    const nextProgress: GameProgress = {
      ...current,
      version: PROGRESS_SCHEMA_VERSION,
      visitedRegions: REGION_ORDER.filter((id) => visitedSet.has(id)),
    };

    if (!alreadyVisited) {
      this.save(nextProgress);
      return { added: true, progress: nextProgress };
    }

    return { added: false, progress: current };
  }

  public hasDiscoveredSecret(secretId: SecretAreaId): boolean {
    return this.cached.discoveredSecrets.includes(secretId);
  }

  public getDiscoveredSecrets(): readonly SecretAreaId[] {
    return this.cached.discoveredSecrets;
  }

  public getSecretCounts(): {
    readonly discovered: number;
    readonly total: number;
  } {
    return getSecretDiscoverySummary(this.cached.discoveredSecrets);
  }

  public discoverSecret(secretId: SecretAreaId): {
    readonly added: boolean;
    readonly progress: GameProgress;
  } {
    const current = this.load();
    if (!VALID_SECRET_AREA_IDS.has(secretId) || current.discoveredSecrets.includes(secretId)) {
      return { added: false, progress: current };
    }

    const secretsSet = new Set<SecretAreaId>(current.discoveredSecrets);
    secretsSet.add(secretId);

    const nextProgress: GameProgress = {
      ...current,
      version: PROGRESS_SCHEMA_VERSION,
      discoveredSecrets: SECRET_AREA_ORDER.filter((id) => secretsSet.has(id)),
    };

    this.save(nextProgress);
    return { added: true, progress: nextProgress };
  }

  public hasCompletedStoryStep(step: StoryStepId): boolean {
    return this.cached.completedStorySteps.includes(step);
  }

  public getCompletedStorySteps(): readonly StoryStepId[] {
    return this.cached.completedStorySteps;
  }

  public markStoryStepCompleted(step: StoryStepId): {
    readonly added: boolean;
    readonly progress: GameProgress;
  } {
    const current = this.load();
    if (!VALID_STORY_STEPS.has(step) || current.completedStorySteps.includes(step)) {
      return { added: false, progress: current };
    }
    const stepSet = new Set<StoryStepId>(current.completedStorySteps);
    stepSet.add(step);
    const nextProgress: GameProgress = {
      ...current,
      version: PROGRESS_SCHEMA_VERSION,
      completedStorySteps: STORY_STEP_ORDER.filter((s) => stepSet.has(s)),
    };
    this.save(nextProgress);
    return { added: true, progress: nextProgress };
  }

  public getBestQuizScore(): number {
    return this.cached.bestQuizScore;
  }

  public recordQuizScore(score: number): GameProgress {
    const current = this.load();
    const normalized =
      Number.isFinite(score) && score > 0 ? Math.min(5, Math.round(score)) : 0;
    const nextBest = Math.max(current.bestQuizScore, normalized);
    const nextProgress: GameProgress = {
      ...current,
      version: PROGRESS_SCHEMA_VERSION,
      bestQuizScore: nextBest,
    };
    this.save(nextProgress);
    return nextProgress;
  }

  public recordMiniGameResult(result: MiniGameResult): GameProgress {
    const current = this.load();
    // Local 2P matches never alter tournament virtues, completion counts, or 1P best scores.
    if (result.mode === '2p') {
      return current;
    }

    const virtueSet = new Set<VirtueId>(current.virtues);
    const completedSet = new Set<MiniGameId>(current.completedMiniGames);
    const completedBonusSet = new Set<BonusMiniGameId>(current.completedBonusMiniGames);
    const nextBestScores: Partial<Record<MiniGameId, number>> = {
      ...current.bestScores,
    };
    const nextBonusBestScores: Partial<Record<BonusMiniGameId, number>> = {
      ...current.bonusBestScores,
    };

    const normalizedScore =
      Number.isFinite(result.score) && result.score > 0 ? Math.round(result.score) : 0;

    if (VALID_MINI_GAMES.has(result.miniGameId)) {
      const coreId = result.miniGameId as MiniGameId;
      if (result.won) {
        completedSet.add(coreId);
        if (result.virtueEarned && VALID_VIRTUES.has(result.virtueEarned)) {
          virtueSet.add(result.virtueEarned);
        }
      }
      const previousBest = current.bestScores[coreId] ?? 0;
      nextBestScores[coreId] = Math.max(previousBest, normalizedScore);
    } else if (VALID_BONUS_MINI_GAMES.has(result.miniGameId)) {
      // Bonus Six Arts mini-games track their own badge & best score without altering Wu Chang (5/5) or core 7/7 counts.
      const bonusId = result.miniGameId as BonusMiniGameId;
      if (result.won) {
        completedBonusSet.add(bonusId);
      }
      const previousBonusBest = current.bonusBestScores[bonusId] ?? 0;
      nextBonusBestScores[bonusId] = Math.max(previousBonusBest, normalizedScore);
    }

    const nextProgress: GameProgress = {
      version: PROGRESS_SCHEMA_VERSION,
      virtues: VIRTUE_ORDER.filter((v) => virtueSet.has(v)),
      bestScores: nextBestScores,
      completedMiniGames: MINI_GAME_IDS.filter((id) => completedSet.has(id)),
      completedBonusMiniGames: BONUS_MINI_GAME_IDS.filter((id) =>
        completedBonusSet.has(id),
      ),
      bonusBestScores: nextBonusBestScores,
      collectedItems: current.collectedItems,
      visitedRegions: current.visitedRegions,
      discoveredSecrets: current.discoveredSecrets,
      dragonFormUnlocked: current.dragonFormUnlocked,
      activeForm: current.activeForm,
      completedStorySteps: current.completedStorySteps,
      bestQuizScore: current.bestQuizScore,
    };

    this.save(nextProgress);
    return nextProgress;
  }

  public reset(): GameProgress {
    const empty = createEmptyProgress();
    this.cached = empty;
    try {
      this.storage.removeItem(this.key);
    } catch {
      // Ignore storage access errors in restricted browser contexts.
    }
    return empty;
  }

  private save(progress: GameProgress): void {
    this.cached = progress;
    try {
      this.storage.setItem(this.key, JSON.stringify(progress));
    } catch {
      // Ignore quota/privacy-mode errors while preserving in-memory state.
    }
  }
}

export function createMemoryStorage(): StorageLike {
  const data = new Map<string, string>();
  return {
    getItem(key: string): string | null {
      return data.has(key) ? (data.get(key) ?? null) : null;
    },
    setItem(key: string, value: string): void {
      data.set(key, value);
    },
    removeItem(key: string): void {
      data.delete(key);
    },
  };
}

export function createBrowserProgressStore(): ProgressStore {
  try {
    const maybeStorage = (globalThis as { localStorage?: StorageLike }).localStorage;
    if (maybeStorage) {
      const probeKey = '__pulau_si_ling_probe__';
      maybeStorage.setItem(probeKey, '1');
      maybeStorage.removeItem(probeKey);
      return new ProgressStore(maybeStorage);
    }
  } catch {
    // Fallback below if localStorage is blocked.
  }
  return new ProgressStore(createMemoryStorage());
}
