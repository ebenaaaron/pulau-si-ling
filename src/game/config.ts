export const GAME_WIDTH = 640;
export const GAME_HEIGHT = 360;
export const TILE_SIZE = 32;

export const PLAYER_SPEED = 148;
export const NPC_INTERACT_RADIUS = 58;

export const SCENE_KEYS = {
  BOOT: 'BootScene',
  MENU: 'MenuScene',
  ISLAND: 'IslandScene',
  HUD: 'HudScene',
  ARCHERY: 'ArcheryScene',
  LI_RITUAL: 'LiRitualScene',
  MOUNT_TAI: 'MountTaiScene',
  YU_CHARIOT: 'YuChariotScene',
  YUE_MUSIC: 'YueMusicScene',
  KONGZI_JOURNEY: 'KongziJourneyScene',
  CUJU: 'CujuScene',
  CALLIGRAPHY: 'CalligraphyScene',
  MATH_ABACUS: 'MathAbacusScene',
  DRAGON_GATE_QUIZ: 'DragonGateQuizScene',
  BOSS_DUEL: 'BossDuelScene',
  DRAGON_GATE_ENDING: 'DragonGateEndingScene',
} as const;

export const NAGA_PALETTE = {
  deepTeal: 0x0f2d34,
  panelBg: 0x102930,
  panelBorder: 0x35b89a,
  goldAccent: 0xf4c95d,
  jadeGrass: 0x2c7a5b,
  jadeGrassLight: 0x378e6b,
  bambooDark: 0x18523d,
  bambooLight: 0x52c48c,
  riverDeep: 0x1d7f9c,
  riverBright: 0x39b0c9,
  stonePath: 0xc9cbb8,
  stonePathShade: 0xa5a992,
  bridgeWood: 0x8f5b38,
  bridgeHighlight: 0xb97c4c,
  courtyardLight: 0x99b8a9,
  courtyardDark: 0x77998b,
  creamText: '#f4f7ec',
  mutedText: '#9bc4b8',
  goldText: '#f4c95d',
  jadeText: '#5eead4',
  dangerText: '#f87171',
} as const;
