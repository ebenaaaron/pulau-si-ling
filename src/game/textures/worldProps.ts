import type Phaser from 'phaser';
import { PALETTE_16 as P } from './palette16Bit.js';
import {
  applyPixelOutline,
  createPixelSpritesheet,
  createPixelTexture,
  ditherRect,
  fillEllipsePx,
  px,
  rect,
  strokeRectPx,
} from './pixelCanvas.js';
import { SHEET_KEYS, TEXTURE_KEYS } from './textureKeys.js';

function drawChallengeStand(
  ctx: CanvasRenderingContext2D,
  pillarColor: string,
  bannerColor: string,
  trimColor: string,
  emblemColor: string,
): void {
  fillEllipsePx(ctx, 16, 28, 10, 2.6, P.shadowAlpha);
  rect(ctx, 7, 23, 18, 5, P.stoneDark);
  rect(ctx, 8, 22, 16, 2, P.stoneMid);
  rect(ctx, 9, 6, 3, 17, pillarColor);
  rect(ctx, 20, 6, 3, 17, pillarColor);
  rect(ctx, 5, 3, 22, 4, trimColor);
  rect(ctx, 7, 1, 18, 2, bannerColor);
  rect(ctx, 12, 7, 8, 13, bannerColor);
  rect(ctx, 11, 7, 10, 2, trimColor);
  rect(ctx, 13, 19, 6, 2, trimColor);
  rect(ctx, 14, 10, 4, 5, emblemColor);
  rect(ctx, 15, 11, 2, 3, P.white);
  applyPixelOutline(ctx, 0, 0, 32, 32, P.outlineInk, 210);
}

function drawDragonGateFrame(
  ctx: CanvasRenderingContext2D,
  isOpen: boolean,
  frame: number,
  ox: number,
  oy: number,
): void {
  // Broad marble terrace plinth & ceremonial steps
  fillEllipsePx(ctx, ox + 52, oy + 70, 47, 5, P.shadowAlpha);
  rect(ctx, ox + 6, oy + 58, 92, 12, P.stoneMid);
  rect(ctx, ox + 7, oy + 56, 90, 4, P.stoneLight);
  rect(ctx, ox + 8, oy + 56, 88, 2, P.white);
  rect(ctx, ox + 26, oy + 62, 52, 8, '#e2e8f0');
  rect(ctx, ox + 28, oy + 64, 48, 2, P.white);
  rect(ctx, ox + 28, oy + 67, 48, 2, P.goldSpec);

  // Center spiritual waterfall / mist threshold
  if (isOpen) {
    const shift = frame * 4;
    rect(ctx, ox + 28, oy + 24, 48, 36, 'rgba(56, 189, 248, 0.56)');
    rect(ctx, ox + 33, oy + 24, 38, 36, 'rgba(125, 211, 252, 0.62)');
    rect(ctx, ox + 40, oy + 24, 24, 36, 'rgba(254, 240, 138, 0.62)');
    rect(ctx, ox + 47, oy + 24, 10, 36, 'rgba(255, 255, 255, 0.78)');
    // Animated upward-surging golden-aqua foam streaks (Longmen ascending current!)
    for (let i = 0; i < 4; i += 1) {
      const sy = oy + 54 - ((i * 9 + shift) % 30);
      rect(ctx, ox + 34 + i * 9, sy, 6, 3, P.white);
      rect(ctx, ox + 36 + i * 8, sy - 4, 4, 2, P.goldSpec);
    }
    rect(ctx, ox + 32, oy + 53, 40, 4, '#e0f2fe');
    rect(ctx, ox + 38, oy + 55, 28, 2, P.white);
  } else {
    rect(ctx, ox + 28, oy + 26, 48, 34, 'rgba(26, 48, 66, 0.58)');
    ditherRect(ctx, ox + 30, oy + 28, 44, 30, 'rgba(51, 86, 108, 0.35)');
    rect(ctx, ox + 36, oy + 48, 32, 2, 'rgba(148, 163, 184, 0.48)');
    rect(ctx, ox + 42, oy + 38, 20, 2, 'rgba(148, 163, 184, 0.36)');
  }

  const pillarDark = isOpen ? P.lacquerShade : '#4a1d1d';
  const pillarMain = isOpen ? P.lacquerMid : '#6e2c2c';
  const pillarHi = isOpen ? P.lacquerLight : '#8c4242';
  const goldShade = isOpen ? P.goldShade : '#6e582a';
  const goldMain = isOpen ? P.goldMid : '#a38747';
  const goldHi = isOpen ? P.goldLight : '#c9b37c';
  const pearlCol = isOpen ? (frame % 2 === 0 ? P.goldSpec : P.white) : '#cbd5e1';

  // Outer side pillars
  for (const pxPos of [10, 86]) {
    rect(ctx, ox + pxPos, oy + 30, 8, 30, pillarDark);
    rect(ctx, ox + pxPos + 1, oy + 30, 6, 30, pillarMain);
    rect(ctx, ox + pxPos + 2, oy + 30, 2, 30, pillarHi);
    rect(ctx, ox + pxPos - 1, oy + 55, 10, 5, P.stoneDark);
    rect(ctx, ox + pxPos, oy + 55, 8, 2, P.stoneLight);
  }

  // Grand central twin dragon pillars framing the waterfall
  for (const pxPos of [20, 74]) {
    rect(ctx, ox + pxPos, oy + 20, 10, 40, pillarDark);
    rect(ctx, ox + pxPos + 1, oy + 20, 8, 40, pillarMain);
    rect(ctx, ox + pxPos + 2, oy + 20, 3, 40, pillarHi);
    // Spiraling carved dragon gold reliefs
    for (let y = 26; y <= 50; y += 8) {
      rect(ctx, ox + pxPos - 1, oy + y, 12, 3, goldShade);
      rect(ctx, ox + pxPos, oy + y, 10, 2, goldMain);
      rect(ctx, ox + pxPos + 2, oy + y, 4, 1, goldHi);
    }
    rect(ctx, ox + pxPos - 1, oy + 56, 12, 4, P.stoneDark);
    rect(ctx, ox + pxPos, oy + 56, 10, 2, P.stoneLight);
  }

  // Ornate lower crossbar (houses the 5 Wu Chang Virtue Orbs in IslandScene)
  rect(ctx, ox + 8, oy + 22, 88, 7, P.outlineCrimson);
  rect(ctx, ox + 9, oy + 23, 86, 5, goldMain);
  rect(ctx, ox + 14, oy + 24, 76, 3, '#4f1515');

  // Sweeping double-tiered Paifang pagoda eaves
  rect(ctx, ox + 2, oy + 15, 100, 8, P.outlineCrimson);
  rect(ctx, ox + 3, oy + 16, 98, 6, pillarDark);
  rect(ctx, ox + 4, oy + 14, 96, 5, pillarMain);
  for (let x = 6; x < 96; x += 6) {
    rect(ctx, ox + x, oy + 14, 3, 4, pillarHi);
  }
  rect(ctx, ox + 6, oy + 19, 92, 2, goldMain);
  // Upturned golden eaves corners
  rect(ctx, ox + 0, oy + 12, 6, 4, goldMain);
  rect(ctx, ox + 1, oy + 11, 3, 2, goldHi);
  rect(ctx, ox + 98, oy + 12, 6, 4, goldMain);
  rect(ctx, ox + 100, oy + 11, 3, 2, goldHi);

  // Upper ceremonial ridge roof & twin dragon crests facing central dragon pearl
  rect(ctx, ox + 18, oy + 8, 68, 8, P.outlineCrimson);
  rect(ctx, ox + 19, oy + 9, 66, 6, pillarMain);
  rect(ctx, ox + 22, oy + 6, 60, 4, goldMain);
  rect(ctx, ox + 26, oy + 4, 52, 3, pillarHi);
  rect(ctx, ox + 14, oy + 7, 6, 3, goldHi);
  rect(ctx, ox + 84, oy + 7, 6, 3, goldHi);

  // Twin gilded dragon reliefs + central luminous Dragon Pearl
  rect(ctx, ox + 34, oy + 2, 12, 4, goldMain);
  rect(ctx, ox + 36, oy + 1, 6, 2, goldHi);
  rect(ctx, ox + 58, oy + 2, 12, 4, goldMain);
  rect(ctx, ox + 62, oy + 1, 6, 2, goldHi);
  fillEllipsePx(ctx, ox + 52, oy + 4, 3.6, 3.6, goldShade);
  fillEllipsePx(ctx, ox + 52, oy + 4, 2.6, 2.6, pearlCol);

  // Inscribed gilded central Longmen plaque
  rect(ctx, ox + 38, oy + 15, 28, 9, P.outlineWood);
  rect(ctx, ox + 39, oy + 16, 26, 7, isOpen ? P.goldMid : '#785a28');
  rect(ctx, ox + 41, oy + 17, 22, 5, '#3b1506');
  rect(ctx, ox + 44, oy + 18, 16, 3, goldHi);
}

/**
 * Generates all 16-bit world props, 2-layer traditional buildings, animated collectibles,
 * steles, signposts, canopies, and the Grand Dragon Gate (locked + animated open).
 */
export function generateWorldProps(scene: Phaser.Scene): void {
  // --- Challenge stands & ambient region decors ---
  createPixelTexture(scene, TEXTURE_KEYS.CHALLENGE_STAND_QILIN, 32, 32, (ctx) =>
    drawChallengeStand(ctx, '#e2d4aa', P.goldMid, P.ivory, P.goldLight),
  );
  createPixelTexture(scene, TEXTURE_KEYS.CHALLENGE_STAND_FENGHUANG, 32, 32, (ctx) =>
    drawChallengeStand(ctx, P.woodShade, P.lacquerMid, P.goldLight, P.goldSpec),
  );
  createPixelTexture(scene, TEXTURE_KEYS.CHALLENGE_STAND_GUI, 32, 32, (ctx) =>
    drawChallengeStand(ctx, '#3b2c4f', '#7e22ce', '#c084fc', '#f3e8ff'),
  );

  createPixelTexture(scene, TEXTURE_KEYS.FLOWER_PETAL_DECO, 24, 24, (ctx) => {
    fillEllipsePx(ctx, 12, 12, 6, 4.5, P.lacquerMid);
    fillEllipsePx(ctx, 12, 11, 4.5, 5.5, '#f87171');
    rect(ctx, 10, 10, 4, 4, P.goldLight);
    px(ctx, 11, 11, P.white);
  });

  createPixelTexture(scene, TEXTURE_KEYS.MARSH_LANTERN_DECO, 24, 24, (ctx) => {
    fillEllipsePx(ctx, 12, 12, 7, 7, 'rgba(168, 85, 247, 0.32)');
    fillEllipsePx(ctx, 12, 12, 4, 4, '#c084fc');
    rect(ctx, 11, 11, 2, 2, P.white);
  });

  createPixelTexture(scene, TEXTURE_KEYS.TEMPLE_SCROLL_DECO, 24, 24, (ctx) => {
    rect(ctx, 7, 4, 10, 16, P.ivory);
    rect(ctx, 6, 3, 12, 2, P.goldMid);
    rect(ctx, 6, 19, 12, 2, P.goldMid);
    rect(ctx, 9, 7, 6, 2, P.goldShade);
    rect(ctx, 9, 11, 6, 2, P.goldShade);
    rect(ctx, 9, 15, 4, 2, P.goldShade);
    applyPixelOutline(ctx, 0, 0, 24, 24, P.outlineWood, 210);
  });

  // =========================================================================
  // Regional Landmark Props (exact pixel dimensions preserved for colliders!)
  // =========================================================================

  // --- Wilayah Naga ---
  createPixelTexture(scene, TEXTURE_KEYS.PROP_BAMBOO_CLUMP, 32, 44, (ctx) => {
    fillEllipsePx(ctx, 16, 40, 12, 3.2, P.shadowDeep);
    const stalks = [
      { x: 6, top: 9 },
      { x: 14, top: 3 },
      { x: 22, top: 11 },
    ];
    for (const s of stalks) {
      rect(ctx, s.x, s.top, 4, 39 - s.top, P.nagaBambooShade);
      rect(ctx, s.x + 1, s.top, 2, 39 - s.top, P.nagaBambooMid);
      rect(ctx, s.x + 1, s.top, 1, 39 - s.top, P.nagaBambooLight);
      for (let ny = s.top + 8; ny < 37; ny += 9) {
        rect(ctx, s.x - 1, ny, 6, 1, P.outlineForest);
        rect(ctx, s.x, ny + 1, 4, 1, P.nagaBambooLight);
      }
    }
    // Layered clustered bamboo canopy leaves
    fillEllipsePx(ctx, 8, 12, 6, 3.5, P.nagaBambooShade);
    fillEllipsePx(ctx, 23, 14, 7, 3.5, P.nagaBambooMid);
    fillEllipsePx(ctx, 16, 6, 8, 4, P.nagaBambooMid);
    fillEllipsePx(ctx, 15, 4, 6, 2.5, P.nagaBambooLight);
    applyPixelOutline(ctx, 0, 0, 32, 44, P.outlineForest, 210);
  });

  createPixelTexture(scene, TEXTURE_KEYS.PROP_BRIDGE_POST, 16, 28, (ctx) => {
    fillEllipsePx(ctx, 8, 25, 5, 2, P.shadowAlpha);
    rect(ctx, 5, 11, 6, 14, P.woodShade);
    rect(ctx, 6, 11, 2, 14, P.woodLight);
    rect(ctx, 4, 5, 8, 7, P.woodDark);
    rect(ctx, 5, 6, 6, 5, P.goldMid);
    rect(ctx, 6, 7, 4, 3, P.goldSpec);
    rect(ctx, 2, 3, 12, 3, '#264744');
    rect(ctx, 5, 1, 6, 2, P.goldLight);
    applyPixelOutline(ctx, 0, 0, 16, 28, P.outlineWood, 210);
  });

  createPixelTexture(scene, TEXTURE_KEYS.PROP_RIVER_ROCK, 28, 22, (ctx) => {
    fillEllipsePx(ctx, 14, 18, 11, 2.6, P.shadowAlpha);
    fillEllipsePx(ctx, 11, 13, 7, 5, '#4b666b');
    fillEllipsePx(ctx, 10, 12, 5, 3.5, '#739196');
    rect(ctx, 8, 10, 4, 2, '#9db9bd');
    fillEllipsePx(ctx, 19, 15, 5, 3.5, '#3e5559');
    rect(ctx, 18, 13, 4, 2, '#628085');
    rect(ctx, 7, 13, 4, 2, P.nagaBambooMid);
    applyPixelOutline(ctx, 0, 0, 28, 22, P.outlineTeal, 210);
  });

  createPixelTexture(scene, TEXTURE_KEYS.PROP_LOTUS_BLOOM, 28, 24, (ctx) => {
    fillEllipsePx(ctx, 9, 14, 7, 4.5, P.nagaBambooDark);
    fillEllipsePx(ctx, 9, 13, 6, 3.8, P.nagaBambooMid);
    fillEllipsePx(ctx, 19, 16, 6.5, 4.2, P.nagaBambooDark);
    fillEllipsePx(ctx, 19, 15, 5.5, 3.5, P.nagaBambooMid);
    // Crisp pink-ivory lotus petals
    fillEllipsePx(ctx, 10, 9, 4.5, 3.5, '#ec4899');
    fillEllipsePx(ctx, 10, 8, 3, 2.6, '#fbcfe8');
    rect(ctx, 9, 8, 2, 2, P.goldLight);
    fillEllipsePx(ctx, 20, 13, 3, 2.2, '#f9a8d4');
    px(ctx, 20, 13, P.goldSpec);
  });

  // --- Wilayah Burung Hong (Fenghuang) ---
  createPixelTexture(scene, TEXTURE_KEYS.PROP_GARDEN_ARCH_H, 112, 44, (ctx) => {
    // Ornate Paifang twin columns
    rect(ctx, 2, 18, 10, 24, P.lacquerShade);
    rect(ctx, 4, 18, 3, 24, P.lacquerLight);
    rect(ctx, 100, 18, 10, 24, P.lacquerShade);
    rect(ctx, 102, 18, 3, 24, P.lacquerLight);
    // Sweeping gilded crossbeam & double roof
    rect(ctx, 0, 12, 112, 7, P.lacquerMid);
    rect(ctx, 4, 14, 104, 3, P.goldLight);
    rect(ctx, 6, 6, 100, 7, P.lacquerShade);
    for (let x = 10; x < 100; x += 6) {
      rect(ctx, x, 6, 3, 5, P.lacquerLight);
    }
    rect(ctx, 10, 4, 92, 4, P.goldMid);
    rect(ctx, 14, 2, 84, 2, P.goldSpec);
    // Upturned eaves
    rect(ctx, 0, 8, 8, 4, P.goldLight);
    rect(ctx, 104, 8, 8, 4, P.goldLight);
    // Ceremonial plaque
    rect(ctx, 44, 10, 24, 10, P.outlineWood);
    rect(ctx, 46, 11, 20, 8, P.lacquerShade);
    rect(ctx, 49, 14, 14, 2, P.goldSpec);
    // Hanging festive red lanterns
    for (const lx of [18, 88]) {
      rect(ctx, lx + 2, 19, 2, 4, P.goldLight);
      fillEllipsePx(ctx, lx + 3, 27, 3.6, 4.2, P.lacquerLight);
      rect(ctx, lx + 2, 25, 2, 4, P.goldSpec);
      rect(ctx, lx + 2, 31, 2, 3, P.goldMid);
    }
    applyPixelOutline(ctx, 0, 0, 112, 44, P.outlineCrimson, 210);
  });

  createPixelTexture(scene, TEXTURE_KEYS.PROP_GARDEN_ARCH_V, 44, 112, (ctx) => {
    rect(ctx, 8, 2, 28, 14, P.lacquerShade);
    rect(ctx, 4, 6, 36, 7, P.lacquerMid);
    rect(ctx, 6, 4, 32, 3, P.goldLight);
    rect(ctx, 12, 14, 20, 6, P.lacquerDark);
    rect(ctx, 17, 16, 10, 80, P.lacquerMid);
    rect(ctx, 19, 16, 6, 80, P.goldLight);
    rect(ctx, 21, 16, 2, 80, P.lacquerLight);
    for (const ly of [24, 80]) {
      fillEllipsePx(ctx, 14, ly + 4, 3.5, 4, P.lacquerLight);
      rect(ctx, 13, ly + 2, 2, 4, P.goldSpec);
      fillEllipsePx(ctx, 30, ly + 4, 3.5, 4, P.lacquerLight);
      rect(ctx, 29, ly + 2, 2, 4, P.goldSpec);
    }
    rect(ctx, 8, 96, 28, 14, P.lacquerShade);
    rect(ctx, 4, 100, 36, 7, P.lacquerMid);
    rect(ctx, 6, 98, 32, 3, P.goldLight);
    applyPixelOutline(ctx, 0, 0, 44, 112, P.outlineCrimson, 210);
  });

  createPixelTexture(scene, TEXTURE_KEYS.PROP_RED_LANTERN, 24, 38, (ctx) => {
    fillEllipsePx(ctx, 12, 34, 8, 2.5, P.shadowDeep);
    rect(ctx, 6, 30, 12, 4, P.woodDark);
    rect(ctx, 10, 13, 4, 18, P.woodShade);
    rect(ctx, 11, 13, 1, 18, P.woodLight);
    rect(ctx, 4, 5, 16, 3, P.lacquerShade);
    rect(ctx, 6, 3, 12, 3, P.goldLight);
    fillEllipsePx(ctx, 12, 14, 6.2, 6, P.lacquerMid);
    fillEllipsePx(ctx, 12, 14, 4.5, 4.8, '#f97316');
    rect(ctx, 10, 11, 4, 6, P.goldSpec);
    rect(ctx, 7, 20, 10, 2, P.goldLight);
    rect(ctx, 11, 22, 2, 4, P.lacquerLight);
    applyPixelOutline(ctx, 0, 0, 24, 38, P.outlineCrimson, 210);
  });

  createPixelTexture(scene, TEXTURE_KEYS.PROP_FENGHUANG_PAVILION, 64, 64, (ctx) => {
    fillEllipsePx(ctx, 32, 57, 28, 5, P.shadowDeep);
    // Octagonal stone terrace plinth
    rect(ctx, 8, 46, 48, 10, '#856c54');
    rect(ctx, 10, 44, 44, 9, '#d6c19e');
    rect(ctx, 12, 44, 40, 3, P.ivory);
    // Warm shaded interior & bench
    rect(ctx, 16, 30, 32, 15, '#471b19');
    rect(ctx, 22, 38, 20, 5, P.woodMid);
    // Four lacquered columns
    for (const cx of [12, 47]) {
      rect(ctx, cx, 26, 5, 21, P.lacquerShade);
      rect(ctx, cx + 1, 26, 2, 21, P.lacquerLight);
    }
    rect(ctx, 23, 27, 4, 18, P.lacquerDark);
    rect(ctx, 37, 27, 4, 18, P.lacquerDark);
    // Hanging golden lantern inside pavilion
    rect(ctx, 30, 28, 4, 6, P.goldLight);
    rect(ctx, 31, 29, 2, 4, P.white);
    // Sweeping two-tier Fenghuang pagoda roof
    rect(ctx, 2, 21, 60, 7, P.lacquerShade);
    rect(ctx, 4, 19, 56, 5, P.lacquerMid);
    for (let x = 6; x < 58; x += 5) {
      rect(ctx, x, 19, 2, 5, P.lacquerLight);
    }
    rect(ctx, 6, 25, 52, 2, P.goldLight);
    rect(ctx, 10, 12, 44, 8, P.lacquerMid);
    rect(ctx, 14, 10, 36, 4, P.goldMid);
    rect(ctx, 20, 6, 24, 5, P.goldLight);
    rect(ctx, 28, 2, 8, 5, P.goldSpec);
    rect(ctx, 31, 0, 2, 3, P.white);
    rect(ctx, 0, 18, 6, 4, P.goldLight);
    rect(ctx, 58, 18, 6, 4, P.goldLight);
    applyPixelOutline(ctx, 0, 0, 64, 64, P.outlineCrimson, 210);
  });

  createPixelTexture(scene, TEXTURE_KEYS.PROP_FLOWER_BED, 32, 24, (ctx) => {
    fillEllipsePx(ctx, 16, 13, 14, 8, '#593732');
    fillEllipsePx(ctx, 16, 12, 12, 7, '#6e453e');
    for (const [fx, fy, c] of [
      [8, 10, '#d95b52'],
      [17, 8, '#e38d4b'],
      [23, 14, '#d95b52'],
      [12, 16, '#e07a72'],
    ] as const) {
      fillEllipsePx(ctx, fx, fy, 3, 2.5, c);
      rect(ctx, fx - 1, fy - 1, 2, 2, P.goldLight);
    }
  });

  // --- Wilayah Kura-kura (Gui) ---
  createPixelTexture(scene, TEXTURE_KEYS.PROP_PIER_POST, 18, 28, (ctx) => {
    fillEllipsePx(ctx, 9, 25, 6, 2, P.shadowDeep);
    rect(ctx, 5, 7, 8, 18, '#3b2a47');
    rect(ctx, 6, 7, 3, 18, '#624b75');
    rect(ctx, 4, 5, 10, 4, '#7d6394');
    // Coiled mooring rope & violet crystal cap
    rect(ctx, 4, 12, 10, 3, '#9c8364');
    rect(ctx, 5, 13, 8, 1, '#cfb58e');
    rect(ctx, 8, 6, 2, 2, '#d8b4fe');
    applyPixelOutline(ctx, 0, 0, 18, 28, P.outlinePlum, 210);
  });

  createPixelTexture(scene, TEXTURE_KEYS.PROP_MARSH_STONE_LANTERN, 26, 38, (ctx) => {
    fillEllipsePx(ctx, 13, 34, 10, 2.8, P.shadowDeep);
    rect(ctx, 5, 29, 16, 5, '#2b243b');
    rect(ctx, 9, 18, 8, 12, '#413757');
    rect(ctx, 10, 18, 3, 12, '#5e517a');
    rect(ctx, 6, 9, 14, 10, '#2c243d');
    rect(ctx, 8, 11, 10, 6, '#9359d6');
    rect(ctx, 10, 12, 6, 4, '#f3e8ff');
    rect(ctx, 3, 6, 20, 4, '#241d33');
    rect(ctx, 6, 3, 14, 4, '#3b3352');
    rect(ctx, 8, 3, 6, 2, P.guiMossLight);
    rect(ctx, 11, 1, 4, 2, '#a855f7');
    applyPixelOutline(ctx, 0, 0, 26, 38, P.outlinePlum, 210);
  });

  createPixelTexture(scene, TEXTURE_KEYS.PROP_MARSH_REEDS, 28, 26, (ctx) => {
    fillEllipsePx(ctx, 14, 21, 10, 2.4, P.shadowAlpha);
    for (const sx of [6, 11, 16, 21]) {
      rect(ctx, sx, 8, 2, 14, '#3a4f59');
      px(ctx, sx + 1, 9, '#5a7885');
    }
    rect(ctx, 5, 5, 4, 5, '#66437d');
    rect(ctx, 15, 4, 4, 6, '#7a5194');
    rect(ctx, 20, 7, 3, 5, '#66437d');
    applyPixelOutline(ctx, 0, 0, 28, 26, P.outlinePlum, 210);
  });

  createPixelTexture(scene, TEXTURE_KEYS.PROP_MOSSY_BOULDER, 32, 28, (ctx) => {
    fillEllipsePx(ctx, 16, 24, 14, 3, P.shadowDeep);
    fillEllipsePx(ctx, 16, 16, 12, 8.5, '#2b233d');
    fillEllipsePx(ctx, 15, 14, 9, 6, '#463b61');
    rect(ctx, 7, 7, 14, 4, P.guiMossDark);
    rect(ctx, 10, 6, 9, 3, P.guiMossLight);
    rect(ctx, 18, 12, 6, 4, '#6b429e');
    applyPixelOutline(ctx, 0, 0, 32, 28, P.outlinePlum, 210);
  });

  // --- Wilayah Qilin ---
  createPixelTexture(scene, TEXTURE_KEYS.PROP_TEMPLE_STAIRS, 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, P.qilinMarbleMid);
    for (let y = 0; y < 32; y += 8) {
      rect(ctx, 2, y, 28, 2, P.white);
      rect(ctx, 2, y + 2, 28, 4, P.qilinMarbleLight);
      rect(ctx, 2, y + 6, 28, 2, P.qilinMarbleShade);
    }
    rect(ctx, 0, 0, 3, 32, P.goldMid);
    rect(ctx, 1, 0, 1, 32, P.goldSpec);
    rect(ctx, 29, 0, 3, 32, P.goldMid);
    rect(ctx, 30, 0, 1, 32, P.goldSpec);
  });

  createPixelTexture(scene, TEXTURE_KEYS.PROP_TEMPLE_PILLAR, 28, 46, (ctx) => {
    fillEllipsePx(ctx, 14, 42, 11, 3, P.shadowDeep);
    rect(ctx, 5, 36, 18, 6, P.goldShade);
    rect(ctx, 7, 34, 14, 4, P.qilinMarbleMid);
    rect(ctx, 8, 10, 12, 25, P.qilinMarbleLight);
    rect(ctx, 10, 10, 3, 25, P.white);
    rect(ctx, 17, 10, 3, 25, P.qilinMarbleMid);
    rect(ctx, 8, 15, 12, 3, P.goldMid);
    rect(ctx, 8, 28, 12, 3, P.goldMid);
    rect(ctx, 4, 5, 20, 6, P.goldShade);
    rect(ctx, 6, 3, 16, 3, P.goldLight);
    rect(ctx, 11, 1, 6, 2, P.goldSpec);
    applyPixelOutline(ctx, 0, 0, 28, 46, P.outlineWood, 210);
  });

  const drawTournamentBanner = (
    ctx: CanvasRenderingContext2D,
    clothMain: string,
    clothTrim: string,
    emblem: string,
  ): void => {
    fillEllipsePx(ctx, 12, 38, 7, 2.5, P.shadowDeep);
    rect(ctx, 7, 34, 10, 4, P.stoneDark);
    rect(ctx, 11, 4, 2, 31, P.woodMid);
    rect(ctx, 10, 1, 4, 4, P.goldLight);
    px(ctx, 11, 1, P.white);
    rect(ctx, 4, 6, 16, 2, P.goldMid);
    rect(ctx, 6, 8, 12, 21, clothMain);
    rect(ctx, 6, 8, 2, 21, clothTrim);
    rect(ctx, 16, 8, 2, 21, clothTrim);
    rect(ctx, 7, 29, 4, 3, clothMain);
    rect(ctx, 13, 29, 4, 3, clothMain);
    rect(ctx, 10, 14, 4, 6, emblem);
    rect(ctx, 9, 16, 6, 2, emblem);
    rect(ctx, 11, 16, 2, 2, P.white);
    applyPixelOutline(ctx, 0, 0, 24, 42, P.outlineInk, 210);
  };
  createPixelTexture(scene, TEXTURE_KEYS.PROP_BANNER_NAGA, 24, 42, (ctx) =>
    drawTournamentBanner(ctx, '#0f766e', '#2dd4bf', P.goldLight),
  );
  createPixelTexture(scene, TEXTURE_KEYS.PROP_BANNER_FENGHUANG, 24, 42, (ctx) =>
    drawTournamentBanner(ctx, P.lacquerMid, P.goldLight, P.goldSpec),
  );
  createPixelTexture(scene, TEXTURE_KEYS.PROP_BANNER_GUI, 24, 42, (ctx) =>
    drawTournamentBanner(ctx, '#581c87', '#c084fc', '#f3e8ff'),
  );
  createPixelTexture(scene, TEXTURE_KEYS.PROP_BANNER_QILIN, 24, 42, (ctx) =>
    drawTournamentBanner(ctx, '#ca8a04', P.goldSpec, P.white),
  );

  // --- Interactive Steles, Signposts, Animated Collectibles & Secret Props ---
  createPixelTexture(scene, TEXTURE_KEYS.PROP_STELE, 28, 38, (ctx) => {
    fillEllipsePx(ctx, 14, 34, 11, 2.6, P.shadowDeep);
    rect(ctx, 4, 28, 20, 6, P.stoneDark);
    rect(ctx, 6, 26, 16, 3, P.stoneShade);
    rect(ctx, 6, 5, 16, 22, P.stoneMid);
    rect(ctx, 8, 6, 12, 20, P.stoneLight);
    rect(ctx, 9, 2, 10, 4, P.goldMid);
    rect(ctx, 11, 3, 6, 2, P.goldSpec);
    // Glowing inscribed golden lines
    rect(ctx, 10, 10, 8, 2, P.goldMid);
    rect(ctx, 10, 14, 8, 2, P.goldShade);
    rect(ctx, 10, 18, 6, 2, P.goldMid);
    rect(ctx, 10, 22, 7, 1, P.stoneShade);
    applyPixelOutline(ctx, 0, 0, 28, 38, P.outlineInk, 210);
  });

  createPixelTexture(scene, TEXTURE_KEYS.PROP_SIGNPOST, 28, 34, (ctx) => {
    fillEllipsePx(ctx, 14, 31, 9, 2.2, P.shadowDeep);
    rect(ctx, 12, 6, 4, 25, P.woodShade);
    rect(ctx, 13, 6, 1, 25, P.woodLight);
    rect(ctx, 11, 4, 6, 3, P.goldLight);
    // Upper right-pointing plank
    rect(ctx, 5, 9, 17, 7, P.woodMid);
    rect(ctx, 6, 10, 15, 5, '#efc471');
    rect(ctx, 21, 11, 3, 3, '#efc471');
    rect(ctx, 8, 12, 10, 1, P.woodDark);
    // Lower left-pointing plank
    rect(ctx, 6, 18, 17, 7, P.woodMid);
    rect(ctx, 7, 19, 15, 5, '#f5d68e');
    rect(ctx, 4, 20, 3, 3, '#f5d68e');
    rect(ctx, 10, 21, 10, 1, P.woodDark);
    applyPixelOutline(ctx, 0, 0, 28, 34, P.outlineWood, 210);
  });

  // Collectible: Koin Kuno (20x20, 4-frame spinning shimmer)
  createPixelSpritesheet(
    scene,
    SHEET_KEYS.COLLECTIBLE_COIN,
    20,
    20,
    4,
    (ctx, f, ox, oy) => {
      fillEllipsePx(ctx, ox + 10, oy + 17, 5, 1.8, P.shadowAlpha);
      const rx = f === 0 ? 6 : f === 2 ? 4 : 5.2;
      fillEllipsePx(ctx, ox + 10, oy + 9, rx, 6, P.goldMid);
      fillEllipsePx(ctx, ox + 10, oy + 9, Math.max(2, rx - 1.5), 4.6, P.goldLight);
      rect(ctx, ox + 8, oy + 7, f === 2 ? 2 : 4, 4, P.goldDark);
      rect(ctx, ox + 9, oy + 8, f === 2 ? 1 : 2, 2, P.outlineInk);
      applyPixelOutline(ctx, ox, oy, 20, 20, P.outlineWood, 210);
      if (f === 0 || f === 1) {
        px(ctx, ox + 14, oy + 3, P.white);
      }
    },
    TEXTURE_KEYS.COLLECTIBLE_COIN,
    0,
  );

  // Collectible: Gulungan (22x22, 4-frame gentle gleam)
  createPixelSpritesheet(
    scene,
    SHEET_KEYS.COLLECTIBLE_SCROLL,
    22,
    22,
    4,
    (ctx, f, ox, oy) => {
      fillEllipsePx(ctx, ox + 11, oy + 18, 7, 2, P.shadowAlpha);
      rect(ctx, ox + 2, oy + 6, 3, 10, P.woodShade);
      rect(ctx, ox + 17, oy + 6, 3, 10, P.woodShade);
      rect(ctx, ox + 2, oy + 5, 3, 2, P.goldLight);
      rect(ctx, ox + 17, oy + 5, 3, 2, P.goldLight);
      rect(ctx, ox + 2, oy + 15, 3, 2, P.goldLight);
      rect(ctx, ox + 17, oy + 15, 3, 2, P.goldLight);
      rect(ctx, ox + 5, oy + 6, 12, 10, P.parchmentLight);
      rect(ctx, ox + 6, oy + 7, 10, 3, P.white);
      rect(ctx, ox + 9, oy + 6, 4, 10, P.lacquerLight);
      rect(ctx, ox + 10, oy + 9, 2, 4, f % 2 === 0 ? P.goldLight : P.goldSpec);
      applyPixelOutline(ctx, ox, oy, 22, 22, P.outlineWood, 210);
      if (f === 1 || f === 2) {
        px(ctx, ox + 15, oy + 4, P.white);
      }
    },
    TEXTURE_KEYS.COLLECTIBLE_SCROLL,
    0,
  );

  // Secret Ruang Kitab Si Shu stand (32x32)
  createPixelTexture(scene, TEXTURE_KEYS.SISHU_BOOK_STAND, 32, 32, (ctx) => {
    fillEllipsePx(ctx, 16, 28, 11, 2.8, P.shadowAlpha);
    rect(ctx, 7, 17, 3, 10, P.woodShade);
    rect(ctx, 22, 17, 3, 10, P.woodShade);
    rect(ctx, 9, 23, 14, 3, P.woodMid);
    rect(ctx, 4, 13, 24, 6, P.lacquerShade);
    rect(ctx, 5, 14, 22, 4, P.lacquerMid);
    rect(ctx, 4, 12, 24, 2, P.goldLight);
    // Open classic bound Si Shu volume
    rect(ctx, 6, 6, 9, 8, P.parchmentLight);
    rect(ctx, 17, 6, 9, 8, P.ivory);
    rect(ctx, 15, 6, 2, 8, P.woodDark);
    rect(ctx, 6, 5, 20, 1, P.goldMid);
    for (const lx of [8, 10, 12, 19, 21, 23]) {
      rect(ctx, lx, 8, 1, 5, P.outlineWood);
    }
    rect(ctx, 15, 14, 2, 4, '#34d399');
    applyPixelOutline(ctx, 0, 0, 32, 32, P.outlineWood, 210);
  });

  // Secret overhead canopies (semi-transparent leafy arches concealing hidden paths)
  createPixelTexture(scene, TEXTURE_KEYS.PROP_CANOPY_BAMBOO, 32, 36, (ctx) => {
    rect(ctx, 2, 2, 28, 12, 'rgba(18, 74, 46, 0.9)');
    rect(ctx, 4, 4, 24, 10, 'rgba(26, 102, 62, 0.88)');
    rect(ctx, 1, 10, 12, 12, 'rgba(34, 128, 76, 0.8)');
    rect(ctx, 19, 10, 12, 12, 'rgba(34, 128, 76, 0.8)');
    rect(ctx, 7, 12, 18, 8, 'rgba(54, 166, 102, 0.65)');
    rect(ctx, 6, 5, 6, 2, P.nagaBambooLight);
    rect(ctx, 18, 7, 7, 2, '#a7f3d0');
    rect(ctx, 10, 14, 5, 2, P.nagaBambooLight);
    rect(ctx, 15, 25, 2, 2, 'rgba(103, 232, 249, 0.62)');
  });

  createPixelTexture(scene, TEXTURE_KEYS.PROP_CANOPY_GINKGO, 32, 36, (ctx) => {
    rect(ctx, 2, 2, 28, 13, 'rgba(150, 93, 15, 0.9)');
    rect(ctx, 4, 4, 24, 10, 'rgba(196, 134, 22, 0.88)');
    rect(ctx, 1, 10, 12, 11, 'rgba(224, 168, 36, 0.78)');
    rect(ctx, 19, 10, 12, 11, 'rgba(224, 168, 36, 0.78)');
    rect(ctx, 7, 12, 18, 8, 'rgba(246, 209, 85, 0.64)');
    rect(ctx, 6, 5, 6, 2, P.goldSpec);
    rect(ctx, 19, 6, 6, 2, P.ivory);
    rect(ctx, 12, 13, 5, 2, P.goldLight);
    rect(ctx, 15, 26, 2, 2, 'rgba(254, 240, 138, 0.65)');
  });

  // =========================================================================
  // Grand Dragon Gate (Longmen) — Locked + 4-Frame Animated Open Waterfall
  // =========================================================================
  createPixelTexture(scene, TEXTURE_KEYS.DRAGON_GATE_LOCKED, 104, 76, (ctx) => {
    drawDragonGateFrame(ctx, false, 0, 0, 0);
  });
  createPixelSpritesheet(
    scene,
    SHEET_KEYS.DRAGON_GATE_OPEN,
    104,
    76,
    4,
    (ctx, f, ox, oy) => drawDragonGateFrame(ctx, true, f, ox, oy),
    TEXTURE_KEYS.DRAGON_GATE_OPEN,
    0,
  );

  // =========================================================================
  // 2-Layer Traditional Village & Landmark Buildings (exact footprint dims!)
  // =========================================================================

  // 1. Naga — Pondok Bambu Tepi Sungai (Wall 64x36, Roof 74x34)
  createPixelTexture(scene, TEXTURE_KEYS.BUILDING_NAGA_WALL, 64, 36, (ctx) => {
    rect(ctx, 2, 30, 60, 6, P.shadowAlpha);
    rect(ctx, 4, 26, 56, 7, P.stoneDark);
    rect(ctx, 6, 25, 52, 3, P.stoneMid);
    rect(ctx, 6, 4, 52, 22, '#ccb88c');
    ditherRect(ctx, 6, 21, 52, 5, '#b5a072');
    rect(ctx, 6, 4, 52, 3, '#967f52');
    // Bamboo corner posts
    for (const cx of [6, 30, 54]) {
      rect(ctx, cx, 4, 4, 23, P.nagaBambooDark);
      rect(ctx, cx + 1, 4, 2, 23, P.nagaBambooShade);
      px(ctx, cx + 1, 12, P.nagaBambooLight);
    }
    // Wooden door & glowing lattice window
    rect(ctx, 14, 11, 12, 16, P.woodDark);
    rect(ctx, 16, 13, 8, 13, P.woodMid);
    rect(ctx, 22, 19, 2, 2, P.goldLight);
    rect(ctx, 37, 11, 13, 10, P.woodDark);
    rect(ctx, 39, 13, 9, 6, P.goldSpec);
    rect(ctx, 43, 13, 1, 6, P.woodShade);
    rect(ctx, 39, 16, 9, 1, P.woodShade);
    strokeRectPx(ctx, 5, 3, 54, 29, P.outlineForest);
  });

  createPixelTexture(scene, TEXTURE_KEYS.BUILDING_NAGA_ROOF, 74, 34, (ctx) => {
    rect(ctx, 54, 4, 7, 12, P.stoneDark);
    rect(ctx, 53, 3, 9, 3, P.stoneMid);
    rect(ctx, 3, 22, 68, 9, '#154f3b');
    rect(ctx, 6, 16, 62, 8, '#1f6e52');
    rect(ctx, 11, 11, 52, 7, '#298765');
    rect(ctx, 17, 7, 40, 5, '#3aa67e');
    // Subtle bamboo thatch ribs
    for (let x = 10; x < 64; x += 6) {
      rect(ctx, x, 13, 2, 16, 'rgba(14, 40, 31, 0.32)');
    }
    rect(ctx, 15, 5, 44, 3, '#c7974f');
    rect(ctx, 1, 21, 5, 4, '#3aa67e');
    rect(ctx, 68, 21, 5, 4, '#3aa67e');
    rect(ctx, 5, 30, 64, 3, P.outlineForest);
    applyPixelOutline(ctx, 0, 0, 74, 34, P.outlineForest, 210);
  });

  // 2. Fenghuang — Rumah Teh Merah-Emas (Wall 64x36, Roof 76x36)
  createPixelTexture(scene, TEXTURE_KEYS.BUILDING_FENGHUANG_WALL, 64, 36, (ctx) => {
    rect(ctx, 2, 30, 60, 6, P.shadowAlpha);
    rect(ctx, 4, 26, 56, 7, '#876d53');
    rect(ctx, 6, 25, 52, 3, '#d6c19e');
    rect(ctx, 6, 4, 52, 22, '#f5e7ca');
    rect(ctx, 6, 4, 52, 3, P.lacquerShade);
    for (const cx of [6, 31, 54]) {
      rect(ctx, cx, 4, 4, 23, P.lacquerShade);
      rect(ctx, cx + 1, 4, 1, 23, P.lacquerLight);
    }
    // Teahouse doorway & crimson noren curtain
    rect(ctx, 13, 10, 14, 17, '#421614');
    rect(ctx, 15, 11, 10, 6, P.lacquerMid);
    rect(ctx, 15, 16, 10, 2, P.goldLight);
    // Lattice tea-room window
    rect(ctx, 37, 10, 14, 11, P.lacquerDark);
    rect(ctx, 39, 12, 10, 7, P.goldSpec);
    rect(ctx, 43, 12, 2, 7, P.lacquerShade);
    rect(ctx, 39, 15, 10, 1, P.lacquerShade);
    strokeRectPx(ctx, 5, 3, 54, 29, P.outlineCrimson);
  });

  createPixelTexture(scene, TEXTURE_KEYS.BUILDING_FENGHUANG_ROOF, 76, 36, (ctx) => {
    rect(ctx, 56, 5, 7, 11, P.woodShade);
    rect(ctx, 55, 4, 9, 3, P.woodMid);
    rect(ctx, 3, 23, 70, 9, P.lacquerShade);
    rect(ctx, 6, 17, 64, 8, P.lacquerMid);
    rect(ctx, 12, 12, 52, 7, P.lacquerLight);
    rect(ctx, 18, 8, 40, 5, '#f87171');
    for (let x = 10; x < 66; x += 6) {
      rect(ctx, x, 13, 2, 17, 'rgba(66, 16, 18, 0.32)');
    }
    rect(ctx, 16, 6, 44, 3, P.goldLight);
    rect(ctx, 34, 3, 8, 4, P.goldSpec);
    rect(ctx, 0, 21, 6, 4, P.goldLight);
    rect(ctx, 70, 21, 6, 4, P.goldLight);
    rect(ctx, 5, 31, 66, 3, P.goldMid);
    applyPixelOutline(ctx, 0, 0, 76, 36, P.outlineCrimson, 210);
  });

  // 3. Gui — Rumah Panggung Kayu Pesisir (Wall 64x42, Roof 74x34)
  createPixelTexture(scene, TEXTURE_KEYS.BUILDING_GUI_WALL, 64, 42, (ctx) => {
    rect(ctx, 2, 36, 60, 6, P.shadowDeep);
    for (const sx of [8, 22, 38, 51]) {
      rect(ctx, sx, 28, 5, 12, '#36233b');
      rect(ctx, sx + 1, 28, 2, 12, '#543c5c');
    }
    rect(ctx, 4, 25, 56, 5, '#6b4c5e');
    rect(ctx, 4, 24, 56, 2, '#9e7d91');
    rect(ctx, 6, 4, 52, 21, '#4b3b57');
    rect(ctx, 8, 6, 48, 17, '#5e4b6e');
    rect(ctx, 6, 4, 4, 21, '#2c1f36');
    rect(ctx, 54, 4, 4, 21, '#2c1f36');
    rect(ctx, 14, 10, 11, 15, '#2b1e33');
    rect(ctx, 16, 12, 7, 13, '#6d4c3d');
    rect(ctx, 14, 29, 11, 10, '#7a5a4a');
    rect(ctx, 15, 32, 9, 2, '#a3826d');
    rect(ctx, 15, 36, 9, 2, '#a3826d');
    rect(ctx, 36, 10, 14, 10, '#2b1e33');
    rect(ctx, 38, 12, 10, 6, '#fcd34d');
    rect(ctx, 42, 12, 2, 6, '#5c496b');
    strokeRectPx(ctx, 5, 3, 54, 26, P.outlinePlum);
  });

  createPixelTexture(scene, TEXTURE_KEYS.BUILDING_GUI_ROOF, 74, 34, (ctx) => {
    rect(ctx, 53, 4, 7, 12, P.stoneDark);
    rect(ctx, 52, 3, 9, 3, P.stoneMid);
    rect(ctx, 3, 22, 68, 9, '#2c1b3d');
    rect(ctx, 6, 16, 62, 8, '#412a59');
    rect(ctx, 11, 11, 52, 7, '#553875');
    rect(ctx, 17, 7, 40, 5, '#6d4b94');
    for (let x = 10; x < 64; x += 6) {
      rect(ctx, x, 12, 2, 17, 'rgba(21, 13, 33, 0.35)');
    }
    rect(ctx, 15, 5, 44, 3, '#c084fc');
    rect(ctx, 1, 21, 5, 4, '#a855f7');
    rect(ctx, 68, 21, 5, 4, '#a855f7');
    rect(ctx, 5, 30, 64, 3, P.outlinePlum);
    applyPixelOutline(ctx, 0, 0, 74, 34, P.outlinePlum, 210);
  });

  // 4. Qilin — Rumah Murid Akademi (Wall 64x36, Roof 74x34)
  createPixelTexture(scene, TEXTURE_KEYS.BUILDING_QILIN_WALL, 64, 36, (ctx) => {
    rect(ctx, 2, 30, 60, 6, P.shadowAlpha);
    rect(ctx, 4, 26, 56, 7, '#a89f8c');
    rect(ctx, 6, 25, 52, 3, '#ebe6d8');
    rect(ctx, 6, 4, 52, 22, '#faf5e4');
    rect(ctx, 6, 4, 52, 3, P.goldShade);
    for (const cx of [6, 30, 54]) {
      rect(ctx, cx, 4, 4, 23, P.goldShade);
      rect(ctx, cx + 1, 4, 1, 23, P.goldLight);
    }
    rect(ctx, 14, 10, 12, 16, P.woodDark);
    rect(ctx, 16, 12, 8, 14, P.woodMid);
    rect(ctx, 19, 12, 2, 14, P.woodDark);
    rect(ctx, 37, 10, 13, 10, P.woodDark);
    rect(ctx, 39, 12, 9, 6, P.goldSpec);
    rect(ctx, 43, 12, 1, 6, P.woodShade);
    rect(ctx, 39, 15, 9, 1, P.woodShade);
    strokeRectPx(ctx, 5, 3, 54, 29, P.outlineWood);
  });

  createPixelTexture(scene, TEXTURE_KEYS.BUILDING_QILIN_ROOF, 74, 34, (ctx) => {
    rect(ctx, 54, 4, 7, 12, P.stoneShade);
    rect(ctx, 53, 3, 9, 3, P.stoneLight);
    rect(ctx, 3, 22, 68, 9, '#784812');
    rect(ctx, 6, 16, 62, 8, '#9e6219');
    rect(ctx, 11, 11, 52, 7, '#c28124');
    rect(ctx, 17, 7, 40, 5, '#e0a236');
    for (let x = 10; x < 64; x += 6) {
      rect(ctx, x, 12, 2, 17, 'rgba(61, 37, 8, 0.3)');
    }
    rect(ctx, 15, 5, 44, 3, P.goldSpec);
    rect(ctx, 1, 21, 5, 4, P.goldLight);
    rect(ctx, 68, 21, 5, 4, P.goldLight);
    rect(ctx, 5, 30, 64, 3, '#54310a');
    applyPixelOutline(ctx, 0, 0, 74, 34, P.outlineWood, 210);
  });

  // 5. Landmark — Toko Pulau Pixiu (Wall 96x40, Roof 108x38)
  createPixelTexture(scene, TEXTURE_KEYS.BUILDING_PIXIU_WALL, 96, 40, (ctx) => {
    rect(ctx, 2, 34, 92, 6, P.shadowDeep);
    rect(ctx, 4, 29, 88, 7, '#8c6e54');
    rect(ctx, 6, 28, 84, 3, '#e2cdb0');
    rect(ctx, 6, 4, 84, 25, P.lacquerDark);
    rect(ctx, 10, 6, 76, 21, '#f5e6ca');
    for (const cx of [6, 30, 62, 86]) {
      rect(ctx, cx, 4, 4, 26, P.lacquerShade);
      rect(ctx, cx + 1, 4, 1, 26, P.lacquerLight);
    }
    // Souvenir display windows
    rect(ctx, 12, 10, 16, 13, P.lacquerDark);
    rect(ctx, 14, 12, 12, 9, P.goldSpec);
    rect(ctx, 16, 16, 3, 5, '#35d49a');
    rect(ctx, 21, 15, 3, 6, P.lacquerLight);
    rect(ctx, 68, 10, 16, 13, P.lacquerDark);
    rect(ctx, 70, 12, 12, 9, P.goldSpec);
    rect(ctx, 72, 16, 3, 5, '#a855f7');
    rect(ctx, 77, 15, 3, 6, P.goldMid);
    // Central grand counter entrance & red-gold striped awning
    rect(ctx, 35, 10, 26, 19, '#3b1212');
    rect(ctx, 37, 21, 22, 7, P.woodMid);
    rect(ctx, 37, 21, 22, 2, P.goldLight);
    for (let x = 34; x < 62; x += 6) {
      rect(ctx, x, 8, 3, 5, P.lacquerMid);
      rect(ctx, x + 3, 8, 3, 5, P.goldSpec);
    }
    strokeRectPx(ctx, 5, 3, 86, 32, P.outlineCrimson);
  });

  createPixelTexture(scene, TEXTURE_KEYS.BUILDING_PIXIU_ROOF, 108, 38, (ctx) => {
    rect(ctx, 4, 24, 100, 10, P.lacquerShade);
    rect(ctx, 8, 18, 92, 8, P.lacquerMid);
    for (let x = 12; x < 96; x += 6) {
      rect(ctx, x, 18, 2, 14, 'rgba(66, 16, 18, 0.3)');
    }
    rect(ctx, 6, 32, 96, 3, P.goldLight);
    rect(ctx, 1, 22, 6, 5, P.goldLight);
    rect(ctx, 101, 22, 6, 5, P.goldLight);
    rect(ctx, 20, 10, 68, 9, P.lacquerLight);
    rect(ctx, 26, 6, 56, 5, P.goldMid);
    rect(ctx, 24, 4, 60, 3, P.goldSpec);
    rect(ctx, 46, 1, 16, 5, P.goldLight);
    rect(ctx, 50, 2, 8, 3, P.white);
    applyPixelOutline(ctx, 0, 0, 108, 38, P.outlineCrimson, 210);
  });

  // 6. Landmark — Balai & Perpustakaan Baize (Wall 96x42, Roof 108x40)
  createPixelTexture(scene, TEXTURE_KEYS.BUILDING_BAIZE_WALL, 96, 42, (ctx) => {
    rect(ctx, 2, 36, 92, 6, P.shadowAlpha);
    rect(ctx, 4, 30, 88, 7, P.stoneMid);
    rect(ctx, 6, 29, 84, 3, P.stoneLight);
    rect(ctx, 6, 4, 84, 26, '#f8f2dc');
    rect(ctx, 6, 4, 84, 4, P.goldShade);
    for (const cx of [6, 29, 63, 86]) {
      rect(ctx, cx, 4, 4, 27, P.goldShade);
      rect(ctx, cx + 1, 4, 1, 27, P.goldLight);
    }
    // Tall glowing library windows revealing scroll shelves
    for (const wx of [12, 69]) {
      rect(ctx, wx, 10, 15, 15, P.woodDark);
      rect(ctx, wx + 2, 12, 11, 11, P.goldSpec);
      rect(ctx, wx + 2, 15, 11, 1, P.woodMid);
      rect(ctx, wx + 2, 19, 11, 1, P.woodMid);
    }
    // Wide archive double doors
    rect(ctx, 35, 9, 26, 21, P.woodDark);
    rect(ctx, 37, 11, 10, 19, P.woodMid);
    rect(ctx, 49, 11, 10, 19, P.woodMid);
    rect(ctx, 44, 18, 2, 3, P.goldLight);
    rect(ctx, 50, 18, 2, 3, P.goldLight);
    strokeRectPx(ctx, 5, 3, 86, 33, P.outlineWood);
  });

  createPixelTexture(scene, TEXTURE_KEYS.BUILDING_BAIZE_ROOF, 108, 40, (ctx) => {
    rect(ctx, 4, 25, 100, 10, '#6b4212');
    rect(ctx, 8, 19, 92, 8, '#96611b');
    for (let x = 12; x < 96; x += 6) {
      rect(ctx, x, 19, 2, 14, 'rgba(61, 37, 8, 0.3)');
    }
    rect(ctx, 6, 33, 96, 3, P.goldLight);
    rect(ctx, 1, 23, 6, 5, P.goldLight);
    rect(ctx, 101, 23, 6, 5, P.goldLight);
    rect(ctx, 18, 11, 72, 9, '#ba7f24');
    rect(ctx, 24, 6, 60, 6, '#dea335');
    rect(ctx, 22, 4, 64, 3, P.goldSpec);
    rect(ctx, 48, 1, 12, 4, P.white);
    applyPixelOutline(ctx, 0, 0, 108, 40, P.outlineWood, 210);
  });
}
