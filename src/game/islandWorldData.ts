import {
  BONUS_MINIGAME_SPOTS,
  getTileAt,
  ISLAND_NPCS,
  MINIGAME_PLACEHOLDERS,
  PLAYABLE_MINIGAME_SPOTS,
  type IslandTileCode,
  type TileCoord,
} from './islandMapData.js';
import { REGION_ORDER, type RegionId } from './islandRegions.js';

export type CollectibleKind = 'coin' | 'scroll';

export type CollectibleId =
  | 'coin_naga_1'
  | 'coin_naga_2'
  | 'scroll_naga'
  | 'coin_qilin_1'
  | 'coin_qilin_2'
  | 'scroll_qilin'
  | 'coin_gui_1'
  | 'coin_gui_2'
  | 'scroll_gui'
  | 'coin_fenghuang_1'
  | 'coin_fenghuang_2'
  | 'scroll_fenghuang';

export interface CollectibleDefinition {
  readonly id: CollectibleId;
  readonly kind: CollectibleKind;
  readonly regionId: RegionId;
  readonly tile: TileCoord;
}

export type SteleId =
  | 'stele_naga_koi'
  | 'stele_naga_archery'
  | 'stele_qilin_six_arts'
  | 'stele_qilin_virtues'
  | 'stele_gui_taishan'
  | 'stele_gui_chariot'
  | 'stele_fenghuang_harmony'
  | 'stele_fenghuang_festival';

export interface SteleDefinition {
  readonly id: SteleId;
  readonly regionId: RegionId;
  readonly tile: TileCoord;
}

export type SignpostId =
  | 'sign_naga_crossroad'
  | 'sign_qilin_crossroad'
  | 'sign_gui_crossroad'
  | 'sign_fenghuang_crossroad';

export interface SignpostDefinition {
  readonly id: SignpostId;
  readonly regionId: RegionId;
  readonly tile: TileCoord;
}

export type ResidentNpcId =
  | 'resident_naga_1'
  | 'resident_naga_2'
  | 'resident_naga_3'
  | 'resident_qilin_1'
  | 'resident_qilin_2'
  | 'resident_qilin_3'
  | 'resident_gui_1'
  | 'resident_gui_2'
  | 'resident_gui_3'
  | 'resident_fenghuang_1'
  | 'resident_fenghuang_2'
  | 'resident_fenghuang_3';

export type VirtueReactionTier = 'early' | 'growing' | 'nearComplete' | 'complete';

export interface ResidentNpcDefinition {
  readonly id: ResidentNpcId;
  readonly regionId: RegionId;
  readonly tile: TileCoord;
  readonly behavior: 'stationary' | 'stroll';
  readonly patrolWaypoints?: readonly TileCoord[];
  readonly strollSpeed?: number;
}

export type SecretAreaId = 'sishu_chamber' | 'elder_koi_pond';

export type IslandBuildingId =
  | 'building_naga_cottage'
  | 'building_fenghuang_teahouse'
  | 'building_pixiu_shop'
  | 'building_gui_stilt_house'
  | 'building_baize_library'
  | 'building_qilin_dorm_west'
  | 'building_qilin_dorm_east';

export type IslandBuildingKind =
  | 'naga_cottage'
  | 'fenghuang_teahouse'
  | 'pixiu_shop'
  | 'gui_stilt_house'
  | 'baize_library'
  | 'qilin_dorm';

export type IslandBuildingRole = 'residence' | 'landmark';

export interface IslandBuildingDefinition {
  readonly id: IslandBuildingId;
  readonly kind: IslandBuildingKind;
  readonly role: IslandBuildingRole;
  readonly regionId: RegionId;
  readonly footprintTiles: readonly TileCoord[];
  readonly doorTile: TileCoord;
  readonly replacesSolidTiles: boolean;
  readonly hasChimneySmoke: boolean;
  readonly hasLantern: boolean;
  readonly hasWindowGlow: boolean;
}

export type SiShuBookId = 'da_xue' | 'zhong_yong' | 'lun_yu' | 'mengzi';

export interface SecretAreaDefinition {
  readonly id: SecretAreaId;
  readonly regionId: RegionId;
  readonly bounds: {
    readonly minCol: number;
    readonly maxCol: number;
    readonly minRow: number;
    readonly maxRow: number;
  };
  readonly markerTile: TileCoord;
}

export interface SiShuBookDefinition {
  readonly id: SiShuBookId;
  readonly secretAreaId: 'sishu_chamber';
  readonly regionId: 'qilin';
  readonly hanzi: string;
  readonly tile: TileCoord;
}

export interface ElderKoiNpcDefinition {
  readonly id: 'elder_koi';
  readonly secretAreaId: 'elder_koi_pond';
  readonly regionId: 'naga';
  readonly tile: TileCoord;
  readonly interactBankTile: TileCoord;
}

export type LandmarkPropKind =
  | 'bamboo_clump'
  | 'canopy_bamboo'
  | 'canopy_ginkgo'
  | 'bridge_post'
  | 'river_rock'
  | 'lotus_bloom'
  | 'garden_arch_h'
  | 'garden_arch_v'
  | 'red_lantern'
  | 'fenghuang_pavilion'
  | 'flower_bed'
  | 'pier_post'
  | 'marsh_stone_lantern'
  | 'marsh_reeds'
  | 'mossy_boulder'
  | 'temple_stairs'
  | 'temple_pillar'
  | 'tournament_banner_naga'
  | 'tournament_banner_fenghuang'
  | 'tournament_banner_gui'
  | 'tournament_banner_qilin';

export interface LandmarkPropDefinition {
  readonly id: string;
  readonly kind: LandmarkPropKind;
  readonly regionId: RegionId;
  readonly tile: TileCoord;
  readonly solid: boolean;
  readonly layer: 'ground' | 'ysort' | 'overhead';
  /** Optional hitbox dimensions when solid is true */
  readonly colliderSize?: { readonly w: number; readonly h: number; readonly offsetY?: number };
}

export interface FastTravelDestination {
  readonly regionId: RegionId;
  readonly targetTile: TileCoord;
  readonly isCurrent: boolean;
  readonly unlocked: boolean;
  readonly selectable: boolean;
}

export interface RegionCollectibleProgress {
  readonly regionId: RegionId;
  readonly coinsFound: number;
  readonly coinsTotal: number;
  readonly scrollsFound: number;
  readonly scrollsTotal: number;
  readonly allCollected: boolean;
}

// ============================================================================
// Collectibles (12 total: 2 Koin Kuno + 1 Gulungan per region)
// ============================================================================
export const ISLAND_COLLECTIBLES: readonly CollectibleDefinition[] = [
  // Wilayah Naga
  { id: 'coin_naga_1', kind: 'coin', regionId: 'naga', tile: { col: 4, row: 2 } },
  { id: 'coin_naga_2', kind: 'coin', regionId: 'naga', tile: { col: 4, row: 19 } },
  { id: 'scroll_naga', kind: 'scroll', regionId: 'naga', tile: { col: 23, row: 2 } },
  // Wilayah Qilin
  { id: 'coin_qilin_1', kind: 'coin', regionId: 'qilin', tile: { col: 36, row: 3 } },
  { id: 'coin_qilin_2', kind: 'coin', regionId: 'qilin', tile: { col: 58, row: 18 } },
  { id: 'scroll_qilin', kind: 'scroll', regionId: 'qilin', tile: { col: 58, row: 3 } },
  // Wilayah Kura-kura (Gui)
  { id: 'coin_gui_1', kind: 'coin', regionId: 'gui', tile: { col: 5, row: 24 } },
  { id: 'coin_gui_2', kind: 'coin', regionId: 'gui', tile: { col: 26, row: 25 } },
  { id: 'scroll_gui', kind: 'scroll', regionId: 'gui', tile: { col: 5, row: 34 } },
  // Wilayah Burung Hong (Fenghuang)
  { id: 'coin_fenghuang_1', kind: 'coin', regionId: 'fenghuang', tile: { col: 36, row: 24 } },
  { id: 'coin_fenghuang_2', kind: 'coin', regionId: 'fenghuang', tile: { col: 47, row: 41 } },
  { id: 'scroll_fenghuang', kind: 'scroll', regionId: 'fenghuang', tile: { col: 59, row: 29 } },
];

export const COLLECTIBLE_ORDER: readonly CollectibleId[] = ISLAND_COLLECTIBLES.map((c) => c.id);

export const VALID_COLLECTIBLE_IDS = new Set<string>(COLLECTIBLE_ORDER);

// ============================================================================
// Stage 4B — Hidden Secret Areas: Ruang Kitab Si Shu & Kolam Koi Tua
// ============================================================================
export const SECRET_AREA_ORDER: readonly SecretAreaId[] = [
  'sishu_chamber',
  'elder_koi_pond',
];

export const VALID_SECRET_AREA_IDS = new Set<string>(SECRET_AREA_ORDER);

export const SECRET_AREAS: Readonly<Record<SecretAreaId, SecretAreaDefinition>> = {
  sishu_chamber: {
    id: 'sishu_chamber',
    regionId: 'qilin',
    bounds: { minCol: 56, maxCol: 60, minRow: 2, maxRow: 5 },
    markerTile: { col: 58, row: 3 },
  },
  elder_koi_pond: {
    id: 'elder_koi_pond',
    regionId: 'naga',
    bounds: { minCol: 26, maxCol: 30, minRow: 18, maxRow: 20 },
    markerTile: { col: 28, row: 19 },
  },
};

// TODO(review-matakin): Verifikasi penamaan dan aksara Hanzi Empat Kitab Si Shu (四書):
// Da Xue (大學), Zhong Yong (中庸), Lun Yu (論語), dan Mengzi (孟子).
export const SISHU_BOOKS: readonly SiShuBookDefinition[] = [
  { id: 'da_xue', secretAreaId: 'sishu_chamber', regionId: 'qilin', hanzi: '大學', tile: { col: 56, row: 2 } },
  { id: 'zhong_yong', secretAreaId: 'sishu_chamber', regionId: 'qilin', hanzi: '中庸', tile: { col: 60, row: 2 } },
  { id: 'lun_yu', secretAreaId: 'sishu_chamber', regionId: 'qilin', hanzi: '論語', tile: { col: 56, row: 5 } },
  { id: 'mengzi', secretAreaId: 'sishu_chamber', regionId: 'qilin', hanzi: '孟子', tile: { col: 60, row: 5 } },
];

export const ELDER_KOI_NPC: ElderKoiNpcDefinition = {
  id: 'elder_koi',
  secretAreaId: 'elder_koi_pond',
  regionId: 'naga',
  tile: { col: 28, row: 19 },
  interactBankTile: { col: 27, row: 19 },
};

// ============================================================================
// Interactive Stone Steles / Prasasti (8 total: 2 per region)
// ============================================================================
export const ISLAND_STELES: readonly SteleDefinition[] = [
  { id: 'stele_naga_koi', regionId: 'naga', tile: { col: 9, row: 4 } },
  { id: 'stele_naga_archery', regionId: 'naga', tile: { col: 27, row: 14 } },
  { id: 'stele_qilin_six_arts', regionId: 'qilin', tile: { col: 43, row: 7 } },
  { id: 'stele_qilin_virtues', regionId: 'qilin', tile: { col: 51, row: 7 } },
  { id: 'stele_gui_taishan', regionId: 'gui', tile: { col: 5, row: 28 } },
  { id: 'stele_gui_chariot', regionId: 'gui', tile: { col: 24, row: 36 } },
  { id: 'stele_fenghuang_harmony', regionId: 'fenghuang', tile: { col: 58, row: 36 } },
  { id: 'stele_fenghuang_festival', regionId: 'fenghuang', tile: { col: 38, row: 28 } },
];

// ============================================================================
// Interactive Intersection Direction Signposts (4 total: 1 per main crossroad)
// ============================================================================
export const ISLAND_SIGNPOSTS: readonly SignpostDefinition[] = [
  { id: 'sign_naga_crossroad', regionId: 'naga', tile: { col: 18, row: 14 } },
  { id: 'sign_qilin_crossroad', regionId: 'qilin', tile: { col: 43, row: 13 } },
  { id: 'sign_gui_crossroad', regionId: 'gui', tile: { col: 19, row: 28 } },
  { id: 'sign_fenghuang_crossroad', regionId: 'fenghuang', tile: { col: 42, row: 34 } },
];

// ============================================================================
// Resident & Festival Spectator NPCs (12 total: 3 per region)
// Stationary NPCs stand off main paths; strolling NPCs walk gently along
// side edges and never block Xiao Li.
// ============================================================================
export const ISLAND_RESIDENTS: readonly ResidentNpcDefinition[] = [
  // Wilayah Naga
  { id: 'resident_naga_1', regionId: 'naga', tile: { col: 11, row: 14 }, behavior: 'stationary' },
  { id: 'resident_naga_2', regionId: 'naga', tile: { col: 20, row: 7 }, behavior: 'stationary' },
  {
    id: 'resident_naga_3',
    regionId: 'naga',
    tile: { col: 6, row: 8 },
    behavior: 'stroll',
    patrolWaypoints: [
      { col: 4, row: 8 },
      { col: 7, row: 8 },
    ],
    strollSpeed: 32,
  },

  // Wilayah Qilin
  { id: 'resident_qilin_1', regionId: 'qilin', tile: { col: 44, row: 8 }, behavior: 'stationary' },
  { id: 'resident_qilin_2', regionId: 'qilin', tile: { col: 57, row: 13 }, behavior: 'stationary' },
  {
    id: 'resident_qilin_3',
    regionId: 'qilin',
    tile: { col: 50, row: 16 },
    behavior: 'stroll',
    patrolWaypoints: [
      { col: 50, row: 15 },
      { col: 50, row: 18 },
    ],
    strollSpeed: 30,
  },

  // Wilayah Kura-kura (Gui)
  { id: 'resident_gui_1', regionId: 'gui', tile: { col: 9, row: 26 }, behavior: 'stationary' },
  { id: 'resident_gui_2', regionId: 'gui', tile: { col: 18, row: 36 }, behavior: 'stationary' },
  {
    id: 'resident_gui_3',
    regionId: 'gui',
    tile: { col: 26, row: 30 },
    behavior: 'stroll',
    patrolWaypoints: [
      { col: 24, row: 30 },
      { col: 28, row: 30 },
    ],
    strollSpeed: 28,
  },

  // Wilayah Burung Hong (Fenghuang)
  {
    id: 'resident_fenghuang_1',
    regionId: 'fenghuang',
    tile: { col: 49, row: 29 },
    behavior: 'stationary',
  },
  {
    id: 'resident_fenghuang_2',
    regionId: 'fenghuang',
    tile: { col: 52, row: 38 },
    behavior: 'stationary',
  },
  {
    id: 'resident_fenghuang_3',
    regionId: 'fenghuang',
    tile: { col: 40, row: 29 },
    behavior: 'stroll',
    patrolWaypoints: [
      { col: 37, row: 29 },
      { col: 41, row: 29 },
    ],
    strollSpeed: 32,
  },
];

// ============================================================================
// Fast Travel Safe Arrival Coordinates (right beside each region's Shishi)
// ============================================================================
export const REGION_FAST_TRAVEL_TARGETS: Readonly<Record<RegionId, TileCoord>> = {
  naga: { col: 9, row: 10 },
  qilin: { col: 35, row: 11 },
  gui: { col: 21, row: 25 },
  fenghuang: { col: 47, row: 25 },
};

// ============================================================================
// Layered Regional Landmarks & Festival Decorations (strictly off main roads)
// ============================================================================
export const ISLAND_LANDMARK_PROPS: readonly LandmarkPropDefinition[] = [
  // --- Wilayah Naga (Long): bamboo clumps, bridge posts, lotus blooms, river rocks, banners ---
  { id: 'naga_bamboo_1', kind: 'bamboo_clump', regionId: 'naga', tile: { col: 3, row: 5 }, solid: true, layer: 'ysort' },
  { id: 'naga_bamboo_2', kind: 'bamboo_clump', regionId: 'naga', tile: { col: 7, row: 2 }, solid: true, layer: 'ysort' },
  { id: 'naga_bamboo_3', kind: 'bamboo_clump', regionId: 'naga', tile: { col: 3, row: 17 }, solid: true, layer: 'ysort' },
  { id: 'naga_bamboo_4', kind: 'bamboo_clump', regionId: 'naga', tile: { col: 8, row: 18 }, solid: true, layer: 'ysort' },
  { id: 'naga_bamboo_5', kind: 'bamboo_clump', regionId: 'naga', tile: { col: 19, row: 2 }, solid: true, layer: 'ysort' },
  { id: 'naga_bamboo_6', kind: 'bamboo_clump', regionId: 'naga', tile: { col: 25, row: 3 }, solid: true, layer: 'ysort' },
  { id: 'naga_bamboo_7', kind: 'bamboo_clump', regionId: 'naga', tile: { col: 25, row: 17 }, solid: true, layer: 'ysort' },

  // Wooden river bridge corner lantern posts (non-blocking ornamental frames on riverbank water edges)
  { id: 'naga_bridge_post_nw', kind: 'bridge_post', regionId: 'naga', tile: { col: 12, row: 9 }, solid: false, layer: 'ysort' },
  { id: 'naga_bridge_post_ne', kind: 'bridge_post', regionId: 'naga', tile: { col: 15, row: 9 }, solid: false, layer: 'ysort' },
  { id: 'naga_bridge_post_sw', kind: 'bridge_post', regionId: 'naga', tile: { col: 12, row: 13 }, solid: false, layer: 'ysort' },
  { id: 'naga_bridge_post_se', kind: 'bridge_post', regionId: 'naga', tile: { col: 15, row: 13 }, solid: false, layer: 'ysort' },

  // Lotus pond blooms & river rocks along turquoise river & banks
  { id: 'naga_lotus_1', kind: 'lotus_bloom', regionId: 'naga', tile: { col: 14, row: 2 }, solid: false, layer: 'ground' },
  { id: 'naga_lotus_2', kind: 'lotus_bloom', regionId: 'naga', tile: { col: 12, row: 7 }, solid: false, layer: 'ground' },
  { id: 'naga_lotus_3', kind: 'lotus_bloom', regionId: 'naga', tile: { col: 15, row: 15 }, solid: false, layer: 'ground' },
  { id: 'naga_lotus_4', kind: 'lotus_bloom', regionId: 'naga', tile: { col: 13, row: 20 }, solid: false, layer: 'ground' },
  { id: 'naga_rock_1', kind: 'river_rock', regionId: 'naga', tile: { col: 12, row: 4 }, solid: false, layer: 'ground' },
  { id: 'naga_rock_2', kind: 'river_rock', regionId: 'naga', tile: { col: 15, row: 14 }, solid: false, layer: 'ground' },
  { id: 'naga_rock_3', kind: 'river_rock', regionId: 'naga', tile: { col: 12, row: 18 }, solid: false, layer: 'ground' },
  { id: 'naga_rock_bank_1', kind: 'river_rock', regionId: 'naga', tile: { col: 10, row: 14 }, solid: false, layer: 'ground' },
  { id: 'naga_rock_bank_2', kind: 'river_rock', regionId: 'naga', tile: { col: 17, row: 8 }, solid: false, layer: 'ground' },

  // Naga tournament banners framing archery courtyard & south avenue
  { id: 'naga_banner_1', kind: 'tournament_banner_naga', regionId: 'naga', tile: { col: 19, row: 6 }, solid: true, layer: 'ysort' },
  { id: 'naga_banner_2', kind: 'tournament_banner_naga', regionId: 'naga', tile: { col: 27, row: 6 }, solid: true, layer: 'ysort' },
  { id: 'naga_banner_3', kind: 'tournament_banner_naga', regionId: 'naga', tile: { col: 29, row: 9 }, solid: true, layer: 'ysort' },
  { id: 'naga_banner_4', kind: 'tournament_banner_naga', regionId: 'naga', tile: { col: 29, row: 13 }, solid: true, layer: 'ysort' },
  { id: 'naga_banner_5', kind: 'tournament_banner_naga', regionId: 'naga', tile: { col: 19, row: 17 }, solid: true, layer: 'ysort' },
  { id: 'naga_banner_6', kind: 'tournament_banner_naga', regionId: 'naga', tile: { col: 23, row: 17 }, solid: true, layer: 'ysort' },

  // Stage 4B — Subtle non-solid bamboo canopies disguising the hidden passage to Kolam Koi Tua
  { id: 'naga_secret_canopy_1', kind: 'canopy_bamboo', regionId: 'naga', tile: { col: 24, row: 18 }, solid: false, layer: 'overhead' },
  { id: 'naga_secret_canopy_2', kind: 'canopy_bamboo', regionId: 'naga', tile: { col: 24, row: 19 }, solid: false, layer: 'overhead' },
  { id: 'naga_koi_pond_lotus_1', kind: 'lotus_bloom', regionId: 'naga', tile: { col: 29, row: 18 }, solid: false, layer: 'ground' },
  { id: 'naga_koi_pond_lotus_2', kind: 'lotus_bloom', regionId: 'naga', tile: { col: 30, row: 20 }, solid: false, layer: 'ground' },

  // --- Wilayah Qilin: wide stone stairs, temple pillars, four-clan tournament banners ---
  // Walkable ceremonial wide stone stairs ascending to Kuil-Akademi
  { id: 'qilin_stairs_lower_l', kind: 'temple_stairs', regionId: 'qilin', tile: { col: 46, row: 9 }, solid: false, layer: 'ground' },
  { id: 'qilin_stairs_lower_c', kind: 'temple_stairs', regionId: 'qilin', tile: { col: 47, row: 9 }, solid: false, layer: 'ground' },
  { id: 'qilin_stairs_lower_r', kind: 'temple_stairs', regionId: 'qilin', tile: { col: 48, row: 9 }, solid: false, layer: 'ground' },
  { id: 'qilin_stairs_upper_l', kind: 'temple_stairs', regionId: 'qilin', tile: { col: 46, row: 5 }, solid: false, layer: 'ground' },
  { id: 'qilin_stairs_upper_c', kind: 'temple_stairs', regionId: 'qilin', tile: { col: 47, row: 5 }, solid: false, layer: 'ground' },
  { id: 'qilin_stairs_upper_r', kind: 'temple_stairs', regionId: 'qilin', tile: { col: 48, row: 5 }, solid: false, layer: 'ground' },
  { id: 'qilin_stairs_sanct_l', kind: 'temple_stairs', regionId: 'qilin', tile: { col: 46, row: 4 }, solid: false, layer: 'ground' },
  { id: 'qilin_stairs_sanct_c', kind: 'temple_stairs', regionId: 'qilin', tile: { col: 47, row: 4 }, solid: false, layer: 'ground' },
  { id: 'qilin_stairs_sanct_r', kind: 'temple_stairs', regionId: 'qilin', tile: { col: 48, row: 4 }, solid: false, layer: 'ground' },

  // Gilded ivory temple pillars flanking academy terrace & Li court
  { id: 'qilin_pillar_1', kind: 'temple_pillar', regionId: 'qilin', tile: { col: 39, row: 6 }, solid: true, layer: 'ysort' },
  { id: 'qilin_pillar_2', kind: 'temple_pillar', regionId: 'qilin', tile: { col: 55, row: 6 }, solid: true, layer: 'ysort' },
  { id: 'qilin_pillar_3', kind: 'temple_pillar', regionId: 'qilin', tile: { col: 53, row: 9 }, solid: true, layer: 'ysort' },
  { id: 'qilin_pillar_4', kind: 'temple_pillar', regionId: 'qilin', tile: { col: 59, row: 9 }, solid: true, layer: 'ysort' },
  { id: 'qilin_pillar_5', kind: 'temple_pillar', regionId: 'qilin', tile: { col: 53, row: 13 }, solid: true, layer: 'ysort' },
  { id: 'qilin_pillar_6', kind: 'temple_pillar', regionId: 'qilin', tile: { col: 59, row: 13 }, solid: true, layer: 'ysort' },

  // Festival tournament banners representing all 4 clans along Qilin ceremonial avenues
  { id: 'qilin_banner_naga', kind: 'tournament_banner_naga', regionId: 'qilin', tile: { col: 38, row: 9 }, solid: true, layer: 'ysort' },
  { id: 'qilin_banner_gui', kind: 'tournament_banner_gui', regionId: 'qilin', tile: { col: 38, row: 13 }, solid: true, layer: 'ysort' },
  { id: 'qilin_banner_fenghuang', kind: 'tournament_banner_fenghuang', regionId: 'qilin', tile: { col: 42, row: 9 }, solid: true, layer: 'ysort' },
  { id: 'qilin_banner_qilin_w', kind: 'tournament_banner_qilin', regionId: 'qilin', tile: { col: 41, row: 13 }, solid: true, layer: 'ysort' },
  { id: 'qilin_banner_s1', kind: 'tournament_banner_qilin', regionId: 'qilin', tile: { col: 45, row: 18 }, solid: true, layer: 'ysort' },
  { id: 'qilin_banner_s2', kind: 'tournament_banner_fenghuang', regionId: 'qilin', tile: { col: 49, row: 18 }, solid: true, layer: 'ysort' },
  { id: 'qilin_banner_t1', kind: 'tournament_banner_qilin', regionId: 'qilin', tile: { col: 45, row: 6 }, solid: true, layer: 'ysort' },
  { id: 'qilin_banner_t2', kind: 'tournament_banner_qilin', regionId: 'qilin', tile: { col: 49, row: 6 }, solid: true, layer: 'ysort' },
  { id: 'qilin_banner_e1', kind: 'tournament_banner_naga', regionId: 'qilin', tile: { col: 51, row: 9 }, solid: true, layer: 'ysort' },
  { id: 'qilin_banner_e2', kind: 'tournament_banner_gui', regionId: 'qilin', tile: { col: 51, row: 13 }, solid: true, layer: 'ysort' },

  // Stage 4B — Subtle non-solid golden ginkgo canopy disguising the hidden path to Ruang Kitab Si Shu
  { id: 'qilin_secret_canopy_1', kind: 'canopy_ginkgo', regionId: 'qilin', tile: { col: 62, row: 7 }, solid: false, layer: 'overhead' },

  // --- Wilayah Kura-kura (Gui): wooden piers/posts, dim stone lanterns, marsh reeds, mossy boulders ---
  // Wooden coastal pier mooring bollards along water edges (non-blocking edges / swamp edges)
  { id: 'gui_pier_post_1', kind: 'pier_post', regionId: 'gui', tile: { col: 19, row: 38 }, solid: false, layer: 'ysort' },
  { id: 'gui_pier_post_2', kind: 'pier_post', regionId: 'gui', tile: { col: 23, row: 38 }, solid: false, layer: 'ysort' },
  { id: 'gui_pier_post_3', kind: 'pier_post', regionId: 'gui', tile: { col: 12, row: 28 }, solid: false, layer: 'ysort' },
  { id: 'gui_pier_post_4', kind: 'pier_post', regionId: 'gui', tile: { col: 15, row: 28 }, solid: false, layer: 'ysort' },
  { id: 'gui_pier_post_5', kind: 'pier_post', regionId: 'gui', tile: { col: 12, row: 32 }, solid: false, layer: 'ysort' },
  { id: 'gui_pier_post_6', kind: 'pier_post', regionId: 'gui', tile: { col: 15, row: 32 }, solid: false, layer: 'ysort' },
  { id: 'gui_pier_post_7', kind: 'pier_post', regionId: 'gui', tile: { col: 19, row: 39 }, solid: false, layer: 'ysort' },
  { id: 'gui_pier_post_8', kind: 'pier_post', regionId: 'gui', tile: { col: 22, row: 39 }, solid: false, layer: 'ysort' },

  // Dim stone marsh lanterns with subtle violet-amber glow
  { id: 'gui_lantern_1', kind: 'marsh_stone_lantern', regionId: 'gui', tile: { col: 19, row: 24 }, solid: true, layer: 'ysort' },
  { id: 'gui_lantern_2', kind: 'marsh_stone_lantern', regionId: 'gui', tile: { col: 24, row: 28 }, solid: true, layer: 'ysort' },
  { id: 'gui_lantern_3', kind: 'marsh_stone_lantern', regionId: 'gui', tile: { col: 9, row: 32 }, solid: true, layer: 'ysort' },
  { id: 'gui_lantern_4', kind: 'marsh_stone_lantern', regionId: 'gui', tile: { col: 23, row: 34 }, solid: true, layer: 'ysort' },
  { id: 'gui_lantern_5', kind: 'marsh_stone_lantern', regionId: 'gui', tile: { col: 4, row: 30 }, solid: true, layer: 'ysort' },

  // Calm layered marsh reeds along swamp banks & corners (non-solid ground detail)
  { id: 'gui_reeds_1', kind: 'marsh_reeds', regionId: 'gui', tile: { col: 11, row: 25 }, solid: false, layer: 'ground' },
  { id: 'gui_reeds_2', kind: 'marsh_reeds', regionId: 'gui', tile: { col: 11, row: 34 }, solid: false, layer: 'ground' },
  { id: 'gui_reeds_3', kind: 'marsh_reeds', regionId: 'gui', tile: { col: 17, row: 25 }, solid: false, layer: 'ground' },
  { id: 'gui_reeds_4', kind: 'marsh_reeds', regionId: 'gui', tile: { col: 17, row: 34 }, solid: false, layer: 'ground' },
  { id: 'gui_reeds_5', kind: 'marsh_reeds', regionId: 'gui', tile: { col: 4, row: 26 }, solid: false, layer: 'ground' },
  { id: 'gui_reeds_6', kind: 'marsh_reeds', regionId: 'gui', tile: { col: 4, row: 33 }, solid: false, layer: 'ground' },
  { id: 'gui_reeds_7', kind: 'marsh_reeds', regionId: 'gui', tile: { col: 27, row: 28 }, solid: false, layer: 'ground' },
  { id: 'gui_reeds_8', kind: 'marsh_reeds', regionId: 'gui', tile: { col: 25, row: 37 }, solid: false, layer: 'ground' },
  { id: 'gui_reeds_9', kind: 'marsh_reeds', regionId: 'gui', tile: { col: 18, row: 27 }, solid: false, layer: 'ground' },

  // Mossy obsidian boulders off main paths
  { id: 'gui_boulder_1', kind: 'mossy_boulder', regionId: 'gui', tile: { col: 7, row: 24 }, solid: true, layer: 'ysort' },
  { id: 'gui_boulder_2', kind: 'mossy_boulder', regionId: 'gui', tile: { col: 27, row: 26 }, solid: true, layer: 'ysort' },
  { id: 'gui_boulder_3', kind: 'mossy_boulder', regionId: 'gui', tile: { col: 7, row: 35 }, solid: true, layer: 'ysort' },
  { id: 'gui_boulder_4', kind: 'mossy_boulder', regionId: 'gui', tile: { col: 26, row: 34 }, solid: true, layer: 'ysort' },

  // --- Wilayah Burung Hong (Fenghuang): garden arches, red-gold lanterns, small pavilion, flower beds ---
  // Walkable ornate garden archways (overhead arch spans above Xiao Li, zero road blockage!)
  { id: 'fenghuang_arch_north', kind: 'garden_arch_h', regionId: 'fenghuang', tile: { col: 47, row: 26 }, solid: false, layer: 'overhead' },
  { id: 'fenghuang_arch_west', kind: 'garden_arch_v', regionId: 'fenghuang', tile: { col: 35, row: 32 }, solid: false, layer: 'overhead' },
  { id: 'fenghuang_arch_yue', kind: 'garden_arch_h', regionId: 'fenghuang', tile: { col: 55, row: 34 }, solid: false, layer: 'overhead' },

  // Small hexagonal red-gold garden pavilion landmark in NE flower garden
  {
    id: 'fenghuang_pavilion_ne',
    kind: 'fenghuang_pavilion',
    regionId: 'fenghuang',
    tile: { col: 58, row: 25 },
    solid: true,
    layer: 'ysort',
    colliderSize: { w: 46, h: 24, offsetY: 16 },
  },

  // Festive red-gold lantern posts lining plaza edges & garden gates
  { id: 'fenghuang_lantern_1', kind: 'red_lantern', regionId: 'fenghuang', tile: { col: 45, row: 23 }, solid: true, layer: 'ysort' },
  { id: 'fenghuang_lantern_2', kind: 'red_lantern', regionId: 'fenghuang', tile: { col: 49, row: 23 }, solid: true, layer: 'ysort' },
  { id: 'fenghuang_lantern_3', kind: 'red_lantern', regionId: 'fenghuang', tile: { col: 41, row: 27 }, solid: true, layer: 'ysort' },
  { id: 'fenghuang_lantern_4', kind: 'red_lantern', regionId: 'fenghuang', tile: { col: 57, row: 27 }, solid: true, layer: 'ysort' },
  { id: 'fenghuang_lantern_5', kind: 'red_lantern', regionId: 'fenghuang', tile: { col: 34, row: 30 }, solid: true, layer: 'ysort' },
  { id: 'fenghuang_lantern_6', kind: 'red_lantern', regionId: 'fenghuang', tile: { col: 34, row: 34 }, solid: true, layer: 'ysort' },
  { id: 'fenghuang_lantern_7', kind: 'red_lantern', regionId: 'fenghuang', tile: { col: 41, row: 39 }, solid: true, layer: 'ysort' },
  { id: 'fenghuang_lantern_8', kind: 'red_lantern', regionId: 'fenghuang', tile: { col: 53, row: 39 }, solid: true, layer: 'ysort' },

  // Calm layered flower beds filling open lawns without visual clutter
  { id: 'fenghuang_flowers_1', kind: 'flower_bed', regionId: 'fenghuang', tile: { col: 35, row: 26 }, solid: false, layer: 'ground' },
  { id: 'fenghuang_flowers_2', kind: 'flower_bed', regionId: 'fenghuang', tile: { col: 41, row: 24 }, solid: false, layer: 'ground' },
  { id: 'fenghuang_flowers_3', kind: 'flower_bed', regionId: 'fenghuang', tile: { col: 53, row: 24 }, solid: false, layer: 'ground' },
  { id: 'fenghuang_flowers_4', kind: 'flower_bed', regionId: 'fenghuang', tile: { col: 59, row: 27 }, solid: false, layer: 'ground' },
  { id: 'fenghuang_flowers_5', kind: 'flower_bed', regionId: 'fenghuang', tile: { col: 35, row: 36 }, solid: false, layer: 'ground' },
  { id: 'fenghuang_flowers_6', kind: 'flower_bed', regionId: 'fenghuang', tile: { col: 38, row: 41 }, solid: false, layer: 'ground' },
  { id: 'fenghuang_flowers_7', kind: 'flower_bed', regionId: 'fenghuang', tile: { col: 49, row: 39 }, solid: false, layer: 'ground' },
  { id: 'fenghuang_flowers_8', kind: 'flower_bed', regionId: 'fenghuang', tile: { col: 58, row: 40 }, solid: false, layer: 'ground' },
  { id: 'fenghuang_flowers_9', kind: 'flower_bed', regionId: 'fenghuang', tile: { col: 45, row: 40 }, solid: false, layer: 'ground' },
  { id: 'fenghuang_flowers_10', kind: 'flower_bed', regionId: 'fenghuang', tile: { col: 47, row: 35 }, solid: false, layer: 'ground' },
];

// ============================================================================
// Stage 5A — Traditional Village Houses & Landmark Buildings (7 total)
// Carefully distanced from main highways so navigation stays wide & clear.
// ============================================================================
export const ISLAND_BUILDINGS: readonly IslandBuildingDefinition[] = [
  // Wilayah Naga (Long): Pondok bambu tepi sungai
  {
    id: 'building_naga_cottage',
    kind: 'naga_cottage',
    role: 'residence',
    regionId: 'naga',
    footprintTiles: [
      { col: 7, row: 16 },
      { col: 8, row: 16 },
    ],
    doorTile: { col: 7, row: 17 },
    replacesSolidTiles: false,
    hasChimneySmoke: true,
    hasLantern: true,
    hasWindowGlow: true,
  },
  // Wilayah Burung Hong (Fenghuang): Rumah teh/paviliun beratap merah-emas
  {
    id: 'building_fenghuang_teahouse',
    kind: 'fenghuang_teahouse',
    role: 'residence',
    regionId: 'fenghuang',
    footprintTiles: [
      { col: 42, row: 25 },
      { col: 43, row: 25 },
    ],
    doorTile: { col: 42, row: 26 },
    replacesSolidTiles: false,
    hasChimneySmoke: true,
    hasLantern: true,
    hasWindowGlow: true,
  },
  // Wilayah Burung Hong (Fenghuang): Bangunan fisik Toko Pulau Pixiu (menaungi kios Z)
  {
    id: 'building_pixiu_shop',
    kind: 'pixiu_shop',
    role: 'landmark',
    regionId: 'fenghuang',
    footprintTiles: [
      { col: 51, row: 28 },
      { col: 52, row: 28 },
      { col: 53, row: 28 },
    ],
    doorTile: { col: 52, row: 29 },
    replacesSolidTiles: true,
    hasChimneySmoke: false,
    hasLantern: true,
    hasWindowGlow: true,
  },
  // Wilayah Kura-kura (Gui): Rumah panggung kayu pesisir dengan lentera hangat
  {
    id: 'building_gui_stilt_house',
    kind: 'gui_stilt_house',
    role: 'residence',
    regionId: 'gui',
    footprintTiles: [
      { col: 7, row: 32 },
      { col: 8, row: 32 },
    ],
    doorTile: { col: 7, row: 33 },
    replacesSolidTiles: false,
    hasChimneySmoke: true,
    hasLantern: true,
    hasWindowGlow: true,
  },
  // Wilayah Qilin / Pusat: Bangunan fisik Balai & Perpustakaan Baize di sayap Kuil-Akademi
  {
    id: 'building_baize_library',
    kind: 'baize_library',
    role: 'landmark',
    regionId: 'qilin',
    footprintTiles: [
      { col: 42, row: 4 },
      { col: 43, row: 4 },
      { col: 44, row: 4 },
    ],
    doorTile: { col: 43, row: 5 },
    replacesSolidTiles: true,
    hasChimneySmoke: false,
    hasLantern: true,
    hasWindowGlow: true,
  },
  // Wilayah Qilin / Pusat: Rumah Murid Akademi Barat
  {
    id: 'building_qilin_dorm_west',
    kind: 'qilin_dorm',
    role: 'residence',
    regionId: 'qilin',
    footprintTiles: [
      { col: 35, row: 6 },
      { col: 36, row: 6 },
    ],
    doorTile: { col: 35, row: 7 },
    replacesSolidTiles: false,
    hasChimneySmoke: true,
    hasLantern: true,
    hasWindowGlow: true,
  },
  // Wilayah Qilin / Pusat: Rumah Murid Akademi Tenggara
  {
    id: 'building_qilin_dorm_east',
    kind: 'qilin_dorm',
    role: 'residence',
    regionId: 'qilin',
    footprintTiles: [
      { col: 58, row: 16 },
      { col: 59, row: 16 },
    ],
    doorTile: { col: 58, row: 17 },
    replacesSolidTiles: false,
    hasChimneySmoke: true,
    hasLantern: true,
    hasWindowGlow: true,
  },
];

// ============================================================================
// Pure Helper Functions (used by IslandScene, HudScene, and unit tests)
// ============================================================================

export function getVirtueReactionTier(virtueCount: number): VirtueReactionTier {
  if (virtueCount >= 5) {
    return 'complete';
  }
  if (virtueCount >= 3) {
    return 'nearComplete';
  }
  if (virtueCount >= 1) {
    return 'growing';
  }
  return 'early';
}

export function detectSecretAreaAtTile(col: number, row: number): SecretAreaId | null {
  for (const id of SECRET_AREA_ORDER) {
    const { bounds } = SECRET_AREAS[id];
    if (
      col >= bounds.minCol &&
      col <= bounds.maxCol &&
      row >= bounds.minRow &&
      row <= bounds.maxRow
    ) {
      return id;
    }
  }
  return null;
}

export function getSecretDiscoverySummary(discoveredIds: readonly SecretAreaId[]): {
  readonly discovered: number;
  readonly total: number;
} {
  const unique = new Set<SecretAreaId>();
  for (const id of discoveredIds) {
    if (VALID_SECRET_AREA_IDS.has(id)) {
      unique.add(id);
    }
  }
  return {
    discovered: unique.size,
    total: SECRET_AREA_ORDER.length,
  };
}

export function getFastTravelDestinations(
  currentRegion: RegionId,
  visitedRegions: readonly RegionId[],
): readonly FastTravelDestination[] {
  const visitedSet = new Set<RegionId>(visitedRegions);
  visitedSet.add(currentRegion);

  return REGION_ORDER.map((regionId) => {
    const isCurrent = regionId === currentRegion;
    const unlocked = visitedSet.has(regionId);
    return {
      regionId,
      targetTile: REGION_FAST_TRAVEL_TARGETS[regionId],
      isCurrent,
      unlocked,
      selectable: unlocked && !isCurrent,
    };
  });
}

export function getRegionCollectibleProgress(
  regionId: RegionId,
  collectedIds: readonly CollectibleId[],
): RegionCollectibleProgress {
  const collectedSet = new Set<CollectibleId>(collectedIds);
  const regionItems = ISLAND_COLLECTIBLES.filter((item) => item.regionId === regionId);

  let coinsFound = 0;
  let coinsTotal = 0;
  let scrollsFound = 0;
  let scrollsTotal = 0;

  for (const item of regionItems) {
    const found = collectedSet.has(item.id);
    if (item.kind === 'coin') {
      coinsTotal += 1;
      if (found) {
        coinsFound += 1;
      }
    } else {
      scrollsTotal += 1;
      if (found) {
        scrollsFound += 1;
      }
    }
  }

  return {
    regionId,
    coinsFound,
    coinsTotal,
    scrollsFound,
    scrollsTotal,
    allCollected: coinsFound === coinsTotal && scrollsFound === scrollsTotal,
  };
}

export function getCollectibleSummary(collectedIds: readonly CollectibleId[]): {
  readonly coins: number;
  readonly scrolls: number;
  readonly total: number;
  readonly maxCoins: number;
  readonly maxScrolls: number;
  readonly maxTotal: number;
} {
  const collectedSet = new Set<CollectibleId>(collectedIds);
  let coins = 0;
  let scrolls = 0;
  let maxCoins = 0;
  let maxScrolls = 0;

  for (const item of ISLAND_COLLECTIBLES) {
    const has = collectedSet.has(item.id);
    if (item.kind === 'coin') {
      maxCoins += 1;
      if (has) {
        coins += 1;
      }
    } else {
      maxScrolls += 1;
      if (has) {
        scrolls += 1;
      }
    }
  }

  return {
    coins,
    scrolls,
    total: coins + scrolls,
    maxCoins,
    maxScrolls,
    maxTotal: maxCoins + maxScrolls,
  };
}

const PROTECTED_ROAD_TILES = new Set<IslandTileCode>(['E', 'R']);

/**
 * Checks whether a tile lies directly on a region gate, bridge, or the center lane
 * of any primary highway / mini-game entrance that must remain 100% obstacle-free.
 */
export function isProtectedCorridorTile(col: number, row: number): boolean {
  const code = getTileAt(col, row);
  if (!code) {
    return false;
  }
  if (PROTECTED_ROAD_TILES.has(code)) {
    return true;
  }

  // Primary horizontal arteries across all 4 regions (3-tile-wide roads)
  if (row >= 10 && row <= 12 && col >= 4 && col <= 56) {
    return true;
  }
  if (row >= 31 && row <= 33 && col >= 20 && col <= 56) {
    return true;
  }
  if (row >= 29 && row <= 30 && col >= 8 && col <= 22) {
    return true;
  }

  // Primary vertical arteries connecting gates, academy, and arenas
  if (col >= 20 && col <= 22 && row >= 13 && row <= 38) {
    return true;
  }
  if (col >= 46 && col <= 48 && row >= 4 && row <= 33) {
    return true;
  }

  // Mini-game spot & major NPC immediate tiles
  for (const npc of ISLAND_NPCS) {
    if (npc.tile.col === col && npc.tile.row === row) {
      return true;
    }
  }
  for (const spot of PLAYABLE_MINIGAME_SPOTS) {
    if (Math.abs(spot.tile.col - col) <= 1 && Math.abs(spot.tile.row - row) <= 1) {
      return true;
    }
  }
  for (const spot of BONUS_MINIGAME_SPOTS) {
    if (Math.abs(spot.tile.col - col) <= 1 && Math.abs(spot.tile.row - row) <= 1) {
      return true;
    }
  }
  for (const spot of MINIGAME_PLACEHOLDERS) {
    if (Math.abs(spot.tile.col - col) <= 1 && Math.abs(spot.tile.row - row) <= 1) {
      return true;
    }
  }

  return false;
}
