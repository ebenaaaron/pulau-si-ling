import type Phaser from 'phaser';
import { PALETTE_16 as P } from './palette16Bit.js';
import {
  applyPixelOutline,
  createPixelSpritesheet,
  createPixelTexture,
  ditherRect,
  fillEllipsePx,
  linePx,
  px,
  rect,
  strokeEllipsePx,
  strokeRectPx,
} from './pixelCanvas.js';
import { SHEET_KEYS, TEXTURE_KEYS } from './textureKeys.js';

/**
 * Generates dedicated 16-bit pixel-art sprites and animated spritesheets for all
 * 9 mini-games (7 core branches + 2 bonus Six Arts) plus island portal spot props.
 */
export function generateMiniGameSprites(scene: Phaser.Scene): void {
  // =========================================================================
  // 1. She (Memanah) — Archery target board, traditional recurve bow, reticle, arrow
  // =========================================================================

  // Crisp feathered wooden arrow (28x10)
  createPixelTexture(scene, TEXTURE_KEYS.ARROW, 28, 10, (ctx) => {
    rect(ctx, 0, 1, 6, 3, P.lacquerLight);
    rect(ctx, 0, 6, 6, 3, P.lacquerLight);
    rect(ctx, 2, 2, 3, 1, P.goldLight);
    rect(ctx, 2, 7, 3, 1, P.goldLight);
    rect(ctx, 4, 4, 18, 2, '#d9ba7b');
    rect(ctx, 4, 4, 18, 1, '#f3dfa8');
    rect(ctx, 22, 3, 3, 4, P.stoneMid);
    rect(ctx, 25, 4, 3, 2, P.white);
    applyPixelOutline(ctx, 0, 0, 28, 10, P.outlineWood, 210);
  });

  // High-detail pixel-art archery straw target board on wooden tripod stand (150x186)
  // Ring center sits at (75, 75), matching ARCHERY_CONFIG.ringRadii * 0.86 (~64, 48, 31, 14)
  createPixelTexture(scene, TEXTURE_KEYS.MG_SHE_TARGET_BOARD, 150, 186, (ctx) => {
    const cx = 75;
    const cy = 75;
    // Wooden tripod legs behind target
    rect(ctx, 28, 114, 12, 66, P.woodDark);
    rect(ctx, 30, 114, 8, 64, P.woodMid);
    rect(ctx, 31, 114, 2, 64, P.woodLight);
    rect(ctx, 110, 114, 12, 66, P.woodDark);
    rect(ctx, 112, 114, 8, 64, P.woodMid);
    rect(ctx, 113, 114, 2, 64, P.woodLight);
    rect(ctx, 69, 118, 12, 58, P.woodDark);
    rect(ctx, 71, 118, 8, 56, P.woodShade);

    // Woven straw backing frame
    fillEllipsePx(ctx, cx, cy, 69, 69, P.outlineWood);
    fillEllipsePx(ctx, cx, cy, 67, 67, '#b58d43');
    fillEllipsePx(ctx, cx, cy, 65, 65, '#cfa655');

    // Concentric scoring rings (outer=64.5, middle=48.2, inner=31, bullseye=13.8)
    fillEllipsePx(ctx, cx, cy, 64.5, 64.5, P.outlineInk);
    fillEllipsePx(ctx, cx, cy, 63, 63, P.stoneLight);
    fillEllipsePx(ctx, cx, cy, 48.2, 48.2, P.outlineInk);
    fillEllipsePx(ctx, cx, cy, 46.8, 46.8, '#38bdf8');
    fillEllipsePx(ctx, cx, cy, 31, 31, P.outlineInk);
    fillEllipsePx(ctx, cx, cy, 29.5, 29.5, '#ef4444');
    fillEllipsePx(ctx, cx, cy, 13.8, 13.8, P.outlineWood);
    fillEllipsePx(ctx, cx, cy, 12.4, 12.4, P.goldLight);
    fillEllipsePx(ctx, cx, cy, 3.2, 3.2, P.woodDark);
    px(ctx, cx - 1, cy - 1, P.goldSpec);

    // Subtle wooden pegs pinning target face
    for (const [pxPos, pyPos] of [
      [cx, cy - 66],
      [cx - 66, cy],
      [cx + 66, cy],
    ]) {
      rect(ctx, pxPos - 2, pyPos - 2, 4, 4, P.woodDark);
      rect(ctx, pxPos - 1, pyPos - 1, 2, 2, P.goldLight);
    }
  });

  // Traditional wooden recurve bow held at bottom of Archery range (72x42)
  const drawArcheryBow = (ctx: CanvasRenderingContext2D, drawn: boolean): void => {
    const stringPull = drawn ? 10 : 0;
    // Bowstring
    linePx(ctx, 8, 22, 36, 26 + stringPull, '#e2e8f0');
    linePx(ctx, 64, 22, 36, 26 + stringPull, '#e2e8f0');
    // Curved wooden recurve limbs
    for (let x = 8; x <= 64; x += 1) {
      const t = (x - 36) / 28;
      const y = Math.round(8 + t * t * 14);
      rect(ctx, x, y, 2, 4, P.woodShade);
      rect(ctx, x, y, 2, 2, P.woodLight);
    }
    // Crimson-gold center grip wrap & decorative horn tips
    rect(ctx, 31, 7, 10, 6, P.lacquerMid);
    rect(ctx, 32, 8, 8, 2, P.goldLight);
    rect(ctx, 6, 20, 4, 4, P.goldLight);
    rect(ctx, 62, 20, 4, 4, P.goldLight);
    // Nocked arrow waiting to loose
    if (drawn) {
      rect(ctx, 35, 3, 2, 28, '#e3c786');
      rect(ctx, 34, 1, 4, 4, P.stoneLight);
      rect(ctx, 33, 27, 6, 4, P.lacquerLight);
    }
    applyPixelOutline(ctx, 0, 0, 72, 42, P.outlineWood, 210);
  };
  createPixelTexture(scene, TEXTURE_KEYS.MG_SHE_BOW_READY, 72, 42, (ctx) => drawArcheryBow(ctx, true));
  createPixelTexture(scene, TEXTURE_KEYS.MG_SHE_BOW_DRAWN, 72, 42, (ctx) => drawArcheryBow(ctx, false));

  // Crisp pixel-art aiming reticle (32x32)
  createPixelTexture(scene, TEXTURE_KEYS.MG_SHE_RETICLE, 32, 32, (ctx) => {
    strokeEllipsePx(ctx, 16, 16, 11, 11, P.outlineInk);
    strokeEllipsePx(ctx, 16, 16, 9.5, 9.5, P.goldLight);
    rect(ctx, 2, 15, 7, 2, P.goldSpec);
    rect(ctx, 23, 15, 7, 2, P.goldSpec);
    rect(ctx, 15, 2, 2, 7, P.goldSpec);
    rect(ctx, 15, 23, 2, 7, P.goldSpec);
    rect(ctx, 15, 15, 2, 2, P.white);
  });

  // =========================================================================
  // 2. Li (Ritual & Etiket) — Etiquette tokens & ceremonial gate podium
  // =========================================================================
  createPixelTexture(scene, TEXTURE_KEYS.LI_TOKEN_SALUTE, 24, 24, (ctx) => {
    fillEllipsePx(ctx, 12, 12, 10.5, 10.5, P.outlineWood);
    fillEllipsePx(ctx, 12, 12, 9.2, 9.2, P.goldShade);
    fillEllipsePx(ctx, 12, 12, 7.6, 7.6, P.goldLight);
    fillEllipsePx(ctx, 12, 12, 5.8, 5.8, P.goldSpec);
    rect(ctx, 8, 5, 5, 2, P.white);
  });

  createPixelTexture(scene, TEXTURE_KEYS.LI_TOKEN_BOW, 24, 24, (ctx) => {
    fillEllipsePx(ctx, 12, 12, 10.5, 10.5, P.outlineTeal);
    fillEllipsePx(ctx, 12, 12, 9.2, 9.2, P.bronzeShade);
    fillEllipsePx(ctx, 12, 12, 7.6, 7.6, '#2dd4bf');
    fillEllipsePx(ctx, 12, 12, 5.8, 5.8, '#99f6e4');
    rect(ctx, 8, 5, 5, 2, P.white);
  });

  // Ceremonial Qilin Arch Podium centerpiece above the etiquette court (120x38)
  createPixelTexture(scene, TEXTURE_KEYS.MG_LI_PODIUM_ARCH, 120, 38, (ctx) => {
    rect(ctx, 12, 16, 8, 20, P.goldShade);
    rect(ctx, 14, 16, 3, 20, P.goldLight);
    rect(ctx, 100, 16, 8, 20, P.goldShade);
    rect(ctx, 102, 16, 3, 20, P.goldLight);
    rect(ctx, 4, 11, 112, 7, P.lacquerMid);
    rect(ctx, 8, 13, 104, 3, P.goldLight);
    rect(ctx, 12, 5, 96, 7, P.goldMid);
    rect(ctx, 18, 2, 84, 4, P.goldSpec);
    rect(ctx, 0, 9, 6, 4, P.goldLight);
    rect(ctx, 114, 9, 6, 4, P.goldLight);
    rect(ctx, 44, 10, 32, 9, P.outlineWood);
    rect(ctx, 46, 11, 28, 7, P.lacquerShade);
    rect(ctx, 50, 14, 20, 2, P.goldSpec);
    applyPixelOutline(ctx, 0, 0, 120, 38, P.outlineWood, 210);
  });

  // =========================================================================
  // 3. Mendaki Gunung Tai — Cliff tile, stair tile, 4-frame rolling boulder, barrier, summit gate
  // =========================================================================
  createPixelTexture(scene, TEXTURE_KEYS.MG_TAI_CLIFF_TILE, 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, '#211830');
    rect(ctx, 2, 2, 13, 13, '#302445');
    rect(ctx, 3, 3, 11, 2, '#483863');
    rect(ctx, 17, 6, 13, 12, '#2b203d');
    rect(ctx, 18, 7, 11, 2, '#42335c');
    rect(ctx, 4, 18, 16, 12, '#2a1f3c');
    rect(ctx, 22, 20, 8, 10, '#36294d');
    // Subtle mountain moss crevice
    rect(ctx, 5, 16, 8, 2, P.guiMossDark);
    rect(ctx, 19, 18, 6, 2, P.guiMossLight);
  });

  createPixelTexture(scene, TEXTURE_KEYS.MG_TAI_STAIR_TILE, 76, 24, (ctx) => {
    rect(ctx, 0, 0, 76, 24, '#676275');
    rect(ctx, 1, 1, 74, 3, '#a49eb5');
    rect(ctx, 1, 4, 74, 14, '#7c778c');
    ditherRect(ctx, 1, 13, 74, 5, '#645f73');
    rect(ctx, 1, 18, 74, 5, '#464154');
    rect(ctx, 0, 22, 76, 2, '#2b2638');
    // Carved stone slab joints
    rect(ctx, 25, 1, 2, 18, '#534e61');
    rect(ctx, 52, 1, 2, 18, '#534e61');
  });

  // 4-frame rolling granite boulder (28x28) — crisp pixel rolling without blurry rotation!
  createPixelSpritesheet(
    scene,
    SHEET_KEYS.TAI_BOULDER,
    28,
    28,
    4,
    (ctx, f, ox, oy) => {
      fillEllipsePx(ctx, ox + 14, oy + 24, 10, 2.5, P.shadowDeep);
      fillEllipsePx(ctx, ox + 14, oy + 14, 11, 10.5, '#463e57');
      fillEllipsePx(ctx, ox + 13, oy + 13, 8.8, 8.2, '#69607d');
      // Rotating granite facets & moss flecks per frame
      const fx = f === 0 ? 9 : f === 1 ? 15 : f === 2 ? 15 : 9;
      const fy = f === 0 ? 8 : f === 1 ? 9 : f === 2 ? 15 : 15;
      rect(ctx, ox + fx, oy + fy, 5, 4, '#9b91b0');
      rect(ctx, ox + fx + 1, oy + fy, 3, 2, '#ccc5db');
      const cx2 = f === 0 ? 15 : f === 1 ? 10 : f === 2 ? 9 : 16;
      const cy2 = f === 0 ? 16 : f === 1 ? 16 : f === 2 ? 10 : 9;
      rect(ctx, ox + cx2, oy + cy2, 5, 3, '#312a40');
      applyPixelOutline(ctx, ox, oy, 28, 28, P.outlinePlum, 210);
    },
    TEXTURE_KEYS.TAI_BOULDER,
    0,
  );

  createPixelTexture(scene, TEXTURE_KEYS.TAI_BARRIER, 32, 24, (ctx) => {
    fillEllipsePx(ctx, 16, 21, 13, 2.4, P.shadowDeep);
    rect(ctx, 2, 5, 28, 15, '#3b2447');
    rect(ctx, 4, 7, 24, 11, '#7e22ce');
    rect(ctx, 6, 8, 20, 8, '#a855f7');
    rect(ctx, 4, 11, 24, 3, P.goldLight);
    rect(ctx, 8, 11, 4, 3, '#3b2447');
    rect(ctx, 20, 11, 4, 3, '#3b2447');
    rect(ctx, 2, 3, 28, 3, '#d8b4fe');
    applyPixelOutline(ctx, 0, 0, 32, 24, P.outlinePlum, 210);
  });

  createPixelTexture(scene, TEXTURE_KEYS.TAI_GATE_ICON, 32, 32, (ctx) => {
    rect(ctx, 6, 12, 4, 18, P.lacquerMid);
    rect(ctx, 22, 12, 4, 18, P.lacquerMid);
    rect(ctx, 7, 12, 1, 18, '#f87171');
    rect(ctx, 23, 12, 1, 18, '#f87171');
    rect(ctx, 4, 10, 24, 4, P.goldMid);
    rect(ctx, 2, 6, 28, 4, P.goldLight);
    rect(ctx, 6, 3, 20, 3, P.goldSpec);
    rect(ctx, 12, 1, 8, 2, P.white);
    rect(ctx, 11, 12, 10, 5, P.outlineWood);
    rect(ctx, 13, 14, 6, 1, P.goldSpec);
    applyPixelOutline(ctx, 0, 0, 32, 32, P.outlineCrimson, 210);
  });

  createPixelTexture(scene, TEXTURE_KEYS.MG_TAI_SUMMIT_ARCH, 248, 64, (ctx) => {
    // Grand Mount Tai South Heaven Gate (Nantianmen) pixel arch
    for (const pxPos of [8, 228]) {
      rect(ctx, pxPos, 20, 12, 42, P.lacquerShade);
      rect(ctx, pxPos + 2, 20, 4, 42, P.lacquerLight);
      rect(ctx, pxPos - 2, 54, 16, 8, P.stoneMid);
      rect(ctx, pxPos - 1, 54, 14, 3, P.white);
    }
    rect(ctx, 4, 15, 240, 10, P.lacquerMid);
    rect(ctx, 8, 17, 232, 5, P.goldLight);
    rect(ctx, 12, 8, 224, 9, P.lacquerShade);
    for (let x = 16; x < 232; x += 8) {
      rect(ctx, x, 9, 4, 6, P.lacquerLight);
    }
    rect(ctx, 24, 3, 200, 6, P.goldMid);
    rect(ctx, 36, 1, 176, 3, P.goldSpec);
    rect(ctx, 0, 12, 10, 5, P.goldLight);
    rect(ctx, 238, 12, 10, 5, P.goldLight);
    rect(ctx, 86, 14, 76, 13, P.outlineWood);
    rect(ctx, 88, 15, 72, 11, P.lacquerDark);
    applyPixelOutline(ctx, 0, 0, 248, 64, P.outlineCrimson, 210);
  });

  // =========================================================================
  // 4. Yu (Balap Kereta) — 4-frame animated mythical chariots + obstacles + spot
  // =========================================================================
  const drawChariotFrame = (
    ctx: CanvasRenderingContext2D,
    f: number,
    ox: number,
    oy: number,
    chariotMain: string,
    chariotTrim: string,
    steedBody: string,
    steedMane: string,
    riderColor: string,
  ): void => {
    const bounce = f === 1 || f === 3 ? -1 : 0;
    const legA = f === 0 || f === 1 ? -2 : 2;
    const legB = -legA;
    fillEllipsePx(ctx, ox + 24, oy + 28, 20, 2.4, P.shadowAlpha);

    // Chariot carriage
    rect(ctx, ox + 4, oy + 13 + bounce, 18, 11, chariotMain);
    rect(ctx, ox + 6, oy + 15 + bounce, 14, 7, chariotTrim);
    rect(ctx, ox + 3, oy + 11 + bounce, 20, 3, P.goldLight);
    // Rider
    rect(ctx, ox + 10, oy + 6 + bounce, 7, 7, riderColor);
    rect(ctx, ox + 12, oy + 8 + bounce, 3, 2, P.ivory);
    // Spinning spoked wooden wheel
    fillEllipsePx(ctx, ox + 12, oy + 25, 4.8, 4.8, P.woodDark);
    fillEllipsePx(ctx, ox + 12, oy + 25, 3.2, 3.2, P.goldLight);
    if (f % 2 === 0) {
      rect(ctx, ox + 12, oy + 21, 1, 9, P.woodDark);
      rect(ctx, ox + 8, oy + 25, 9, 1, P.woodDark);
    } else {
      linePx(ctx, ox + 9, oy + 22, ox + 15, oy + 28, P.woodDark);
      linePx(ctx, ox + 15, oy + 22, ox + 9, oy + 28, P.woodDark);
    }
    // Golden harness shaft
    rect(ctx, ox + 21, oy + 17 + bounce, 10, 2, P.goldLight);
    // Galloping mythical steed
    rect(ctx, ox + 28, oy + 13 + bounce, 13, 8, steedBody);
    rect(ctx, ox + 36, oy + 7 + bounce, 7, 7, steedBody);
    rect(ctx, ox + 41, oy + 9 + bounce, 4, 4, steedBody);
    rect(ctx, ox + 33, oy + 6 + bounce, 5, 4, steedMane);
    rect(ctx, ox + 38, oy + 4 + bounce, 2, 3, P.goldSpec);
    rect(ctx, ox + 24, oy + 13 + bounce + (f % 2), 5, 3, steedMane);
    rect(ctx, ox + 41, oy + 9 + bounce, 2, 2, P.goldLight);
    // Galloping animated legs
    rect(ctx, ox + 29 + legA, oy + 21, 3, 6, steedBody);
    rect(ctx, ox + 37 + legB, oy + 21, 3, 6, steedBody);
    rect(ctx, ox + 39 + legB, oy + 24, 4, 3, steedMane);
    applyPixelOutline(ctx, ox, oy, 48, 32, P.outlineInk, 210);
  };

  createPixelSpritesheet(
    scene,
    SHEET_KEYS.YU_CHARIOT_PLAYER,
    48,
    32,
    4,
    (ctx, f, ox, oy) =>
      drawChariotFrame(ctx, f, ox, oy, '#0f766e', '#2dd4bf', '#e2f7f5', '#34d399', P.koiOrangeMid),
    TEXTURE_KEYS.YU_CHARIOT_PLAYER,
    0,
  );
  createPixelSpritesheet(
    scene,
    SHEET_KEYS.YU_CHARIOT_RIVAL,
    48,
    32,
    4,
    (ctx, f, ox, oy) =>
      drawChariotFrame(ctx, f, ox, oy, '#4c1d95', '#a855f7', '#5b4b7a', '#c084fc', '#f3e8ff'),
    TEXTURE_KEYS.YU_CHARIOT_RIVAL,
    0,
  );

  createPixelTexture(scene, TEXTURE_KEYS.YU_OBSTACLE_HURDLE, 28, 28, (ctx) => {
    fillEllipsePx(ctx, 14, 24, 11, 2.2, P.shadowDeep);
    rect(ctx, 5, 6, 4, 18, P.woodShade);
    rect(ctx, 19, 6, 4, 18, P.woodShade);
    rect(ctx, 2, 8, 24, 6, P.lacquerMid);
    rect(ctx, 4, 10, 20, 2, P.goldLight);
    rect(ctx, 2, 16, 24, 4, P.lacquerShade);
    rect(ctx, 8, 8, 3, 6, P.lacquerDark);
    rect(ctx, 17, 8, 3, 6, P.lacquerDark);
    applyPixelOutline(ctx, 0, 0, 28, 28, P.outlineWood, 210);
  });

  createPixelTexture(scene, TEXTURE_KEYS.YU_OBSTACLE_ROCK, 28, 28, (ctx) => {
    fillEllipsePx(ctx, 14, 23, 11, 2.6, P.shadowDeep);
    fillEllipsePx(ctx, 14, 15, 10.5, 8, '#4e3c69');
    fillEllipsePx(ctx, 12, 13, 6, 4, '#8b74a8');
    rect(ctx, 10, 11, 4, 2, '#d8b4fe');
    applyPixelOutline(ctx, 0, 0, 28, 28, P.outlinePlum, 210);
  });

  createPixelTexture(scene, TEXTURE_KEYS.YU_SPOT_ICON, 32, 32, (ctx) => {
    fillEllipsePx(ctx, 16, 28, 11, 2.4, P.shadowAlpha);
    rect(ctx, 7, 22, 18, 5, '#3b2c4f');
    fillEllipsePx(ctx, 10, 17, 4.5, 4.5, P.woodDark);
    fillEllipsePx(ctx, 10, 17, 2.8, 2.8, P.goldLight);
    fillEllipsePx(ctx, 22, 17, 4.5, 4.5, P.woodDark);
    fillEllipsePx(ctx, 22, 17, 2.8, 2.8, P.goldLight);
    rect(ctx, 10, 7, 12, 11, '#0f766e');
    rect(ctx, 12, 9, 8, 7, '#2dd4bf');
    rect(ctx, 14, 2, 4, 7, P.goldLight);
    rect(ctx, 15, 3, 2, 4, P.ivory);
    applyPixelOutline(ctx, 0, 0, 32, 32, P.outlineInk, 210);
  });

  // =========================================================================
  // 5. Yue (Musik) — Detailed Guqin, Bianzhong Bronze Bell & Glowing Note Orbs
  // =========================================================================
  const drawGuqin = (ctx: CanvasRenderingContext2D, w: number, h: number): void => {
    const cy = Math.floor(h / 2);
    rect(ctx, 2, cy - 6, w - 4, 12, P.woodDark);
    rect(ctx, 4, cy - 5, w - 8, 10, P.woodShade);
    rect(ctx, 6, cy - 4, w - 12, 8, '#c77926');
    rect(ctx, 4, cy - 5, 3, 10, P.goldLight);
    rect(ctx, w - 7, cy - 5, 3, 10, P.goldLight);
    // 5 silk strings & mother-of-pearl hui studs
    for (let sy = -3; sy <= 3; sy += 2) {
      rect(ctx, 7, cy + sy, w - 14, 1, sy % 4 === 0 ? P.goldSpec : P.ivory);
    }
    for (let sx = 10; sx < w - 10; sx += 5) {
      px(ctx, sx, cy - 4, P.white);
    }
    applyPixelOutline(ctx, 0, 0, w, h, P.outlineWood, 210);
  };
  createPixelTexture(scene, TEXTURE_KEYS.YUE_GUQIN_ICON, 32, 32, (ctx) => drawGuqin(ctx, 32, 32));
  createPixelTexture(scene, TEXTURE_KEYS.MG_YUE_GUQIN_STAGE, 40, 36, (ctx) => {
    drawGuqin(ctx, 40, 36);
    // Hanging crimson silk tassel
    rect(ctx, 5, 24, 2, 8, P.lacquerLight);
    rect(ctx, 4, 23, 4, 2, P.goldLight);
  });

  const drawBronzeBell = (ctx: CanvasRenderingContext2D, w: number, h: number): void => {
    const cx = Math.floor(w / 2);
    rect(ctx, 4, 4, w - 8, 3, P.woodMid);
    rect(ctx, cx - 2, 7, 4, 4, P.goldLight);
    rect(ctx, cx - 7, 10, 14, 14, P.bronzeShade);
    rect(ctx, cx - 9, 18, 18, 8, P.bronzeMid);
    rect(ctx, cx - 6, 12, 12, 11, '#2dd4bf');
    for (const bx of [-5, -1, 3]) {
      rect(ctx, cx + bx, 13, 2, 2, P.goldLight);
      rect(ctx, cx + bx, 18, 2, 2, P.goldLight);
    }
    rect(ctx, cx - 9, 25, 18, 2, P.goldSpec);
    applyPixelOutline(ctx, 0, 0, w, h, P.outlineTeal, 210);
  };
  createPixelTexture(scene, TEXTURE_KEYS.YUE_BELL_ICON, 32, 32, (ctx) => drawBronzeBell(ctx, 32, 32));
  createPixelTexture(scene, TEXTURE_KEYS.MG_YUE_BELL_STAGE, 40, 36, (ctx) => {
    // Ornate mini crimson-gold Bianzhong stand + hanging bronze chime bell
    rect(ctx, 3, 4, 3, 28, P.lacquerShade);
    rect(ctx, 34, 4, 3, 28, P.lacquerShade);
    rect(ctx, 2, 3, 36, 4, P.goldLight);
    drawBronzeBell(ctx, 40, 36);
  });

  createPixelTexture(scene, TEXTURE_KEYS.YUE_NOTE_GUQIN, 24, 24, (ctx) => {
    fillEllipsePx(ctx, 12, 12, 10.5, 10.5, P.outlineCrimson);
    fillEllipsePx(ctx, 12, 12, 9.2, 9.2, P.lacquerMid);
    fillEllipsePx(ctx, 12, 12, 7.2, 7.2, P.goldMid);
    fillEllipsePx(ctx, 12, 12, 5.2, 5.2, P.goldSpec);
    rect(ctx, 8, 5, 5, 2, P.white);
  });

  createPixelTexture(scene, TEXTURE_KEYS.YUE_NOTE_BELL, 24, 24, (ctx) => {
    fillEllipsePx(ctx, 12, 12, 10.5, 10.5, P.outlineTeal);
    fillEllipsePx(ctx, 12, 12, 9.2, 9.2, P.bronzeShade);
    fillEllipsePx(ctx, 12, 12, 7.2, 7.2, '#2dd4bf');
    fillEllipsePx(ctx, 12, 12, 5.2, 5.2, '#ccfbf1');
    rect(ctx, 8, 5, 5, 2, P.white);
  });

  createPixelTexture(scene, TEXTURE_KEYS.YUE_SPOT_ICON, 32, 32, (ctx) => {
    fillEllipsePx(ctx, 16, 28, 11, 2.4, P.shadowAlpha);
    rect(ctx, 5, 7, 3, 20, P.lacquerMid);
    rect(ctx, 24, 7, 3, 20, P.lacquerMid);
    rect(ctx, 3, 4, 26, 4, P.goldLight);
    rect(ctx, 6, 2, 20, 2, P.lacquerLight);
    rect(ctx, 9, 9, 4, 9, '#2dd4bf');
    rect(ctx, 14, 9, 4, 11, P.goldLight);
    rect(ctx, 19, 9, 4, 9, '#2dd4bf');
    rect(ctx, 8, 22, 16, 4, P.woodMid);
    rect(ctx, 9, 23, 14, 2, P.goldSpec);
    applyPixelOutline(ctx, 0, 0, 32, 32, P.outlineCrimson, 210);
  });

  // =========================================================================
  // 6. Pengembaraan Kongzi — Waystone spot, Interstate Milestone & Finish Arch
  // =========================================================================
  createPixelTexture(scene, TEXTURE_KEYS.JOURNEY_SPOT_ICON, 32, 32, (ctx) => {
    fillEllipsePx(ctx, 16, 28, 11, 2.4, P.shadowAlpha);
    rect(ctx, 7, 23, 18, 5, P.goldShade);
    rect(ctx, 9, 10, 14, 14, '#e5d5b0');
    rect(ctx, 10, 11, 12, 12, P.qilinMarbleLight);
    rect(ctx, 5, 7, 22, 4, P.goldMid);
    rect(ctx, 8, 4, 16, 3, P.goldLight);
    rect(ctx, 13, 2, 6, 2, P.white);
    rect(ctx, 12, 13, 8, 2, P.goldShade);
    rect(ctx, 15, 15, 4, 2, P.goldMid);
    rect(ctx, 12, 17, 6, 2, P.goldShade);
    rect(ctx, 13, 19, 7, 2, P.goldMid);
    applyPixelOutline(ctx, 0, 0, 32, 32, P.outlineWood, 210);
  });

  createPixelTexture(scene, TEXTURE_KEYS.JOURNEY_MILESTONE, 24, 36, (ctx) => {
    fillEllipsePx(ctx, 12, 33, 8, 2.2, P.shadowAlpha);
    rect(ctx, 5, 27, 14, 5, P.stoneDark);
    rect(ctx, 7, 10, 10, 18, P.stoneMid);
    rect(ctx, 8, 11, 8, 16, P.stoneLight);
    rect(ctx, 4, 7, 16, 4, P.goldShade);
    rect(ctx, 6, 4, 12, 3, P.goldLight);
    rect(ctx, 9, 13, 6, 2, P.lacquerMid);
    rect(ctx, 10, 17, 4, 7, P.goldShade);
    applyPixelOutline(ctx, 0, 0, 24, 36, P.outlineWood, 210);
  });

  createPixelTexture(scene, TEXTURE_KEYS.MG_JOURNEY_FINISH_ARCH, 32, 76, (ctx) => {
    rect(ctx, 11, 18, 8, 56, P.lacquerShade);
    rect(ctx, 13, 18, 3, 56, P.lacquerLight);
    rect(ctx, 3, 8, 26, 10, P.goldMid);
    rect(ctx, 5, 4, 22, 6, P.goldLight);
    rect(ctx, 9, 1, 14, 4, P.goldSpec);
    rect(ctx, 7, 20, 18, 5, P.lacquerMid);
    rect(ctx, 9, 21, 14, 3, P.goldSpec);
    applyPixelOutline(ctx, 0, 0, 32, 76, P.outlineCrimson, 210);
  });

  // =========================================================================
  // 7. Cuju — Spot icon, 4-frame spinning stitched ball, traditional bamboo goals
  // =========================================================================
  createPixelTexture(scene, TEXTURE_KEYS.CUJU_SPOT_ICON, 32, 32, (ctx) => {
    fillEllipsePx(ctx, 16, 28, 11, 2.4, P.shadowAlpha);
    rect(ctx, 6, 6, 3, 22, P.lacquerShade);
    rect(ctx, 23, 6, 3, 22, P.lacquerShade);
    rect(ctx, 4, 4, 24, 4, P.goldLight);
    rect(ctx, 8, 8, 16, 3, P.lacquerMid);
    rect(ctx, 12, 10, 8, 7, P.lacquerDark);
    rect(ctx, 13, 11, 6, 5, P.parchmentLight);
    fillEllipsePx(ctx, 16, 23, 4.5, 4.5, P.goldLight);
    rect(ctx, 15, 19, 2, 8, P.lacquerMid);
    rect(ctx, 12, 22, 8, 2, P.lacquerMid);
    applyPixelOutline(ctx, 0, 0, 32, 32, P.outlineCrimson, 210);
  });

  // 4-frame spinning stitched traditional leather Cuju ball (18x18)
  createPixelSpritesheet(
    scene,
    SHEET_KEYS.CUJU_BALL,
    18,
    18,
    4,
    (ctx, f, ox, oy) => {
      fillEllipsePx(ctx, ox + 9, oy + 9, 7, 7, P.parchmentLight);
      fillEllipsePx(ctx, ox + 8, oy + 8, 5.5, 5.5, P.ivory);
      // Rotating classic crimson leather stitch seams
      if (f === 0 || f === 2) {
        rect(ctx, ox + 8, oy + 2, 2, 14, P.lacquerMid);
        rect(ctx, ox + 2, oy + 8, 14, 2, P.lacquerMid);
        rect(ctx, ox + 10, oy + 10, 3, 3, P.goldMid);
      } else {
        linePx(ctx, ox + 4, oy + 4, ox + 14, oy + 14, P.lacquerMid);
        linePx(ctx, ox + 14, oy + 4, ox + 4, oy + 14, P.lacquerMid);
        rect(ctx, ox + 8, oy + 8, 2, 2, P.goldMid);
      }
      rect(ctx, ox + 5, oy + 5, 2, 2, P.white);
      applyPixelOutline(ctx, ox, oy, 18, 18, P.outlineWood, 210);
    },
    TEXTURE_KEYS.CUJU_BALL,
    0,
  );

  const drawCujuGoal = (
    ctx: CanvasRenderingContext2D,
    isRight: boolean,
    frameCol: string,
    accentCol: string,
    netFill: string,
  ): void => {
    const w = 34;
    const h = 172;
    rect(ctx, 2, 4, w - 4, h - 8, netFill);
    // Woven pixel silk netting grid
    for (let y = 10; y < h - 8; y += 10) {
      rect(ctx, 3, y, w - 6, 1, 'rgba(255, 251, 235, 0.34)');
    }
    for (let x = 8; x < w - 4; x += 8) {
      rect(ctx, x, 5, 1, h - 10, 'rgba(255, 251, 235, 0.28)');
    }
    // Ornate bamboo goalposts & ribbons
    const postX = isRight ? 0 : w - 6;
    rect(ctx, postX, 0, 6, h, frameCol);
    rect(ctx, postX + 1, 0, 2, h, accentCol);
    rect(ctx, 0, 0, w, 6, frameCol);
    rect(ctx, 0, h - 6, w, 6, frameCol);
    rect(ctx, 2, 2, w - 4, 2, accentCol);
    rect(ctx, 2, h - 4, w - 4, 2, accentCol);
    // Corner golden finials
    rect(ctx, postX, 0, 6, 6, P.goldLight);
    rect(ctx, postX, h - 6, 6, 6, P.goldLight);
    strokeRectPx(ctx, 0, 0, w, h, P.outlineWood);
  };
  createPixelTexture(scene, TEXTURE_KEYS.MG_CUJU_GOAL_LEFT, 34, 172, (ctx) =>
    drawCujuGoal(ctx, false, '#0f766e', '#5eead4', 'rgba(15, 61, 53, 0.72)'),
  );
  createPixelTexture(scene, TEXTURE_KEYS.MG_CUJU_GOAL_RIGHT, 34, 172, (ctx) =>
    drawCujuGoal(ctx, true, P.lacquerMid, P.goldLight, 'rgba(92, 20, 20, 0.72)'),
  );

  // =========================================================================
  // 8. Bonus Kaligrafi (Shu) — Desk spot, bamboo brush, carved inkstone, seal stamp
  // =========================================================================
  createPixelTexture(scene, TEXTURE_KEYS.CALLIGRAPHY_SPOT_ICON, 32, 32, (ctx) => {
    fillEllipsePx(ctx, 16, 28, 12, 2.4, P.shadowAlpha);
    rect(ctx, 5, 19, 3, 9, P.woodDark);
    rect(ctx, 24, 19, 3, 9, P.woodDark);
    rect(ctx, 4, 14, 24, 7, P.woodShade);
    rect(ctx, 3, 12, 26, 4, P.woodMid);
    rect(ctx, 6, 7, 15, 9, P.ivory);
    rect(ctx, 5, 7, 2, 9, P.goldMid);
    rect(ctx, 20, 7, 2, 9, P.goldMid);
    rect(ctx, 9, 9, 8, 1, P.outlineInk);
    rect(ctx, 12, 9, 2, 5, P.outlineInk);
    rect(ctx, 8, 13, 10, 1, P.outlineInk);
    rect(ctx, 17, 12, 2, 2, P.lacquerLight);
    rect(ctx, 22, 10, 5, 4, P.stoneDark);
    rect(ctx, 24, 4, 2, 6, P.goldMid);
    rect(ctx, 24, 3, 2, 2, P.outlineInk);
    applyPixelOutline(ctx, 0, 0, 32, 32, P.outlineWood, 210);
  });

  // Detailed diagonal bamboo calligraphy brush (28x28, ink tip anchored near bottom-left (4,24))
  createPixelTexture(scene, TEXTURE_KEYS.MG_CALLIGRAPHY_BRUSH, 28, 28, (ctx) => {
    // Bamboo shaft angled upward-right
    for (let i = 0; i < 16; i += 1) {
      const bx = 9 + i;
      const by = 18 - i;
      rect(ctx, bx, by, 3, 3, i % 5 === 0 ? P.woodDark : P.goldMid);
      px(ctx, bx, by, P.goldSpec);
    }
    // Brass ferrule & crimson hanging tassel at top tip
    rect(ctx, 7, 17, 4, 4, P.goldLight);
    rect(ctx, 24, 2, 3, 3, P.lacquerLight);
    // Tapered ink-dipped goat-hair tip pointing to bottom-left
    rect(ctx, 5, 19, 4, 4, '#334155');
    rect(ctx, 3, 21, 4, 4, '#111827');
    rect(ctx, 2, 23, 3, 3, '#090d16');
    px(ctx, 6, 20, P.stoneLight);
    applyPixelOutline(ctx, 0, 0, 28, 28, P.outlineWood, 210);
  });

  // Carved slate inkstone (Yan) (48x28)
  createPixelTexture(scene, TEXTURE_KEYS.MG_CALLIGRAPHY_INKSTONE, 48, 28, (ctx) => {
    fillEllipsePx(ctx, 24, 23, 22, 4, P.shadowDeep);
    rect(ctx, 3, 4, 42, 20, '#334155');
    rect(ctx, 5, 5, 38, 18, '#475569');
    rect(ctx, 6, 5, 36, 2, '#64748b');
    // Recessed glossy ink well
    fillEllipsePx(ctx, 24, 14, 15, 6.5, '#0b111c');
    fillEllipsePx(ctx, 21, 12, 6, 2, '#1e293b');
    rect(ctx, 18, 11, 5, 1, '#94a3b8');
    applyPixelOutline(ctx, 0, 0, 48, 28, P.outlineInk, 210);
  });

  // Traditional carved crimson seal stamp (28x28)
  createPixelTexture(scene, TEXTURE_KEYS.MG_CALLIGRAPHY_SEAL, 28, 28, (ctx) => {
    rect(ctx, 2, 2, 24, 24, P.lacquerMid);
    strokeRectPx(ctx, 2, 2, 24, 24, P.lacquerDark);
    strokeRectPx(ctx, 4, 4, 20, 20, '#fecaca');
    ditherRect(ctx, 5, 5, 18, 18, '#b91c1c');
  });

  // =========================================================================
  // 9. Bonus Hitung (Shu / Suanpan) — Desk spot + faceted 16-bit rosewood/amber beads
  // =========================================================================
  createPixelTexture(scene, TEXTURE_KEYS.MATH_SPOT_ICON, 32, 32, (ctx) => {
    fillEllipsePx(ctx, 16, 28, 12, 2.4, P.shadowAlpha);
    rect(ctx, 5, 20, 3, 8, P.woodDark);
    rect(ctx, 24, 20, 3, 8, P.woodDark);
    rect(ctx, 4, 16, 24, 6, P.woodShade);
    rect(ctx, 3, 14, 26, 3, P.woodMid);
    rect(ctx, 6, 4, 20, 12, P.woodDark);
    rect(ctx, 8, 6, 16, 8, P.parchmentLight);
    rect(ctx, 7, 9, 18, 2, P.woodShade);
    for (const rx of [10, 15, 20]) {
      rect(ctx, rx, 6, 1, 8, P.woodMid);
    }
    rect(ctx, 9, 7, 3, 2, P.lacquerMid);
    rect(ctx, 14, 6, 3, 2, P.lacquerMid);
    rect(ctx, 19, 7, 3, 2, P.lacquerMid);
    rect(ctx, 9, 11, 3, 2, P.goldMid);
    rect(ctx, 14, 12, 3, 2, P.goldMid);
    rect(ctx, 19, 11, 3, 2, P.goldMid);
    applyPixelOutline(ctx, 0, 0, 32, 32, P.outlineWood, 210);
  });

  // Faceted hexagonal 16-bit Suanpan abacus beads (46x15)
  const drawSuanpanBead = (
    ctx: CanvasRenderingContext2D,
    outerCol: string,
    midCol: string,
    hiCol: string,
    specCol: string,
  ): void => {
    rect(ctx, 5, 1, 36, 13, outerCol);
    rect(ctx, 3, 3, 40, 9, outerCol);
    rect(ctx, 1, 5, 44, 5, outerCol);
    // Faceted upper/lower slopes
    rect(ctx, 6, 2, 34, 11, midCol);
    rect(ctx, 4, 4, 38, 7, midCol);
    rect(ctx, 6, 2, 34, 4, hiCol);
    rect(ctx, 4, 5, 38, 2, hiCol);
    // Glossy specular ridge
    rect(ctx, 9, 3, 16, 2, specCol);
    // Center wood rod hole notch
    rect(ctx, 21, 1, 4, 2, P.outlineWood);
    rect(ctx, 21, 12, 4, 2, P.outlineWood);
    applyPixelOutline(ctx, 0, 0, 46, 15, P.outlineWood, 210);
  };

  createPixelTexture(scene, TEXTURE_KEYS.MG_MATH_BEAD_HEAVEN_IDLE, 46, 15, (ctx) =>
    drawSuanpanBead(ctx, '#6b2016', '#9a3412', '#c2410c', '#fdba74'),
  );
  createPixelTexture(scene, TEXTURE_KEYS.MG_MATH_BEAD_HEAVEN_ACTIVE, 46, 15, (ctx) =>
    drawSuanpanBead(ctx, '#991b1b', '#dc2626', '#f97316', P.goldSpec),
  );
  createPixelTexture(scene, TEXTURE_KEYS.MG_MATH_BEAD_EARTH_IDLE, 46, 15, (ctx) =>
    drawSuanpanBead(ctx, '#6e3d11', '#a16207', '#ca8a04', '#fde68a'),
  );
  createPixelTexture(scene, TEXTURE_KEYS.MG_MATH_BEAD_EARTH_ACTIVE, 46, 15, (ctx) =>
    drawSuanpanBead(ctx, '#a16207', '#eab308', '#facc15', P.white),
  );
}
