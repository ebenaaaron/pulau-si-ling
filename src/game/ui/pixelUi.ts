import type Phaser from 'phaser';

export type PixelPanelTheme = 'wood' | 'scroll' | 'jade' | 'crimson' | 'plum' | 'gold' | 'slate';

interface PanelColors {
  readonly outerStroke: number;
  readonly frameFill: number;
  readonly innerFill: number;
  readonly innerHighlight: number;
  readonly innerShadow: number;
  readonly rivet: number;
}

const PANEL_THEMES: Readonly<Record<PixelPanelTheme, PanelColors>> = {
  wood: {
    outerStroke: 0x241106,
    frameFill: 0x5c3014,
    innerFill: 0x7c4620,
    innerHighlight: 0xdca454,
    innerShadow: 0x3b1e0a,
    rivet: 0xfde047,
  },
  scroll: {
    outerStroke: 0x241307,
    frameFill: 0x6b3a18,
    innerFill: 0x162229,
    innerHighlight: 0xe6b84c,
    innerShadow: 0x0b141a,
    rivet: 0xfef08a,
  },
  jade: {
    outerStroke: 0x081a20,
    frameFill: 0x154047,
    innerFill: 0x0f272e,
    innerHighlight: 0x35b89a,
    innerShadow: 0x09181c,
    rivet: 0xf4c95d,
  },
  crimson: {
    outerStroke: 0x21080a,
    frameFill: 0x6b1c20,
    innerFill: 0x240f13,
    innerHighlight: 0xf4c95d,
    innerShadow: 0x140709,
    rivet: 0xfef08a,
  },
  plum: {
    outerStroke: 0x100a1c,
    frameFill: 0x452b63,
    innerFill: 0x191226,
    innerHighlight: 0xc084fc,
    innerShadow: 0x0f0a17,
    rivet: 0xfde68a,
  },
  gold: {
    outerStroke: 0x291705,
    frameFill: 0x785016,
    innerFill: 0x241c0f,
    innerHighlight: 0xf4c95d,
    innerShadow: 0x140e06,
    rivet: 0xfffbeb,
  },
  slate: {
    outerStroke: 0x09131c,
    frameFill: 0x2c4a5c,
    innerFill: 0x111e26,
    innerHighlight: 0x7dd3fc,
    innerShadow: 0x0a1217,
    rivet: 0xfde047,
  },
};

/**
 * Draws a crisp 16-bit double-bevel wood/scroll frame onto a Phaser Graphics object
 * centered at `(cx, cy)` with pixel-aligned brass corner studs and optional scroll rollers.
 */
export function drawPixelPanelFrame(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  width: number,
  height: number,
  theme: PixelPanelTheme = 'scroll',
  options?: {
    readonly alpha?: number;
    readonly withRollers?: boolean;
    readonly withShadow?: boolean;
  },
): void {
  const colors = PANEL_THEMES[theme];
  const alpha = options?.alpha ?? 0.96;
  const x = Math.round(cx - width / 2);
  const y = Math.round(cy - height / 2);
  const w = Math.round(width);
  const h = Math.round(height);

  if (options?.withShadow !== false) {
    g.fillStyle(0x060b10, 0.42);
    g.fillRect(x + 3, y + 4, w, h);
  }

  // Optional traditional side wooden scroll rollers
  if (options?.withRollers) {
    const rollerH = h + 8;
    const rollerY = y - 4;
    for (const rx of [x - 7, x + w - 3]) {
      g.fillStyle(colors.outerStroke, 1);
      g.fillRect(rx - 1, rollerY - 1, 12, rollerH + 2);
      g.fillStyle(0x5c3014, 1);
      g.fillRect(rx, rollerY, 10, rollerH);
      g.fillStyle(0x9c5a2b, 1);
      g.fillRect(rx + 2, rollerY + 2, 3, rollerH - 4);
      // Golden scroll roller caps
      g.fillStyle(0xeab308, 1);
      g.fillRect(rx - 1, rollerY - 2, 12, 4);
      g.fillRect(rx - 1, rollerY + rollerH - 2, 12, 4);
      g.fillStyle(0xfef08a, 1);
      g.fillRect(rx + 1, rollerY - 1, 5, 2);
      g.fillRect(rx + 1, rollerY + rollerH - 1, 5, 2);
    }
  }

  // Outer 1px pixel dark outline + bevel wood/metal frame
  g.fillStyle(colors.outerStroke, 1);
  g.fillRect(x, y, w, h);

  g.fillStyle(colors.frameFill, 1);
  g.fillRect(x + 1, y + 1, w - 2, h - 2);

  // Top & left bright bevel highlight
  g.fillStyle(colors.innerHighlight, 0.92);
  g.fillRect(x + 2, y + 2, w - 4, 2);
  g.fillRect(x + 2, y + 2, 2, h - 4);

  // Bottom & right deep bevel shadow
  g.fillStyle(colors.innerShadow, 0.92);
  g.fillRect(x + 2, y + h - 4, w - 4, 2);
  g.fillRect(x + w - 4, y + 2, 2, h - 4);

  // Recessed interior panel fill
  g.fillStyle(colors.innerFill, alpha);
  g.fillRect(x + 4, y + 4, w - 8, h - 8);

  // Crisp inner accent hairline
  g.lineStyle(1, colors.innerHighlight, 0.5);
  g.strokeRect(x + 4.5, y + 4.5, w - 9, h - 9);

  // 4 pixel brass corner studs
  const inset = 6;
  g.fillStyle(colors.rivet, 1);
  g.fillRect(x + inset, y + inset, 3, 3);
  g.fillRect(x + w - inset - 3, y + inset, 3, 3);
  g.fillRect(x + inset, y + h - inset - 3, 3, 3);
  g.fillRect(x + w - inset - 3, y + h - inset - 3, 3, 3);
}

/**
 * Helper that creates a Graphics object already populated with a 16-bit panel frame,
 * convenient for adding directly into Phaser Containers (result cards, modals, dialogs).
 */
export function createPixelPanelGraphics(
  scene: Phaser.Scene,
  cx: number,
  cy: number,
  width: number,
  height: number,
  theme: PixelPanelTheme = 'scroll',
  options?: {
    readonly alpha?: number;
    readonly withRollers?: boolean;
    readonly withShadow?: boolean;
  },
): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  drawPixelPanelFrame(g, cx, cy, width, height, theme, options);
  return g;
}
