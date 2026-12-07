/**
 * Pure TypeScript registry for all 16-bit pixel-art textures, spritesheets,
 * and Phaser animations in Pulau Si Ling: Turnamen Enam Seni.
 *
 * Kept free of runtime Phaser imports so unit tests can verify asset coverage,
 * animation frame counts, and key uniqueness directly under Node.
 */

export const TEXTURE_KEYS = {
  // Stage 1 — Wilayah Naga & shared
  GRASS: 'tile-grass',
  PATH: 'tile-path',
  COURTYARD: 'tile-courtyard',
  WATER_0: 'tile-water-0',
  WATER_1: 'tile-water-1',
  WATER_2: 'tile-water-2',
  WATER_3: 'tile-water-3',
  BRIDGE: 'tile-bridge',
  BAMBOO: 'tile-bamboo',
  LANTERN: 'tile-lantern',
  LOTUS: 'deco-lotus',
  TARGET_PROP: 'deco-target',
  XIAO_LI: 'sprite-xiaoli',
  XIEZHI: 'sprite-xiezhi',
  ARROW: 'sprite-arrow',
  LEAF: 'sprite-leaf',
  EXCLAIM: 'sprite-exclaim',

  // Stage 2 — Region borders & biome tiles
  GATE_THRESHOLD: 'tile-gate-threshold',

  // Qilin (yellow-white, meadow & temple-academy)
  QILIN_GRASS: 'tile-qilin-grass',
  QILIN_MARBLE: 'tile-qilin-marble',
  QILIN_TREE: 'tile-qilin-tree',
  QILIN_TEMPLE_WALL: 'tile-qilin-temple-wall',
  QILIN_GATE_PILLAR: 'tile-qilin-gate-pillar',

  // Gui (black-purple, coast & marsh)
  GUI_MARSH_GRASS: 'tile-gui-marsh-grass',
  GUI_WATER_0: 'tile-gui-water-0',
  GUI_WATER_1: 'tile-gui-water-1',
  GUI_WATER_2: 'tile-gui-water-2',
  GUI_WATER_3: 'tile-gui-water-3',
  GUI_BOARDWALK: 'tile-gui-boardwalk',
  GUI_ROCK_WILLOW: 'tile-gui-rock-willow',

  // Fenghuang (red-gold, flower gardens & blossom hills)
  FENGHUANG_GRASS: 'tile-fenghuang-grass',
  FENGHUANG_PLAZA: 'tile-fenghuang-plaza',
  FENGHUANG_FLOWER_BUSH: 'tile-fenghuang-flower-bush',
  FENGHUANG_HILL_CLIFF: 'tile-fenghuang-hill-cliff',
  FENGHUANG_SHOP_STALL: 'tile-fenghuang-shop-stall',

  // Mythical NPCs (single-frame portrait/static keys)
  PIXIU: 'sprite-pixiu',
  BAIZE: 'sprite-baize',
  SHISHI_NAGA: 'sprite-shishi-naga',
  SHISHI_QILIN: 'sprite-shishi-qilin',
  SHISHI_GUI: 'sprite-shishi-gui',
  SHISHI_FENGHUANG: 'sprite-shishi-fenghuang',

  // Challenge stands & biome decorations
  CHALLENGE_STAND_QILIN: 'prop-challenge-qilin',
  CHALLENGE_STAND_FENGHUANG: 'prop-challenge-fenghuang',
  CHALLENGE_STAND_GUI: 'prop-challenge-gui',
  FLOWER_PETAL_DECO: 'deco-flower-petal',
  MARSH_LANTERN_DECO: 'deco-marsh-lantern',
  TEMPLE_SCROLL_DECO: 'deco-temple-scroll',

  // Stage 3A — Li & Mount Tai sprites
  LI_OPPONENT: 'sprite-li-opponent',
  LI_TOKEN_SALUTE: 'sprite-li-salute',
  LI_TOKEN_BOW: 'sprite-li-bow',
  TAI_BOULDER: 'sprite-tai-boulder',
  TAI_BARRIER: 'sprite-tai-barrier',
  TAI_GATE_ICON: 'sprite-tai-gate',

  // Stage 3B — Yu & Yue sprites
  YU_CHARIOT_PLAYER: 'sprite-yu-chariot-player',
  YU_CHARIOT_RIVAL: 'sprite-yu-chariot-rival',
  YU_OBSTACLE_HURDLE: 'sprite-yu-obstacle-hurdle',
  YU_OBSTACLE_ROCK: 'sprite-yu-obstacle-rock',
  YU_SPOT_ICON: 'sprite-yu-spot',
  YUE_GUQIN_ICON: 'sprite-yue-guqin',
  YUE_BELL_ICON: 'sprite-yue-bell',
  YUE_NOTE_GUQIN: 'sprite-yue-note-guqin',
  YUE_NOTE_BELL: 'sprite-yue-note-bell',
  YUE_SPOT_ICON: 'sprite-yue-spot',

  // Stage 3C — Pengembaraan Kongzi & Cuju sprites
  JOURNEY_SPOT_ICON: 'sprite-journey-spot',
  KONGZI_SILHOUETTE: 'sprite-kongzi-silhouette',
  JOURNEY_MILESTONE: 'sprite-journey-milestone',
  CUJU_SPOT_ICON: 'sprite-cuju-spot',
  CUJU_BALL: 'sprite-cuju-ball',
  CUJU_TEAMMATE: 'sprite-cuju-teammate',
  CUJU_OPPONENT: 'sprite-cuju-opponent',
  CUJU_KEEPER: 'sprite-cuju-keeper',

  // Stage 4A — Bonus Six Arts sprites
  CALLIGRAPHY_SPOT_ICON: 'sprite-calligraphy-spot',
  MATH_SPOT_ICON: 'sprite-math-spot',

  // Stage 4B — Hidden Secret Areas
  SISHU_BOOK_STAND: 'prop-sishu-book-stand',
  ELDER_KOI: 'sprite-elder-koi',
  PROP_CANOPY_BAMBOO: 'prop-canopy-bamboo',
  PROP_CANOPY_GINKGO: 'prop-canopy-ginkgo',
  ICON_SECRET: 'icon-secret',

  // Living World — Regional Landmarks & Festival Props
  PROP_BAMBOO_CLUMP: 'prop-bamboo-clump',
  PROP_BRIDGE_POST: 'prop-bridge-post',
  PROP_RIVER_ROCK: 'prop-river-rock',
  PROP_LOTUS_BLOOM: 'prop-lotus-bloom',
  PROP_GARDEN_ARCH_H: 'prop-garden-arch-h',
  PROP_GARDEN_ARCH_V: 'prop-garden-arch-v',
  PROP_RED_LANTERN: 'prop-red-lantern',
  PROP_FENGHUANG_PAVILION: 'prop-fenghuang-pavilion',
  PROP_FLOWER_BED: 'prop-flower-bed',
  PROP_PIER_POST: 'prop-pier-post',
  PROP_MARSH_STONE_LANTERN: 'prop-marsh-stone-lantern',
  PROP_MARSH_REEDS: 'prop-marsh-reeds',
  PROP_MOSSY_BOULDER: 'prop-mossy-boulder',
  PROP_TEMPLE_STAIRS: 'prop-temple-stairs',
  PROP_TEMPLE_PILLAR: 'prop-temple-pillar',
  PROP_BANNER_NAGA: 'prop-banner-naga',
  PROP_BANNER_FENGHUANG: 'prop-banner-fenghuang',
  PROP_BANNER_GUI: 'prop-banner-gui',
  PROP_BANNER_QILIN: 'prop-banner-qilin',

  // Living World — Steles, Signposts, Collectibles & Residents
  PROP_STELE: 'prop-stele',
  PROP_SIGNPOST: 'prop-signpost',
  COLLECTIBLE_COIN: 'collectible-coin',
  COLLECTIBLE_SCROLL: 'collectible-scroll',
  RESIDENT_NAGA: 'sprite-resident-naga',
  RESIDENT_QILIN: 'sprite-resident-qilin',
  RESIDENT_GUI: 'sprite-resident-gui',
  RESIDENT_FENGHUANG: 'sprite-resident-fenghuang',

  // Floating Interactive Marker Icons
  ICON_STAR_DONE: 'icon-star-done',
  ICON_SHOP: 'icon-shop',
  ICON_BOOK: 'icon-book',
  ICON_WARP: 'icon-warp',
  ICON_STELE: 'icon-stele',
  ICON_SIGN: 'icon-sign',
  ICON_SPORT_SHE: 'icon-sport-she',
  ICON_SPORT_LI: 'icon-sport-li',
  ICON_SPORT_TAI: 'icon-sport-tai',
  ICON_SPORT_YU: 'icon-sport-yu',
  ICON_SPORT_YUE: 'icon-sport-yue',
  ICON_SPORT_JOURNEY: 'icon-sport-journey',
  ICON_SPORT_CUJU: 'icon-sport-cuju',
  ICON_SPORT_CALLIGRAPHY: 'icon-sport-calligraphy',
  ICON_SPORT_MATH: 'icon-sport-math',
  ICON_BONUS_BADGE: 'icon-bonus-badge',
  ICON_SPORT_SOON: 'icon-sport-soon',

  // Atmospheric & Mobility Particles
  PARTICLE_PETAL: 'particle-petal',
  PARTICLE_FIREFLY: 'particle-firefly',
  PARTICLE_LIGHT_MOTE: 'particle-light-mote',
  PARTICLE_DROPLET: 'particle-droplet',

  // Stage 5A — Dragon Form, Dragon Gate, 2-Layer Buildings & Title Props
  XIAO_LI_DRAGON: 'sprite-xiaoli-dragon',
  DRAGON_GATE_LOCKED: 'prop-dragon-gate-locked',
  DRAGON_GATE_OPEN: 'prop-dragon-gate-open',
  ICON_DRAGON_GATE: 'icon-dragon-gate',
  BUILDING_NAGA_WALL: 'building-naga-wall',
  BUILDING_NAGA_ROOF: 'building-naga-roof',
  BUILDING_FENGHUANG_WALL: 'building-fenghuang-wall',
  BUILDING_FENGHUANG_ROOF: 'building-fenghuang-roof',
  BUILDING_GUI_WALL: 'building-gui-wall',
  BUILDING_GUI_ROOF: 'building-gui-roof',
  BUILDING_QILIN_WALL: 'building-qilin-wall',
  BUILDING_QILIN_ROOF: 'building-qilin-roof',
  BUILDING_PIXIU_WALL: 'building-pixiu-wall',
  BUILDING_PIXIU_ROOF: 'building-pixiu-roof',
  BUILDING_BAIZE_WALL: 'building-baize-wall',
  BUILDING_BAIZE_ROOF: 'building-baize-roof',
  PARTICLE_SMOKE: 'particle-smoke',
  TITLE_CLOUD: 'title-cloud',
  TITLE_BIRD_0: 'title-bird-0',
  TITLE_BIRD_1: 'title-bird-1',

  // Stage 5B — Dedicated 16-bit Mini-Game, Title, & UI Pixel Assets
  MG_SHE_TARGET_BOARD: 'mg-she-target-board',
  MG_SHE_BOW_READY: 'mg-she-bow-ready',
  MG_SHE_BOW_DRAWN: 'mg-she-bow-drawn',
  MG_SHE_RETICLE: 'mg-she-reticle',
  MG_LI_PODIUM_ARCH: 'mg-li-podium-arch',
  MG_TAI_CLIFF_TILE: 'mg-tai-cliff-tile',
  MG_TAI_STAIR_TILE: 'mg-tai-stair-tile',
  MG_TAI_SUMMIT_ARCH: 'mg-tai-summit-arch',
  MG_YUE_GUQIN_STAGE: 'mg-yue-guqin-stage',
  MG_YUE_BELL_STAGE: 'mg-yue-bell-stage',
  MG_JOURNEY_FINISH_ARCH: 'mg-journey-finish-arch',
  MG_CUJU_GOAL_LEFT: 'mg-cuju-goal-left',
  MG_CUJU_GOAL_RIGHT: 'mg-cuju-goal-right',
  MG_CALLIGRAPHY_BRUSH: 'mg-calligraphy-brush',
  MG_CALLIGRAPHY_INKSTONE: 'mg-calligraphy-inkstone',
  MG_CALLIGRAPHY_SEAL: 'mg-calligraphy-seal',
  MG_MATH_BEAD_HEAVEN_IDLE: 'mg-math-bead-heaven-idle',
  MG_MATH_BEAD_HEAVEN_ACTIVE: 'mg-math-bead-heaven-active',
  MG_MATH_BEAD_EARTH_IDLE: 'mg-math-bead-earth-idle',
  MG_MATH_BEAD_EARTH_ACTIVE: 'mg-math-bead-earth-active',

  // Stage 5B — High-Contrast 16-bit Wu Chang Virtue Medallions & UI Icons
  UI_VIRTUE_LOCKED: 'ui-virtue-locked',
  UI_VIRTUE_REN: 'ui-virtue-ren',
  UI_VIRTUE_YI: 'ui-virtue-yi',
  UI_VIRTUE_LI: 'ui-virtue-li',
  UI_VIRTUE_ZHI: 'ui-virtue-zhi',
  UI_VIRTUE_XIN: 'ui-virtue-xin',
  UI_AUDIO_ON: 'ui-audio-on',
  UI_AUDIO_OFF: 'ui-audio-off',
  TITLE_SUN: 'title-sun',
  TITLE_TEMPLE_CREST: 'title-temple-crest',
  TITLE_BAMBOO_CLUSTER: 'title-bamboo-cluster',
  TITLE_BLOSSOM_TREE: 'title-blossom-tree',
  TITLE_GINKGO_TREE: 'title-ginkgo-tree',
  TITLE_COTTAGE_MINI: 'title-cottage-mini',

  // Group-Member Story NPCs (4 distinct color-coded 16-bit pixel art sprites)
  MASTER_EBEN: 'sprite-master-eben',
  MASTER_NANDA: 'sprite-master-nanda',
  MASTER_ARDO: 'sprite-master-ardo',
  RIVAL_NATAN: 'sprite-rival-natan',
} as const;

export const SHEET_KEYS = {
  // Multi-direction animated characters
  XIAO_LI_KOI: 'sheet-xiaoli-koi',
  XIAO_LI_DRAGON: 'sheet-xiaoli-dragon',

  // Animated Mythical NPCs (4-frame idle each)
  XIEZHI: 'sheet-xiezhi',
  PIXIU: 'sheet-pixiu',
  BAIZE: 'sheet-baize',
  SHISHI_NAGA: 'sheet-shishi-naga',
  SHISHI_QILIN: 'sheet-shishi-qilin',
  SHISHI_GUI: 'sheet-shishi-gui',
  SHISHI_FENGHUANG: 'sheet-shishi-fenghuang',

  // Animated Residents (idle + walk per region)
  RESIDENT_NAGA: 'sheet-resident-naga',
  RESIDENT_QILIN: 'sheet-resident-qilin',
  RESIDENT_GUI: 'sheet-resident-gui',
  RESIDENT_FENGHUANG: 'sheet-resident-fenghuang',

  // Animated Elder Koi, Collectibles & Dragon Gate
  ELDER_KOI: 'sheet-elder-koi',
  COLLECTIBLE_COIN: 'sheet-collectible-coin',
  COLLECTIBLE_SCROLL: 'sheet-collectible-scroll',
  DRAGON_GATE_OPEN: 'sheet-dragon-gate-open',

  // Animated Mini-Game Sprites
  TAI_BOULDER: 'sheet-tai-boulder',
  YU_CHARIOT_PLAYER: 'sheet-yu-chariot-player',
  YU_CHARIOT_RIVAL: 'sheet-yu-chariot-rival',
  CUJU_BALL: 'sheet-cuju-ball',

  // Group-Member Story NPCs (4-frame idle animations each)
  MASTER_EBEN: 'sheet-master-eben',
  MASTER_NANDA: 'sheet-master-nanda',
  MASTER_ARDO: 'sheet-master-ardo',
  RIVAL_NATAN: 'sheet-rival-natan',
} as const;

export const ANIM_KEYS = {
  // Xiao Li Koi (3 directional sets: side flips horizontally for left/right)
  XIAO_LI_KOI_IDLE_DOWN: 'anim-xiaoli-koi-idle-down',
  XIAO_LI_KOI_WALK_DOWN: 'anim-xiaoli-koi-walk-down',
  XIAO_LI_KOI_IDLE_UP: 'anim-xiaoli-koi-idle-up',
  XIAO_LI_KOI_WALK_UP: 'anim-xiaoli-koi-walk-up',
  XIAO_LI_KOI_IDLE_SIDE: 'anim-xiaoli-koi-idle-side',
  XIAO_LI_KOI_WALK_SIDE: 'anim-xiaoli-koi-walk-side',

  // Xiao Li Dragon (3 directional sets: side flips horizontally for left/right)
  XIAO_LI_DRAGON_IDLE_DOWN: 'anim-xiaoli-dragon-idle-down',
  XIAO_LI_DRAGON_WALK_DOWN: 'anim-xiaoli-dragon-walk-down',
  XIAO_LI_DRAGON_IDLE_UP: 'anim-xiaoli-dragon-idle-up',
  XIAO_LI_DRAGON_WALK_UP: 'anim-xiaoli-dragon-walk-up',
  XIAO_LI_DRAGON_IDLE_SIDE: 'anim-xiaoli-dragon-idle-side',
  XIAO_LI_DRAGON_WALK_SIDE: 'anim-xiaoli-dragon-walk-side',

  // Mythical NPCs
  XIEZHI_IDLE: 'anim-xiezhi-idle',
  PIXIU_IDLE: 'anim-pixiu-idle',
  BAIZE_IDLE: 'anim-baize-idle',
  SHISHI_NAGA_IDLE: 'anim-shishi-naga-idle',
  SHISHI_QILIN_IDLE: 'anim-shishi-qilin-idle',
  SHISHI_GUI_IDLE: 'anim-shishi-gui-idle',
  SHISHI_FENGHUANG_IDLE: 'anim-shishi-fenghuang-idle',

  // Residents (idle + walk per region)
  RESIDENT_NAGA_IDLE: 'anim-resident-naga-idle',
  RESIDENT_NAGA_WALK: 'anim-resident-naga-walk',
  RESIDENT_QILIN_IDLE: 'anim-resident-qilin-idle',
  RESIDENT_QILIN_WALK: 'anim-resident-qilin-walk',
  RESIDENT_GUI_IDLE: 'anim-resident-gui-idle',
  RESIDENT_GUI_WALK: 'anim-resident-gui-walk',
  RESIDENT_FENGHUANG_IDLE: 'anim-resident-fenghuang-idle',
  RESIDENT_FENGHUANG_WALK: 'anim-resident-fenghuang-walk',

  // Elder Koi, Collectibles, Dragon Gate
  ELDER_KOI_IDLE: 'anim-elder-koi-idle',
  COLLECTIBLE_COIN_SPIN: 'anim-collectible-coin-spin',
  COLLECTIBLE_SCROLL_GLOW: 'anim-collectible-scroll-glow',
  DRAGON_GATE_OPEN_FLOW: 'anim-dragon-gate-open-flow',

  // Mini-Game Animations
  TAI_BOULDER_ROLL: 'anim-tai-boulder-roll',
  YU_CHARIOT_PLAYER_GALLOP: 'anim-yu-chariot-player-gallop',
  YU_CHARIOT_RIVAL_GALLOP: 'anim-yu-chariot-rival-gallop',
  CUJU_BALL_SPIN: 'anim-cuju-ball-spin',

  // Group-Member Story NPCs
  MASTER_EBEN_IDLE: 'anim-master-eben-idle',
  MASTER_NANDA_IDLE: 'anim-master-nanda-idle',
  MASTER_ARDO_IDLE: 'anim-master-ardo-idle',
  RIVAL_NATAN_IDLE: 'anim-rival-natan-idle',
} as const;

export interface SpriteAnimationSpec {
  readonly key: string;
  readonly sheetKey: string;
  readonly startFrame: number;
  readonly endFrame: number;
  readonly frameRate: number;
  readonly repeat: number;
}

/**
 * Declarative animation catalog consumed by `registerPixelAnimations(scene)`
 * and verified directly by Stage 5B unit tests.
 */
export const SPRITE_ANIMATION_SPECS: readonly SpriteAnimationSpec[] = [
  // Xiao Li Koi: 16 frames total
  // [0..3] side idle/swim (default right, flipX left)
  // [4..7] side walk/swim brisk
  // [8..11] down idle/walk
  // [12..15] up idle/walk
  { key: ANIM_KEYS.XIAO_LI_KOI_IDLE_SIDE, sheetKey: SHEET_KEYS.XIAO_LI_KOI, startFrame: 0, endFrame: 3, frameRate: 5, repeat: -1 },
  { key: ANIM_KEYS.XIAO_LI_KOI_WALK_SIDE, sheetKey: SHEET_KEYS.XIAO_LI_KOI, startFrame: 4, endFrame: 7, frameRate: 9, repeat: -1 },
  { key: ANIM_KEYS.XIAO_LI_KOI_IDLE_DOWN, sheetKey: SHEET_KEYS.XIAO_LI_KOI, startFrame: 8, endFrame: 9, frameRate: 4, repeat: -1 },
  { key: ANIM_KEYS.XIAO_LI_KOI_WALK_DOWN, sheetKey: SHEET_KEYS.XIAO_LI_KOI, startFrame: 8, endFrame: 11, frameRate: 9, repeat: -1 },
  { key: ANIM_KEYS.XIAO_LI_KOI_IDLE_UP, sheetKey: SHEET_KEYS.XIAO_LI_KOI, startFrame: 12, endFrame: 13, frameRate: 4, repeat: -1 },
  { key: ANIM_KEYS.XIAO_LI_KOI_WALK_UP, sheetKey: SHEET_KEYS.XIAO_LI_KOI, startFrame: 12, endFrame: 15, frameRate: 9, repeat: -1 },

  // Xiao Li Dragon: 16 frames total
  { key: ANIM_KEYS.XIAO_LI_DRAGON_IDLE_SIDE, sheetKey: SHEET_KEYS.XIAO_LI_DRAGON, startFrame: 0, endFrame: 3, frameRate: 5, repeat: -1 },
  { key: ANIM_KEYS.XIAO_LI_DRAGON_WALK_SIDE, sheetKey: SHEET_KEYS.XIAO_LI_DRAGON, startFrame: 4, endFrame: 7, frameRate: 9, repeat: -1 },
  { key: ANIM_KEYS.XIAO_LI_DRAGON_IDLE_DOWN, sheetKey: SHEET_KEYS.XIAO_LI_DRAGON, startFrame: 8, endFrame: 9, frameRate: 4, repeat: -1 },
  { key: ANIM_KEYS.XIAO_LI_DRAGON_WALK_DOWN, sheetKey: SHEET_KEYS.XIAO_LI_DRAGON, startFrame: 8, endFrame: 11, frameRate: 9, repeat: -1 },
  { key: ANIM_KEYS.XIAO_LI_DRAGON_IDLE_UP, sheetKey: SHEET_KEYS.XIAO_LI_DRAGON, startFrame: 12, endFrame: 13, frameRate: 4, repeat: -1 },
  { key: ANIM_KEYS.XIAO_LI_DRAGON_WALK_UP, sheetKey: SHEET_KEYS.XIAO_LI_DRAGON, startFrame: 12, endFrame: 15, frameRate: 9, repeat: -1 },

  // Four Mythical NPCs (4 frames each)
  { key: ANIM_KEYS.XIEZHI_IDLE, sheetKey: SHEET_KEYS.XIEZHI, startFrame: 0, endFrame: 3, frameRate: 4, repeat: -1 },
  { key: ANIM_KEYS.PIXIU_IDLE, sheetKey: SHEET_KEYS.PIXIU, startFrame: 0, endFrame: 3, frameRate: 5, repeat: -1 },
  { key: ANIM_KEYS.BAIZE_IDLE, sheetKey: SHEET_KEYS.BAIZE, startFrame: 0, endFrame: 3, frameRate: 4, repeat: -1 },
  { key: ANIM_KEYS.SHISHI_NAGA_IDLE, sheetKey: SHEET_KEYS.SHISHI_NAGA, startFrame: 0, endFrame: 3, frameRate: 3, repeat: -1 },
  { key: ANIM_KEYS.SHISHI_QILIN_IDLE, sheetKey: SHEET_KEYS.SHISHI_QILIN, startFrame: 0, endFrame: 3, frameRate: 3, repeat: -1 },
  { key: ANIM_KEYS.SHISHI_GUI_IDLE, sheetKey: SHEET_KEYS.SHISHI_GUI, startFrame: 0, endFrame: 3, frameRate: 3, repeat: -1 },
  { key: ANIM_KEYS.SHISHI_FENGHUANG_IDLE, sheetKey: SHEET_KEYS.SHISHI_FENGHUANG, startFrame: 0, endFrame: 3, frameRate: 3, repeat: -1 },

  // Residents (6 frames each: [0..1] idle, [2..5] walk cycle)
  { key: ANIM_KEYS.RESIDENT_NAGA_IDLE, sheetKey: SHEET_KEYS.RESIDENT_NAGA, startFrame: 0, endFrame: 1, frameRate: 3, repeat: -1 },
  { key: ANIM_KEYS.RESIDENT_NAGA_WALK, sheetKey: SHEET_KEYS.RESIDENT_NAGA, startFrame: 2, endFrame: 5, frameRate: 7, repeat: -1 },
  { key: ANIM_KEYS.RESIDENT_QILIN_IDLE, sheetKey: SHEET_KEYS.RESIDENT_QILIN, startFrame: 0, endFrame: 1, frameRate: 3, repeat: -1 },
  { key: ANIM_KEYS.RESIDENT_QILIN_WALK, sheetKey: SHEET_KEYS.RESIDENT_QILIN, startFrame: 2, endFrame: 5, frameRate: 7, repeat: -1 },
  { key: ANIM_KEYS.RESIDENT_GUI_IDLE, sheetKey: SHEET_KEYS.RESIDENT_GUI, startFrame: 0, endFrame: 1, frameRate: 3, repeat: -1 },
  { key: ANIM_KEYS.RESIDENT_GUI_WALK, sheetKey: SHEET_KEYS.RESIDENT_GUI, startFrame: 2, endFrame: 5, frameRate: 7, repeat: -1 },
  { key: ANIM_KEYS.RESIDENT_FENGHUANG_IDLE, sheetKey: SHEET_KEYS.RESIDENT_FENGHUANG, startFrame: 0, endFrame: 1, frameRate: 3, repeat: -1 },
  { key: ANIM_KEYS.RESIDENT_FENGHUANG_WALK, sheetKey: SHEET_KEYS.RESIDENT_FENGHUANG, startFrame: 2, endFrame: 5, frameRate: 7, repeat: -1 },

  // Elder Koi, Collectibles & Dragon Gate
  { key: ANIM_KEYS.ELDER_KOI_IDLE, sheetKey: SHEET_KEYS.ELDER_KOI, startFrame: 0, endFrame: 3, frameRate: 4, repeat: -1 },
  { key: ANIM_KEYS.COLLECTIBLE_COIN_SPIN, sheetKey: SHEET_KEYS.COLLECTIBLE_COIN, startFrame: 0, endFrame: 3, frameRate: 6, repeat: -1 },
  { key: ANIM_KEYS.COLLECTIBLE_SCROLL_GLOW, sheetKey: SHEET_KEYS.COLLECTIBLE_SCROLL, startFrame: 0, endFrame: 3, frameRate: 5, repeat: -1 },
  { key: ANIM_KEYS.DRAGON_GATE_OPEN_FLOW, sheetKey: SHEET_KEYS.DRAGON_GATE_OPEN, startFrame: 0, endFrame: 3, frameRate: 6, repeat: -1 },

  // Mini-Game Animations
  { key: ANIM_KEYS.TAI_BOULDER_ROLL, sheetKey: SHEET_KEYS.TAI_BOULDER, startFrame: 0, endFrame: 3, frameRate: 10, repeat: -1 },
  { key: ANIM_KEYS.YU_CHARIOT_PLAYER_GALLOP, sheetKey: SHEET_KEYS.YU_CHARIOT_PLAYER, startFrame: 0, endFrame: 3, frameRate: 10, repeat: -1 },
  { key: ANIM_KEYS.YU_CHARIOT_RIVAL_GALLOP, sheetKey: SHEET_KEYS.YU_CHARIOT_RIVAL, startFrame: 0, endFrame: 3, frameRate: 10, repeat: -1 },
  { key: ANIM_KEYS.CUJU_BALL_SPIN, sheetKey: SHEET_KEYS.CUJU_BALL, startFrame: 0, endFrame: 3, frameRate: 10, repeat: -1 },

  // Group-Member Story NPCs (4-frame idle animations each)
  { key: ANIM_KEYS.MASTER_EBEN_IDLE, sheetKey: SHEET_KEYS.MASTER_EBEN, startFrame: 0, endFrame: 3, frameRate: 4, repeat: -1 },
  { key: ANIM_KEYS.MASTER_NANDA_IDLE, sheetKey: SHEET_KEYS.MASTER_NANDA, startFrame: 0, endFrame: 3, frameRate: 4, repeat: -1 },
  { key: ANIM_KEYS.MASTER_ARDO_IDLE, sheetKey: SHEET_KEYS.MASTER_ARDO, startFrame: 0, endFrame: 3, frameRate: 5, repeat: -1 },
  { key: ANIM_KEYS.RIVAL_NATAN_IDLE, sheetKey: SHEET_KEYS.RIVAL_NATAN, startFrame: 0, endFrame: 3, frameRate: 5, repeat: -1 },
];
