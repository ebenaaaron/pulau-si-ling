/**
 * Master 16-bit SNES / Doodle Champion Island color palettes.
 * Hue-shifted dark outlines and 4-stop shading ramps keep pixel silhouettes crisp
 * while preserving the four-tier visual hierarchy across Pulau Si Ling.
 */
export const PALETTE_16 = {
  // Hue-shifted dark outlines (never raw harsh black)
  outlineInk: '#121926',
  outlineTeal: '#0c242b',
  outlineForest: '#0e281f',
  outlineWood: '#2b1509',
  outlineCrimson: '#360d10',
  outlinePlum: '#150d21',
  outlineGold: '#3d2508',

  // Shared neutrals & stone
  shadowAlpha: 'rgba(10, 18, 26, 0.38)',
  shadowDeep: 'rgba(8, 12, 20, 0.54)',
  white: '#ffffff',
  ivory: '#fffbeb',
  parchmentLight: '#fef3d6',
  parchmentMid: '#ead6ad',
  parchmentShade: '#c6aa78',
  stoneLight: '#eef2f6',
  stoneMid: '#cbd5e1',
  stoneShade: '#8b99ad',
  stoneDark: '#4d5b6e',

  // Metals & gold ornaments
  goldSpec: '#fff9d6',
  goldLight: '#fde047',
  goldMid: '#e5a922',
  goldShade: '#a66b12',
  goldDark: '#6b3f08',
  bronzeLight: '#6ee7b7',
  bronzeMid: '#26a69a',
  bronzeShade: '#0f6661',

  // Wood & lacquer
  woodLight: '#d99a62',
  woodMid: '#a86738',
  woodShade: '#75411d',
  woodDark: '#47240e',
  lacquerLight: '#ef4444',
  lacquerMid: '#c42424',
  lacquerShade: '#881313',
  lacquerDark: '#520c0c',

  // Xiao Li (Koi + Water Bubble + Dragon)
  bubbleRimLight: '#d6fcff',
  bubbleRimMid: '#72e3f7',
  bubbleRimShade: '#34a9cc',
  bubbleFill: 'rgba(130, 234, 248, 0.30)',
  bubbleFillInner: 'rgba(218, 252, 255, 0.24)',
  koiOrangeLight: '#ffb366',
  koiOrangeMid: '#f97316',
  koiOrangeShade: '#c2410c',
  koiWhiteLight: '#ffffff',
  koiWhiteMid: '#fff5eb',
  koiWhiteShade: '#e5d5c5',
  dragonJadeLight: '#5eead4',
  dragonJadeMid: '#14b8a6',
  dragonJadeShade: '#0d7a72',
  dragonJadeDark: '#0a4d4a',

  // Wilayah Naga (Long) — Jade bamboo & turquoise river
  nagaGrassBase: '#28614d',
  nagaGrassMid: '#31735b',
  nagaGrassLight: '#428f71',
  nagaGrassDark: '#1d4a3a',
  nagaBambooLight: '#7ce0a8',
  nagaBambooMid: '#3fb377',
  nagaBambooShade: '#23784d',
  nagaBambooDark: '#134730',
  nagaWaterDeep: '#16637d',
  nagaWaterMid: '#1f7f9e',
  nagaWaterLight: '#46b5cf',
  nagaWaterFoam: '#b3eff7',

  // Wilayah Burung Hong (Fenghuang) — Crimson-gold flower gardens
  fengGrassBase: '#7c463d',
  fengGrassMid: '#8e5348',
  fengGrassLight: '#a66859',
  fengGrassDark: '#63352e',
  fengPlazaLight: '#fff0c8',
  fengPlazaMid: '#f0d399',
  fengPlazaShade: '#c99e63',
  fengPlazaTrim: '#9e362c',
  fengPetalPink: '#fda4af',
  fengPetalCoral: '#f43f5e',
  fengPetalRed: '#be123c',

  // Wilayah Kura-kura (Gui) — Obsidian-violet coast & marsh
  guiMarshBase: '#221a30',
  guiMarshMid: '#2d2340',
  guiMarshLight: '#43325e',
  guiMarshDark: '#171122',
  guiWaterDeep: '#120c1f',
  guiWaterMid: '#1f1536',
  guiWaterRipple: '#7648b8',
  guiWaterGlow: '#c09cf5',
  guiBoardLight: '#9780b8',
  guiBoardMid: '#6b568a',
  guiBoardShade: '#423359',
  guiMossLight: '#5c9e8b',
  guiMossDark: '#315c51',

  // Wilayah Qilin — Sunlit golden-white meadow & Kuil-Akademi
  qilinGrassBase: '#9b8b54',
  qilinGrassMid: '#ad9c62',
  qilinGrassLight: '#c7b87b',
  qilinGrassDark: '#7f7140',
  qilinMarbleSpec: '#ffffff',
  qilinMarbleLight: '#fcf6e6',
  qilinMarbleMid: '#e8dbb8',
  qilinMarbleShade: '#bfa977',
  qilinGinkgoSpec: '#fff8c9',
  qilinGinkgoLight: '#f6d155',
  qilinGinkgoMid: '#d6971e',
  qilinGinkgoShade: '#965d0f',

  // Five Virtues (Wu Chang) jewel tones
  virtues: {
    ren: { light: '#a7f3d0', mid: '#35d49a', shade: '#0f7655', dark: '#063d2d' },
    yi: { light: '#fef08a', mid: '#f4c95d', shade: '#b47812', dark: '#543506' },
    li: { light: '#fecaca', mid: '#ee6c6c', shade: '#b91c1c', dark: '#5c0e0e' },
    zhi: { light: '#bae6fd', mid: '#63b3ed', shade: '#1d6fa5', dark: '#0d3654' },
    xin: { light: '#f3e8ff', mid: '#c084fc', shade: '#7e22ce', dark: '#3b0f63' },
  },
} as const;
