import Phaser from 'phaser';

export type PixelDrawFn = (ctx: CanvasRenderingContext2D) => void;
export type PixelFrameDrawFn = (
  ctx: CanvasRenderingContext2D,
  frameIndex: number,
  ox: number,
  oy: number,
) => void;

/**
 * Creates a crisp single-frame pixel-art CanvasTexture with NEAREST filtering
 * and disabled smoothing.
 */
export function createPixelTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: PixelDrawFn,
): void {
  if (scene.textures.exists(key)) {
    return;
  }
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) {
    return;
  }
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, width, height);
  draw(ctx);
  texture.refresh();
  texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
}

/**
 * Creates a horizontal multi-frame pixel-art spritesheet inside a Phaser CanvasTexture,
 * registering numbered frames `0..frameCount-1` and setting `NEAREST` filtering.
 * Optionally copies frame 0 into `portraitKey` so static portraits/icons always stay
 * cleanly single-frame.
 */
export function createPixelSpritesheet(
  scene: Phaser.Scene,
  sheetKey: string,
  frameWidth: number,
  frameHeight: number,
  frameCount: number,
  drawFrame: PixelFrameDrawFn,
  portraitKey?: string,
  portraitFrameIndex = 0,
): void {
  if (!scene.textures.exists(sheetKey)) {
    const totalW = frameWidth * frameCount;
    const texture = scene.textures.createCanvas(sheetKey, totalW, frameHeight);
    if (texture) {
      const ctx = texture.getContext();
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, totalW, frameHeight);

      for (let i = 0; i < frameCount; i += 1) {
        const ox = i * frameWidth;
        ctx.save();
        ctx.beginPath();
        ctx.rect(ox, 0, frameWidth, frameHeight);
        ctx.clip();
        drawFrame(ctx, i, ox, 0);
        ctx.restore();
      }

      texture.refresh();
      for (let i = 0; i < frameCount; i += 1) {
        texture.add(i, 0, i * frameWidth, 0, frameWidth, frameHeight);
      }
      texture.firstFrame = '0';
      texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
  }

  if (portraitKey && !scene.textures.exists(portraitKey)) {
    createPixelTexture(scene, portraitKey, frameWidth, frameHeight, (ctx) => {
      drawFrame(ctx, portraitFrameIndex, 0, 0);
    });
  }
}

/** Plot a single integer pixel. */
export function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1);
}

/** Fill a crisp integer-aligned rectangle. */
export function rect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  if (w <= 0 || h <= 0) {
    return;
  }
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

/** Fill a 1px crisp pixel border around a rectangle. */
export function strokeRectPx(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iw = Math.floor(w);
  const ih = Math.floor(h);
  ctx.fillStyle = color;
  ctx.fillRect(ix, iy, iw, 1);
  ctx.fillRect(ix, iy + ih - 1, iw, 1);
  ctx.fillRect(ix, iy, 1, ih);
  ctx.fillRect(ix + iw - 1, iy, 1, ih);
}

/** Draw a 2x2 Bayer checkerboard dithered rectangle for classic 16-bit shading transitions. */
export function ditherRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  colorA: string,
  colorB?: string,
  parity = 0,
): void {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iw = Math.floor(w);
  const ih = Math.floor(h);
  for (let py = 0; py < ih; py += 1) {
    for (let pxPos = 0; pxPos < iw; pxPos += 1) {
      const check = ((ix + pxPos + iy + py) & 1) === (parity & 1);
      if (check) {
        ctx.fillStyle = colorA;
        ctx.fillRect(ix + pxPos, iy + py, 1, 1);
      } else if (colorB) {
        ctx.fillStyle = colorB;
        ctx.fillRect(ix + pxPos, iy + py, 1, 1);
      }
    }
  }
}

/** Draw a crisp Bresenham pixel line (zero antialiasing). */
export function linePx(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
): void {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;
  ctx.fillStyle = color;

  while (true) {
    ctx.fillRect(ix0, iy0, 1, 1);
    if (ix0 === ix1 && iy0 === iy1) {
      break;
    }
    const e2 = err * 2;
    if (e2 > -dy) {
      err -= dy;
      ix0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      iy0 += sy;
    }
  }
}

/** Fill an integer pixel ellipse with zero antialiasing. */
export function fillEllipsePx(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
): void {
  const irx = Math.max(0.5, rx);
  const iry = Math.max(0.5, ry);
  const minX = Math.floor(cx - irx);
  const maxX = Math.ceil(cx + irx);
  const minY = Math.floor(cy - iry);
  const maxY = Math.ceil(cy + iry);
  ctx.fillStyle = color;

  for (let y = minY; y <= maxY; y += 1) {
    const ny = (y + 0.5 - cy) / iry;
    const ny2 = ny * ny;
    if (ny2 > 1) {
      continue;
    }
    for (let x = minX; x <= maxX; x += 1) {
      const nx = (x + 0.5 - cx) / irx;
      if (nx * nx + ny2 <= 1) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

/** Stroke a 1px crisp pixel ellipse ring. */
export function strokeEllipsePx(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
): void {
  const irx = Math.max(1, rx);
  const iry = Math.max(1, ry);
  const minX = Math.floor(cx - irx) - 1;
  const maxX = Math.ceil(cx + irx) + 1;
  const minY = Math.floor(cy - iry) - 1;
  const maxY = Math.ceil(cy + iry) + 1;
  ctx.fillStyle = color;

  const inside = (x: number, y: number): boolean => {
    const nx = (x + 0.5 - cx) / irx;
    const ny = (y + 0.5 - cy) / iry;
    return nx * nx + ny * ny <= 1;
  };

  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      if (
        inside(x, y) &&
        (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1))
      ) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

/** Draw a palette-indexed ASCII pixel-art matrix at `(ox, oy)`. `.` or space = transparent. */
export function drawPixelGrid(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  rows: readonly string[],
  palette: Readonly<Record<string, string>>,
  scale = 1,
): void {
  for (let r = 0; r < rows.length; r += 1) {
    const row = rows[r];
    for (let c = 0; c < row.length; c += 1) {
      const ch = row[c];
      if (ch === '.' || ch === ' ') {
        continue;
      }
      const color = palette[ch];
      if (!color) {
        continue;
      }
      ctx.fillStyle = color;
      ctx.fillRect(ox + c * scale, oy + r * scale, scale, scale);
    }
  }
}

/**
 * Adds a crisp 1px dark colored pixel-art contour around opaque pixels inside a region.
 * Preserves semi-transparent ground shadows/glows (alpha < 180) untouched so outlines stay sharp!
 */
export function applyPixelOutline(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  width: number,
  height: number,
  outlineHex: string,
  alphaThreshold = 190,
): void {
  const img = ctx.getImageData(ox, oy, width, height);
  const data = img.data;
  const rOut = Number.parseInt(outlineHex.slice(1, 3), 16);
  const gOut = Number.parseInt(outlineHex.slice(3, 5), 16);
  const bOut = Number.parseInt(outlineHex.slice(5, 7), 16);

  const isOpaque = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= width || y >= height) {
      return false;
    }
    return data[(y * width + x) * 4 + 3] >= alphaThreshold;
  };

  const toOutline: number[] = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      if (data[idx + 3] >= alphaThreshold) {
        continue;
      }
      if (
        isOpaque(x - 1, y) ||
        isOpaque(x + 1, y) ||
        isOpaque(x, y - 1) ||
        isOpaque(x, y + 1)
      ) {
        toOutline.push(idx);
      }
    }
  }

  for (const idx of toOutline) {
    data[idx] = rOut;
    data[idx + 1] = gOut;
    data[idx + 2] = bOut;
    data[idx + 3] = 255;
  }

  ctx.putImageData(img, ox, oy);
}
