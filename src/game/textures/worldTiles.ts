import type Phaser from 'phaser';
import { PALETTE_16 as P } from './palette16Bit.js';
import {
  createPixelTexture,
  ditherRect,
  fillEllipsePx,
  px,
  rect,
  strokeRectPx,
} from './pixelCanvas.js';
import { TEXTURE_KEYS } from './textureKeys.js';

/**
 * Generates seamless 32x32 16-bit pixel-art ground, road, 4-frame animated water,
 * and solid environmental tiles for all four Si Ling regions.
 */
export function generateWorldTiles(scene: Phaser.Scene): void {
  // =========================================================================
  // 1. Wilayah Naga (Long) — Jade bamboo grove & turquoise river
  // =========================================================================

  // Tier 1: Calm layered jade meadow grass (32x32)
  createPixelTexture(scene, TEXTURE_KEYS.GRASS, 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, P.nagaGrassBase);
    ditherRect(ctx, 0, 20, 32, 12, P.nagaGrassDark);
    // Subtle organic grass blades
    const tufts = [
      [4, 6],
      [18, 12],
      [9, 23],
      [25, 5],
      [26, 22],
    ];
    for (const [tx, ty] of tufts) {
      px(ctx, tx, ty, P.nagaGrassDark);
      rect(ctx, tx, ty - 2, 1, 2, P.nagaGrassMid);
      px(ctx, tx + 1, ty - 3, P.nagaGrassLight);
      px(ctx, tx + 2, ty - 1, P.nagaGrassMid);
    }
    // Tiny fallen bamboo leaf accents
    px(ctx, 14, 7, P.nagaGrassLight);
    px(ctx, 15, 6, P.nagaGrassMid);
  });

  // Tier 2: Crisp beveled cobblestone footpath (32x32)
  createPixelTexture(scene, TEXTURE_KEYS.PATH, 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, '#697866');
    const stones = [
      { x: 1, y: 1, w: 14, h: 13, hi: '#f2f2e4', mid: '#e0e0cc', sh: '#b8bca6' },
      { x: 17, y: 1, w: 14, h: 13, hi: '#eaeada', mid: '#d6d8c3', sh: '#adb29b' },
      { x: 1, y: 16, w: 18, h: 15, hi: '#eaeada', mid: '#d8dac4', sh: '#afb49d' },
      { x: 21, y: 16, w: 10, h: 15, hi: '#f2f2e4', mid: '#e2e3cf', sh: '#b8bca6' },
    ];
    for (const s of stones) {
      rect(ctx, s.x, s.y, s.w, s.h, s.mid);
      rect(ctx, s.x, s.y, s.w - 1, 2, s.hi);
      rect(ctx, s.x, s.y, 1, s.h - 1, s.hi);
      rect(ctx, s.x + 1, s.y + s.h - 2, s.w - 1, 2, s.sh);
      rect(ctx, s.x + s.w - 1, s.y + 1, 1, s.h - 1, s.sh);
    }
    // Subtle mossy mortar specks
    px(ctx, 15, 7, P.nagaGrassMid);
    px(ctx, 19, 23, P.nagaGrassMid);
  });

  // Tier 2: Ceremonial archery courtyard flagstones (32x32)
  createPixelTexture(scene, TEXTURE_KEYS.COURTYARD, 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, '#55756b');
    rect(ctx, 1, 1, 30, 30, '#b5cfc4');
    rect(ctx, 1, 1, 30, 2, '#d9ece4');
    rect(ctx, 1, 1, 2, 30, '#cce3d9');
    rect(ctx, 1, 29, 30, 2, '#7d9e92');
    rect(ctx, 29, 1, 2, 30, '#7d9e92');
    // Carved inner joint cross + subtle jade diamond corner stud
    rect(ctx, 15, 2, 2, 28, '#87a89c');
    rect(ctx, 2, 15, 28, 2, '#87a89c');
    rect(ctx, 14, 14, 4, 4, '#9ec2b5');
    rect(ctx, 15, 15, 2, 2, '#d9ece4');
  });

  // 4-frame animated turquoise river water (32x32)
  const drawNagaWater = (ctx: CanvasRenderingContext2D, frame: number): void => {
    const shift = frame * 8;
    rect(ctx, 0, 0, 32, 32, P.nagaWaterDeep);
    // Gentle current bands with pixel dither
    rect(ctx, 0, (2 + frame * 2) % 32, 32, 5, P.nagaWaterMid);
    rect(ctx, 0, (18 + frame * 2) % 32, 32, 5, P.nagaWaterMid);
    ditherRect(ctx, 0, (7 + frame * 2) % 32, 32, 2, P.nagaWaterMid);
    ditherRect(ctx, 0, (23 + frame * 2) % 32, 32, 2, P.nagaWaterMid);
    // Crisp 16-bit flowing wave crests
    const drawWave = (wx: number, wy: number, w: number): void => {
      const rx = (wx + shift) % 32;
      rect(ctx, rx, wy, Math.min(w, 32 - rx), 1, P.nagaWaterLight);
      if (rx + w > 32) {
        rect(ctx, 0, wy, rx + w - 32, 1, P.nagaWaterLight);
      }
      const fx = (wx + 2 + shift) % 32;
      rect(ctx, fx, wy - 1, Math.min(3, 32 - fx), 1, P.nagaWaterFoam);
    };
    drawWave(2, 6, 9);
    drawWave(17, 15, 10);
    drawWave(7, 25, 8);
    drawWave(22, 29, 7);
  };
  createPixelTexture(scene, TEXTURE_KEYS.WATER_0, 32, 32, (ctx) => drawNagaWater(ctx, 0));
  createPixelTexture(scene, TEXTURE_KEYS.WATER_1, 32, 32, (ctx) => drawNagaWater(ctx, 1));
  createPixelTexture(scene, TEXTURE_KEYS.WATER_2, 32, 32, (ctx) => drawNagaWater(ctx, 2));
  createPixelTexture(scene, TEXTURE_KEYS.WATER_3, 32, 32, (ctx) => drawNagaWater(ctx, 3));

  // Tier 2: Detailed wooden river bridge with planks, nails, and top/bottom rails (32x32)
  createPixelTexture(scene, TEXTURE_KEYS.BRIDGE, 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, P.woodDark);
    for (let x = 1; x < 32; x += 6) {
      rect(ctx, x, 3, 5, 26, P.woodMid);
      rect(ctx, x, 3, 2, 26, P.woodLight);
      rect(ctx, x + 4, 3, 1, 26, P.woodShade);
      // Plank nail studs
      px(ctx, x + 2, 5, P.woodDark);
      px(ctx, x + 2, 26, P.woodDark);
    }
    // Top & bottom carved wooden guardrails
    rect(ctx, 0, 0, 32, 4, P.woodDark);
    rect(ctx, 0, 1, 32, 2, P.woodLight);
    rect(ctx, 0, 28, 32, 4, P.woodDark);
    rect(ctx, 0, 29, 32, 2, P.woodMid);
    // Brass rail joints
    rect(ctx, 14, 0, 4, 4, P.goldMid);
    rect(ctx, 15, 1, 2, 2, P.goldSpec);
    rect(ctx, 14, 28, 4, 4, P.goldMid);
    rect(ctx, 15, 29, 2, 2, P.goldSpec);
  });

  // Tier 3: Dense layered bamboo grove tile (32x32 solid obstacle)
  createPixelTexture(scene, TEXTURE_KEYS.BAMBOO, 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, P.outlineForest);
    // Deep forest floor shadow
    rect(ctx, 0, 25, 32, 7, '#0a1f17');
    ditherRect(ctx, 0, 22, 32, 4, '#0a1f17');
    // Background bamboo stalks
    for (const bx of [1, 10, 20, 28]) {
      rect(ctx, bx, 0, 3, 28, P.nagaBambooDark);
      rect(ctx, bx + 1, 0, 1, 28, P.nagaBambooShade);
    }
    // Foreground segmented bamboo culms with nodes
    for (const sx of [4, 14, 23]) {
      rect(ctx, sx, 1, 5, 28, P.nagaBambooShade);
      rect(ctx, sx + 1, 1, 2, 28, P.nagaBambooMid);
      rect(ctx, sx + 1, 1, 1, 28, P.nagaBambooLight);
      for (const ny of [9, 18, 26]) {
        rect(ctx, sx - 1, ny, 7, 1, P.outlineForest);
        rect(ctx, sx, ny + 1, 5, 1, P.nagaBambooLight);
      }
    }
    // Layered clustered bamboo leaves
    fillEllipsePx(ctx, 7, 5, 6, 3.2, P.nagaBambooShade);
    fillEllipsePx(ctx, 7, 4, 5, 2.2, P.nagaBambooMid);
    rect(ctx, 4, 3, 5, 1, P.nagaBambooLight);
    fillEllipsePx(ctx, 23, 6, 7, 3.2, P.nagaBambooShade);
    fillEllipsePx(ctx, 23, 5, 5, 2.2, P.nagaBambooLight);
    fillEllipsePx(ctx, 15, 2, 6, 2.4, P.nagaBambooLight);
  });

  // Tier 3: Carved stone courtyard lantern (32x32 solid obstacle)
  createPixelTexture(scene, TEXTURE_KEYS.LANTERN, 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, '#b5cfc4');
    fillEllipsePx(ctx, 16, 27, 11, 3.5, P.shadowDeep);
    // Pedestal & column
    rect(ctx, 7, 23, 18, 5, P.stoneDark);
    rect(ctx, 8, 23, 16, 2, P.stoneMid);
    rect(ctx, 12, 16, 8, 8, P.stoneShade);
    rect(ctx, 13, 16, 3, 8, P.stoneLight);
    // Glowing fire-box
    rect(ctx, 8, 8, 16, 9, P.outlineTeal);
    rect(ctx, 10, 9, 12, 7, P.goldMid);
    rect(ctx, 12, 10, 8, 5, P.goldLight);
    rect(ctx, 14, 11, 4, 3, P.white);
    // Upturned carved stone pagoda cap
    rect(ctx, 5, 5, 22, 4, '#244241');
    rect(ctx, 7, 3, 18, 3, '#3c6e6b');
    rect(ctx, 10, 2, 12, 2, '#5d9994');
    rect(ctx, 14, 0, 4, 2, P.goldLight);
  });

  // Calm floating river lotus (24x24)
  createPixelTexture(scene, TEXTURE_KEYS.LOTUS, 24, 24, (ctx) => {
    fillEllipsePx(ctx, 12, 13, 8.5, 5.5, P.nagaBambooDark);
    fillEllipsePx(ctx, 12, 12, 7.5, 4.8, P.nagaBambooMid);
    rect(ctx, 15, 11, 5, 2, P.nagaWaterDeep); // classic lily-pad notch
    fillEllipsePx(ctx, 11, 10, 4.2, 3.2, '#f472b6');
    fillEllipsePx(ctx, 11, 9, 2.8, 2.2, '#fbcfe8');
    rect(ctx, 10, 9, 2, 2, P.goldLight);
  });

  // Decorative archery target prop (32x32 solid obstacle)
  createPixelTexture(scene, TEXTURE_KEYS.TARGET_PROP, 32, 32, (ctx) => {
    fillEllipsePx(ctx, 16, 28, 11, 3, P.shadowDeep);
    rect(ctx, 8, 20, 3, 9, P.woodShade);
    rect(ctx, 21, 20, 3, 9, P.woodShade);
    rect(ctx, 9, 20, 1, 9, P.woodLight);
    rect(ctx, 22, 20, 1, 9, P.woodLight);
    // Straw backing & concentric bullseye rings
    fillEllipsePx(ctx, 16, 14, 10.5, 10.5, P.outlineWood);
    fillEllipsePx(ctx, 16, 14, 9.5, 9.5, '#d4b46e');
    fillEllipsePx(ctx, 16, 14, 8.2, 8.2, P.stoneLight);
    fillEllipsePx(ctx, 16, 14, 6.2, 6.2, '#38bdf8');
    fillEllipsePx(ctx, 16, 14, 4.2, 4.2, '#ef4444');
    fillEllipsePx(ctx, 16, 14, 2.2, 2.2, P.goldLight);
  });

  // =========================================================================
  // 2. Shared Gate Threshold Tile (32x32)
  // =========================================================================
  createPixelTexture(scene, TEXTURE_KEYS.GATE_THRESHOLD, 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, '#8a7246');
    rect(ctx, 1, 1, 30, 30, '#e8dfc5');
    strokeRectPx(ctx, 3, 3, 26, 26, '#c7b483');
    rect(ctx, 4, 4, 24, 2, P.ivory);
    rect(ctx, 4, 26, 24, 2, '#b39d70');
    // Carved golden compass-knot centerpiece
    rect(ctx, 14, 10, 4, 12, P.goldMid);
    rect(ctx, 10, 14, 12, 4, P.goldMid);
    rect(ctx, 13, 13, 6, 6, P.goldLight);
    rect(ctx, 15, 15, 2, 2, P.white);
  });

  // =========================================================================
  // 3. Wilayah Qilin — Sunlit golden meadow & Kuil-Akademi
  // =========================================================================

  // Tier 1: Warm sunlit meadow grass with fallen golden ginkgo specks
  createPixelTexture(scene, TEXTURE_KEYS.QILIN_GRASS, 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, P.qilinGrassBase);
    ditherRect(ctx, 0, 22, 32, 10, P.qilinGrassDark);
    for (const [tx, ty] of [
      [5, 8],
      [20, 14],
      [11, 24],
      [27, 7],
    ]) {
      px(ctx, tx, ty, P.qilinGrassDark);
      rect(ctx, tx, ty - 2, 1, 2, P.qilinGrassMid);
      px(ctx, tx + 1, ty - 3, P.qilinGrassLight);
    }
    // Tiny sunlit white & gold meadow blossoms
    rect(ctx, 24, 6, 2, 2, '#f5eed0');
    px(ctx, 25, 6, P.goldLight);
    rect(ctx, 8, 22, 2, 2, '#f5eed0');
  });

  // Tier 2: Luminous carved ivory-gold marble plaza (32x32)
  createPixelTexture(scene, TEXTURE_KEYS.QILIN_MARBLE, 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, P.qilinMarbleShade);
    rect(ctx, 1, 1, 30, 30, P.qilinMarbleLight);
    rect(ctx, 1, 1, 30, 2, P.qilinMarbleSpec);
    rect(ctx, 1, 1, 2, 30, P.qilinMarbleSpec);
    rect(ctx, 1, 29, 30, 2, P.qilinMarbleMid);
    rect(ctx, 29, 1, 2, 30, P.qilinMarbleMid);
    // Subtle carved temple grid & inlaid gold tile diamond
    rect(ctx, 15, 2, 2, 28, P.qilinMarbleMid);
    rect(ctx, 2, 15, 28, 2, P.qilinMarbleMid);
    rect(ctx, 14, 14, 4, 4, P.goldMid);
    rect(ctx, 15, 15, 2, 2, P.goldSpec);
  });

  // Tier 3: Sunlit golden ginkgo tree (32x32 solid obstacle)
  createPixelTexture(scene, TEXTURE_KEYS.QILIN_TREE, 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, P.qilinGrassBase);
    fillEllipsePx(ctx, 16, 27, 11, 3.2, P.shadowDeep);
    // Textured bark trunk
    rect(ctx, 12, 17, 8, 11, P.woodDark);
    rect(ctx, 13, 17, 6, 10, P.woodShade);
    rect(ctx, 14, 17, 2, 10, P.woodMid);
    // Layered scalloped 16-bit golden foliage clusters
    fillEllipsePx(ctx, 16, 12, 13, 8.5, P.outlineGold);
    fillEllipsePx(ctx, 16, 12, 12, 7.6, P.qilinGinkgoShade);
    fillEllipsePx(ctx, 11, 10, 7, 5.5, P.qilinGinkgoMid);
    fillEllipsePx(ctx, 21, 10, 7, 5.5, P.qilinGinkgoMid);
    fillEllipsePx(ctx, 16, 8, 9, 5.5, P.qilinGinkgoLight);
    fillEllipsePx(ctx, 14, 6, 5, 3, P.qilinGinkgoSpec);
    // Dappled leaf pixel highlights
    px(ctx, 8, 12, P.qilinGinkgoLight);
    px(ctx, 23, 12, P.qilinGinkgoLight);
    px(ctx, 18, 5, P.white);
  });

  // Tier 3: Kuil-Akademi facade wall with golden roof tiles & lattice window (32x32)
  createPixelTexture(scene, TEXTURE_KEYS.QILIN_TEMPLE_WALL, 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, '#f5eedc');
    // Curved golden-bronze tile roof eaves along top
    rect(ctx, 0, 0, 32, 11, P.outlineGold);
    rect(ctx, 0, 1, 32, 9, P.goldShade);
    for (let x = 0; x < 32; x += 4) {
      rect(ctx, x, 1, 3, 8, P.goldMid);
      rect(ctx, x, 1, 2, 3, P.goldLight);
      px(ctx, x + 1, 8, P.goldSpec);
    }
    rect(ctx, 0, 10, 32, 2, P.outlineGold);
    // Twin lacquered timber columns
    rect(ctx, 2, 12, 4, 16, P.goldShade);
    rect(ctx, 3, 12, 1, 16, P.goldLight);
    rect(ctx, 26, 12, 4, 16, P.goldShade);
    rect(ctx, 27, 12, 1, 16, P.goldLight);
    // Traditional wooden lattice window
    rect(ctx, 9, 14, 14, 11, P.woodDark);
    rect(ctx, 10, 15, 12, 9, P.goldSpec);
    rect(ctx, 15, 15, 2, 9, P.woodShade);
    rect(ctx, 10, 19, 12, 2, P.woodShade);
    // Carved stone dado base
    rect(ctx, 0, 27, 32, 5, '#d1c5ab');
    rect(ctx, 0, 27, 32, 1, P.ivory);
    rect(ctx, 0, 30, 32, 2, P.shadowDeep);
  });

  // Tier 3: Qilin Paifang marble gate pillar (32x32)
  createPixelTexture(scene, TEXTURE_KEYS.QILIN_GATE_PILLAR, 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, P.qilinMarbleLight);
    fillEllipsePx(ctx, 16, 28, 11, 3, P.shadowDeep);
    rect(ctx, 7, 24, 18, 5, P.goldShade);
    rect(ctx, 8, 24, 16, 2, P.goldLight);
    // Fluted ivory column with golden center inlay
    rect(ctx, 10, 8, 12, 16, P.outlineGold);
    rect(ctx, 11, 8, 10, 16, P.qilinMarbleSpec);
    rect(ctx, 11, 8, 2, 16, P.qilinMarbleMid);
    rect(ctx, 14, 10, 4, 12, P.goldMid);
    rect(ctx, 15, 11, 2, 10, P.goldSpec);
    // Ornate pagoda cap
    rect(ctx, 4, 4, 24, 5, P.outlineGold);
    rect(ctx, 5, 5, 22, 3, P.goldMid);
    rect(ctx, 7, 2, 18, 3, P.goldLight);
    rect(ctx, 13, 0, 6, 2, P.goldSpec);
  });

  // =========================================================================
  // 4. Wilayah Kura-kura (Gui) — Obsidian-purple coast & marsh
  // =========================================================================

  // Tier 1: Calm slate-plum marsh ground
  createPixelTexture(scene, TEXTURE_KEYS.GUI_MARSH_GRASS, 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, P.guiMarshBase);
    ditherRect(ctx, 0, 22, 32, 10, P.guiMarshDark);
    fillEllipsePx(ctx, 8, 9, 4, 2, P.guiMarshMid);
    fillEllipsePx(ctx, 23, 21, 5, 2.4, P.guiMarshMid);
    // Subtle dark marsh reeds
    rect(ctx, 6, 7, 1, 5, P.guiMarshLight);
    px(ctx, 7, 6, '#654c8a');
    rect(ctx, 22, 16, 1, 5, P.guiMarshLight);
    px(ctx, 23, 15, '#654c8a');
  });

  // 4-frame animated mystical violet marsh & coastal water (32x32)
  const drawGuiWater = (ctx: CanvasRenderingContext2D, frame: number): void => {
    const shift = frame * 8;
    rect(ctx, 0, 0, 32, 32, P.guiWaterDeep);
    rect(ctx, 0, (4 + frame * 2) % 32, 32, 5, P.guiWaterMid);
    rect(ctx, 0, (20 + frame * 2) % 32, 32, 5, P.guiWaterMid);
    ditherRect(ctx, 0, (9 + frame * 2) % 32, 32, 2, P.guiWaterMid);
    const drawRipple = (wx: number, wy: number, w: number): void => {
      const rx = (wx + shift) % 32;
      rect(ctx, rx, wy, Math.min(w, 32 - rx), 1, P.guiWaterRipple);
      if (rx + w > 32) {
        rect(ctx, 0, wy, rx + w - 32, 1, P.guiWaterRipple);
      }
      const gx = (wx + 3 + shift) % 32;
      rect(ctx, gx, wy - 1, Math.min(2, 32 - gx), 1, P.guiWaterGlow);
    };
    drawRipple(4, 7, 9);
    drawRipple(16, 17, 10);
    drawRipple(9, 26, 8);
  };
  createPixelTexture(scene, TEXTURE_KEYS.GUI_WATER_0, 32, 32, (ctx) => drawGuiWater(ctx, 0));
  createPixelTexture(scene, TEXTURE_KEYS.GUI_WATER_1, 32, 32, (ctx) => drawGuiWater(ctx, 1));
  createPixelTexture(scene, TEXTURE_KEYS.GUI_WATER_2, 32, 32, (ctx) => drawGuiWater(ctx, 2));
  createPixelTexture(scene, TEXTURE_KEYS.GUI_WATER_3, 32, 32, (ctx) => drawGuiWater(ctx, 3));

  // Tier 2: Crisp elevated lavender-timber boardwalk pier (32x32)
  createPixelTexture(scene, TEXTURE_KEYS.GUI_BOARDWALK, 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, P.outlinePlum);
    for (let y = 1; y < 32; y += 6) {
      rect(ctx, 3, y, 26, 5, P.guiBoardMid);
      rect(ctx, 3, y, 26, 2, P.guiBoardLight);
      rect(ctx, 3, y + 4, 26, 1, P.guiBoardShade);
      px(ctx, 5, y + 2, P.outlinePlum);
      px(ctx, 26, y + 2, P.outlinePlum);
    }
    // Side stringer rails & moonlight studs
    rect(ctx, 0, 0, 3, 32, P.outlinePlum);
    rect(ctx, 29, 0, 3, 32, P.outlinePlum);
    rect(ctx, 1, 0, 1, 32, P.guiBoardShade);
    rect(ctx, 30, 0, 1, 32, P.guiBoardShade);
    for (const sy of [6, 22]) {
      px(ctx, 1, sy, '#e9d5ff');
      px(ctx, 30, sy, '#e9d5ff');
    }
  });

  // Tier 3: Mossy obsidian coastal rock & mystic crystal cap (32x32 solid obstacle)
  createPixelTexture(scene, TEXTURE_KEYS.GUI_ROCK_WILLOW, 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, P.guiMarshBase);
    fillEllipsePx(ctx, 16, 27, 13, 3.5, P.shadowDeep);
    // Jagged dark basalt rock body
    fillEllipsePx(ctx, 16, 18, 12.5, 9.5, P.outlinePlum);
    fillEllipsePx(ctx, 16, 17, 11, 8.2, '#28203b');
    fillEllipsePx(ctx, 14, 15, 7, 5, '#41345e');
    // Mossy damp drape & subtle amethyst crystal glint
    rect(ctx, 7, 11, 14, 4, P.guiMossDark);
    rect(ctx, 9, 10, 10, 2, P.guiMossLight);
    rect(ctx, 13, 6, 6, 5, '#7e48ba');
    rect(ctx, 14, 5, 3, 4, '#c084fc');
    px(ctx, 15, 6, '#f3e8ff');
  });

  // =========================================================================
  // 5. Wilayah Burung Hong (Fenghuang) — Crimson-gold flower gardens & hills
  // =========================================================================

  // Tier 1: Warm garden turf with gentle scattered petals
  createPixelTexture(scene, TEXTURE_KEYS.FENGHUANG_GRASS, 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, P.fengGrassBase);
    ditherRect(ctx, 0, 22, 32, 10, P.fengGrassDark);
    for (const [tx, ty] of [
      [4, 8],
      [18, 16],
      [25, 24],
    ]) {
      rect(ctx, tx, ty - 2, 1, 3, P.fengGrassMid);
      px(ctx, tx + 1, ty - 3, P.fengGrassLight);
    }
    // Delicate fallen peony petals
    rect(ctx, 8, 12, 3, 2, '#c7615a');
    px(ctx, 9, 12, P.goldLight);
    rect(ctx, 22, 6, 3, 2, '#d4954c');
    rect(ctx, 12, 24, 2, 2, '#cf746e');
  });

  // Tier 2: Ornate warm ivory-gold plaza with vermilion trim (32x32)
  createPixelTexture(scene, TEXTURE_KEYS.FENGHUANG_PLAZA, 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, P.fengPlazaTrim);
    rect(ctx, 1, 1, 30, 30, P.fengPlazaMid);
    rect(ctx, 1, 1, 30, 2, P.fengPlazaLight);
    rect(ctx, 1, 1, 2, 30, P.fengPlazaLight);
    rect(ctx, 1, 29, 30, 2, P.fengPlazaShade);
    rect(ctx, 29, 1, 2, 30, P.fengPlazaShade);
    // Classical lattice seam & crimson-gold center flower stud
    rect(ctx, 15, 2, 2, 28, P.fengPlazaShade);
    rect(ctx, 2, 15, 28, 2, P.fengPlazaShade);
    rect(ctx, 13, 13, 6, 6, P.lacquerMid);
    rect(ctx, 14, 14, 4, 4, P.goldLight);
    rect(ctx, 15, 15, 2, 2, P.goldSpec);
  });

  // Tier 3: Lush peony blossom bush hedge (32x32 solid obstacle)
  createPixelTexture(scene, TEXTURE_KEYS.FENGHUANG_FLOWER_BUSH, 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, P.fengGrassDark);
    fillEllipsePx(ctx, 16, 28, 14, 3.2, P.shadowDeep);
    // Rounded dense crimson-rose foliage hedge
    fillEllipsePx(ctx, 16, 15, 14, 12, P.outlineCrimson);
    fillEllipsePx(ctx, 16, 14, 13, 11, '#8c1d1f');
    fillEllipsePx(ctx, 16, 13, 11.5, 9.5, '#b52a2a');
    // Detailed pixel peony blossoms with golden stamens
    const blooms = [
      { x: 9, y: 9, outer: P.goldMid, inner: P.goldSpec },
      { x: 22, y: 10, outer: '#f87171', inner: P.goldLight },
      { x: 14, y: 18, outer: P.goldLight, inner: P.lacquerLight },
      { x: 23, y: 19, outer: '#fda4af', inner: P.goldSpec },
    ];
    for (const b of blooms) {
      fillEllipsePx(ctx, b.x, b.y, 3.6, 3.0, b.outer);
      rect(ctx, b.x - 1, b.y - 1, 2, 2, b.inner);
    }
  });

  // Tier 3: Terraced blossom hill cliff (32x32 solid obstacle)
  createPixelTexture(scene, TEXTURE_KEYS.FENGHUANG_HILL_CLIFF, 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, P.fengGrassDark);
    rect(ctx, 1, 26, 30, 6, P.shadowDeep);
    // Stratified terracotta rock face
    rect(ctx, 2, 9, 28, 19, P.outlineCrimson);
    rect(ctx, 3, 10, 26, 16, '#873124');
    rect(ctx, 4, 11, 24, 6, '#ab4834');
    rect(ctx, 4, 19, 24, 6, '#6e251a');
    // Sunlit golden blossom terrace lip on top
    rect(ctx, 1, 3, 30, 8, P.outlineWood);
    rect(ctx, 2, 4, 28, 6, '#cf8830');
    rect(ctx, 3, 4, 26, 3, '#f0be52');
    // Tiny hilltop blossoms
    rect(ctx, 7, 4, 4, 3, P.lacquerLight);
    px(ctx, 8, 5, P.goldSpec);
    rect(ctx, 19, 3, 4, 3, P.lacquerLight);
    px(ctx, 20, 4, P.goldSpec);
  });

  // Tier 3: Ornate Toko Pulau merchant stall (32x32 solid obstacle)
  createPixelTexture(scene, TEXTURE_KEYS.FENGHUANG_SHOP_STALL, 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, P.fengPlazaMid);
    rect(ctx, 1, 26, 30, 5, P.shadowDeep);
    // Striped crimson & gold awning
    rect(ctx, 0, 1, 32, 16, P.outlineCrimson);
    rect(ctx, 1, 2, 30, 13, P.lacquerMid);
    for (let x = 2; x < 30; x += 8) {
      rect(ctx, x, 2, 4, 13, P.goldLight);
      rect(ctx, x, 2, 4, 3, P.goldSpec);
    }
    rect(ctx, 0, 14, 32, 3, P.lacquerDark);
    // Wooden counter with fortune emblem
    rect(ctx, 3, 17, 26, 11, P.woodDark);
    rect(ctx, 4, 18, 24, 9, P.woodShade);
    rect(ctx, 5, 19, 22, 2, P.woodLight);
    rect(ctx, 12, 20, 8, 6, P.goldLight);
    rect(ctx, 14, 22, 4, 2, P.lacquerShade);
  });
}
