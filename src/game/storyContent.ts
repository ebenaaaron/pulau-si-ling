import type { RegionId } from './islandRegions.js';
import type { TileCoord } from './islandMapData.js';
import type { MiniGameId } from '../minigames/types.js';

export type StoryNpcId =
  | 'master_eben'
  | 'rival_natan_intro'
  | 'master_nanda'
  | 'master_ardo'
  | 'rival_natan_gate';

export type StoryHeroMasterId = 'master_eben' | 'master_nanda' | 'master_ardo';

/** Hanya Master Ardo yang memiliki 1 Pertanyaan Sikap Moral (tanpa membuka Wu Chang). */
export type MoralDilemmaId = 'moral_ardo';

export type StoryStepId =
  | 'wilayah1_intro'
  | 'moral_ardo'
  | 'dragon_gate_quiz';

export const STORY_STEP_ORDER: readonly StoryStepId[] = [
  'wilayah1_intro',
  'moral_ardo',
  'dragon_gate_quiz',
];

export const VALID_STORY_STEPS = new Set<string>(STORY_STEP_ORDER);

export type StoryCharacterRole = 'hero' | 'villain';

export interface StoryNpcDefinition {
  readonly id: StoryNpcId;
  readonly role: StoryCharacterRole;
  readonly regionId: RegionId;
  readonly tile: TileCoord;
  /** Optional alternate tile when intercepting Xiao Li in front of Gerbang Naga at 5/5 Wu Chang */
  readonly interceptTile?: TileCoord;
  readonly nametagBgHex: string;
  readonly nametagTextHex: string;
  readonly accentColor: number;
  readonly accentHex: string;
}

/**
 * Four group members integrated as active pixel-art NPCs across the 4 island regions:
 * - Wilayah 1 (Naga): Master Eben (Hero — murni percakapan) + Rival Natan (Villain intro conflict)
 * - Wilayah 2 (Kura-kura/Gui): Master Nanda (Hero — murni percakapan, diposisikan jauh dari Shishi)
 * - Wilayah 3 (Burung Hong/Fenghuang): Master Ardo (Hero — Cuju + 1 Pertanyaan Sikap Moral tanpa hadiah Wu Chang)
 * - Wilayah 4 (Qilin — Depan Gerbang Naga): Rival Natan (Villain — Quiz confrontation)
 */
export const STORY_NPCS: readonly StoryNpcDefinition[] = [
  {
    id: 'master_eben',
    role: 'hero',
    regionId: 'naga',
    // Digeser 2 tile ke kiri di lantai batu (6,13) agar berjarak 4 tile dari Rival Natan (10,13)
    // sehingga sprite dan nametag keduanya rapi serta tidak saling bertumpuk.
    tile: { col: 6, row: 13 },
    nametagBgHex: '#064e3bf0',
    nametagTextHex: '#a7f3d0',
    accentColor: 0x34d399,
    accentHex: '#6ee7b7',
  },
  {
    id: 'rival_natan_intro',
    role: 'villain',
    regionId: 'naga',
    tile: { col: 10, row: 13 },
    nametagBgHex: '#450a0af0',
    nametagTextHex: '#fca5a5',
    accentColor: 0xef4444,
    accentHex: '#fca5a5',
  },
  {
    id: 'master_nanda',
    role: 'hero',
    regionId: 'gui',
    // Digeser ke sisi barat jembatan papan (19,26) agar berjarak 4 tile dari patung Shishi (23,25)
    tile: { col: 19, row: 26 },
    nametagBgHex: '#4c0519f0',
    nametagTextHex: '#fbcfe8',
    accentColor: 0xf472b6,
    accentHex: '#f9a8d4',
  },
  {
    id: 'master_ardo',
    role: 'hero',
    regionId: 'fenghuang',
    tile: { col: 39, row: 34 },
    nametagBgHex: '#172554f0',
    nametagTextHex: '#93c5fd',
    accentColor: 0x60a5fa,
    accentHex: '#93c5fd',
  },
  {
    id: 'rival_natan_gate',
    role: 'villain',
    regionId: 'qilin',
    tile: { col: 49, row: 5 },
    interceptTile: { col: 47, row: 4 },
    nametagBgHex: '#450a0af0',
    nametagTextHex: '#fca5a5',
    accentColor: 0xef4444,
    accentHex: '#fca5a5',
  },
];

export interface MasterRegionSpec {
  readonly masterId: StoryHeroMasterId;
  readonly acceptedMiniGames: readonly MiniGameId[];
  readonly hasMoralQuestion: boolean;
}

export const MASTER_REGION_SPECS: Readonly<Record<StoryHeroMasterId, MasterRegionSpec>> = {
  master_eben: {
    masterId: 'master_eben',
    acceptedMiniGames: ['she_archery', 'li_ritual'],
    hasMoralQuestion: false,
  },
  master_nanda: {
    masterId: 'master_nanda',
    acceptedMiniGames: ['mount_tai_climb', 'yu_chariot', 'yue_music'],
    hasMoralQuestion: false,
  },
  master_ardo: {
    masterId: 'master_ardo',
    acceptedMiniGames: ['cuju_ball'],
    hasMoralQuestion: true,
  },
};

export interface MasterArdoMoralSpec {
  readonly masterId: 'master_ardo';
  readonly dilemmaId: MoralDilemmaId;
  /** Which option index (0 or 1) aligns with fairness & sportsmanship */
  readonly correctOptionIndex: 0 | 1;
}

/**
 * Hanya Master Ardo yang memiliki 1 Pertanyaan Sikap Moral (keadilan/sportivitas).
 * Aturan mutlak: menjawab benar TIDAK pernah membuka kebajikan Wu Chang apa pun —
 * kelima kebajikan Wu Chang hanya didapat dari menyelesaikan mini-game di arena peta.
 */
export const MASTER_ARDO_MORAL_SPEC: MasterArdoMoralSpec = {
  masterId: 'master_ardo',
  dilemmaId: 'moral_ardo',
  correctOptionIndex: 0,
};

export function hasMoralQuestion(masterId: StoryHeroMasterId): boolean {
  return MASTER_REGION_SPECS[masterId].hasMoralQuestion;
}

export function hasCompletedMasterMiniGame(
  masterId: StoryHeroMasterId,
  completedMiniGames: readonly MiniGameId[],
): boolean {
  const spec = MASTER_REGION_SPECS[masterId];
  return spec.acceptedMiniGames.some((id) => completedMiniGames.includes(id));
}

export function evaluateMasterArdoMoralChoice(chosenOptionIndex: 0 | 1): {
  readonly isCorrect: boolean;
} {
  return {
    isCorrect: chosenOptionIndex === MASTER_ARDO_MORAL_SPEC.correctOptionIndex,
  };
}

export function isWuChangComplete(unlockedCount: number, totalVirtues = 5): boolean {
  return unlockedCount >= totalVirtues;
}
