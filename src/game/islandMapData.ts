import {
  ISLAND_TOTAL_COLS,
  ISLAND_TOTAL_ROWS,
  type RegionId,
} from './islandRegions.js';
import {
  CUJU_VIRTUE_REWARD,
  JOURNEY_VIRTUE_REWARD,
  LI_VIRTUE_REWARD,
  MOUNT_TAI_VIRTUE_REWARD,
  YU_VIRTUE_REWARD,
  YUE_VIRTUE_REWARD,
  type VirtueId,
} from './virtues.js';
import type { BonusMiniGameId } from '../minigames/types.js';

// Walkable tiles:
// G = Naga jade meadow grass
// P = Stone footpath
// C = Naga archery courtyard stone
// R = Wooden river bridge
// Q = Qilin golden-white meadow grass
// M = Qilin white-gold marble road & Kuil-Akademi terrace
// U = Gui dark obsidian-purple marsh ground
// O = Gui marsh boardwalk / coastal pier
// F = Fenghuang crimson-gold garden grass
// H = Fenghuang golden-red flower plaza / trail
// E = Region gate threshold stone
//
// Solid obstacle tiles:
// B = Naga dense bamboo grove
// W = Naga turquoise river water (animated)
// T = Naga stone lantern
// Y = Qilin golden ginkgo meadow tree
// K = Qilin Kuil-Akademi facade / roof wall
// I = Qilin white-gold temple gate pillar (Paifang)
// S = Gui dark purple swamp & coastal water (animated)
// V = Gui obsidian coastal rock / marsh willow
// L = Fenghuang crimson-gold peony blossom hedge
// X = Fenghuang terraced flower hill rock
// Z = Fenghuang Toko Pulau shop stall structure
export type IslandTileCode =
  | 'G'
  | 'P'
  | 'C'
  | 'R'
  | 'Q'
  | 'M'
  | 'U'
  | 'O'
  | 'F'
  | 'H'
  | 'E'
  | 'B'
  | 'W'
  | 'T'
  | 'Y'
  | 'K'
  | 'I'
  | 'S'
  | 'V'
  | 'L'
  | 'X'
  | 'Z';

export interface TileCoord {
  readonly col: number;
  readonly row: number;
}

export type IslandNpcId =
  | 'xiezhi'
  | 'pixiu'
  | 'baize'
  | 'shishi_naga'
  | 'shishi_fenghuang'
  | 'shishi_gui'
  | 'shishi_qilin';

export type IslandNpcRole = 'referee' | 'merchant' | 'librarian' | 'guardian';

export interface IslandNpcDefinition {
  readonly id: IslandNpcId;
  readonly role: IslandNpcRole;
  readonly regionId: RegionId;
  readonly tile: TileCoord;
}

export type PlayableMiniGameSpotId =
  | 'li_ritual'
  | 'mount_tai_climb'
  | 'yu_chariot'
  | 'yue_music'
  | 'journey_run'
  | 'cuju_ball';

export interface PlayableMiniGameSpotDefinition {
  readonly id: PlayableMiniGameSpotId;
  readonly regionId: RegionId;
  readonly tile: TileCoord;
  readonly virtueReward: VirtueId;
  readonly implemented: true;
}

export interface BonusMiniGameSpotDefinition {
  readonly id: BonusMiniGameId;
  readonly regionId: RegionId;
  readonly tile: TileCoord;
  readonly implemented: true;
}

export type UpcomingMiniGameId = string;

export interface MiniGamePlaceholderDefinition {
  readonly id: UpcomingMiniGameId;
  readonly regionId: RegionId;
  readonly tile: TileCoord;
  readonly implemented: false;
}

// ============================================================================
// Quadrant 1 (Top-Left, cols 0..31, rows 0..21): Wilayah Naga (Long)
// Preserves Stage 1 bamboo grove, turquoise river, bridge, and archery courtyard,
// with an eastern gate into Wilayah Qilin and a southern gate into Wilayah Kura-kura.
// ============================================================================
const NAGA_ROWS_FINAL: readonly string[] = [
  'BBBBBBBBBBBBWWWWBBBBBBBBBBBBBBBB', // row 0
  'BBBBGGGGGBBBWWWWBBBBGGGGGBBBBBBB', // row 1
  'BBBGGGGGGGBBWWWWBBBGGGGGGGBBBBBB', // row 2
  'BBGGGBBGGGBBWWWWBBGGGBBGGGGBBBBB', // row 3
  'BBGGGGGGGGBBWWWWBBGGGGGGGGGBBBBB', // row 4
  'BBGGGBGGGGBBWWWWBBGGCCCTCCCGGGBB', // row 5
  'BBGGGGGGGGBBWWWWBBGCCCCCCCCCGGBB', // row 6
  'BBGGBBGGGGBBWWWWBBGCCCCCCCCCGGBB', // row 7
  'BBGGGGGGGGGGWWWWGGGCCCCCCCCCGGBB', // row 8  Shishi Naga at (9,8)
  'BBGGGGPPPPPPWWWWPPPCCCCCCCCCTGBB', // row 9
  'BBGGPPPPPPPPRRRRPPPCCCCCCCCCCPPE', // row 10 -> East gate to Qilin
  'BBGGPPPPPPPPRRRRPPPCCCCCCCCCCPPE', // row 11 -> East gate to Qilin
  'BBGGPPPPPPPPRRRRPPPCCCCCCCCCCPPE', // row 12 -> East gate to Qilin
  'BBGGGGPPPPPPWWWWPPPCCCCCCCCCTGBB', // row 13
  'BBGGGGGGGGGGWWWWGGGCCCCCCCCCGGBB', // row 14
  'BBGGBBGGGGBBWWWWBBGCCCCCCCCCGGBB', // row 15
  'BBGGGGGGGGBBWWWWBBGGPPPTCCCGGGBB', // row 16 (cols 20..22 = PPP)
  'BBGGGBGGGGBBWWWWBBGGPPPGGGGBBBBB', // row 17 (cols 20..22 = PPP)
  'BBGGGGGGGGBBWWWWBBGGPPPGGGGGWWWB', // row 18 -> Secret hidden bamboo path to Kolam Koi Tua (cols 24..30)
  'BBBGGGGGGGBBWWWWBBBGPPPGGGGGWWWB', // row 19 -> Kolam Koi Tua (water cols 28..30, Elder Koi at 28,19)
  'BBBBGGGGGBBBWWWWBBBGPPPGBBGGWWWB', // row 20 -> Southern bank of Kolam Koi Tua
  'BBBBBBBBBBBBWWWWBBBBEEEBBBBBBBBB', // row 21 -> South gate to Gui (cols 20..22)
];

// ============================================================================
// Quadrant 2 (Top-Right, cols 32..63, rows 0..21): Wilayah Qilin
// Yellow-white sunlit meadow, golden trees, Paifang temple gate, and Kuil-Akademi.
// West gate at local col 0 (world col 32), rows 10..12.
// South gate at local cols 14..16 (world cols 46..48), row 21.
// ============================================================================
const QILIN_ROWS_FINAL: readonly string[] = [
  'YYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYY', // row 0
  'YYYYQQQQQKKKKKKKKKKKKKYKKKKKKKYY', // row 1  Kuil-Akademi roof + north wall of Ruang Kitab Si Shu
  'YYYQQQQQQKKKKKKKKKKKKKYKMMMMMKYY', // row 2  Ruang Kitab Si Shu interior (world cols 56..60)
  'YYQQQQQQQKKKKKMMMKKKKKYKMMMMMMMY', // row 3  Kuil-Akademi entrance + Ruang Kitab Si Shu east doorway (world 61..62)
  'YYQQYQQQQKKKKKMMMKKKKKYKMMMMMMMY', // row 4  Kuil-Akademi pillars + Ruang Kitab Si Shu east doorway (world 61..62)
  'YYQQQQQQQIMMMMMMMMMMMIQKMMMMMKMY', // row 5  Academy terrace + Ruang Kitab Si Shu south row + hidden east corridor (62)
  'YYQQQQQQQMMMMMMMMMMMMMQQKKKKKKQY', // row 6  Academy terrace + Ruang Kitab Si Shu south wall + hidden east corridor (62)
  'YYQQQQQQQMMMMMMMMMMMMMQQYYYYYYQY', // row 7  Baize at (47,7), Shu Math at (53,7), hidden ginkgo gap at (62,7)
  'YYQQQQQQQMMMMMMMMMMMMMQQQQQQQYQY', // row 8  Subtle hidden entrance gap at world (62,8) behind golden tree (61,8)
  'YIQQQQQQQQQQQIMMMIQQQMMMMMMMQQQY', // row 9  West gate pillar (local 1), Temple gate pillars (local 13,17)
  'EMMMMMMMMMMMMMMMMMMMMMMMMMMMQQQY', // row 10 West gate -> East ceremonial court (Li at world 55,10 -> local 23,10)
  'EMMMMMMMMMMMMMMMMMMMMMMMMMMMQQYY', // row 11
  'EMMMMMMMMMMMMMMMMMMMMMMMMMMMQQYY', // row 12
  'YIQQQQQQQQQQQIMMMIQQQMMMMMMMQQYY', // row 13
  'YYQQQQYQQQQQQQMMMQQQQQQQQQYQQQYY', // row 14
  'YYQQQQMMMMMMMMMMMQQQQQQQQQQQQQYY', // row 15 Path branch to Journey Run plaza
  'YYQQQQMMMMMMMMMMMQQQQQQQQQQQQQYY', // row 16 Journey placeholder at world (39,16) -> local (7,16)
  'YYQQQQMMMQQQQQMMMQQQQQYQQQQQQQYY', // row 17
  'YYQQYQQQQQQQQQMMMQQQQQQQQQQQQQYY', // row 18
  'YYYQQQQQQQQQQQMMMQQQQQQQQQQQQYYY', // row 19
  'YYYYQQQQQQQQQIMMMIQQQQQQQQQQYYYY', // row 20 South temple gate pillars
  'YYYYYYYYYYYYYYEEEYYYYYYYYYYYYYYY', // row 21 South gate to Fenghuang (local 14..16 = world 46..48)
];

// ============================================================================
// Quadrant 3 (Bottom-Left, cols 0..31, rows 22..43): Wilayah Kura-kura (Gui)
// Black-purple coastline & marsh. Naga's river (cols 12..15) flows into dark swamp S.
// North gate at cols 20..22, row 22.
// East gate at col 31, rows 31..33.
// ============================================================================
const GUI_ROWS_FINAL: readonly string[] = [
  'VVVVVVVVVVVVSSSSVVVVEEEVVVVVVVVV', // row 22 (local 0) North gate from Naga (cols 20..22)
  'SSVVUUUUUUVVSSSSVVUUOOOUUUVVVVVV', // row 23 (local 1)
  'SSVUUUUUUUVVSSSSVUUUOOOUUUUUVVVV', // row 24 (local 2)
  'SSVUUUUUUUVVSSSSVUUUOOOUUUUUUVVV', // row 25 (local 3) Shishi Gui at (23,25); continuous boardwalk cols 20..22
  'SSVUUUVUUUVVSSSSVUUUOOOUUUUUVVVV', // row 26 (local 4)
  'SSVUUUUUUUVVSSSSVUUUOOOUUVUUUVVV', // row 27 (local 5)
  'SSVUUUUUUUUVSSSSUUUUOOOUUUUUUVVV', // row 28 (local 6) Mount Tai at (8,28)
  'SSVUUUUUOOOOOOOOOOOOOOOUUUUUUVVV', // row 29 (local 7) Marsh boardwalk bridge across swamp S -> Mount Tai & East
  'SSVUUUUUOOOOOOOOOOOOOOOUUUUUUVVV', // row 30 (local 8)
  'SSVUUUUUUUOOOOOOOOOOOOOOOOOOOOOE', // row 31 (local 9) East gate to Fenghuang
  'SSVUUUUUUUVVSSSSUUUUOOOOOOOOOOOE', // row 32 (local 10) East gate to Fenghuang
  'SSVUUUVUUUVVSSSSUUUUOOOOOOOOOOOE', // row 33 (local 11) East gate to Fenghuang
  'SSVUUUUUUUVVSSSSVUUUOOOUUUUUUVVV', // row 34 (local 12)
  'SSVVUUUUUVVVSSSSVUUUOOOUUVUUUVVV', // row 35 (local 13)
  'SSSVVUUUVVVVSSSSVUUUOOOUUUUUVVVV', // row 36 (local 14)
  'SSSSVVVVVVVSSSSSVUUUOOOUUUUVVVVV', // row 37 (local 15) Yu Chariot placeholder at (20,37)
  'SSSSSSSSSSSSSSSSVUUUOOOUUUVVVVVV', // row 38 (local 16)
  'SSSSSSSSSSSSSSSSVVUUUUUUUVVVVVVV', // row 39 (local 17)
  'SSSSSSSSSSSSSSSSSVVVUUUVVVVVSSSS', // row 40 (local 18)
  'SSSSSSSSSSSSSSSSSSSVVVVVVSSSSSSS', // row 41 (local 19)
  'SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS', // row 42 (local 20)
  'SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS', // row 43 (local 21)
];

// ============================================================================
// Quadrant 4 (Bottom-Right, cols 32..63, rows 22..43): Wilayah Burung Hong (Fenghuang)
// Red-gold flower gardens & terraced blossom hills, plus Pixiu's Toko Pulau.
// North gate at local cols 14..16 (world cols 46..48), row 22.
// West gate at local col 0 (world col 32), rows 31..33.
// ============================================================================
const FENGHUANG_ROWS_FINAL: readonly string[] = [
  'LLLLLLLLLLLLLLEEELLLLLLLLLLLLLLL', // row 22 (local 0) North gate from Qilin (local 14..16)
  'LLLLFFFFFFFFFFHHHFFFFFFFFFFFLLLL', // row 23 (local 1)
  'LLLFFFFLFFFFFFHHHFFFFFFLFFFFFLLL', // row 24 (local 2)
  'LLFFFFFFFFFFFFHHHFFFFFFFFFFFFFLL', // row 25 (local 3) Shishi Fenghuang at world (45,25) -> local (13,3)
  'LLFFFFXFFFFFFFHHHFFFFFFFXXFFFFLL', // row 26 (local 4)
  'LLFFFFFFFFFHHHHHHHHHHHHHHHFFFFLL', // row 27 (local 5)
  'LLFFLFFFFFFHHHHHHHHZZZHHHHFFFFLL', // row 28 (local 6) Toko Pulau stalls (local 19..21 = world 51..53)
  'LLFFFFFFFFFHHHHHHHHHHHHHHHFFFFLL', // row 29 (local 7) Shop plaza
  'LLFFFFFFFFFHHHHHHHHHHHHHHHFFFFLL', // row 30 (local 8) Pixiu stands at world (52,30) -> local (20,8)
  'EHHHHHHHHHHHHHHHHHHHHHHHHHFFFFLL', // row 31 (local 9) West gate from Gui
  'EHHHHHHHHHHHHHHHHHHHHHHHHHFFFFLL', // row 32 (local 10) West gate from Gui
  'EHHHHHHHHHHHHHHHHHHHHHHHHHFFFFLL', // row 33 (local 11) West gate from Gui
  'LLFFFFFFFFFHHHFFFFFFFFHHHFFFFFLL', // row 34 (local 12)
  'LLFFLFFFFFFHHHFFFLLFFFHHHFFLFFLL', // row 35 (local 13)
  'LLFFFFHHHHHHHFFFFXXFFFHHHHHHFFLL', // row 36 (local 14)
  'LLFFFFHHHHHHHFFFFFFFFFHHHHHHFFLL', // row 37 (local 15) Cuju at world (39,37)->local(7,15), Yue at world (55,37)->local(23,15)
  'LLFFFFHHHHHHHFFFFLLFFFHHHHHHFFLL', // row 38 (local 16)
  'LLFFFFFFFFFFFFFFFFFFXFFFFFFFFFLL', // row 39 (local 17)
  'LLLFFXXFFFFFFFFFFFFFFFFFXXFFFLLL', // row 40 (local 18)
  'LLLLFFFFLFFFFFFFFFFFFFLFFFFFLLLL', // row 41 (local 19)
  'LLLLLLFFFFFFFFFFFFFFFFFFFFLLLLLL', // row 42 (local 20)
  'LLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLL', // row 43 (local 21)
];

export const ISLAND_MAP_ROWS: readonly string[] = [
  ...NAGA_ROWS_FINAL.map((row, idx) => `${row}${QILIN_ROWS_FINAL[idx]}`),
  ...GUI_ROWS_FINAL.map((row, idx) => `${row}${FENGHUANG_ROWS_FINAL[idx]}`),
];

export const ISLAND_MAP_COLS = ISLAND_TOTAL_COLS;
export const ISLAND_MAP_HEIGHT_TILES = ISLAND_TOTAL_ROWS;

// Preserve Stage 1 exported symbols for clarity & compatibility
export const NAGA_MAP_ROWS = NAGA_ROWS_FINAL;
export const NAGA_MAP_COLS = NAGA_ROWS_FINAL[0].length;
export const NAGA_MAP_HEIGHT_TILES = NAGA_ROWS_FINAL.length;

export const VALID_TILE_CODES = new Set<IslandTileCode>([
  'G',
  'P',
  'C',
  'R',
  'Q',
  'M',
  'U',
  'O',
  'F',
  'H',
  'E',
  'B',
  'W',
  'T',
  'Y',
  'K',
  'I',
  'S',
  'V',
  'L',
  'X',
  'Z',
]);

export const SOLID_TILES = new Set<IslandTileCode>([
  'B',
  'W',
  'T',
  'Y',
  'K',
  'I',
  'S',
  'V',
  'L',
  'X',
  'Z',
]);

export function getTileAt(col: number, row: number): IslandTileCode | null {
  if (
    row < 0 ||
    row >= ISLAND_MAP_ROWS.length ||
    col < 0 ||
    col >= ISLAND_MAP_ROWS[row].length
  ) {
    return null;
  }
  return ISLAND_MAP_ROWS[row][col] as IslandTileCode;
}

export function isWalkableTile(col: number, row: number): boolean {
  const tile = getTileAt(col, row);
  if (!tile) {
    return false;
  }
  return !SOLID_TILES.has(tile);
}

// Xiao Li spawns on the west bamboo path of Wilayah Naga (unchanged from Stage 1).
export const PLAYER_SPAWN_TILE: TileCoord = { col: 5, row: 11 };

// Xiezhi awaits in the Bamboo Archery Courtyard just across the wooden bridge (unchanged from Stage 1).
export const XIEZHI_TILE: TileCoord = { col: 21, row: 11 };

export const ISLAND_NPCS: readonly IslandNpcDefinition[] = [
  {
    id: 'xiezhi',
    role: 'referee',
    regionId: 'naga',
    tile: XIEZHI_TILE,
  },
  {
    id: 'pixiu',
    role: 'merchant',
    regionId: 'fenghuang',
    tile: { col: 52, row: 29 },
  },
  {
    id: 'baize',
    role: 'librarian',
    regionId: 'qilin',
    tile: { col: 47, row: 7 },
  },
  {
    id: 'shishi_naga',
    role: 'guardian',
    regionId: 'naga',
    tile: { col: 9, row: 8 },
  },
  {
    id: 'shishi_qilin',
    role: 'guardian',
    regionId: 'qilin',
    tile: { col: 35, row: 9 },
  },
  {
    id: 'shishi_gui',
    role: 'guardian',
    regionId: 'gui',
    tile: { col: 23, row: 25 },
  },
  {
    id: 'shishi_fenghuang',
    role: 'guardian',
    regionId: 'fenghuang',
    tile: { col: 45, row: 25 },
  },
];

// Active core mini-game interaction points (Stage 3A, 3B, and 3C — all 7 core branches active with Xiezhi).
export const PLAYABLE_MINIGAME_SPOTS: readonly PlayableMiniGameSpotDefinition[] = [
  {
    id: 'li_ritual',
    regionId: 'qilin',
    tile: { col: 55, row: 10 },
    virtueReward: LI_VIRTUE_REWARD,
    implemented: true,
  },
  {
    id: 'mount_tai_climb',
    regionId: 'gui',
    tile: { col: 8, row: 28 },
    virtueReward: MOUNT_TAI_VIRTUE_REWARD,
    implemented: true,
  },
  {
    id: 'yu_chariot',
    regionId: 'gui',
    tile: { col: 20, row: 37 },
    virtueReward: YU_VIRTUE_REWARD,
    implemented: true,
  },
  {
    id: 'yue_music',
    regionId: 'fenghuang',
    tile: { col: 55, row: 37 },
    virtueReward: YUE_VIRTUE_REWARD,
    implemented: true,
  },
  {
    id: 'journey_run',
    regionId: 'qilin',
    tile: { col: 39, row: 16 },
    virtueReward: JOURNEY_VIRTUE_REWARD,
    implemented: true,
  },
  {
    id: 'cuju_ball',
    regionId: 'fenghuang',
    tile: { col: 39, row: 37 },
    virtueReward: CUJU_VIRTUE_REWARD,
    implemented: true,
  },
];

// All 7 core mini-game branches on Pulau Si Ling are now active and playable.
export const MINIGAME_PLACEHOLDERS: readonly MiniGamePlaceholderDefinition[] = [];

// Stage 4A — Bonus Six Arts (Enam Seni) entry spots on the Kuil-Akademi terrace flanking Baize (47,7).
export const BONUS_MINIGAME_SPOTS: readonly BonusMiniGameSpotDefinition[] = [
  {
    id: 'shu_calligraphy',
    regionId: 'qilin',
    tile: { col: 41, row: 7 },
    implemented: true,
  },
  {
    id: 'shu_math',
    regionId: 'qilin',
    tile: { col: 53, row: 7 },
    implemented: true,
  },
];

// Decorative archery practice targets in Wilayah Naga (arranged neatly around the east road).
export const DECORATIVE_TARGET_TILES: readonly TileCoord[] = [
  { col: 25, row: 7 },
  { col: 27, row: 7 },
  { col: 25, row: 15 },
];

// Decorative lotus pads floating in the Naga turquoise river.
export const RIVER_LOTUS_TILES: readonly TileCoord[] = [
  { col: 13, row: 3 },
  { col: 14, row: 6 },
  { col: 13, row: 16 },
  { col: 14, row: 19 },
];

// Ambient region decorations (non-solid visual flourishes).
export const FLOWER_BLOSSOM_DECOR_TILES: readonly TileCoord[] = [
  { col: 36, row: 25 },
  { col: 57, row: 25 },
  { col: 48, row: 36 },
  { col: 58, row: 33 },
  { col: 37, row: 40 },
];

export const MARSH_LANTERN_DECOR_TILES: readonly TileCoord[] = [
  { col: 13, row: 24 },
  { col: 14, row: 34 },
  { col: 6, row: 39 },
  { col: 25, row: 38 },
];

export const TEMPLE_SCROLL_DECOR_TILES: readonly TileCoord[] = [
  { col: 43, row: 6 },
  { col: 51, row: 6 },
  { col: 38, row: 7 },
  { col: 57, row: 15 },
];
