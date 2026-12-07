import type { VirtueId } from '../game/virtues.js';

export type MiniGameId =
  | 'she_archery'
  | 'li_ritual'
  | 'mount_tai_climb'
  | 'yu_chariot'
  | 'yue_music'
  | 'journey_run'
  | 'cuju_ball';

export type BonusMiniGameId = 'shu_calligraphy' | 'shu_math';

export type AnyMiniGameId = MiniGameId | BonusMiniGameId;

export const MINI_GAME_IDS: readonly MiniGameId[] = [
  'she_archery',
  'li_ritual',
  'mount_tai_climb',
  'yu_chariot',
  'yue_music',
  'journey_run',
  'cuju_ball',
];

export const BONUS_MINI_GAME_IDS: readonly BonusMiniGameId[] = [
  'shu_calligraphy',
  'shu_math',
];

export const ALL_MINI_GAME_IDS: readonly AnyMiniGameId[] = [
  ...MINI_GAME_IDS,
  ...BONUS_MINI_GAME_IDS,
];

export interface MiniGameConfig<
  TId extends AnyMiniGameId = MiniGameId,
  TVirtue extends VirtueId | null = VirtueId,
> {
  readonly miniGameId: TId;
  readonly virtueReward: TVirtue;
  readonly onComplete: (result: MiniGameResult) => void;
}

export type BonusMiniGameConfig = MiniGameConfig<BonusMiniGameId, null>;

export type MiniGamePlayMode = '1p' | '2p';

export interface MiniGameResult<TId extends AnyMiniGameId = AnyMiniGameId> {
  readonly miniGameId: TId;
  readonly won: boolean;
  readonly score: number;
  readonly maxScore: number;
  readonly virtueEarned: VirtueId | null;
  readonly bonusBadgeEarned?: BonusMiniGameId | null;
  readonly mode?: MiniGamePlayMode;
}

export interface MiniGame<
  TId extends AnyMiniGameId = MiniGameId,
  TVirtue extends VirtueId | null = VirtueId,
> {
  readonly id: TId;
  start(config: MiniGameConfig<TId, TVirtue>): void;
  update(time: number, delta: number): void;
  result(): MiniGameResult | null;
}
