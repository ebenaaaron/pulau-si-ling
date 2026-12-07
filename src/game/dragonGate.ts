import type { TileCoord } from './islandMapData.js';
import { VIRTUE_ORDER, type VirtueId } from './virtues.js';

export type PlayerForm = 'koi' | 'dragon';

// Grand Dragon Gate (Gerbang Naga / Longmen) at the northern crest of Kuil-Akademi (Wilayah Qilin).
export const DRAGON_GATE_TILE: TileCoord = { col: 47, row: 3 };

// Walkable marble terrace tiles immediately in front of / entering the Dragon Gate threshold.
export const DRAGON_GATE_ENTRY_TILES: readonly TileCoord[] = [
  { col: 46, row: 3 },
  { col: 47, row: 3 },
  { col: 48, row: 3 },
];

// Safe return tile on the Kuil-Akademi upper terrace after viewing the Dragon Gate ending,
// positioned below the gate so Xiao Li does not immediately re-trigger the ending.
export const DRAGON_GATE_RETURN_TILE: TileCoord = { col: 47, row: 5 };

export function getMissingVirtues(earnedVirtues: readonly VirtueId[]): readonly VirtueId[] {
  const earnedSet = new Set<VirtueId>(earnedVirtues);
  return VIRTUE_ORDER.filter((virtue) => !earnedSet.has(virtue));
}

export function isDragonGateUnlocked(earnedVirtues: readonly VirtueId[]): boolean {
  return getMissingVirtues(earnedVirtues).length === 0;
}

export function isDragonGateThresholdTile(col: number, row: number): boolean {
  return DRAGON_GATE_ENTRY_TILES.some((tile) => tile.col === col && tile.row === row);
}
