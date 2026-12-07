import type Phaser from 'phaser';
import { PALETTE_16 as P } from './palette16Bit.js';
import {
  applyPixelOutline,
  createPixelSpritesheet,
  createPixelTexture,
  fillEllipsePx,
  linePx,
  px,
  rect,
  strokeEllipsePx,
} from './pixelCanvas.js';
import { SHEET_KEYS, TEXTURE_KEYS } from './textureKeys.js';

/**
 * Draws Xiao Li — adorable orange-white Kohaku koi inside a shimmering water bubble (32x32).
 * Frames:
 *   0..3  Side idle (facing right; flipX for left)
 *   4..7  Side walk/swim brisk
 *   8..11 Down (idle 8..9, walk 8..11)
 *   12..15 Up  (idle 12..13, walk 12..15)
 */
function drawXiaoLiKoiFrame(
  ctx: CanvasRenderingContext2D,
  frame: number,
  ox: number,
  oy: number,
): void {
  const isSideIdle = frame < 4;
  const isSideWalk = frame >= 4 && frame < 8;
  const isDown = frame >= 8 && frame < 12;
  const sub = frame % 4;

  // Ground contact shadow (not outlined)
  const bobY = isSideWalk
    ? sub === 1 || sub === 3
      ? -1
      : 0
    : sub === 1 || sub === 2
      ? -1
      : 0;
  const shadowRx = bobY < 0 ? 7 : 8;
  fillEllipsePx(ctx, ox + 16, oy + 28, shadowRx, 2.2, P.shadowAlpha);

  const cx = ox + 16;
  const cy = oy + 15 + bobY;

  // Translucent water bubble interior
  fillEllipsePx(ctx, cx, cy, 11.5, 11, P.bubbleFill);
  fillEllipsePx(ctx, cx - 2, cy - 2, 7.5, 7, P.bubbleFillInner);

  // Inner koi sprite (drawn solid so applyPixelOutline wraps the koi crisply inside the bubble!)
  if (isSideIdle || isSideWalk) {
    const tailSwing = sub === 1 ? -2 : sub === 3 ? 2 : 0;
    const finFlip = sub === 1 || sub === 2 ? 1 : 0;

    // Flowing forked orange-white tail fin on left
    rect(ctx, cx - 10, cy - 3 + tailSwing, 3, 2, P.koiOrangeLight);
    rect(ctx, cx - 10, cy + 1 + tailSwing, 3, 2, P.koiOrangeLight);
    rect(ctx, cx - 9, cy - 2 + tailSwing, 3, 4, P.koiOrangeMid);
    px(ctx, cx - 11, cy - 3 + tailSwing, P.koiWhiteMid);
    px(ctx, cx - 11, cy + 2 + tailSwing, P.koiWhiteMid);

    // Plump koi body (Kohaku: orange head & back patches on pearl white)
    fillEllipsePx(ctx, cx + 1, cy, 6.2, 4.2, P.koiWhiteMid);
    // Shading underside
    rect(ctx, cx - 3, cy + 2, 8, 2, P.koiWhiteShade);
    // Vibrant vermilion-orange Kohaku markings
    fillEllipsePx(ctx, cx + 4, cy - 1, 3.2, 3.0, P.koiOrangeMid);
    rect(ctx, cx + 3, cy - 3, 3, 2, P.koiOrangeLight);
    rect(ctx, cx - 3, cy - 3, 4, 4, P.koiOrangeMid);
    rect(ctx, cx - 2, cy - 3, 2, 2, P.koiOrangeLight);
    rect(ctx, cx + 2, cy + 1, 3, 2, P.koiOrangeShade);

    // Cute dorsal & pectoral fins
    rect(ctx, cx - 1, cy - 5, 4, 2, P.koiOrangeLight);
    px(ctx, cx, cy - 6, P.koiWhiteLight);
    rect(ctx, cx, cy + 3 + finFlip, 3, 2, P.koiOrangeLight);

    // Expressive cute eye + specular + rosy cheek + tiny whiskered smile
    rect(ctx, cx + 4, cy - 2, 2, 2, P.outlineInk);
    px(ctx, cx + 5, cy - 2, P.white);
    px(ctx, cx + 3, cy + 1, '#fb7185');
    px(ctx, cx + 7, cy + 1, P.koiOrangeLight);
  } else if (isDown) {
    const sway = sub === 1 ? -1 : sub === 3 ? 1 : 0;
    // Tail visible behind top
    rect(ctx, cx - 2 + sway, cy - 8, 4, 3, P.koiOrangeLight);
    // Front-facing plump round koi body
    fillEllipsePx(ctx, cx, cy, 5.2, 5.8, P.koiWhiteMid);
    // Orange Kohaku crown spot on forehead & shoulder
    fillEllipsePx(ctx, cx, cy - 3, 3.4, 2.6, P.koiOrangeMid);
    rect(ctx, cx - 2, cy - 5, 4, 2, P.koiOrangeLight);
    rect(ctx, cx - 4, cy + 2, 8, 2, P.koiWhiteShade);
    // Side pectoral fins paddling
    const finY = sub % 2 === 0 ? 0 : 1;
    rect(ctx, cx - 7, cy - 1 + finY, 2, 3, P.koiOrangeLight);
    rect(ctx, cx + 5, cy - 1 - finY + 1, 2, 3, P.koiOrangeLight);
    // Twin adorable eyes + tiny koi barbels
    rect(ctx, cx - 4, cy, 2, 2, P.outlineInk);
    px(ctx, cx - 3, cy, P.white);
    rect(ctx, cx + 2, cy, 2, 2, P.outlineInk);
    px(ctx, cx + 3, cy, P.white);
    px(ctx, cx - 4, cy + 2, '#fb7185');
    px(ctx, cx + 3, cy + 2, '#fb7185');
    rect(ctx, cx - 1, cy + 2, 2, 1, P.koiOrangeShade);
  } else {
    // Facing Up (seen from behind: dorsal fin & fluttering tail)
    const sway = sub === 1 ? -2 : sub === 3 ? 2 : 0;
    fillEllipsePx(ctx, cx, cy - 1, 5.0, 5.4, P.koiWhiteMid);
    fillEllipsePx(ctx, cx, cy - 3, 3.8, 2.8, P.koiOrangeMid);
    rect(ctx, cx - 2, cy - 5, 4, 2, P.koiOrangeLight);
    rect(ctx, cx - 2, cy + 1, 4, 3, P.koiOrangeMid);
    // Dorsal spine fin
    rect(ctx, cx - 1, cy - 4, 2, 6, P.koiOrangeLight);
    // Side pectoral fins
    const finY = sub % 2 === 0 ? 0 : 1;
    rect(ctx, cx - 7, cy - 2 + finY, 2, 3, P.koiOrangeLight);
    rect(ctx, cx + 5, cy - 2 - finY + 1, 2, 3, P.koiOrangeLight);
    // Swishing lower tail fin
    rect(ctx, cx - 3 + sway, cy + 4, 6, 3, P.koiOrangeMid);
    rect(ctx, cx - 4 + sway, cy + 6, 3, 2, P.koiOrangeLight);
    rect(ctx, cx + 1 + sway, cy + 6, 3, 2, P.koiOrangeLight);
  }

  // Crisp 1px dark teal outline strictly around opaque koi silhouette
  applyPixelOutline(ctx, ox, oy, 32, 32, P.outlineTeal, 210);

  // Shimmering 16-bit water bubble contour & orbiting specular sparkle
  strokeEllipsePx(ctx, cx, cy, 12.2, 11.6, P.bubbleRimShade);
  strokeEllipsePx(ctx, cx, cy, 11.5, 11.0, P.bubbleRimMid);
  // Top-left glossy crescent reflection
  rect(ctx, cx - 7, cy - 8, 4, 2, P.bubbleRimLight);
  rect(ctx, cx - 9, cy - 6, 2, 3, P.white);
  px(ctx, cx - 7, cy - 8, P.white);
  // Animated bubble glint pixel shifting subtly per frame
  const glintShift = sub === 1 ? 1 : sub === 2 ? 2 : sub === 3 ? 1 : 0;
  px(ctx, cx + 6, cy - 7 + glintShift, P.white);
  px(ctx, cx + 7, cy + 6 - glintShift, P.bubbleRimLight);
  // Bottom aqua water swirl inside bubble rim
  rect(ctx, cx - 5 + glintShift, cy + 9, 6, 1, P.bubbleRimLight);
}

/**
 * Draws Xiao Li — Awakened Eastern Dragon Form (36x36).
 * Preserves 18x16 collision hitbox (offset 9, 14) while delivering regal 16-bit animation!
 * Frames: 0..3 side idle, 4..7 side soar, 8..11 down, 12..15 up.
 */
function drawXiaoLiDragonFrame(
  ctx: CanvasRenderingContext2D,
  frame: number,
  ox: number,
  oy: number,
): void {
  const isSide = frame < 8;
  const isDown = frame >= 8 && frame < 12;
  const sub = frame % 4;
  const bob = sub === 1 ? -1 : sub === 2 ? -2 : sub === 3 ? -1 : 0;

  // Soft ground shadow + celestial golden-jade aura (semi-transparent so untouched by outline)
  fillEllipsePx(ctx, ox + 18, oy + 32, 10, 2.6, P.shadowAlpha);
  fillEllipsePx(ctx, ox + 18, oy + 17 + bob, 14, 12, 'rgba(250, 204, 21, 0.14)');
  fillEllipsePx(ctx, ox + 18, oy + 17 + bob, 11, 9, 'rgba(94, 234, 212, 0.16)');

  const cx = ox + 18;
  const cy = oy + 17 + bob;

  if (isSide) {
    const wave = sub === 1 ? -1 : sub === 3 ? 1 : 0;
    // Sinuous looping emerald-jade dragon tail on left
    rect(ctx, cx - 14, cy + 1 + wave, 4, 3, P.goldLight);
    rect(ctx, cx - 15, cy - 1 + wave, 3, 3, P.koiOrangeLight);
    rect(ctx, cx - 12, cy + 2 + wave, 6, 4, P.dragonJadeMid);
    rect(ctx, cx - 10, cy + 4 + wave, 5, 2, P.goldMid);

    // Coiled body & golden belly plates
    fillEllipsePx(ctx, cx - 2, cy + 2 - wave, 7.5, 4.6, P.dragonJadeMid);
    rect(ctx, cx - 7, cy - 1 - wave, 10, 3, P.dragonJadeLight);
    rect(ctx, cx - 6, cy + 4 - wave, 9, 3, P.goldMid);
    rect(ctx, cx - 5, cy + 5 - wave, 7, 1, P.goldSpec);
    // Coral-gold dorsal ridge flame crest (echoing Xiao Li's Koi origin!)
    rect(ctx, cx - 8, cy - 3 - wave, 3, 3, P.koiOrangeMid);
    rect(ctx, cx - 4, cy - 4 - wave, 4, 3, P.koiOrangeLight);
    rect(ctx, cx + 1, cy - 4, 3, 3, P.goldLight);

    // Neck & proud eastern dragon head facing right
    rect(ctx, cx + 3, cy - 6, 8, 8, P.dragonJadeMid);
    rect(ctx, cx + 4, cy - 5, 6, 5, P.dragonJadeLight);
    // Snout
    rect(ctx, cx + 10, cy - 3, 5, 4, P.dragonJadeMid);
    rect(ctx, cx + 11, cy - 2, 3, 2, P.dragonJadeLight);
    rect(ctx, cx + 11, cy + 1, 4, 1, P.goldLight);
    // Twin branching golden antlers
    rect(ctx, cx + 3, cy - 10, 2, 5, P.goldMid);
    rect(ctx, cx + 1, cy - 11, 3, 2, P.goldLight);
    rect(ctx, cx + 7, cy - 10, 2, 5, P.goldMid);
    rect(ctx, cx + 8, cy - 11, 3, 2, P.goldSpec);
    // Flowing coral-orange mane & golden whiskers
    rect(ctx, cx + 1, cy - 5, 3, 5, P.koiOrangeMid);
    px(ctx, cx + 1, cy - 4, P.koiOrangeLight);
    linePx(ctx, cx + 13, cy + 1, cx + 16, cy + 2 + wave, P.goldSpec);
    linePx(ctx, cx + 12, cy + 2, cx + 15, cy + 4 - wave, P.goldLight);
    // Wise luminous eye
    rect(ctx, cx + 8, cy - 4, 2, 2, P.outlineInk);
    px(ctx, cx + 9, cy - 4, P.goldSpec);
    // Small mystical clouds under dragon claws
    rect(ctx, cx - 5, cy + 8, 5, 3, P.ivory);
    rect(ctx, cx + 4, cy + 7, 5, 3, P.ivory);
  } else if (isDown) {
    const sway = sub === 1 ? -1 : sub === 3 ? 1 : 0;
    // Coiled body visible behind & below head
    fillEllipsePx(ctx, cx + sway, cy + 5, 7.5, 4.5, P.dragonJadeShade);
    rect(ctx, cx - 4 + sway, cy + 5, 8, 4, P.goldMid);
    rect(ctx, cx - 3 + sway, cy + 6, 6, 2, P.goldSpec);
    // Coral mane halo around face
    fillEllipsePx(ctx, cx, cy - 2, 8, 6, P.koiOrangeMid);
    rect(ctx, cx - 7, cy - 5, 14, 3, P.koiOrangeLight);
    // Broad symmetrical jade dragon head
    fillEllipsePx(ctx, cx, cy - 2, 6.2, 5.2, P.dragonJadeMid);
    rect(ctx, cx - 4, cy - 5, 8, 4, P.dragonJadeLight);
    // Golden antlers
    rect(ctx, cx - 6, cy - 11, 2, 5, P.goldMid);
    rect(ctx, cx - 8, cy - 12, 3, 2, P.goldSpec);
    rect(ctx, cx + 4, cy - 11, 2, 5, P.goldMid);
    rect(ctx, cx + 5, cy - 12, 3, 2, P.goldSpec);
    // Eyes + snout + flowing whiskers
    rect(ctx, cx - 4, cy - 2, 2, 2, P.outlineInk);
    px(ctx, cx - 3, cy - 2, P.goldSpec);
    rect(ctx, cx + 2, cy - 2, 2, 2, P.outlineInk);
    px(ctx, cx + 3, cy - 2, P.goldSpec);
    rect(ctx, cx - 2, cy + 1, 4, 2, P.dragonJadeLight);
    linePx(ctx, cx - 5, cy + 2, cx - 11, cy + 4 + sway, P.goldLight);
    linePx(ctx, cx + 5, cy + 2, cx + 11, cy + 4 - sway, P.goldLight);
    // Cloud puffs at sides
    rect(ctx, cx - 9, cy + 8, 5, 3, P.ivory);
    rect(ctx, cx + 4, cy + 8, 5, 3, P.ivory);
  } else {
    // Facing Up (regal dorsal ridge & swirling tail)
    const sway = sub === 1 ? -2 : sub === 3 ? 2 : 0;
    fillEllipsePx(ctx, cx, cy - 3, 6.2, 5.0, P.dragonJadeMid);
    rect(ctx, cx - 6, cy - 11, 2, 5, P.goldMid);
    rect(ctx, cx + 4, cy - 11, 2, 5, P.goldMid);
    rect(ctx, cx - 8, cy - 12, 3, 2, P.goldSpec);
    rect(ctx, cx + 5, cy - 12, 3, 2, P.goldSpec);
    // Flowing coral-orange mane & dorsal spine
    fillEllipsePx(ctx, cx, cy + 2, 6.5, 5.5, P.dragonJadeShade);
    rect(ctx, cx - 4, cy - 3, 8, 4, P.koiOrangeMid);
    rect(ctx, cx - 2, cy - 2, 4, 8, P.koiOrangeLight);
    rect(ctx, cx - 1, cy + 1, 2, 7, P.goldLight);
    // Tail tuft waving at bottom
    rect(ctx, cx - 3 + sway, cy + 7, 6, 4, P.dragonJadeMid);
    rect(ctx, cx - 2 + sway, cy + 10, 4, 3, P.goldLight);
  }

  applyPixelOutline(ctx, ox, oy, 36, 36, P.outlineTeal, 215);

  // Sparkling celestial star pixel near antlers
  const sparkX = sub % 2 === 0 ? cx + 12 : cx - 13;
  px(ctx, sparkX, cy - 10 + (sub % 2), P.goldSpec);
}

/**
 * Xiezhi — Mythical one-horned arbiter of fairness (32x32, 4-frame idle).
 */
function drawXiezhiFrame(
  ctx: CanvasRenderingContext2D,
  frame: number,
  ox: number,
  oy: number,
): void {
  const breathe = frame === 1 || frame === 2 ? -1 : 0;
  const glint = frame === 2;
  const blink = frame === 3;

  fillEllipsePx(ctx, ox + 16, oy + 28, 10, 2.6, P.shadowAlpha);

  // Regal seated body in deep slate-navy with emerald arbiter sash
  rect(ctx, ox + 8, oy + 17 + breathe, 16, 10, '#1e3a52');
  rect(ctx, ox + 10, oy + 18 + breathe, 12, 8, '#2b5273');
  rect(ctx, ox + 11, oy + 18 + breathe, 10, 4, '#2dd4bf');
  rect(ctx, ox + 14, oy + 18 + breathe, 4, 5, P.goldMid);
  rect(ctx, ox + 15, oy + 19 + breathe, 2, 3, P.goldSpec);
  // Claws / hooves
  rect(ctx, ox + 9, oy + 25, 4, 3, P.stoneLight);
  rect(ctx, ox + 19, oy + 25, 4, 3, P.stoneLight);
  // Flowing tail curl on right
  rect(ctx, ox + 23, oy + 18 + breathe, 3, 5, '#3b6a8f');
  rect(ctx, ox + 25, oy + 16 + breathe, 2, 3, '#5eead4');

  // Proud lion-like arbiter head & shaggy azure mane
  fillEllipsePx(ctx, ox + 16, oy + 12 + breathe, 8.5, 5.5, '#243c54');
  fillEllipsePx(ctx, ox + 16, oy + 12 + breathe, 6.5, 4.6, '#365878');
  // Pointed ears
  rect(ctx, ox + 8, oy + 6 + breathe, 3, 3, '#1e3247');
  rect(ctx, ox + 21, oy + 6 + breathe, 3, 3, '#1e3247');
  // Iconic single golden horn rising straight from forehead
  rect(ctx, ox + 14, oy + 5 + breathe, 4, 3, P.goldShade);
  rect(ctx, ox + 15, oy + 1 + breathe, 2, 5, glint ? P.goldSpec : P.goldLight);
  px(ctx, ox + 15, oy + 1 + breathe, P.white);
  // Wise golden eyes (with gentle blink on frame 3)
  if (blink) {
    rect(ctx, ox + 11, oy + 12 + breathe, 3, 1, P.goldMid);
    rect(ctx, ox + 18, oy + 12 + breathe, 3, 1, P.goldMid);
  } else {
    rect(ctx, ox + 11, oy + 11 + breathe, 2, 2, P.goldLight);
    rect(ctx, ox + 19, oy + 11 + breathe, 2, 2, P.goldLight);
    px(ctx, ox + 12, oy + 11 + breathe, P.white);
    px(ctx, ox + 20, oy + 11 + breathe, P.white);
  }
  // Noble snout & whisker cheeks
  rect(ctx, ox + 13, oy + 14 + breathe, 6, 3, P.stoneMid);
  rect(ctx, ox + 15, oy + 14 + breathe, 2, 1, P.outlineInk);

  applyPixelOutline(ctx, ox, oy, 32, 32, P.outlineInk, 210);

  // Subtle horn star glint on frame 2
  if (glint) {
    px(ctx, ox + 13, oy + 2 + breathe, P.goldSpec);
    px(ctx, ox + 18, oy + 2 + breathe, P.goldSpec);
  }
}

/**
 * Pixiu — Winged golden-emerald fortune merchant (32x32, 4-frame idle).
 */
function drawPixiuFrame(
  ctx: CanvasRenderingContext2D,
  frame: number,
  ox: number,
  oy: number,
): void {
  const bob = frame === 1 || frame === 2 ? -1 : 0;
  const wingLift = frame === 1 ? -2 : frame === 2 ? -1 : 0;

  fillEllipsePx(ctx, ox + 16, oy + 28, 10, 2.6, P.shadowAlpha);

  // Ivory-gold fortune wings fluttering gently
  rect(ctx, ox + 2, oy + 14 + wingLift, 6, 7, P.goldLight);
  rect(ctx, ox + 3, oy + 15 + wingLift, 4, 5, P.ivory);
  rect(ctx, ox + 24, oy + 14 + wingLift, 6, 7, P.goldLight);
  rect(ctx, ox + 25, oy + 15 + wingLift, 4, 5, P.ivory);

  // Plump emerald-jade merchant torso
  fillEllipsePx(ctx, ox + 16, oy + 21 + bob, 7.6, 5.2, '#0f766e');
  rect(ctx, ox + 10, oy + 18 + bob, 12, 7, '#14b8a6');
  // Festive crimson scarf & gleaming square-hole gold coin medallion
  rect(ctx, ox + 9, oy + 16 + bob, 14, 3, P.lacquerMid);
  rect(ctx, ox + 10, oy + 16 + bob, 12, 1, P.lacquerLight);
  rect(ctx, ox + 13, oy + 19 + bob, 6, 6, frame === 2 ? P.goldSpec : P.goldLight);
  rect(ctx, ox + 15, oy + 21 + bob, 2, 2, P.lacquerShade);
  // Golden merchant paws
  rect(ctx, ox + 9, oy + 25, 4, 3, P.goldMid);
  rect(ctx, ox + 19, oy + 25, 4, 3, P.goldMid);

  // Twin stubby golden horns + emerald mane tuft
  rect(ctx, ox + 10, oy + 2 + bob, 3, 5, P.goldMid);
  px(ctx, ox + 11, oy + 2 + bob, P.goldSpec);
  rect(ctx, ox + 19, oy + 2 + bob, 3, 5, P.goldMid);
  px(ctx, ox + 20, oy + 2 + bob, P.goldSpec);

  // Joyful broad golden head
  fillEllipsePx(ctx, ox + 16, oy + 11 + bob, 7.6, 5.2, P.goldMid);
  fillEllipsePx(ctx, ox + 16, oy + 11 + bob, 5.8, 4.0, P.goldLight);
  rect(ctx, ox + 12, oy + 5 + bob, 8, 3, '#10b981');
  rect(ctx, ox + 13, oy + 5 + bob, 6, 1, '#6ee7b7');
  // Cheerful eyes & rosy cheeks
  rect(ctx, ox + 11, oy + 10 + bob, 2, 2, P.outlineInk);
  px(ctx, ox + 12, oy + 10 + bob, P.white);
  rect(ctx, ox + 19, oy + 10 + bob, 2, 2, P.outlineInk);
  px(ctx, ox + 20, oy + 10 + bob, P.white);
  rect(ctx, ox + 9, oy + 12 + bob, 2, 2, '#f87171');
  rect(ctx, ox + 21, oy + 12 + bob, 2, 2, '#f87171');
  rect(ctx, ox + 14, oy + 13 + bob, 4, 2, P.ivory);

  applyPixelOutline(ctx, ox, oy, 32, 32, P.outlineWood, 210);
}

/**
 * Baize — Wise snow-white scholarly beast librarian holding a kitab scroll (32x32, 4-frame idle).
 */
function drawBaizeFrame(
  ctx: CanvasRenderingContext2D,
  frame: number,
  ox: number,
  oy: number,
): void {
  const breathe = frame === 1 || frame === 2 ? -1 : 0;
  const scrollLift = frame === 2 ? -1 : 0;

  fillEllipsePx(ctx, ox + 16, oy + 28, 10, 2.6, P.shadowAlpha);

  // Noble snow-white scholar body with royal azure & gold academy robe sash
  rect(ctx, ox + 8, oy + 17 + breathe, 16, 10, '#cbd5e1');
  rect(ctx, ox + 10, oy + 17 + breathe, 12, 8, P.white);
  rect(ctx, ox + 10, oy + 18 + breathe, 12, 4, '#2563eb');
  rect(ctx, ox + 13, oy + 18 + breathe, 6, 5, P.goldMid);
  rect(ctx, ox + 14, oy + 19 + breathe, 4, 3, P.goldSpec);
  rect(ctx, ox + 9, oy + 25, 4, 3, P.stoneShade);
  rect(ctx, ox + 19, oy + 25, 4, 3, P.stoneShade);

  // Classical rolled kitab scroll held upright on right side
  rect(ctx, ox + 23, oy + 16 + scrollLift, 5, 9, P.parchmentLight);
  rect(ctx, ox + 22, oy + 15 + scrollLift, 7, 2, P.goldShade);
  rect(ctx, ox + 22, oy + 24 + scrollLift, 7, 2, P.goldShade);
  rect(ctx, ox + 24, oy + 18 + scrollLift, 3, 1, P.woodShade);
  rect(ctx, ox + 24, oy + 21 + scrollLift, 3, 1, P.woodShade);

  // Graceful curved golden-ivory scholar horns
  rect(ctx, ox + 8, oy + 2 + breathe, 3, 5, P.goldMid);
  rect(ctx, ox + 10, oy + 5 + breathe, 2, 3, P.goldLight);
  rect(ctx, ox + 21, oy + 2 + breathe, 3, 5, P.goldMid);
  rect(ctx, ox + 20, oy + 5 + breathe, 2, 3, P.goldLight);

  // Serene snow-white head & flowing pale-blue mane
  fillEllipsePx(ctx, ox + 16, oy + 11 + breathe, 8.2, 5.2, '#cbd5e1');
  fillEllipsePx(ctx, ox + 16, oy + 11 + breathe, 6.4, 4.4, P.white);
  // Third-eye wisdom jewel & calm azure eyes
  rect(ctx, ox + 15, oy + 7 + breathe, 2, 2, frame === 2 ? '#7dd3fc' : '#38bdf8');
  rect(ctx, ox + 11, oy + 10 + breathe, 2, 2, '#0369a1');
  rect(ctx, ox + 19, oy + 10 + breathe, 2, 2, '#0369a1');
  px(ctx, ox + 12, oy + 10 + breathe, P.white);
  px(ctx, ox + 20, oy + 10 + breathe, P.white);
  // Flowing white scholar beard
  rect(ctx, ox + 13, oy + 13 + breathe, 6, 4, '#e2e8f0');
  rect(ctx, ox + 14, oy + 15 + breathe, 4, 4, P.white);

  applyPixelOutline(ctx, ox, oy, 32, 32, P.outlineInk, 210);
}

/**
 * Shishi — Carved stone guardian lion perched on a gate pedestal (32x32, 4-frame idle).
 */
function drawShishiFrame(
  ctx: CanvasRenderingContext2D,
  frame: number,
  ox: number,
  oy: number,
  ribbonColor: string,
  orbColor: string,
  stoneMain: string,
  stoneHighlight: string,
): void {
  const glow = frame === 1 || frame === 2;
  const gleam = frame === 2;

  fillEllipsePx(ctx, ox + 16, oy + 29, 11, 2.4, P.shadowAlpha);

  // Carved stone gate plinth
  rect(ctx, ox + 5, oy + 24, 22, 4, '#424b57');
  rect(ctx, ox + 6, oy + 23, 20, 2, '#7d8a99');

  // Seated guardian lion torso & muscular paws
  rect(ctx, ox + 9, oy + 15, 14, 9, stoneMain);
  rect(ctx, ox + 11, oy + 16, 10, 7, stoneHighlight);
  rect(ctx, ox + 7, oy + 19, 4, 5, stoneHighlight);
  rect(ctx, ox + 21, oy + 19, 4, 5, stoneHighlight);
  // Regional brocade ribbon & guardian pearl orb under paws
  rect(ctx, ox + 10, oy + 16, 12, 3, ribbonColor);
  fillEllipsePx(ctx, ox + 16, oy + 21, 2.8, 2.6, glow ? P.goldSpec : orbColor);
  px(ctx, ox + 15, oy + 20, P.white);

  // Ornate curly lion mane & proud broad head
  fillEllipsePx(ctx, ox + 16, oy + 10, 9.2, 6.2, stoneMain);
  // Carved mane curls around rim
  for (const [cxOff, cyOff] of [
    [6, 6],
    [23, 6],
    [6, 11],
    [23, 11],
    [11, 3],
    [18, 3],
  ]) {
    rect(ctx, ox + cxOff, oy + cyOff, 3, 3, stoneHighlight);
  }
  // Guardian face plate & expressive brows
  rect(ctx, ox + 10, oy + 6, 12, 8, stoneHighlight);
  rect(ctx, ox + 10, oy + 7, 4, 2, ribbonColor);
  rect(ctx, ox + 18, oy + 7, 4, 2, ribbonColor);
  // Fierce-friendly glowing eyes
  rect(ctx, ox + 11, oy + 9, 2, 2, gleam ? P.white : P.goldLight);
  rect(ctx, ox + 19, oy + 9, 2, 2, gleam ? P.white : P.goldLight);
  // Carved lion snout
  rect(ctx, ox + 13, oy + 11, 6, 3, '#cbd5e1');
  rect(ctx, ox + 15, oy + 11, 2, 2, P.stoneDark);

  applyPixelOutline(ctx, ox, oy, 32, 32, P.outlineInk, 210);
}

/**
 * Regional Resident / Academy Student NPCs (24x24, 6 frames: 0..1 idle, 2..5 walk).
 */
function drawResidentFrame(
  ctx: CanvasRenderingContext2D,
  frame: number,
  ox: number,
  oy: number,
  hatStyle: 'conical' | 'scholar' | 'hood' | 'festival',
  hatMain: string,
  hatTrim: string,
  robeMain: string,
  robeHi: string,
  sashColor: string,
): void {
  const isWalk = frame >= 2;
  const sub = isWalk ? frame - 2 : frame;
  const bob = isWalk ? (sub === 1 || sub === 3 ? -1 : 0) : sub === 1 ? -1 : 0;
  const leftFootY = isWalk && sub === 1 ? -1 : 0;
  const rightFootY = isWalk && sub === 3 ? -1 : 0;

  fillEllipsePx(ctx, ox + 12, oy + 21, 6.5, 2, P.shadowAlpha);

  // Feet
  rect(ctx, ox + 8, oy + 19 + leftFootY, 3, 3, '#2d3748');
  rect(ctx, ox + 13, oy + 19 + rightFootY, 3, 3, '#2d3748');

  // Tunic / robe with sleeve swing
  const armOffset = isWalk ? (sub === 1 ? -1 : sub === 3 ? 1 : 0) : 0;
  rect(ctx, ox + 6, oy + 12 + bob, 12, 8, robeMain);
  rect(ctx, ox + 8, oy + 12 + bob, 8, 7, robeHi);
  rect(ctx, ox + 6, oy + 15 + bob, 12, 2, sashColor);
  // Sleeves
  rect(ctx, ox + 4, oy + 13 + bob + armOffset, 2, 4, robeMain);
  rect(ctx, ox + 18, oy + 13 + bob - armOffset, 2, 4, robeMain);

  // Face
  rect(ctx, ox + 8, oy + 7 + bob, 8, 5, '#f5d0b5');
  rect(ctx, ox + 9, oy + 9 + bob, 2, 1, P.outlineInk);
  rect(ctx, ox + 13, oy + 9 + bob, 2, 1, P.outlineInk);

  // Distinct regional headwear
  if (hatStyle === 'conical') {
    rect(ctx, ox + 3, oy + 5 + bob, 18, 2, hatMain);
    rect(ctx, ox + 5, oy + 3 + bob, 14, 2, hatTrim);
    rect(ctx, ox + 8, oy + 2 + bob, 8, 2, hatMain);
  } else if (hatStyle === 'scholar') {
    rect(ctx, ox + 7, oy + 2 + bob, 10, 5, hatMain);
    rect(ctx, ox + 6, oy + 5 + bob, 12, 2, hatTrim);
    rect(ctx, ox + 11, oy + 2 + bob, 2, 2, P.goldLight);
  } else if (hatStyle === 'hood') {
    rect(ctx, ox + 6, oy + 3 + bob, 12, 5, hatMain);
    rect(ctx, ox + 7, oy + 2 + bob, 10, 2, hatTrim);
  } else {
    rect(ctx, ox + 6, oy + 3 + bob, 12, 4, hatMain);
    rect(ctx, ox + 8, oy + 2 + bob, 8, 2, hatTrim);
    px(ctx, ox + 11, oy + 3 + bob, P.goldSpec);
  }

  applyPixelOutline(ctx, ox, oy, 24, 24, P.outlineInk, 210);
}

/**
 * Wise Elder Koi swimming serenely in the hidden Naga pond (32x32, 4-frame animation).
 */
function drawElderKoiFrame(
  ctx: CanvasRenderingContext2D,
  frame: number,
  ox: number,
  oy: number,
): void {
  const sway = frame === 1 ? -1 : frame === 3 ? 1 : 0;
  const rippleExpand = frame % 2 === 0 ? 0 : 1;

  // Expanding translucent pond ripples beneath Elder Koi
  strokeEllipsePx(ctx, ox + 16, oy + 23, 12 + rippleExpand, 4, 'rgba(125, 211, 252, 0.34)');
  strokeEllipsePx(ctx, ox + 16, oy + 23, 8 + rippleExpand, 2.5, 'rgba(224, 242, 254, 0.45)');

  // Flowing golden-pearl tail fin swaying gently
  rect(ctx, ox + 22, oy + 11 + sway, 6, 3, P.goldLight);
  rect(ctx, ox + 24, oy + 14 + sway, 6, 4, P.ivory);
  rect(ctx, ox + 22, oy + 18 + sway, 6, 3, P.goldMid);

  // Dignified pearl-white body with imperial vermilion-gold spots
  fillEllipsePx(ctx, ox + 14, oy + 15, 8.2, 5.6, P.ivory);
  fillEllipsePx(ctx, ox + 14, oy + 14, 6.8, 4.2, P.white);
  rect(ctx, ox + 11, oy + 10, 6, 5, P.koiOrangeMid);
  rect(ctx, ox + 12, oy + 10, 4, 2, P.koiOrangeLight);
  rect(ctx, ox + 17, oy + 13, 5, 4, P.goldMid);
  rect(ctx, ox + 10, oy + 17, 6, 3, P.goldLight);

  // Dorsal & pectoral fins
  rect(ctx, ox + 12, oy + 7, 6, 3, P.goldLight);
  rect(ctx, ox + 11, oy + 20, 5, 3, '#cbd5e1');

  // Wise eye & long flowing sage whiskers (barbels)
  rect(ctx, ox + 8, oy + 13, 2, 2, P.outlineInk);
  px(ctx, ox + 8, oy + 13, P.goldSpec);
  linePx(ctx, ox + 7, oy + 16, ox + 2, oy + 15 - sway, P.goldSpec);
  linePx(ctx, ox + 7, oy + 17, ox + 2, oy + 19 + sway, P.goldLight);

  applyPixelOutline(ctx, ox, oy, 32, 32, P.outlineTeal, 210);
}

export function generateCharacterSprites(scene: Phaser.Scene): void {
  // 1. Xiao Li (Koi in shimmering water bubble) — 16-frame directional spritesheet + static portrait
  createPixelSpritesheet(
    scene,
    SHEET_KEYS.XIAO_LI_KOI,
    32,
    32,
    16,
    drawXiaoLiKoiFrame,
    TEXTURE_KEYS.XIAO_LI,
    0,
  );

  // 2. Xiao Li (Awakened Eastern Dragon Form) — 16-frame directional spritesheet + static portrait
  createPixelSpritesheet(
    scene,
    SHEET_KEYS.XIAO_LI_DRAGON,
    36,
    36,
    16,
    drawXiaoLiDragonFrame,
    TEXTURE_KEYS.XIAO_LI_DRAGON,
    0,
  );

  // 3. Four Mythical NPCs (4-frame idle animations + static portrait keys)
  createPixelSpritesheet(scene, SHEET_KEYS.XIEZHI, 32, 32, 4, drawXiezhiFrame, TEXTURE_KEYS.XIEZHI, 0);
  createPixelSpritesheet(scene, SHEET_KEYS.PIXIU, 32, 32, 4, drawPixiuFrame, TEXTURE_KEYS.PIXIU, 0);
  createPixelSpritesheet(scene, SHEET_KEYS.BAIZE, 32, 32, 4, drawBaizeFrame, TEXTURE_KEYS.BAIZE, 0);

  createPixelSpritesheet(
    scene,
    SHEET_KEYS.SHISHI_NAGA,
    32,
    32,
    4,
    (ctx, f, ox, oy) => drawShishiFrame(ctx, f, ox, oy, '#14b8a6', P.goldLight, '#567871', '#83ada4'),
    TEXTURE_KEYS.SHISHI_NAGA,
    0,
  );
  createPixelSpritesheet(
    scene,
    SHEET_KEYS.SHISHI_QILIN,
    32,
    32,
    4,
    (ctx, f, ox, oy) => drawShishiFrame(ctx, f, ox, oy, '#d97706', P.goldSpec, '#b3a384', '#ebe1c8'),
    TEXTURE_KEYS.SHISHI_QILIN,
    0,
  );
  createPixelSpritesheet(
    scene,
    SHEET_KEYS.SHISHI_GUI,
    32,
    32,
    4,
    (ctx, f, ox, oy) => drawShishiFrame(ctx, f, ox, oy, '#9333ea', '#e9d5ff', '#453b57', '#6c5f87'),
    TEXTURE_KEYS.SHISHI_GUI,
    0,
  );
  createPixelSpritesheet(
    scene,
    SHEET_KEYS.SHISHI_FENGHUANG,
    32,
    32,
    4,
    (ctx, f, ox, oy) => drawShishiFrame(ctx, f, ox, oy, '#dc2626', P.goldLight, '#825750', '#b8857a'),
    TEXTURE_KEYS.SHISHI_FENGHUANG,
    0,
  );

  // 4. Regional Residents / Academy Students (6-frame idle + walk per region)
  createPixelSpritesheet(
    scene,
    SHEET_KEYS.RESIDENT_NAGA,
    24,
    24,
    6,
    (ctx, f, ox, oy) =>
      drawResidentFrame(ctx, f, ox, oy, 'conical', '#b89456', '#e0c080', '#246356', '#358574', '#7ce0c8'),
    TEXTURE_KEYS.RESIDENT_NAGA,
    0,
  );
  createPixelSpritesheet(
    scene,
    SHEET_KEYS.RESIDENT_QILIN,
    24,
    24,
    6,
    (ctx, f, ox, oy) =>
      drawResidentFrame(ctx, f, ox, oy, 'scholar', '#334155', '#64748b', '#cfc29d', '#ece3c8', '#d9a441'),
    TEXTURE_KEYS.RESIDENT_QILIN,
    0,
  );
  createPixelSpritesheet(
    scene,
    SHEET_KEYS.RESIDENT_GUI,
    24,
    24,
    6,
    (ctx, f, ox, oy) =>
      drawResidentFrame(ctx, f, ox, oy, 'hood', '#36274d', '#624a87', '#44365c', '#5d4b7d', '#c084fc'),
    TEXTURE_KEYS.RESIDENT_GUI,
    0,
  );
  createPixelSpritesheet(
    scene,
    SHEET_KEYS.RESIDENT_FENGHUANG,
    24,
    24,
    6,
    (ctx, f, ox, oy) =>
      drawResidentFrame(ctx, f, ox, oy, 'festival', '#991b1b', '#e5a922', '#b43d36', '#d95b52', '#fde047'),
    TEXTURE_KEYS.RESIDENT_FENGHUANG,
    0,
  );

  // 5. Wise Elder Koi in hidden Naga pond (4-frame swim animation)
  createPixelSpritesheet(
    scene,
    SHEET_KEYS.ELDER_KOI,
    32,
    32,
    4,
    drawElderKoiFrame,
    TEXTURE_KEYS.ELDER_KOI,
    0,
  );

  // 6. Li Ceremonial Sparring Opponent (Qilin Academy Scholar, 32x32)
  createPixelTexture(scene, TEXTURE_KEYS.LI_OPPONENT, 32, 32, (ctx) => {
    fillEllipsePx(ctx, 16, 28, 9.5, 2.5, P.shadowAlpha);
    // Ceremonial gold-white robe & folded respectful sleeves
    rect(ctx, 7, 16, 18, 11, P.goldMid);
    rect(ctx, 9, 17, 14, 9, P.ivory);
    rect(ctx, 11, 18, 10, 4, '#2dd4bf');
    rect(ctx, 13, 19, 6, 3, P.goldLight);
    rect(ctx, 10, 25, 4, 3, P.goldShade);
    rect(ctx, 18, 25, 4, 3, P.goldShade);
    // Golden Qilin antler crest + serene head
    rect(ctx, 14, 1, 4, 5, P.goldMid);
    rect(ctx, 15, 1, 2, 3, P.goldSpec);
    fillEllipsePx(ctx, 16, 11, 7.6, 5.2, '#f0e6cc');
    fillEllipsePx(ctx, 16, 11, 5.8, 4.0, P.white);
    rect(ctx, 7, 8, 3, 5, P.goldLight);
    rect(ctx, 22, 8, 3, 5, P.goldLight);
    rect(ctx, 11, 10, 2, 2, P.outlineInk);
    rect(ctx, 19, 10, 2, 2, P.outlineInk);
    rect(ctx, 13, 13, 6, 2, '#dfd0a8');
    applyPixelOutline(ctx, 0, 0, 32, 32, P.outlineWood, 210);
  });

  // 7. Cuju Team Athletes & Goalkeeper (28x28 / 28x30, crisp 16-bit outlines)
  const drawCujuAthlete = (
    ctx: CanvasRenderingContext2D,
    headband: string,
    tunicDark: string,
    tunicLight: string,
    sash: string,
    boots: string,
    isKeeper = false,
  ): void => {
    const h = isKeeper ? 30 : 28;
    fillEllipsePx(ctx, 14, h - 3, 8, 2.2, P.shadowAlpha);
    // Hair bun & headband
    rect(ctx, 11, 1, 6, 3, '#1e293b');
    rect(ctx, 9, 3, 10, 4, '#1e293b');
    rect(ctx, 8, 5, 12, 2, headband);
    // Face
    rect(ctx, 9, 7, 10, 6, '#f5d0b5');
    rect(ctx, 11, 9, 2, 2, P.outlineInk);
    rect(ctx, 16, 9, 2, 2, P.outlineInk);
    // Athletic tunic
    if (isKeeper) {
      rect(ctx, 5, 13, 18, 9, tunicDark);
      rect(ctx, 7, 14, 14, 7, tunicLight);
      rect(ctx, 5, 13, 4, 3, P.goldLight);
      rect(ctx, 19, 13, 4, 3, P.goldLight);
      rect(ctx, 2, 14, 4, 6, P.goldSpec);
      rect(ctx, 22, 14, 4, 6, P.goldSpec);
      rect(ctx, 7, 18, 14, 2, sash);
      rect(ctx, 8, 22, 4, 5, boots);
      rect(ctx, 16, 22, 4, 5, boots);
    } else {
      rect(ctx, 7, 13, 14, 8, tunicDark);
      rect(ctx, 9, 13, 10, 7, tunicLight);
      rect(ctx, 7, 17, 14, 2, sash);
      rect(ctx, 4, 14, 3, 5, tunicDark);
      rect(ctx, 21, 14, 3, 5, tunicDark);
      rect(ctx, 8, 21, 4, 4, boots);
      rect(ctx, 16, 21, 4, 4, boots);
    }
    applyPixelOutline(ctx, 0, 0, 28, h, P.outlineInk, 210);
  };

  createPixelTexture(scene, TEXTURE_KEYS.CUJU_TEAMMATE, 28, 28, (ctx) =>
    drawCujuAthlete(ctx, P.goldLight, '#0f766e', '#2dd4bf', P.goldSpec, '#134e4a', false),
  );
  createPixelTexture(scene, TEXTURE_KEYS.CUJU_OPPONENT, 28, 28, (ctx) =>
    drawCujuAthlete(ctx, '#fb923c', '#991b1b', '#ef4444', '#1f2937', '#450a0a', false),
  );
  createPixelTexture(scene, TEXTURE_KEYS.CUJU_KEEPER, 28, 30, (ctx) =>
    drawCujuAthlete(ctx, P.goldLight, '#7f1d1d', '#b91c1c', P.goldLight, '#1f2937', true),
  );

  // 8. TODO(review-matakin): Siluet temaram Guru Kongzi hanya digunakan sebagai potret narasi
  // petuah edukatif non-playable, tidak pernah tampil sebagai karakter yang dapat dimainkan.
  createPixelTexture(scene, TEXTURE_KEYS.KONGZI_SILHOUETTE, 36, 44, (ctx) => {
    // Warm amber sanctuary halo behind silhouette
    fillEllipsePx(ctx, 18, 21, 14, 18, 'rgba(250, 204, 21, 0.14)');
    fillEllipsePx(ctx, 18, 21, 10, 14, 'rgba(254, 240, 138, 0.18)');
    // Classical scholar cap & serene head silhouette (no detailed facial features)
    rect(ctx, 14, 4, 8, 4, '#3d2a16');
    rect(ctx, 11, 7, 14, 2, '#5c401c');
    fillEllipsePx(ctx, 18, 13, 5.2, 5.2, '#291c0e');
    // Flowing sage beard silhouette
    rect(ctx, 15, 17, 6, 4, '#291c0e');
    rect(ctx, 16, 20, 4, 3, '#3b2814');
    // Classical wide-sleeved scholar robe & folded hands (respectful stance)
    rect(ctx, 8, 19, 20, 18, '#291c0e');
    rect(ctx, 6, 22, 24, 12, '#291c0e');
    rect(ctx, 10, 36, 16, 6, '#1f150a');
    // Subtle golden rim-light along cap, shoulders, and folded sleeves
    rect(ctx, 13, 4, 10, 1, P.goldMid);
    rect(ctx, 8, 19, 4, 2, P.goldMid);
    rect(ctx, 24, 19, 4, 2, P.goldMid);
    rect(ctx, 12, 25, 12, 2, P.goldShade);
    rect(ctx, 14, 27, 8, 2, '#8f590e');
  });

  // 9. Four Group-Member Story NPCs (32x32, 4-frame idle animations, distinct color palettes)
  const drawStoryCharacterFrame = (
    ctx: CanvasRenderingContext2D,
    frame: number,
    ox: number,
    oy: number,
    variant: 'eben' | 'nanda' | 'ardo' | 'natan',
  ): void => {
    const breathe = frame === 1 || frame === 2 ? -1 : 0;
    const sway = frame === 1 ? -1 : frame === 3 ? 1 : 0;
    const blink = frame === 3;

    // Ground contact shadow
    fillEllipsePx(ctx, ox + 16, oy + 29, 9.5, 2.4, P.shadowAlpha);

    if (variant === 'eben') {
      // Master Eben (Hero — Wilayah 1 / Seni Li): Emerald-jade Confucian scholar robe + bamboo scroll
      rect(ctx, ox + 10, oy + 25, 4, 3, '#1e293b');
      rect(ctx, ox + 18, oy + 25, 4, 3, '#1e293b');
      // Flowing ceremonial emerald robe
      rect(ctx, ox + 8, oy + 15 + breathe, 16, 11, '#065f46');
      rect(ctx, ox + 10, oy + 15 + breathe, 12, 10, '#10b981');
      rect(ctx, ox + 13, oy + 15 + breathe, 6, 10, '#d1fae5');
      // Golden ceremonial sash & jade pendant
      rect(ctx, ox + 8, oy + 19 + breathe, 16, 2, P.goldMid);
      rect(ctx, ox + 14, oy + 19 + breathe, 4, 4, P.goldLight);
      px(ctx, ox + 15, oy + 20 + breathe, '#34d399');
      // Wide sleeves + bamboo ritual scroll in right hand
      rect(ctx, ox + 5, oy + 16 + breathe, 4, 6, '#047857');
      rect(ctx, ox + 23, oy + 16 + breathe, 4, 6, '#047857');
      rect(ctx, ox + 24, oy + 14 + breathe + (frame === 2 ? -1 : 0), 4, 8, P.parchmentLight);
      rect(ctx, ox + 23, oy + 13 + breathe + (frame === 2 ? -1 : 0), 6, 2, P.goldMid);
      rect(ctx, ox + 23, oy + 21 + breathe + (frame === 2 ? -1 : 0), 6, 2, P.goldMid);
      // Warm head & gentle scholar expression
      rect(ctx, ox + 11, oy + 8 + breathe, 10, 7, '#f5d0b5');
      rect(ctx, ox + 10, oy + 7 + breathe, 12, 3, '#1e293b');
      if (blink) {
        rect(ctx, ox + 12, oy + 11 + breathe, 2, 1, P.outlineInk);
        rect(ctx, ox + 18, oy + 11 + breathe, 2, 1, P.outlineInk);
      } else {
        rect(ctx, ox + 12, oy + 10 + breathe, 2, 2, P.outlineInk);
        rect(ctx, ox + 18, oy + 10 + breathe, 2, 2, P.outlineInk);
        px(ctx, ox + 13, oy + 10 + breathe, P.white);
        px(ctx, ox + 19, oy + 10 + breathe, P.white);
      }
      rect(ctx, ox + 15, oy + 13 + breathe, 2, 1, '#c27b5c');
      // Traditional Guan scholar cap with golden pin
      rect(ctx, ox + 11, oy + 3 + breathe, 10, 5, '#0f172a');
      rect(ctx, ox + 12, oy + 4 + breathe, 8, 2, '#065f46');
      rect(ctx, ox + 10, oy + 6 + breathe, 12, 2, P.goldMid);
      rect(ctx, ox + 15, oy + 2 + breathe, 2, 3, P.goldSpec);
      applyPixelOutline(ctx, ox, oy, 32, 32, P.outlineTeal, 210);
      return;
    }

    if (variant === 'nanda') {
      // Master Nanda (Hero — Wilayah 2 / Yue & Yu): Imperial Rose-Magenta & Gold musician robe
      rect(ctx, ox + 10, oy + 25, 4, 3, '#4c0519');
      rect(ctx, ox + 18, oy + 25, 4, 3, '#4c0519');
      // Flowing golden music ribbon trailing behind shoulders
      rect(ctx, ox + 4, oy + 16 + breathe + sway, 4, 8, '#fde68a');
      rect(ctx, ox + 24, oy + 16 + breathe - sway, 4, 8, '#fde68a');
      // Layered rose-magenta hanfu robe
      rect(ctx, ox + 8, oy + 15 + breathe, 16, 11, '#9f1239');
      rect(ctx, ox + 10, oy + 15 + breathe, 12, 10, '#e11d48');
      rect(ctx, ox + 12, oy + 16 + breathe, 8, 9, '#fda4af');
      rect(ctx, ox + 8, oy + 18 + breathe, 16, 2, P.goldLight);
      rect(ctx, ox + 14, oy + 18 + breathe, 4, 3, P.goldSpec);
      // Sleeves + miniature jade chime/guqin emblem
      rect(ctx, ox + 5, oy + 15 + breathe, 4, 6, '#be123c');
      rect(ctx, ox + 23, oy + 15 + breathe, 4, 6, '#be123c');
      rect(ctx, ox + 24, oy + 19 + breathe, 3, 4, '#5eead4');
      px(ctx, ox + 25, oy + 18 + breathe, P.goldSpec);
      // Hair buns, gold floral hairpins & kind face
      rect(ctx, ox + 8, oy + 4 + breathe, 4, 4, '#1f1629');
      rect(ctx, ox + 20, oy + 4 + breathe, 4, 4, '#1f1629');
      rect(ctx, ox + 10, oy + 5 + breathe, 12, 5, '#1f1629');
      px(ctx, ox + 9, oy + 4 + breathe, P.goldSpec);
      px(ctx, ox + 22, oy + 4 + breathe, P.goldSpec);
      rect(ctx, ox + 13, oy + 4 + breathe, 6, 2, P.goldLight);
      rect(ctx, ox + 11, oy + 8 + breathe, 10, 7, '#f8d7be');
      if (blink) {
        rect(ctx, ox + 12, oy + 11 + breathe, 2, 1, P.outlineInk);
        rect(ctx, ox + 18, oy + 11 + breathe, 2, 1, P.outlineInk);
      } else {
        rect(ctx, ox + 12, oy + 10 + breathe, 2, 2, P.outlineInk);
        rect(ctx, ox + 18, oy + 10 + breathe, 2, 2, P.outlineInk);
        px(ctx, ox + 13, oy + 10 + breathe, P.white);
        px(ctx, ox + 19, oy + 10 + breathe, P.white);
      }
      px(ctx, ox + 11, oy + 12 + breathe, '#fb7185');
      px(ctx, ox + 20, oy + 12 + breathe, '#fb7185');
      rect(ctx, ox + 15, oy + 13 + breathe, 2, 1, '#be123c');
      applyPixelOutline(ctx, ox, oy, 32, 32, '#2b0914', 210);
      return;
    }

    if (variant === 'ardo') {
      // Master Ardo (Hero — Wilayah 3 / Cuju): Royal Sapphire-Blue & Amber-Gold athletic Cuju master
      rect(ctx, ox + 9, oy + 24, 5, 4, '#1e3a8a');
      rect(ctx, ox + 18, oy + 24, 5, 4, '#1e3a8a');
      // Athletic sapphire tunic & golden shoulder guards
      rect(ctx, ox + 8, oy + 14 + breathe, 16, 11, '#1d4ed8');
      rect(ctx, ox + 10, oy + 15 + breathe, 12, 9, '#3b82f6');
      rect(ctx, ox + 13, oy + 15 + breathe, 6, 8, '#93c5fd');
      rect(ctx, ox + 7, oy + 14 + breathe, 4, 3, P.goldMid);
      rect(ctx, ox + 21, oy + 14 + breathe, 4, 3, P.goldMid);
      rect(ctx, ox + 8, oy + 19 + breathe, 16, 2, P.goldLight);
      rect(ctx, ox + 14, oy + 19 + breathe, 4, 3, '#f59e0b');
      // Arms + Cuju leather ball emblem held at side
      rect(ctx, ox + 5, oy + 16 + breathe, 3, 6, '#1e40af');
      rect(ctx, ox + 24, oy + 16 + breathe, 3, 5, '#1e40af');
      fillEllipsePx(ctx, ox + 25, oy + 22 + breathe + (frame === 2 ? -1 : 0), 3, 3, '#d97706');
      px(ctx, ox + 25, oy + 21 + breathe + (frame === 2 ? -1 : 0), P.goldSpec);
      // Confident face + golden athletic headband with fluttering tail
      rect(ctx, ox + 11, oy + 7 + breathe, 10, 7, '#f5d0b5');
      rect(ctx, ox + 10, oy + 3 + breathe, 12, 5, '#0f172a');
      rect(ctx, ox + 13, oy + 1 + breathe, 6, 3, '#0f172a');
      rect(ctx, ox + 9, oy + 6 + breathe, 14, 2, P.goldLight);
      rect(ctx, ox + 23, oy + 6 + breathe + sway, 4, 2, P.goldMid);
      if (blink) {
        rect(ctx, ox + 12, oy + 10 + breathe, 2, 1, P.outlineInk);
        rect(ctx, ox + 18, oy + 10 + breathe, 2, 1, P.outlineInk);
      } else {
        rect(ctx, ox + 12, oy + 9 + breathe, 2, 2, P.outlineInk);
        rect(ctx, ox + 18, oy + 9 + breathe, 2, 2, P.outlineInk);
        px(ctx, ox + 13, oy + 9 + breathe, P.white);
        px(ctx, ox + 19, oy + 9 + breathe, P.white);
      }
      rect(ctx, ox + 14, oy + 12 + breathe, 4, 1, '#9a5a3a');
      applyPixelOutline(ctx, ox, oy, 32, 32, P.outlineInk, 210);
      return;
    }

    // Rival Natan (Villain — Wilayah 1 & Wilayah 4 / Depan Gerbang Naga): Dark Crimson-Obsidian & Scarlet Cape
    rect(ctx, ox + 9, oy + 24, 5, 4, '#18181b');
    rect(ctx, ox + 18, oy + 24, 5, 4, '#18181b');
    // Billowing crimson-scarlet villain cloak behind torso
    rect(ctx, ox + 4 + sway, oy + 14 + breathe, 24, 12, '#7f1d1d');
    rect(ctx, ox + 5 + sway, oy + 15 + breathe, 22, 10, '#991b1b');
    // Sharp high collar & dark obsidian armor-robe
    rect(ctx, ox + 8, oy + 14 + breathe, 16, 11, '#1e1b4b');
    rect(ctx, ox + 10, oy + 15 + breathe, 12, 9, '#312e81');
    rect(ctx, ox + 12, oy + 15 + breathe, 8, 4, '#dc2626');
    // Fiery amber-scarlet belt sash
    rect(ctx, ox + 8, oy + 19 + breathe, 16, 2, '#ef4444');
    rect(ctx, ox + 14, oy + 18 + breathe, 4, 4, '#f97316');
    px(ctx, ox + 15, oy + 19 + breathe, P.goldSpec);
    // High dramatic collar flanking head
    rect(ctx, ox + 7, oy + 11 + breathe, 4, 4, '#dc2626');
    rect(ctx, ox + 21, oy + 11 + breathe, 4, 4, '#dc2626');
    // Head + spiky dark rival hair + crimson headband + intense angled brows
    rect(ctx, ox + 11, oy + 7 + breathe, 10, 7, '#f1c6a8');
    rect(ctx, ox + 9, oy + 3 + breathe, 14, 5, '#09090b');
    rect(ctx, ox + 10, oy + 1 + breathe, 3, 3, '#18181b');
    rect(ctx, ox + 15, oy + 1 + breathe, 4, 3, '#18181b');
    rect(ctx, ox + 20, oy + 2 + breathe, 3, 3, '#18181b');
    rect(ctx, ox + 9, oy + 6 + breathe, 14, 2, '#dc2626');
    px(ctx, ox + 15, oy + 6 + breathe, '#f97316');
    // Sharp furrowed rival eyebrows & glowing amber eyes
    rect(ctx, ox + 11, oy + 9 + breathe, 4, 1, '#09090b');
    rect(ctx, ox + 17, oy + 9 + breathe, 4, 1, '#09090b');
    rect(ctx, ox + 12, oy + 10 + breathe, 2, 2, '#b91c1c');
    rect(ctx, ox + 18, oy + 10 + breathe, 2, 2, '#b91c1c');
    px(ctx, ox + 13, oy + 10 + breathe, '#fde047');
    px(ctx, ox + 19, oy + 10 + breathe, '#fde047');
    rect(ctx, ox + 14, oy + 12 + breathe, 4, 1, '#7f1d1d');
    applyPixelOutline(ctx, ox, oy, 32, 32, '#140507', 210);
  };

  createPixelSpritesheet(
    scene,
    SHEET_KEYS.MASTER_EBEN,
    32,
    32,
    4,
    (ctx, f, ox, oy) => drawStoryCharacterFrame(ctx, f, ox, oy, 'eben'),
    TEXTURE_KEYS.MASTER_EBEN,
    0,
  );
  createPixelSpritesheet(
    scene,
    SHEET_KEYS.MASTER_NANDA,
    32,
    32,
    4,
    (ctx, f, ox, oy) => drawStoryCharacterFrame(ctx, f, ox, oy, 'nanda'),
    TEXTURE_KEYS.MASTER_NANDA,
    0,
  );
  createPixelSpritesheet(
    scene,
    SHEET_KEYS.MASTER_ARDO,
    32,
    32,
    4,
    (ctx, f, ox, oy) => drawStoryCharacterFrame(ctx, f, ox, oy, 'ardo'),
    TEXTURE_KEYS.MASTER_ARDO,
    0,
  );
  createPixelSpritesheet(
    scene,
    SHEET_KEYS.RIVAL_NATAN,
    32,
    32,
    4,
    (ctx, f, ox, oy) => drawStoryCharacterFrame(ctx, f, ox, oy, 'natan'),
    TEXTURE_KEYS.RIVAL_NATAN,
    0,
  );
}
