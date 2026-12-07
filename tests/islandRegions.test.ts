import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import {
  BONUS_MINIGAME_SPOTS,
  ISLAND_MAP_COLS,
  ISLAND_MAP_HEIGHT_TILES,
  ISLAND_MAP_ROWS,
  ISLAND_NPCS,
  MINIGAME_PLACEHOLDERS,
  PLAYABLE_MINIGAME_SPOTS,
  PLAYER_SPAWN_TILE,
  VALID_TILE_CODES,
  isWalkableTile,
  type IslandTileCode,
  type TileCoord,
} from '../src/game/islandMapData.js';
import {
  ISLAND_TOTAL_COLS,
  ISLAND_TOTAL_ROWS,
  REGION_DEFINITIONS,
  REGION_ORDER,
  REGION_TILE_HEIGHT,
  REGION_TILE_WIDTH,
  detectRegionByTile,
  detectRegionByWorldPos,
  evaluateRegionTransition,
  getRegionNeighbors,
  type RegionId,
} from '../src/game/islandRegions.js';
import { NPC_INTERACT_RADIUS, TILE_SIZE } from '../src/game/config.js';
import {
  DRAGON_GATE_RETURN_TILE,
  DRAGON_GATE_TILE,
} from '../src/game/dragonGate.js';
import {
  ELDER_KOI_NPC,
  ISLAND_BUILDINGS,
  ISLAND_COLLECTIBLES,
  ISLAND_LANDMARK_PROPS,
  ISLAND_RESIDENTS,
  ISLAND_SIGNPOSTS,
  ISLAND_STELES,
  REGION_FAST_TRAVEL_TARGETS,
  SECRET_AREAS,
  SISHU_BOOKS,
  detectSecretAreaAtTile,
  isProtectedCorridorTile,
} from '../src/game/islandWorldData.js';

function tileKey(col: number, row: number): string {
  return `${col},${row}`;
}

function collectReachableTiles(start: TileCoord, blockedTiles: Set<string>): Set<string> {
  const visited = new Set<string>();
  const queue: TileCoord[] = [start];
  visited.add(tileKey(start.col, start.row));

  const dirs = [
    { dc: 1, dr: 0 },
    { dc: -1, dr: 0 },
    { dc: 0, dr: 1 },
    { dc: 0, dr: -1 },
  ];

  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const dir of dirs) {
      const nc = current.col + dir.dc;
      const nr = current.row + dir.dr;
      const key = tileKey(nc, nr);
      if (visited.has(key) || blockedTiles.has(key)) {
        continue;
      }
      if (!isWalkableTile(nc, nr)) {
        continue;
      }
      visited.add(key);
      queue.push({ col: nc, row: nr });
    }
  }

  return visited;
}

describe('Island region detection & transitions', () => {
  it('detects all four regions accurately by tile coordinates including exact boundaries', () => {
    // Naga (top-left: 0..31, 0..21)
    assert.equal(detectRegionByTile(0, 0), 'naga');
    assert.equal(detectRegionByTile(PLAYER_SPAWN_TILE.col, PLAYER_SPAWN_TILE.row), 'naga');
    assert.equal(detectRegionByTile(REGION_TILE_WIDTH - 1, REGION_TILE_HEIGHT - 1), 'naga');

    // Qilin (top-right: 32..63, 0..21)
    assert.equal(detectRegionByTile(REGION_TILE_WIDTH, 0), 'qilin');
    assert.equal(detectRegionByTile(REGION_TILE_WIDTH, REGION_TILE_HEIGHT - 1), 'qilin');
    assert.equal(detectRegionByTile(ISLAND_TOTAL_COLS - 1, 11), 'qilin');

    // Gui (bottom-left: 0..31, 22..43)
    assert.equal(detectRegionByTile(0, REGION_TILE_HEIGHT), 'gui');
    assert.equal(detectRegionByTile(REGION_TILE_WIDTH - 1, REGION_TILE_HEIGHT), 'gui');
    assert.equal(detectRegionByTile(15, ISLAND_TOTAL_ROWS - 1), 'gui');

    // Fenghuang (bottom-right: 32..63, 22..43)
    assert.equal(detectRegionByTile(REGION_TILE_WIDTH, REGION_TILE_HEIGHT), 'fenghuang');
    assert.equal(detectRegionByTile(ISLAND_TOTAL_COLS - 1, ISLAND_TOTAL_ROWS - 1), 'fenghuang');
  });

  it('clamps out-of-bounds or invalid coordinates safely to the nearest region', () => {
    assert.equal(detectRegionByTile(-10, -5), 'naga');
    assert.equal(detectRegionByTile(999, -2), 'qilin');
    assert.equal(detectRegionByTile(-4, 999), 'gui');
    assert.equal(detectRegionByTile(999, 999), 'fenghuang');
    assert.equal(detectRegionByTile(Number.NaN, Number.NaN), 'naga');
  });

  it('detects regions correctly from pixel world positions', () => {
    const tileSize = 32;
    assert.equal(detectRegionByWorldPos(5 * tileSize + 16, 11 * tileSize + 16, tileSize), 'naga');
    assert.equal(
      detectRegionByWorldPos(31 * tileSize + 31.9, 11 * tileSize + 16, tileSize),
      'naga',
    );
    assert.equal(
      detectRegionByWorldPos(32 * tileSize + 0.1, 11 * tileSize + 16, tileSize),
      'qilin',
    );
    assert.equal(
      detectRegionByWorldPos(21 * tileSize + 16, 22 * tileSize + 16, tileSize),
      'gui',
    );
    assert.equal(
      detectRegionByWorldPos(47 * tileSize + 16, 31 * tileSize + 16, tileSize),
      'fenghuang',
    );
  });

  it('evaluates region transitions cleanly without firing duplicates inside the same region', () => {
    const initial = evaluateRegionTransition(null, 'naga');
    assert.deepEqual(initial, { changed: true, from: null, to: 'naga' });

    const staying = evaluateRegionTransition('naga', 'naga');
    assert.deepEqual(staying, { changed: false, from: 'naga', to: 'naga' });

    const crossing = evaluateRegionTransition('naga', 'qilin');
    assert.deepEqual(crossing, { changed: true, from: 'naga', to: 'qilin' });

    const loopBack = evaluateRegionTransition('gui', 'naga');
    assert.deepEqual(loopBack, { changed: true, from: 'gui', to: 'naga' });
  });

  it('defines bidirectional cardinal neighbor links connecting all four regions', () => {
    const opposite = {
      north: 'south',
      south: 'north',
      east: 'west',
      west: 'east',
    } as const;

    for (const regionId of REGION_ORDER) {
      const neighbors = getRegionNeighbors(regionId);
      assert.equal(neighbors.length, 2, `${regionId} should connect to 2 adjacent regions`);
      for (const link of neighbors) {
        const back = REGION_DEFINITIONS[link.regionId].neighbors[opposite[link.direction]];
        assert.equal(back, regionId);
      }
    }
  });
});

describe('Expanded 64x44 Pulau Si Ling map integrity & walkability', () => {
  it('has exact 64x44 dimensions and only valid tile codes', () => {
    assert.equal(ISLAND_MAP_ROWS.length, ISLAND_MAP_HEIGHT_TILES);
    assert.equal(ISLAND_MAP_HEIGHT_TILES, 44);
    assert.equal(ISLAND_MAP_COLS, 64);

    for (let row = 0; row < ISLAND_MAP_ROWS.length; row += 1) {
      assert.equal(
        ISLAND_MAP_ROWS[row].length,
        ISLAND_MAP_COLS,
        `Row ${row} must have length ${ISLAND_MAP_COLS}`,
      );
      for (let col = 0; col < ISLAND_MAP_ROWS[row].length; col += 1) {
        const code = ISLAND_MAP_ROWS[row][col] as IslandTileCode;
        assert.ok(VALID_TILE_CODES.has(code), `Unknown tile '${code}' at (${col},${row})`);
      }
    }
  });

  it('allows Xiao Li to walk from spawn into all 4 regions, all NPCs, and all placeholders', () => {
    assert.ok(
      isWalkableTile(PLAYER_SPAWN_TILE.col, PLAYER_SPAWN_TILE.row),
      'Player spawn tile must be walkable',
    );

    const occupiedEntityTiles = new Set<string>();
    for (const npc of ISLAND_NPCS) {
      occupiedEntityTiles.add(tileKey(npc.tile.col, npc.tile.row));
      assert.equal(
        detectRegionByTile(npc.tile.col, npc.tile.row),
        npc.regionId,
        `NPC ${npc.id} must lie inside its declared region ${npc.regionId}`,
      );
      assert.ok(
        isWalkableTile(npc.tile.col, npc.tile.row),
        `NPC ${npc.id} must stand on a walkable ground tile`,
      );
    }

    for (const spot of PLAYABLE_MINIGAME_SPOTS) {
      occupiedEntityTiles.add(tileKey(spot.tile.col, spot.tile.row));
      assert.equal(
        detectRegionByTile(spot.tile.col, spot.tile.row),
        spot.regionId,
        `Playable spot ${spot.id} must lie inside its declared region ${spot.regionId}`,
      );
      assert.ok(
        isWalkableTile(spot.tile.col, spot.tile.row),
        `Playable spot ${spot.id} must sit on a walkable ground tile`,
      );
    }

    for (const spot of MINIGAME_PLACEHOLDERS) {
      occupiedEntityTiles.add(tileKey(spot.tile.col, spot.tile.row));
      assert.equal(
        detectRegionByTile(spot.tile.col, spot.tile.row),
        spot.regionId,
        `Placeholder ${spot.id} must lie inside its declared region ${spot.regionId}`,
      );
      assert.ok(
        isWalkableTile(spot.tile.col, spot.tile.row),
        `Placeholder ${spot.id} must sit on a walkable ground tile`,
      );
    }

    const reachable = collectReachableTiles(PLAYER_SPAWN_TILE, occupiedEntityTiles);
    const reachedRegions = new Set<RegionId>();
    for (const key of reachable) {
      const [colStr, rowStr] = key.split(',');
      reachedRegions.add(detectRegionByTile(Number(colStr), Number(rowStr)));
    }

    for (const regionId of REGION_ORDER) {
      assert.ok(
        reachedRegions.has(regionId),
        `Xiao Li must be able to walk into region '${regionId}'`,
      );
    }

    const isAdjacentReachable = (tile: TileCoord): boolean =>
      reachable.has(tileKey(tile.col + 1, tile.row)) ||
      reachable.has(tileKey(tile.col - 1, tile.row)) ||
      reachable.has(tileKey(tile.col, tile.row + 1)) ||
      reachable.has(tileKey(tile.col, tile.row - 1));

    for (const npc of ISLAND_NPCS) {
      assert.ok(
        isAdjacentReachable(npc.tile),
        `NPC ${npc.id} at (${npc.tile.col},${npc.tile.row}) must be reachable to interact`,
      );
    }

    for (const spot of PLAYABLE_MINIGAME_SPOTS) {
      assert.ok(
        isAdjacentReachable(spot.tile),
        `Playable spot ${spot.id} at (${spot.tile.col},${spot.tile.row}) must be reachable`,
      );
    }

    for (const spot of MINIGAME_PLACEHOLDERS) {
      assert.ok(
        isAdjacentReachable(spot.tile),
        `Placeholder ${spot.id} at (${spot.tile.col},${spot.tile.row}) must be reachable`,
      );
    }
  });

  it('keeps main road corridors, gates, and mini-game entrances free of solid living-world props and ensures all new interactables & collectibles are reachable', () => {
    const blockedTiles = new Set<string>();

    for (const npc of ISLAND_NPCS) {
      blockedTiles.add(tileKey(npc.tile.col, npc.tile.row));
    }
    for (const spot of PLAYABLE_MINIGAME_SPOTS) {
      blockedTiles.add(tileKey(spot.tile.col, spot.tile.row));
    }
    for (const spot of BONUS_MINIGAME_SPOTS) {
      assert.equal(
        detectRegionByTile(spot.tile.col, spot.tile.row),
        spot.regionId,
        `Bonus spot ${spot.id} must lie inside region ${spot.regionId}`,
      );
      assert.ok(
        isWalkableTile(spot.tile.col, spot.tile.row),
        `Bonus spot ${spot.id} must sit on a walkable ground tile`,
      );
      blockedTiles.add(tileKey(spot.tile.col, spot.tile.row));
    }
    for (const spot of MINIGAME_PLACEHOLDERS) {
      blockedTiles.add(tileKey(spot.tile.col, spot.tile.row));
    }

    // Validate solid landmark props never block protected corridors or occupy non-walkable mismatched tiles
    for (const prop of ISLAND_LANDMARK_PROPS) {
      assert.equal(
        detectRegionByTile(prop.tile.col, prop.tile.row),
        prop.regionId,
        `Landmark prop ${prop.id} must lie inside region ${prop.regionId}`,
      );
      if (prop.solid) {
        assert.equal(
          isProtectedCorridorTile(prop.tile.col, prop.tile.row),
          false,
          `Solid landmark prop ${prop.id} at (${prop.tile.col},${prop.tile.row}) must NOT block main road/gate/mini-game corridor`,
        );
        assert.ok(
          isWalkableTile(prop.tile.col, prop.tile.row),
          `Solid landmark prop ${prop.id} must be anchored on a valid land tile`,
        );
        blockedTiles.add(tileKey(prop.tile.col, prop.tile.row));
      }
    }

    // Validate steles & signposts are strictly off main corridors
    for (const stele of ISLAND_STELES) {
      assert.equal(detectRegionByTile(stele.tile.col, stele.tile.row), stele.regionId);
      assert.ok(isWalkableTile(stele.tile.col, stele.tile.row));
      assert.equal(
        isProtectedCorridorTile(stele.tile.col, stele.tile.row),
        false,
        `Stele ${stele.id} must not block main corridors`,
      );
      blockedTiles.add(tileKey(stele.tile.col, stele.tile.row));
    }

    for (const sign of ISLAND_SIGNPOSTS) {
      assert.equal(detectRegionByTile(sign.tile.col, sign.tile.row), sign.regionId);
      assert.ok(isWalkableTile(sign.tile.col, sign.tile.row));
      assert.equal(
        isProtectedCorridorTile(sign.tile.col, sign.tile.row),
        false,
        `Signpost ${sign.id} must not block main corridors`,
      );
      blockedTiles.add(tileKey(sign.tile.col, sign.tile.row));
    }

    // Validate resident NPCs (2-3 per region, off main corridors, strolling patrol tiles walkable)
    for (const regionId of REGION_ORDER) {
      const count = ISLAND_RESIDENTS.filter((r) => r.regionId === regionId).length;
      assert.ok(count >= 2 && count <= 3, `Region ${regionId} must have 2-3 resident NPCs (found ${count})`);
    }
    for (const resident of ISLAND_RESIDENTS) {
      assert.equal(detectRegionByTile(resident.tile.col, resident.tile.row), resident.regionId);
      assert.ok(
        isWalkableTile(resident.tile.col, resident.tile.row),
        `Resident ${resident.id} at (${resident.tile.col},${resident.tile.row}) must stand on a walkable tile`,
      );
      assert.equal(
        isProtectedCorridorTile(resident.tile.col, resident.tile.row),
        false,
        `Resident ${resident.id} must not block main corridors`,
      );
      if (resident.behavior === 'stationary') {
        blockedTiles.add(tileKey(resident.tile.col, resident.tile.row));
      } else {
        assert.ok(
          resident.patrolWaypoints && resident.patrolWaypoints.length >= 2,
          `Strolling resident ${resident.id} must define at least 2 patrol waypoints`,
        );
        for (const wp of resident.patrolWaypoints) {
          assert.ok(
            isWalkableTile(wp.col, wp.row),
            `Patrol waypoint (${wp.col},${wp.row}) for ${resident.id} must be walkable`,
          );
          assert.equal(
            isProtectedCorridorTile(wp.col, wp.row),
            false,
            `Patrol waypoint (${wp.col},${wp.row}) for ${resident.id} must stay off main corridors`,
          );
        }
      }
    }

    const reachable = collectReachableTiles(PLAYER_SPAWN_TILE, blockedTiles);
    const isAdjacentReachable = (tile: TileCoord): boolean =>
      reachable.has(tileKey(tile.col + 1, tile.row)) ||
      reachable.has(tileKey(tile.col - 1, tile.row)) ||
      reachable.has(tileKey(tile.col, tile.row + 1)) ||
      reachable.has(tileKey(tile.col, tile.row - 1));

    // All 4 regions & fast-travel arrival tiles must remain completely reachable
    for (const regionId of REGION_ORDER) {
      const ftTile = REGION_FAST_TRAVEL_TARGETS[regionId];
      assert.equal(detectRegionByTile(ftTile.col, ftTile.row), regionId);
      assert.ok(
        reachable.has(tileKey(ftTile.col, ftTile.row)),
        `Fast travel arrival tile for ${regionId} at (${ftTile.col},${ftTile.row}) must be walkable and reachable`,
      );
    }

    // Every major NPC, playable spot, placeholder, stele, signpost, and resident must be reachable
    for (const npc of ISLAND_NPCS) {
      assert.ok(isAdjacentReachable(npc.tile), `Major NPC ${npc.id} must stay reachable`);
    }
    for (const spot of PLAYABLE_MINIGAME_SPOTS) {
      assert.ok(isAdjacentReachable(spot.tile), `Playable spot ${spot.id} must stay reachable`);
    }
    assert.equal(BONUS_MINIGAME_SPOTS.length, 2, 'Both Bonus Enam Seni spots must be placed on the island');
    for (const spot of BONUS_MINIGAME_SPOTS) {
      assert.ok(isAdjacentReachable(spot.tile), `Bonus spot ${spot.id} must be reachable from spawn`);
    }
    for (const stele of ISLAND_STELES) {
      assert.ok(isAdjacentReachable(stele.tile), `Stele ${stele.id} must be reachable`);
    }
    for (const sign of ISLAND_SIGNPOSTS) {
      assert.ok(isAdjacentReachable(sign.tile), `Signpost ${sign.id} must be reachable`);
    }
    for (const resident of ISLAND_RESIDENTS) {
      assert.ok(
        reachable.has(tileKey(resident.tile.col, resident.tile.row)) ||
          isAdjacentReachable(resident.tile),
        `Resident ${resident.id} must be reachable`,
      );
    }

    // Every collectible must sit on a walkable, reachable tile inside its region
    for (const item of ISLAND_COLLECTIBLES) {
      assert.equal(detectRegionByTile(item.tile.col, item.tile.row), item.regionId);
      assert.ok(
        reachable.has(tileKey(item.tile.col, item.tile.row)),
        `Collectible ${item.id} at (${item.tile.col},${item.tile.row}) must be directly reachable`,
      );
    }

    // Stage 4B: Hidden Ruang Kitab Si Shu (4 books) & Kolam Koi Tua must be reachable via BFS without blocking main paths
    assert.equal(SISHU_BOOKS.length, 4, 'Ruang Kitab Si Shu must hold all 4 Si Shu books');
    for (const book of SISHU_BOOKS) {
      assert.equal(detectRegionByTile(book.tile.col, book.tile.row), 'qilin');
      assert.equal(detectSecretAreaAtTile(book.tile.col, book.tile.row), 'sishu_chamber');
      assert.ok(
        isWalkableTile(book.tile.col, book.tile.row),
        `Si Shu book ${book.id} must rest on walkable interior marble`,
      );
      assert.equal(
        isProtectedCorridorTile(book.tile.col, book.tile.row),
        false,
        `Si Shu book ${book.id} must stay off main highway corridors`,
      );
      blockedTiles.add(tileKey(book.tile.col, book.tile.row));
    }

    const reachableWithSecrets = collectReachableTiles(PLAYER_SPAWN_TILE, blockedTiles);
    const isAdjacentSecretReachable = (tile: TileCoord): boolean =>
      reachableWithSecrets.has(tileKey(tile.col + 1, tile.row)) ||
      reachableWithSecrets.has(tileKey(tile.col - 1, tile.row)) ||
      reachableWithSecrets.has(tileKey(tile.col, tile.row + 1)) ||
      reachableWithSecrets.has(tileKey(tile.col, tile.row - 1));

    for (const book of SISHU_BOOKS) {
      assert.ok(
        isAdjacentSecretReachable(book.tile),
        `Si Shu book ${book.id} at (${book.tile.col},${book.tile.row}) must be reachable from spawn`,
      );
    }

    // Kolam Koi Tua: Elder Koi rests in calm pond water adjacent to a reachable bank tile within NPC_INTERACT_RADIUS
    assert.equal(detectRegionByTile(ELDER_KOI_NPC.tile.col, ELDER_KOI_NPC.tile.row), 'naga');
    assert.equal(
      detectSecretAreaAtTile(ELDER_KOI_NPC.interactBankTile.col, ELDER_KOI_NPC.interactBankTile.row),
      'elder_koi_pond',
    );
    assert.equal(SECRET_AREAS.elder_koi_pond.regionId, 'naga');
    assert.equal(SECRET_AREAS.sishu_chamber.regionId, 'qilin');
    assert.ok(
      reachableWithSecrets.has(
        tileKey(ELDER_KOI_NPC.interactBankTile.col, ELDER_KOI_NPC.interactBankTile.row),
      ),
      `Kolam Koi Tua bank tile (${ELDER_KOI_NPC.interactBankTile.col},${ELDER_KOI_NPC.interactBankTile.row}) must be reachable from spawn`,
    );
    const koiDistPx = Math.hypot(
      (ELDER_KOI_NPC.tile.col - ELDER_KOI_NPC.interactBankTile.col) * TILE_SIZE,
      (ELDER_KOI_NPC.tile.row - ELDER_KOI_NPC.interactBankTile.row) * TILE_SIZE,
    );
    assert.ok(
      koiDistPx <= NPC_INTERACT_RADIUS,
      `Elder Koi must be within interact radius from pond bank (${koiDistPx}px <= ${NPC_INTERACT_RADIUS}px)`,
    );

    // Stage 5A: Validate all 7 village & landmark buildings stay off main roads and keep all doors & Dragon Gate reachable
    assert.ok(
      ISLAND_BUILDINGS.length >= 6 && ISLAND_BUILDINGS.length <= 7,
      `Island should have 6-7 measured traditional buildings (found ${ISLAND_BUILDINGS.length})`,
    );
    const regionsWithBuildings = new Set<RegionId>();
    for (const building of ISLAND_BUILDINGS) {
      regionsWithBuildings.add(building.regionId);
      assert.equal(
        detectRegionByTile(building.doorTile.col, building.doorTile.row),
        building.regionId,
        `Building ${building.id} door must lie in region ${building.regionId}`,
      );
      assert.ok(
        isWalkableTile(building.doorTile.col, building.doorTile.row),
        `Building ${building.id} door tile (${building.doorTile.col},${building.doorTile.row}) must be walkable`,
      );
      for (const tile of building.footprintTiles) {
        assert.equal(
          detectRegionByTile(tile.col, tile.row),
          building.regionId,
          `Building ${building.id} tile (${tile.col},${tile.row}) must lie in region ${building.regionId}`,
        );
        if (!building.replacesSolidTiles) {
          assert.equal(
            isProtectedCorridorTile(tile.col, tile.row),
            false,
            `Building ${building.id} footprint (${tile.col},${tile.row}) must NOT block main highways`,
          );
          assert.ok(
            isWalkableTile(tile.col, tile.row),
            `Building ${building.id} footprint (${tile.col},${tile.row}) must sit on valid ground`,
          );
          blockedTiles.add(tileKey(tile.col, tile.row));
        }
      }
    }
    for (const regionId of REGION_ORDER) {
      assert.ok(
        regionsWithBuildings.has(regionId),
        `Region '${regionId}' must have at least one traditional building`,
      );
    }

    const reachableWithBuildings = collectReachableTiles(PLAYER_SPAWN_TILE, blockedTiles);
    for (const building of ISLAND_BUILDINGS) {
      const doorReachable =
        reachableWithBuildings.has(tileKey(building.doorTile.col, building.doorTile.row)) ||
        reachableWithBuildings.has(tileKey(building.doorTile.col, building.doorTile.row + 1));
      assert.ok(
        doorReachable,
        `Building ${building.id} door at (${building.doorTile.col},${building.doorTile.row}) must remain reachable from spawn`,
      );
    }
    for (const item of ISLAND_COLLECTIBLES) {
      assert.ok(
        reachableWithBuildings.has(tileKey(item.tile.col, item.tile.row)),
        `Collectible ${item.id} must remain reachable after placing village buildings`,
      );
    }

    // Dragon Gate at Kuil-Akademi summit & its safe return terrace must both be reachable in Qilin
    assert.equal(detectRegionByTile(DRAGON_GATE_TILE.col, DRAGON_GATE_TILE.row), 'qilin');
    assert.equal(
      detectRegionByTile(DRAGON_GATE_RETURN_TILE.col, DRAGON_GATE_RETURN_TILE.row),
      'qilin',
    );
    assert.ok(
      reachableWithBuildings.has(tileKey(DRAGON_GATE_TILE.col, DRAGON_GATE_TILE.row)),
      'Dragon Gate at Kuil-Akademi summit must be reachable from spawn',
    );
    assert.ok(
      reachableWithBuildings.has(
        tileKey(DRAGON_GATE_RETURN_TILE.col, DRAGON_GATE_RETURN_TILE.row),
      ),
      'Dragon Gate return tile must be walkable and reachable',
    );
  });
});
