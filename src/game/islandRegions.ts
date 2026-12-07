export type RegionId = 'naga' | 'fenghuang' | 'gui' | 'qilin';

export type CardinalDirection = 'north' | 'south' | 'east' | 'west';

export interface RegionBounds {
  readonly minCol: number;
  readonly maxCol: number;
  readonly minRow: number;
  readonly maxRow: number;
}

export interface RegionPalette {
  readonly panelBg: number;
  readonly borderColor: number;
  readonly accentColor: number;
  readonly accentText: string;
  readonly subText: string;
  readonly minimapFill: number;
  readonly minimapActiveStroke: number;
}

export interface RegionDefinition {
  readonly id: RegionId;
  readonly bounds: RegionBounds;
  readonly palette: RegionPalette;
  readonly neighbors: Readonly<Partial<Record<CardinalDirection, RegionId>>>;
}

export interface RegionTransition {
  readonly changed: boolean;
  readonly from: RegionId | null;
  readonly to: RegionId;
}

export const REGION_TILE_WIDTH = 32;
export const REGION_TILE_HEIGHT = 22;
export const ISLAND_TOTAL_COLS = REGION_TILE_WIDTH * 2;
export const ISLAND_TOTAL_ROWS = REGION_TILE_HEIGHT * 2;

export const REGION_ORDER: readonly RegionId[] = ['naga', 'fenghuang', 'gui', 'qilin'];

export const REGION_DEFINITIONS: Readonly<Record<RegionId, RegionDefinition>> = {
  naga: {
    id: 'naga',
    bounds: {
      minCol: 0,
      maxCol: REGION_TILE_WIDTH - 1,
      minRow: 0,
      maxRow: REGION_TILE_HEIGHT - 1,
    },
    palette: {
      panelBg: 0x102930,
      borderColor: 0x35b89a,
      accentColor: 0x35d49a,
      accentText: '#5eead4',
      subText: '#9bc4b8',
      minimapFill: 0x267558,
      minimapActiveStroke: 0x5eead4,
    },
    neighbors: {
      east: 'qilin',
      south: 'gui',
    },
  },
  qilin: {
    id: 'qilin',
    bounds: {
      minCol: REGION_TILE_WIDTH,
      maxCol: ISLAND_TOTAL_COLS - 1,
      minRow: 0,
      maxRow: REGION_TILE_HEIGHT - 1,
    },
    palette: {
      panelBg: 0x2d2514,
      borderColor: 0xe6b84c,
      accentColor: 0xfef3c7,
      accentText: '#fde68a',
      subText: '#e5d5b0',
      minimapFill: 0xc99c38,
      minimapActiveStroke: 0xfffbeb,
    },
    neighbors: {
      west: 'naga',
      south: 'fenghuang',
    },
  },
  gui: {
    id: 'gui',
    bounds: {
      minCol: 0,
      maxCol: REGION_TILE_WIDTH - 1,
      minRow: REGION_TILE_HEIGHT,
      maxRow: ISLAND_TOTAL_ROWS - 1,
    },
    palette: {
      panelBg: 0x1a1326,
      borderColor: 0x9359d6,
      accentColor: 0xc084fc,
      accentText: '#d8b4fe',
      subText: '#b8a5cf',
      minimapFill: 0x3b2654,
      minimapActiveStroke: 0xd8b4fe,
    },
    neighbors: {
      north: 'naga',
      east: 'fenghuang',
    },
  },
  fenghuang: {
    id: 'fenghuang',
    bounds: {
      minCol: REGION_TILE_WIDTH,
      maxCol: ISLAND_TOTAL_COLS - 1,
      minRow: REGION_TILE_HEIGHT,
      maxRow: ISLAND_TOTAL_ROWS - 1,
    },
    palette: {
      panelBg: 0x301417,
      borderColor: 0xe05252,
      accentColor: 0xf4c95d,
      accentText: '#fca5a5',
      subText: '#e6c2a8',
      minimapFill: 0xa63434,
      minimapActiveStroke: 0xf4c95d,
    },
    neighbors: {
      north: 'qilin',
      west: 'gui',
    },
  },
};

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  const floored = Math.floor(value);
  if (floored < min) {
    return min;
  }
  if (floored > max) {
    return max;
  }
  return floored;
}

export function detectRegionByTile(col: number, row: number): RegionId {
  const safeCol = clampInt(col, 0, ISLAND_TOTAL_COLS - 1);
  const safeRow = clampInt(row, 0, ISLAND_TOTAL_ROWS - 1);

  const isEast = safeCol >= REGION_TILE_WIDTH;
  const isSouth = safeRow >= REGION_TILE_HEIGHT;

  if (!isEast && !isSouth) {
    return 'naga';
  }
  if (isEast && !isSouth) {
    return 'qilin';
  }
  if (!isEast && isSouth) {
    return 'gui';
  }
  return 'fenghuang';
}

export function detectRegionByWorldPos(
  x: number,
  y: number,
  tileSize = 32,
): RegionId {
  const safeTileSize = tileSize > 0 ? tileSize : 32;
  return detectRegionByTile(x / safeTileSize, y / safeTileSize);
}

export function evaluateRegionTransition(
  previous: RegionId | null,
  next: RegionId,
): RegionTransition {
  return {
    changed: previous !== next,
    from: previous,
    to: next,
  };
}

export function getRegionNeighbors(
  regionId: RegionId,
): readonly { readonly direction: CardinalDirection; readonly regionId: RegionId }[] {
  const order: readonly CardinalDirection[] = ['north', 'east', 'south', 'west'];
  const neighbors = REGION_DEFINITIONS[regionId].neighbors;
  const entries: { readonly direction: CardinalDirection; readonly regionId: RegionId }[] = [];

  for (const direction of order) {
    const target = neighbors[direction];
    if (target) {
      entries.push({ direction, regionId: target });
    }
  }

  return entries;
}
