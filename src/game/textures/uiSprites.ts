import type Phaser from 'phaser';
import { PALETTE_16 as P } from './palette16Bit.js';
import {
  applyPixelOutline,
  createPixelTexture,
  ditherRect,
  fillEllipsePx,
  px,
  rect,
  strokeRectPx,
} from './pixelCanvas.js';
import { TEXTURE_KEYS } from './textureKeys.js';

function drawIconBadgeFrame(
  ctx: CanvasRenderingContext2D,
  bg: string,
  border: string,
): void {
  rect(ctx, 1, 1, 14, 14, P.outlineInk);
  rect(ctx, 2, 2, 12, 12, border);
  rect(ctx, 3, 3, 10, 10, bg);
  px(ctx, 2, 2, P.white);
}

/**
 * Generates high-contrast 16-bit Wu Chang virtue medallions (locked vs unlocked),
 * floating interactive badges, particles, audio icons, and crisp 16-bit Title Screen props.
 */
export function generateUiAndTitleSprites(scene: Phaser.Scene): void {
  // =========================================================================
  // 1. Floating Interactive Badges & Challenge Markers (16x16 / 12x16)
  // =========================================================================
  createPixelTexture(scene, TEXTURE_KEYS.EXCLAIM, 12, 16, (ctx) => {
    rect(ctx, 2, 0, 8, 16, P.outlineTeal);
    strokeRectPx(ctx, 3, 1, 6, 14, P.goldShade);
    rect(ctx, 4, 2, 4, 8, P.goldLight);
    rect(ctx, 4, 2, 2, 3, P.white);
    rect(ctx, 4, 12, 4, 2, P.goldLight);
  });

  createPixelTexture(scene, TEXTURE_KEYS.ICON_STAR_DONE, 16, 16, (ctx) => {
    drawIconBadgeFrame(ctx, '#065f46', P.goldLight);
    rect(ctx, 7, 4, 2, 8, P.goldSpec);
    rect(ctx, 4, 7, 8, 2, P.goldSpec);
    rect(ctx, 6, 6, 4, 4, P.white);
  });

  createPixelTexture(scene, TEXTURE_KEYS.ICON_SHOP, 16, 16, (ctx) => {
    drawIconBadgeFrame(ctx, P.lacquerShade, P.goldLight);
    rect(ctx, 5, 4, 6, 8, P.goldLight);
    rect(ctx, 4, 5, 8, 6, P.goldLight);
    rect(ctx, 7, 7, 2, 2, P.lacquerShade);
  });

  createPixelTexture(scene, TEXTURE_KEYS.ICON_BOOK, 16, 16, (ctx) => {
    drawIconBadgeFrame(ctx, '#1e3a8a', P.goldSpec);
    rect(ctx, 4, 4, 8, 8, P.ivory);
    rect(ctx, 7, 4, 2, 8, '#93c5fd');
    rect(ctx, 5, 6, 2, 1, '#1e3a8a');
    rect(ctx, 9, 6, 2, 1, '#1e3a8a');
  });

  createPixelTexture(scene, TEXTURE_KEYS.ICON_WARP, 16, 16, (ctx) => {
    drawIconBadgeFrame(ctx, '#134e4a', '#5eead4');
    rect(ctx, 7, 4, 2, 8, P.goldSpec);
    rect(ctx, 4, 7, 8, 2, P.goldSpec);
    rect(ctx, 6, 6, 4, 4, '#5eead4');
    rect(ctx, 7, 7, 2, 2, P.white);
  });

  createPixelTexture(scene, TEXTURE_KEYS.ICON_STELE, 16, 16, (ctx) => {
    drawIconBadgeFrame(ctx, '#1e293b', P.goldLight);
    rect(ctx, 7, 4, 2, 2, P.goldSpec);
    rect(ctx, 7, 7, 2, 5, P.goldSpec);
  });

  createPixelTexture(scene, TEXTURE_KEYS.ICON_SIGN, 16, 16, (ctx) => {
    drawIconBadgeFrame(ctx, P.woodDark, P.goldMid);
    rect(ctx, 4, 5, 7, 2, P.goldSpec);
    rect(ctx, 10, 4, 2, 4, P.goldSpec);
    rect(ctx, 5, 9, 7, 2, P.goldLight);
    rect(ctx, 4, 8, 2, 4, P.goldLight);
  });

  createPixelTexture(scene, TEXTURE_KEYS.ICON_SPORT_SHE, 16, 16, (ctx) => {
    drawIconBadgeFrame(ctx, '#0f3d35', P.goldLight);
    rect(ctx, 5, 4, 6, 8, P.stoneLight);
    rect(ctx, 6, 5, 4, 6, P.lacquerLight);
    rect(ctx, 7, 7, 2, 2, P.goldLight);
  });

  createPixelTexture(scene, TEXTURE_KEYS.ICON_SPORT_LI, 16, 16, (ctx) => {
    drawIconBadgeFrame(ctx, '#5c3c0e', P.goldSpec);
    rect(ctx, 4, 5, 4, 6, P.goldLight);
    rect(ctx, 8, 5, 4, 6, '#2dd4bf');
    rect(ctx, 7, 7, 2, 2, P.white);
  });

  createPixelTexture(scene, TEXTURE_KEYS.ICON_SPORT_TAI, 16, 16, (ctx) => {
    drawIconBadgeFrame(ctx, '#3b1c5c', '#d8b4fe');
    rect(ctx, 4, 10, 8, 2, '#f3e8ff');
    rect(ctx, 5, 8, 6, 2, '#c084fc');
    rect(ctx, 6, 6, 4, 2, P.goldLight);
    rect(ctx, 7, 4, 2, 2, P.white);
  });

  createPixelTexture(scene, TEXTURE_KEYS.ICON_SPORT_YU, 16, 16, (ctx) => {
    drawIconBadgeFrame(ctx, '#164e63', P.goldLight);
    rect(ctx, 5, 5, 6, 6, P.goldLight);
    rect(ctx, 6, 6, 4, 4, '#164e63');
    rect(ctx, 7, 5, 2, 6, P.goldSpec);
    rect(ctx, 5, 7, 6, 2, P.goldSpec);
  });

  createPixelTexture(scene, TEXTURE_KEYS.ICON_SPORT_YUE, 16, 16, (ctx) => {
    drawIconBadgeFrame(ctx, P.lacquerShade, P.goldLight);
    rect(ctx, 6, 4, 5, 2, P.goldSpec);
    rect(ctx, 6, 6, 2, 5, P.goldSpec);
    rect(ctx, 9, 6, 2, 4, P.goldSpec);
    rect(ctx, 4, 10, 3, 2, P.goldLight);
    rect(ctx, 8, 9, 3, 2, P.goldLight);
  });

  createPixelTexture(scene, TEXTURE_KEYS.ICON_SPORT_JOURNEY, 16, 16, (ctx) => {
    drawIconBadgeFrame(ctx, P.woodDark, P.goldLight);
    rect(ctx, 4, 10, 4, 2, P.goldLight);
    rect(ctx, 6, 8, 4, 2, P.goldSpec);
    rect(ctx, 8, 6, 4, 2, P.goldLight);
    rect(ctx, 10, 4, 2, 2, P.white);
  });

  createPixelTexture(scene, TEXTURE_KEYS.ICON_SPORT_CUJU, 16, 16, (ctx) => {
    drawIconBadgeFrame(ctx, P.lacquerShade, P.goldLight);
    rect(ctx, 5, 4, 6, 8, P.parchmentLight);
    rect(ctx, 4, 5, 8, 6, P.goldSpec);
    rect(ctx, 7, 4, 2, 8, P.lacquerMid);
    rect(ctx, 4, 7, 8, 2, P.lacquerMid);
  });

  createPixelTexture(scene, TEXTURE_KEYS.ICON_SPORT_CALLIGRAPHY, 16, 16, (ctx) => {
    drawIconBadgeFrame(ctx, '#0c4a6e', '#7dd3fc');
    rect(ctx, 9, 4, 3, 3, P.goldLight);
    rect(ctx, 7, 6, 3, 3, P.goldMid);
    rect(ctx, 5, 8, 3, 3, P.outlineInk);
    rect(ctx, 4, 10, 2, 2, P.stoneMid);
    rect(ctx, 9, 10, 3, 2, P.goldSpec);
  });

  createPixelTexture(scene, TEXTURE_KEYS.ICON_SPORT_MATH, 16, 16, (ctx) => {
    drawIconBadgeFrame(ctx, '#0c4a6e', '#7dd3fc');
    rect(ctx, 4, 4, 8, 8, P.woodDark);
    rect(ctx, 5, 5, 6, 6, P.parchmentLight);
    rect(ctx, 4, 7, 8, 2, P.woodShade);
    rect(ctx, 6, 5, 2, 2, P.lacquerMid);
    rect(ctx, 9, 5, 2, 2, P.lacquerMid);
    rect(ctx, 6, 9, 2, 2, P.goldMid);
    rect(ctx, 9, 9, 2, 2, P.goldMid);
  });

  createPixelTexture(scene, TEXTURE_KEYS.ICON_BONUS_BADGE, 16, 16, (ctx) => {
    drawIconBadgeFrame(ctx, '#065f46', '#6ee7b7');
    rect(ctx, 7, 3, 2, 10, P.goldSpec);
    rect(ctx, 3, 7, 10, 2, P.goldSpec);
    rect(ctx, 5, 5, 6, 6, '#38bdf8');
    rect(ctx, 7, 7, 2, 2, P.white);
  });

  createPixelTexture(scene, TEXTURE_KEYS.ICON_SPORT_SOON, 16, 16, (ctx) => {
    drawIconBadgeFrame(ctx, '#1e293b', '#94a3b8');
    rect(ctx, 5, 4, 6, 2, P.stoneLight);
    rect(ctx, 7, 6, 2, 4, P.stoneMid);
    rect(ctx, 5, 10, 6, 2, P.stoneLight);
  });

  createPixelTexture(scene, TEXTURE_KEYS.ICON_SECRET, 16, 16, (ctx) => {
    drawIconBadgeFrame(ctx, '#3b1c5a', P.goldLight);
    rect(ctx, 7, 3, 2, 10, P.goldSpec);
    rect(ctx, 3, 7, 10, 2, P.goldSpec);
    rect(ctx, 5, 5, 6, 6, '#e9d5ff');
    rect(ctx, 7, 7, 2, 2, P.white);
  });

  createPixelTexture(scene, TEXTURE_KEYS.ICON_DRAGON_GATE, 16, 16, (ctx) => {
    drawIconBadgeFrame(ctx, P.lacquerShade, P.goldLight);
    rect(ctx, 4, 6, 2, 7, P.goldMid);
    rect(ctx, 10, 6, 2, 7, P.goldMid);
    rect(ctx, 3, 4, 10, 3, P.goldLight);
    rect(ctx, 6, 7, 4, 6, '#38bdf8');
    rect(ctx, 7, 8, 2, 4, P.white);
  });

  // =========================================================================
  // 2. High-Contrast 16-bit Wu Chang Virtue Medallions (42x28)
  //    Locked = recessed dark carved slate seal with dim keyhole notch
  //    Unlocked = radiant faceted jewel medallion with gilded double-bevel frame
  // =========================================================================
  createPixelTexture(scene, TEXTURE_KEYS.UI_VIRTUE_LOCKED, 42, 28, (ctx) => {
    rect(ctx, 0, 0, 42, 28, '#0b181f');
    strokeRectPx(ctx, 1, 1, 40, 26, '#2b4752');
    rect(ctx, 2, 2, 38, 24, '#13262e');
    ditherRect(ctx, 3, 3, 36, 22, '#0f1f26');
    strokeRectPx(ctx, 3, 3, 36, 22, '#1f3842');
    // Subtle corner recessed iron studs
    px(ctx, 2, 2, '#3a5c69');
    px(ctx, 39, 2, '#3a5c69');
    px(ctx, 2, 25, '#3a5c69');
    px(ctx, 39, 25, '#3a5c69');
    // Tiny top-right lock pip indicating locked virtue
    rect(ctx, 34, 4, 4, 4, '#335361');
    rect(ctx, 35, 3, 2, 1, '#527785');
  });

  const drawUnlockedVirtueMedallion = (
    ctx: CanvasRenderingContext2D,
    ramp: { readonly light: string; readonly mid: string; readonly shade: string; readonly dark: string },
  ): void => {
    // Ornate golden bezel border
    rect(ctx, 0, 0, 42, 28, P.outlineWood);
    rect(ctx, 1, 1, 40, 26, P.goldMid);
    rect(ctx, 1, 1, 40, 2, P.goldSpec);
    rect(ctx, 1, 1, 2, 26, P.goldLight);
    rect(ctx, 1, 25, 40, 2, P.goldShade);
    rect(ctx, 39, 1, 2, 26, P.goldShade);
    // Faceted jewel inner body
    rect(ctx, 3, 3, 36, 22, ramp.mid);
    rect(ctx, 3, 3, 36, 4, ramp.light);
    rect(ctx, 3, 3, 3, 22, ramp.light);
    rect(ctx, 3, 22, 36, 3, ramp.shade);
    rect(ctx, 36, 3, 3, 22, ramp.shade);
    strokeRectPx(ctx, 3, 3, 36, 22, ramp.dark);
    // Glossy specular sparkle in top-left & gold corner rivets
    rect(ctx, 5, 5, 5, 2, P.white);
    px(ctx, 5, 7, P.white);
    px(ctx, 2, 2, P.white);
    px(ctx, 39, 2, P.goldSpec);
    px(ctx, 2, 25, P.goldLight);
    px(ctx, 39, 25, P.goldLight);
  };

  createPixelTexture(scene, TEXTURE_KEYS.UI_VIRTUE_REN, 42, 28, (ctx) =>
    drawUnlockedVirtueMedallion(ctx, P.virtues.ren),
  );
  createPixelTexture(scene, TEXTURE_KEYS.UI_VIRTUE_YI, 42, 28, (ctx) =>
    drawUnlockedVirtueMedallion(ctx, P.virtues.yi),
  );
  createPixelTexture(scene, TEXTURE_KEYS.UI_VIRTUE_LI, 42, 28, (ctx) =>
    drawUnlockedVirtueMedallion(ctx, P.virtues.li),
  );
  createPixelTexture(scene, TEXTURE_KEYS.UI_VIRTUE_ZHI, 42, 28, (ctx) =>
    drawUnlockedVirtueMedallion(ctx, P.virtues.zhi),
  );
  createPixelTexture(scene, TEXTURE_KEYS.UI_VIRTUE_XIN, 42, 28, (ctx) =>
    drawUnlockedVirtueMedallion(ctx, P.virtues.xin),
  );

  // Speaker Audio Icons (14x14)
  createPixelTexture(scene, TEXTURE_KEYS.UI_AUDIO_ON, 14, 14, (ctx) => {
    rect(ctx, 2, 5, 3, 4, '#a7f3d0');
    rect(ctx, 5, 3, 2, 8, '#5eead4');
    rect(ctx, 7, 2, 1, 10, '#a7f3d0');
    rect(ctx, 9, 4, 1, 6, P.goldLight);
    rect(ctx, 11, 3, 1, 8, P.goldSpec);
  });

  createPixelTexture(scene, TEXTURE_KEYS.UI_AUDIO_OFF, 14, 14, (ctx) => {
    rect(ctx, 2, 5, 3, 4, '#fca5a5');
    rect(ctx, 5, 3, 2, 8, '#f87171');
    rect(ctx, 7, 2, 1, 10, '#fca5a5');
    px(ctx, 9, 5, '#ef4444');
    px(ctx, 10, 6, '#ef4444');
    px(ctx, 11, 7, '#ef4444');
    px(ctx, 12, 8, '#ef4444');
    px(ctx, 12, 5, '#ef4444');
    px(ctx, 11, 6, '#ef4444');
    px(ctx, 10, 7, '#ef4444');
    px(ctx, 9, 8, '#ef4444');
  });

  // =========================================================================
  // 3. Atmospheric & Mobility Particle Textures
  // =========================================================================
  createPixelTexture(scene, TEXTURE_KEYS.LEAF, 8, 6, (ctx) => {
    rect(ctx, 1, 2, 6, 2, '#4ade80');
    rect(ctx, 0, 3, 2, 1, '#22c55e');
    rect(ctx, 6, 1, 2, 1, '#86efac');
  });

  createPixelTexture(scene, TEXTURE_KEYS.PARTICLE_PETAL, 8, 6, (ctx) => {
    rect(ctx, 2, 1, 4, 4, '#fda4af');
    rect(ctx, 1, 2, 6, 2, '#fb7185');
    rect(ctx, 3, 2, 2, 2, P.goldSpec);
  });

  createPixelTexture(scene, TEXTURE_KEYS.PARTICLE_FIREFLY, 8, 8, (ctx) => {
    rect(ctx, 1, 1, 6, 6, 'rgba(192, 132, 252, 0.35)');
    rect(ctx, 2, 2, 4, 4, '#e9d5ff');
    rect(ctx, 3, 3, 2, 2, P.goldSpec);
  });

  createPixelTexture(scene, TEXTURE_KEYS.PARTICLE_LIGHT_MOTE, 8, 8, (ctx) => {
    rect(ctx, 3, 1, 2, 6, 'rgba(254, 240, 138, 0.5)');
    rect(ctx, 1, 3, 6, 2, 'rgba(254, 240, 138, 0.5)');
    rect(ctx, 3, 3, 2, 2, P.white);
  });

  createPixelTexture(scene, TEXTURE_KEYS.PARTICLE_DROPLET, 8, 8, (ctx) => {
    rect(ctx, 2, 2, 4, 4, '#67e8f9');
    rect(ctx, 3, 1, 2, 6, '#a5f3fc');
    rect(ctx, 3, 2, 2, 2, P.white);
  });

  createPixelTexture(scene, TEXTURE_KEYS.PARTICLE_SMOKE, 10, 10, (ctx) => {
    fillEllipsePx(ctx, 5, 5, 3.6, 3.6, 'rgba(248, 250, 252, 0.62)');
    rect(ctx, 3, 3, 4, 4, 'rgba(255, 255, 255, 0.72)');
  });

  // =========================================================================
  // 4. Crisp 16-bit Title Screen Panorama Sprites (Zero Smooth Vector Blurs!)
  // =========================================================================

  // Layered sunlit pixel cloud (64x24)
  createPixelTexture(scene, TEXTURE_KEYS.TITLE_CLOUD, 64, 24, (ctx) => {
    fillEllipsePx(ctx, 32, 14, 24, 6.5, '#f6dec0');
    fillEllipsePx(ctx, 20, 14, 13, 5.5, '#f6dec0');
    fillEllipsePx(ctx, 44, 14, 13, 5.5, '#f6dec0');
    fillEllipsePx(ctx, 32, 11, 18, 6.5, '#fff5e4');
    fillEllipsePx(ctx, 22, 12, 10, 5, '#fff5e4');
    fillEllipsePx(ctx, 42, 12, 10, 5, '#fff5e4');
    fillEllipsePx(ctx, 31, 8, 10, 4.5, P.white);
    rect(ctx, 14, 18, 36, 2, '#e3be94');
  });

  // Gliding distant birds (14x10, 2 wing frames)
  createPixelTexture(scene, TEXTURE_KEYS.TITLE_BIRD_0, 14, 10, (ctx) => {
    rect(ctx, 2, 3, 4, 2, '#3b2d26');
    rect(ctx, 5, 5, 4, 2, '#4a382f');
    rect(ctx, 8, 3, 4, 2, '#3b2d26');
  });
  createPixelTexture(scene, TEXTURE_KEYS.TITLE_BIRD_1, 14, 10, (ctx) => {
    rect(ctx, 2, 6, 4, 2, '#3b2d26');
    rect(ctx, 5, 4, 4, 2, '#4a382f');
    rect(ctx, 8, 6, 4, 2, '#3b2d26');
  });

  // Pixel-art morning sun disc with stepped halo rings (96x96)
  createPixelTexture(scene, TEXTURE_KEYS.TITLE_SUN, 96, 96, (ctx) => {
    fillEllipsePx(ctx, 48, 48, 44, 44, 'rgba(255, 243, 196, 0.22)');
    fillEllipsePx(ctx, 48, 48, 32, 32, 'rgba(254, 240, 138, 0.36)');
    fillEllipsePx(ctx, 48, 48, 21, 21, '#fef08a');
    fillEllipsePx(ctx, 48, 48, 16, 16, P.ivory);
    fillEllipsePx(ctx, 45, 44, 9, 9, P.white);
  });

  // Distant Kuil-Akademi & Dragon Gate crest silhouette on central peak (96x52)
  createPixelTexture(scene, TEXTURE_KEYS.TITLE_TEMPLE_CREST, 96, 52, (ctx) => {
    // Terrace stone base
    rect(ctx, 10, 38, 76, 12, '#2d4652');
    rect(ctx, 14, 36, 68, 4, '#446878');
    // Lower pavilion body & glowing lantern windows
    rect(ctx, 20, 24, 56, 14, '#233742');
    for (const wx of [30, 46, 62]) {
      rect(ctx, wx, 28, 4, 6, P.goldSpec);
      px(ctx, wx + 1, 29, P.white);
    }
    // Sweeping lower & upper pagoda roofs
    rect(ctx, 12, 21, 72, 4, '#1a2a33');
    rect(ctx, 8, 19, 7, 3, '#2d4652');
    rect(ctx, 81, 19, 7, 3, '#2d4652');
    rect(ctx, 28, 13, 40, 8, '#233742');
    rect(ctx, 21, 10, 54, 4, '#1a2a33');
    rect(ctx, 36, 5, 24, 6, '#2d4652');
    // Golden Dragon Gate spire catching morning light
    rect(ctx, 46, 0, 4, 6, P.goldLight);
    px(ctx, 47, 0, P.white);
    rect(ctx, 22, 10, 52, 1, P.goldMid);
    rect(ctx, 13, 21, 70, 1, P.goldMid);
  });

  // Pixel bamboo cluster for Title Screen left foreground (40x68)
  createPixelTexture(scene, TEXTURE_KEYS.TITLE_BAMBOO_CLUSTER, 40, 68, (ctx) => {
    const stalks = [
      { x: 6, top: 18 },
      { x: 16, top: 6 },
      { x: 27, top: 14 },
    ];
    for (const s of stalks) {
      rect(ctx, s.x, s.top, 5, 68 - s.top, P.nagaBambooDark);
      rect(ctx, s.x + 1, s.top, 2, 68 - s.top, P.nagaBambooMid);
      rect(ctx, s.x + 1, s.top, 1, 68 - s.top, P.nagaBambooLight);
      for (let ny = s.top + 10; ny < 66; ny += 11) {
        rect(ctx, s.x - 1, ny, 7, 1, P.outlineForest);
        rect(ctx, s.x, ny + 1, 5, 1, P.nagaBambooLight);
      }
    }
    fillEllipsePx(ctx, 9, 20, 8, 4.5, P.nagaBambooShade);
    fillEllipsePx(ctx, 19, 10, 10, 5, P.nagaBambooMid);
    fillEllipsePx(ctx, 19, 8, 7, 3, P.nagaBambooLight);
    fillEllipsePx(ctx, 30, 18, 8, 4.5, P.nagaBambooMid);
    applyPixelOutline(ctx, 0, 0, 40, 68, P.outlineForest, 210);
  });

  // Pixel Fenghuang blossom tree & Qilin ginkgo tree for Title Screen right hills (42x54)
  const drawTitleTree = (
    ctx: CanvasRenderingContext2D,
    shade: string,
    mid: string,
    light: string,
    spec: string,
    outline: string,
  ): void => {
    rect(ctx, 18, 30, 6, 22, P.woodDark);
    rect(ctx, 19, 30, 3, 22, P.woodShade);
    fillEllipsePx(ctx, 21, 20, 17, 13, shade);
    fillEllipsePx(ctx, 13, 22, 10, 8, mid);
    fillEllipsePx(ctx, 29, 22, 10, 8, mid);
    fillEllipsePx(ctx, 21, 15, 13, 9, light);
    fillEllipsePx(ctx, 18, 12, 7, 4.5, spec);
    applyPixelOutline(ctx, 0, 0, 42, 54, outline, 210);
  };
  createPixelTexture(scene, TEXTURE_KEYS.TITLE_BLOSSOM_TREE, 42, 54, (ctx) =>
    drawTitleTree(ctx, P.lacquerShade, P.lacquerMid, '#f87171', '#fecaca', P.outlineCrimson),
  );
  createPixelTexture(scene, TEXTURE_KEYS.TITLE_GINKGO_TREE, 42, 54, (ctx) =>
    drawTitleTree(ctx, P.qilinGinkgoShade, P.qilinGinkgoMid, P.qilinGinkgoLight, P.qilinGinkgoSpec, P.outlineWood),
  );

  // Cozy pixel village cottage for Title Screen mid-slope (42x34)
  createPixelTexture(scene, TEXTURE_KEYS.TITLE_COTTAGE_MINI, 42, 34, (ctx) => {
    rect(ctx, 7, 16, 28, 16, '#c7b287');
    rect(ctx, 7, 16, 3, 16, P.woodShade);
    rect(ctx, 32, 16, 3, 16, P.woodShade);
    rect(ctx, 11, 21, 7, 11, P.woodDark);
    rect(ctx, 12, 22, 5, 10, P.woodMid);
    rect(ctx, 22, 20, 8, 6, P.woodDark);
    rect(ctx, 23, 21, 6, 4, P.goldSpec);
    // Curved jade thatch roof
    rect(ctx, 3, 13, 36, 5, '#154f3b');
    rect(ctx, 6, 9, 30, 5, '#1f6e52');
    rect(ctx, 11, 5, 20, 5, '#2b8a68');
    rect(ctx, 10, 4, 22, 2, P.goldMid);
    rect(ctx, 1, 12, 4, 3, '#3aa67e');
    rect(ctx, 37, 12, 4, 3, '#3aa67e');
    applyPixelOutline(ctx, 0, 0, 42, 34, P.outlineForest, 210);
  });
}
