import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import {
  getFastTravelDestinations,
  getRegionCollectibleProgress,
} from '../src/game/islandWorldData.js';
import {
  PROGRESS_STORAGE_KEY,
  ProgressStore,
  createMemoryStorage,
} from '../src/game/progressStore.js';
import { CORE_MINIGAME_VIRTUE_MAP, VIRTUE_ORDER } from '../src/game/virtues.js';
import { MINI_GAME_IDS } from '../src/minigames/types.js';

describe('Wu Chang progress persistence (ProgressStore)', () => {
  it('starts empty when storage has no saved progress', () => {
    const storage = createMemoryStorage();
    const store = new ProgressStore(storage);

    assert.equal(store.getVirtueCount(), 0);
    assert.equal(store.hasVirtue('ren'), false);
    assert.equal(store.getBestScore('she_archery'), 0);
    assert.deepEqual(store.getProgress().virtues, []);
  });

  it('does not unlock a virtue on a losing run, but records best score', () => {
    const storage = createMemoryStorage();
    const store = new ProgressStore(storage);

    store.recordMiniGameResult({
      miniGameId: 'she_archery',
      won: false,
      score: 175,
      maxScore: 500,
      virtueEarned: null,
    });

    assert.equal(store.getVirtueCount(), 0);
    assert.equal(store.hasVirtue('ren'), false);
    assert.equal(store.getBestScore('she_archery'), 175);
  });

  it('unlocks Ren on win and persists across reload (new store instance)', () => {
    const storage = createMemoryStorage();
    const storeBeforeRefresh = new ProgressStore(storage);

    storeBeforeRefresh.recordMiniGameResult({
      miniGameId: 'she_archery',
      won: true,
      score: 350,
      maxScore: 500,
      virtueEarned: 'ren',
    });

    // Simulate browser page refresh by creating a brand new ProgressStore on same storage
    const storeAfterRefresh = new ProgressStore(storage);
    assert.equal(storeAfterRefresh.getVirtueCount(), 1);
    assert.equal(storeAfterRefresh.hasVirtue('ren'), true);
    assert.equal(storeAfterRefresh.hasVirtue('yi'), false);
    assert.equal(storeAfterRefresh.getBestScore('she_archery'), 350);
  });

  it('avoids duplicate virtues and keeps highest best score across repeated wins', () => {
    const storage = createMemoryStorage();
    const store = new ProgressStore(storage);

    store.recordMiniGameResult({
      miniGameId: 'she_archery',
      won: true,
      score: 425,
      maxScore: 500,
      virtueEarned: 'ren',
    });
    store.recordMiniGameResult({
      miniGameId: 'she_archery',
      won: true,
      score: 275,
      maxScore: 500,
      virtueEarned: 'ren',
    });

    assert.equal(store.getVirtueCount(), 1);
    assert.deepEqual(store.getProgress().virtues, ['ren']);
    assert.equal(store.getBestScore('she_archery'), 425);
  });

  it('recovers gracefully from corrupted JSON or unknown virtue IDs in storage', () => {
    const storage = createMemoryStorage();
    storage.setItem(PROGRESS_STORAGE_KEY, '{broken json!!!');

    const corruptedStore = new ProgressStore(storage);
    assert.equal(corruptedStore.getVirtueCount(), 0);
    assert.deepEqual(corruptedStore.getProgress().virtues, []);

    storage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        virtues: ['ren', 'invalid_virtue', 'ren', 123],
        bestScores: { she_archery: 300.4, unknown_game: 999 },
      }),
    );

    const sanitizedStore = new ProgressStore(storage);
    assert.deepEqual(sanitizedStore.getProgress().virtues, ['ren']);
    assert.equal(sanitizedStore.getBestScore('she_archery'), 300);
  });

  it('clears saved progress cleanly on reset', () => {
    const storage = createMemoryStorage();
    const store = new ProgressStore(storage);

    store.recordMiniGameResult({
      miniGameId: 'she_archery',
      won: true,
      score: 300,
      maxScore: 500,
      virtueEarned: 'ren',
    });
    assert.equal(store.getVirtueCount(), 1);

    store.reset();
    assert.equal(store.getVirtueCount(), 0);
    assert.equal(storage.getItem(PROGRESS_STORAGE_KEY), null);

    const reloaded = new ProgressStore(storage);
    assert.equal(reloaded.getVirtueCount(), 0);
  });

  it('tracks wins and best scores per mini-game separately without overwriting She progress', () => {
    const storage = createMemoryStorage();
    const store = new ProgressStore(storage);

    store.recordMiniGameResult({
      miniGameId: 'she_archery',
      won: true,
      score: 350,
      maxScore: 500,
      virtueEarned: 'ren',
    });
    store.recordMiniGameResult({
      miniGameId: 'li_ritual',
      won: true,
      score: 640,
      maxScore: 800,
      virtueEarned: 'li',
    });
    store.recordMiniGameResult({
      miniGameId: 'mount_tai_climb',
      won: false,
      score: 420,
      maxScore: 1000,
      virtueEarned: null,
    });

    assert.equal(store.hasWonMiniGame('she_archery'), true);
    assert.equal(store.hasWonMiniGame('li_ritual'), true);
    assert.equal(store.hasWonMiniGame('mount_tai_climb'), false);
    assert.deepEqual(store.getProgress().virtues, ['ren', 'li']);
    assert.equal(store.getBestScore('she_archery'), 350);
    assert.equal(store.getBestScore('li_ritual'), 640);
    assert.equal(store.getBestScore('mount_tai_climb'), 420);

    // Winning Mount Tai adds Zhi while keeping She & Li intact
    store.recordMiniGameResult({
      miniGameId: 'mount_tai_climb',
      won: true,
      score: 900,
      maxScore: 1000,
      virtueEarned: 'zhi',
    });

    // Losing a replay of Li does not erase its win status, virtue, or best score
    store.recordMiniGameResult({
      miniGameId: 'li_ritual',
      won: false,
      score: 210,
      maxScore: 800,
      virtueEarned: null,
    });

    // Simulate browser refresh via fresh ProgressStore instance
    const afterRefresh = new ProgressStore(storage);
    assert.equal(afterRefresh.getVirtueCount(), 3);
    assert.deepEqual(afterRefresh.getProgress().virtues, ['ren', 'li', 'zhi']);
    assert.deepEqual(afterRefresh.getCompletedMiniGames(), [
      'she_archery',
      'li_ritual',
      'mount_tai_climb',
    ]);
    assert.equal(afterRefresh.getBestScore('she_archery'), 350);
    assert.equal(afterRefresh.getBestScore('li_ritual'), 640);
    assert.equal(afterRefresh.getBestScore('mount_tai_climb'), 900);
  });

  it('migrates Stage 1/2 v1 storage cleanly to preserve She completion', () => {
    const storage = createMemoryStorage();
    storage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        virtues: ['ren'],
        bestScores: { she_archery: 400 },
      }),
    );

    const store = new ProgressStore(storage);
    assert.equal(store.hasVirtue('ren'), true);
    assert.equal(store.hasWonMiniGame('she_archery'), true);
    assert.equal(store.hasWonMiniGame('li_ritual'), false);
    assert.equal(store.getBestScore('she_archery'), 400);
  });

  it('records Yu and Yue wins alongside She, Li, and Mount Tai to unlock all 5 Wu Chang virtues without overwriting previous progress', () => {
    const storage = createMemoryStorage();
    const store = new ProgressStore(storage);

    store.recordMiniGameResult({
      miniGameId: 'she_archery',
      won: true,
      score: 400,
      maxScore: 500,
      virtueEarned: 'ren',
    });
    store.recordMiniGameResult({
      miniGameId: 'li_ritual',
      won: true,
      score: 700,
      maxScore: 800,
      virtueEarned: 'li',
    });
    store.recordMiniGameResult({
      miniGameId: 'mount_tai_climb',
      won: true,
      score: 900,
      maxScore: 1000,
      virtueEarned: 'zhi',
    });
    store.recordMiniGameResult({
      miniGameId: 'yu_chariot',
      won: true,
      score: 920,
      maxScore: 1000,
      virtueEarned: 'yi',
    });
    store.recordMiniGameResult({
      miniGameId: 'yue_music',
      won: true,
      score: 865,
      maxScore: 1000,
      virtueEarned: 'xin',
    });

    // Simulate browser refresh via fresh ProgressStore instance
    const reloaded = new ProgressStore(storage);
    assert.equal(reloaded.getVirtueCount(), 5);
    assert.deepEqual(reloaded.getProgress().virtues, ['ren', 'yi', 'li', 'zhi', 'xin']);
    assert.deepEqual(reloaded.getCompletedMiniGames(), [
      'she_archery',
      'li_ritual',
      'mount_tai_climb',
      'yu_chariot',
      'yue_music',
    ]);
    assert.equal(reloaded.getBestScore('she_archery'), 400);
    assert.equal(reloaded.getBestScore('li_ritual'), 700);
    assert.equal(reloaded.getBestScore('mount_tai_climb'), 900);
    assert.equal(reloaded.getBestScore('yu_chariot'), 920);
    assert.equal(reloaded.getBestScore('yue_music'), 865);
  });

  it('persists collected Koin Kuno and Gulungan items in localStorage without duplicates or overwriting virtues', () => {
    const storage = createMemoryStorage();
    const store = new ProgressStore(storage);

    store.recordMiniGameResult({
      miniGameId: 'she_archery',
      won: true,
      score: 360,
      maxScore: 500,
      virtueEarned: 'ren',
    });

    const first = store.collectItem('coin_naga_1');
    assert.equal(first.added, true);
    const dup = store.collectItem('coin_naga_1');
    assert.equal(dup.added, false);

    assert.equal(store.collectItem('coin_naga_2').added, true);
    assert.equal(store.collectItem('scroll_naga').added, true);
    assert.equal(store.collectItem('coin_fenghuang_1').added, true);

    // Reload from same storage (simulates page refresh)
    const reloaded = new ProgressStore(storage);
    assert.equal(reloaded.hasCollectedItem('coin_naga_1'), true);
    assert.equal(reloaded.hasCollectedItem('scroll_naga'), true);
    assert.equal(reloaded.hasCollectedItem('coin_qilin_1'), false);

    const counts = reloaded.getCollectibleCounts();
    assert.equal(counts.coins, 3);
    assert.equal(counts.scrolls, 1);
    assert.equal(counts.total, 4);
    assert.equal(counts.maxCoins, 8);
    assert.equal(counts.maxScrolls, 4);
    assert.equal(counts.maxTotal, 12);

    const nagaProgress = getRegionCollectibleProgress('naga', reloaded.getCollectedItems());
    assert.equal(nagaProgress.allCollected, true);
    const qilinProgress = getRegionCollectibleProgress('qilin', reloaded.getCollectedItems());
    assert.equal(qilinProgress.allCollected, false);

    // Previous mini-game progress remains intact
    assert.equal(reloaded.hasVirtue('ren'), true);
    assert.equal(reloaded.getBestScore('she_archery'), 360);

    // Reset clears collectibles cleanly
    reloaded.reset();
    assert.equal(reloaded.getCollectibleCounts().total, 0);
  });

  it('tracks visited regions for Shishi fast travel, persists across reload, and migrates v2 saves safely', () => {
    const storage = createMemoryStorage();
    // Pre-seed Stage 3 v2 save without visitedRegions/collectedItems
    storage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        version: 2,
        virtues: ['ren', 'li'],
        bestScores: { she_archery: 400, li_ritual: 720 },
        completedMiniGames: ['she_archery', 'li_ritual'],
      }),
    );

    const migrated = new ProgressStore(storage);
    assert.deepEqual(migrated.getVisitedRegions(), ['naga']);
    assert.equal(migrated.hasVisitedRegion('naga'), true);
    assert.equal(migrated.hasVisitedRegion('qilin'), false);
    assert.deepEqual(migrated.getCollectedItems(), []);

    // Visit Qilin and Fenghuang
    assert.equal(migrated.markRegionVisited('qilin').added, true);
    assert.equal(migrated.markRegionVisited('qilin').added, false);
    assert.equal(migrated.markRegionVisited('fenghuang').added, true);

    // Reload to verify persistence
    const afterRefresh = new ProgressStore(storage);
    assert.deepEqual(afterRefresh.getVisitedRegions(), ['naga', 'fenghuang', 'qilin']);
    assert.equal(afterRefresh.hasVisitedRegion('gui'), false);

    const fastTravelFromQilin = getFastTravelDestinations(
      'qilin',
      afterRefresh.getVisitedRegions(),
    );
    const qilinOpt = fastTravelFromQilin.find((d) => d.regionId === 'qilin')!;
    const nagaOpt = fastTravelFromQilin.find((d) => d.regionId === 'naga')!;
    const guiOpt = fastTravelFromQilin.find((d) => d.regionId === 'gui')!;
    assert.equal(qilinOpt.isCurrent, true);
    assert.equal(qilinOpt.selectable, false);
    assert.equal(nagaOpt.unlocked, true);
    assert.equal(nagaOpt.selectable, true);
    assert.equal(guiOpt.unlocked, false);
    assert.equal(guiOpt.selectable, false);

    // Mini-game recording keeps visited regions & collectibles intact
    afterRefresh.collectItem('scroll_qilin');
    afterRefresh.recordMiniGameResult({
      miniGameId: 'yue_music',
      won: true,
      score: 910,
      maxScore: 1000,
      virtueEarned: 'xin',
    });
    const finalStore = new ProgressStore(storage);
    assert.equal(finalStore.hasVirtue('xin'), true);
    assert.equal(finalStore.hasVisitedRegion('fenghuang'), true);
    assert.equal(finalStore.hasCollectedItem('scroll_qilin'), true);
  });

  it('sanitizes invalid collectible IDs and invalid visited region IDs from storage', () => {
    const storage = createMemoryStorage();
    storage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        version: 3,
        virtues: ['ren'],
        bestScores: {},
        completedMiniGames: ['she_archery'],
        collectedItems: ['coin_naga_1', 'fake_coin', 'coin_naga_1', 42],
        visitedRegions: ['qilin', 'atlantis', 99],
      }),
    );

    const store = new ProgressStore(storage);
    assert.deepEqual(store.getCollectedItems(), ['coin_naga_1']);
    assert.deepEqual(store.getVisitedRegions(), ['naga', 'qilin']);
  });

  it('fills all 5/5 Wu Chang virtues cleanly in localStorage after winning all 7 core mini-games and persists across reload', () => {
    assert.equal(MINI_GAME_IDS.length, 7, 'All 7 core mini-games must be registered');

    // Verify official mapping covers all 5 Wu Chang virtues without gaps
    const mappedVirtues = new Set(MINI_GAME_IDS.map((id) => CORE_MINIGAME_VIRTUE_MAP[id]));
    assert.equal(mappedVirtues.size, VIRTUE_ORDER.length);
    for (const virtue of VIRTUE_ORDER) {
      assert.ok(mappedVirtues.has(virtue), `7-branch mapping must cover virtue '${virtue}'`);
    }

    const storage = createMemoryStorage();
    const store = new ProgressStore(storage);

    const sevenBranchScores: Readonly<Record<(typeof MINI_GAME_IDS)[number], { score: number; maxScore: number }>> = {
      she_archery: { score: 425, maxScore: 500 },
      li_ritual: { score: 740, maxScore: 800 },
      mount_tai_climb: { score: 910, maxScore: 1000 },
      yu_chariot: { score: 930, maxScore: 1000 },
      yue_music: { score: 890, maxScore: 1000 },
      journey_run: { score: 945, maxScore: 1000 },
      cuju_ball: { score: 960, maxScore: 1000 },
    };

    for (const miniGameId of MINI_GAME_IDS) {
      const entry = sevenBranchScores[miniGameId];
      store.recordMiniGameResult({
        miniGameId,
        won: true,
        score: entry.score,
        maxScore: entry.maxScore,
        virtueEarned: CORE_MINIGAME_VIRTUE_MAP[miniGameId],
      });
    }

    // Reload from same storage (simulates browser refresh)
    const reloaded = new ProgressStore(storage);
    assert.equal(reloaded.getVirtueCount(), 5, 'Wu Chang HUD must reach full 5/5');
    assert.deepEqual(reloaded.getProgress().virtues, ['ren', 'yi', 'li', 'zhi', 'xin']);
    assert.deepEqual(reloaded.getCompletedMiniGames(), [
      'she_archery',
      'li_ritual',
      'mount_tai_climb',
      'yu_chariot',
      'yue_music',
      'journey_run',
      'cuju_ball',
    ]);

    for (const miniGameId of MINI_GAME_IDS) {
      assert.equal(reloaded.hasWonMiniGame(miniGameId), true);
      assert.equal(reloaded.getBestScore(miniGameId), sevenBranchScores[miniGameId].score);
    }

    // Raw localStorage payload retains exact 5 unique virtues and 7 completed branches
    const rawSaved = JSON.parse(storage.getItem(PROGRESS_STORAGE_KEY)!) as {
      virtues: string[];
      completedMiniGames: string[];
    };
    assert.equal(rawSaved.virtues.length, 5);
    assert.equal(rawSaved.completedMiniGames.length, 7);
  });

  it('persists Bonus Enam Seni (Kaligrafi Shu & Hitung Shu) badges and best scores in localStorage without shifting 5/5 Wu Chang or 7/7 core progress', () => {
    const storage = createMemoryStorage();
    const store = new ProgressStore(storage);

    // Losing a bonus mini-game records best score without awarding a bonus badge or virtue
    store.recordMiniGameResult({
      miniGameId: 'shu_calligraphy',
      won: false,
      score: 520,
      maxScore: 1200,
      virtueEarned: null,
      bonusBadgeEarned: null,
    });
    assert.equal(store.hasWonBonusMiniGame('shu_calligraphy'), false);
    assert.equal(store.getBonusBestScore('shu_calligraphy'), 520);
    assert.equal(store.getBonusBadgeCount(), 0);
    assert.equal(store.getVirtueCount(), 0);
    assert.equal(store.getCompletedMiniGames().length, 0);

    // Winning both bonus mini-games grants both badges without touching virtues or core branches
    store.recordMiniGameResult({
      miniGameId: 'shu_calligraphy',
      won: true,
      score: 1080,
      maxScore: 1200,
      virtueEarned: null,
      bonusBadgeEarned: 'shu_calligraphy',
    });
    store.recordMiniGameResult({
      miniGameId: 'shu_math',
      won: true,
      score: 965,
      maxScore: 1200,
      virtueEarned: null,
      bonusBadgeEarned: 'shu_math',
    });

    // Losing a replay preserves earned bonus badge and higher best score
    store.recordMiniGameResult({
      miniGameId: 'shu_math',
      won: false,
      score: 300,
      maxScore: 1200,
      virtueEarned: null,
      bonusBadgeEarned: null,
    });

    // Simulate reload from storage
    const reloaded = new ProgressStore(storage);
    assert.equal(reloaded.getVirtueCount(), 0, 'Bonus wins must NEVER add Wu Chang virtues');
    assert.equal(reloaded.getCompletedMiniGames().length, 0, 'Bonus wins must NEVER alter core 7/7');
    assert.equal(reloaded.hasWonBonusMiniGame('shu_calligraphy'), true);
    assert.equal(reloaded.hasWonBonusMiniGame('shu_math'), true);
    assert.equal(reloaded.getBonusBadgeCount(), 2);
    assert.equal(reloaded.hasCompletedAllBonusSixArts(), true);
    assert.deepEqual(reloaded.getCompletedBonusMiniGames(), ['shu_calligraphy', 'shu_math']);
    assert.equal(reloaded.getBonusBestScore('shu_calligraphy'), 1080);
    assert.equal(reloaded.getBonusBestScore('shu_math'), 965);

    // Winning all 7 core games alongside both bonus games still yields exact 5/5 Wu Chang & 2/2 Bonus
    for (const coreId of MINI_GAME_IDS) {
      reloaded.recordMiniGameResult({
        miniGameId: coreId,
        won: true,
        score: 800,
        maxScore: 1000,
        virtueEarned: CORE_MINIGAME_VIRTUE_MAP[coreId],
      });
    }
    const afterCoreReload = new ProgressStore(storage);
    assert.equal(afterCoreReload.getVirtueCount(), 5);
    assert.equal(afterCoreReload.getCompletedMiniGames().length, 7);
    assert.equal(afterCoreReload.getBonusBadgeCount(), 2);

    // Sanitizes corrupted bonus fields & migrates v3 saves cleanly
    storage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        version: 3,
        virtues: ['ren', 'yi'],
        completedMiniGames: ['she_archery'],
        completedBonusMiniGames: ['shu_calligraphy', 'invalid_bonus', 'shu_calligraphy', 7],
        bonusBestScores: { shu_calligraphy: 910.6, unknown_bonus: 999, shu_math: -10 },
      }),
    );
    const sanitized = new ProgressStore(storage);
    assert.deepEqual(sanitized.getCompletedBonusMiniGames(), ['shu_calligraphy']);
    assert.equal(sanitized.getBonusBestScore('shu_calligraphy'), 911);
    assert.equal(sanitized.getBonusBestScore('shu_math'), 0);
    assert.deepEqual(sanitized.getProgress().virtues, ['ren', 'yi']);

    // Reset clears bonus progress as well
    sanitized.reset();
    assert.equal(sanitized.getBonusBadgeCount(), 0);
    assert.equal(sanitized.getBonusBestScore('shu_calligraphy'), 0);
  });

  it('persists hidden secret area discoveries (Ruang Kitab Si Shu & Kolam Koi Tua) in localStorage across reload and ignores Local 2P match results', () => {
    const storage = createMemoryStorage();
    // Pre-seed Stage 4A v4 save without discoveredSecrets
    storage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        version: 4,
        virtues: ['ren'],
        bestScores: { she_archery: 400, li_ritual: 520 },
        completedMiniGames: ['she_archery'],
        completedBonusMiniGames: ['shu_calligraphy'],
        bonusBestScores: { shu_calligraphy: 980 },
        collectedItems: ['coin_naga_1'],
        visitedRegions: ['naga', 'qilin'],
      }),
    );

    const store = new ProgressStore(storage);
    assert.deepEqual(store.getDiscoveredSecrets(), []);
    assert.deepEqual(store.getSecretCounts(), { discovered: 0, total: 2 });
    assert.equal(store.hasDiscoveredSecret('sishu_chamber'), false);
    assert.equal(store.hasDiscoveredSecret('elder_koi_pond'), false);

    // Local 2P match result must NEVER mutate virtues, completedMiniGames, or bestScores
    store.recordMiniGameResult({
      miniGameId: 'li_ritual',
      won: true,
      score: 800,
      maxScore: 800,
      virtueEarned: 'li',
      mode: '2p',
    });
    store.recordMiniGameResult({
      miniGameId: 'cuju_ball',
      won: true,
      score: 990,
      maxScore: 1000,
      virtueEarned: 'ren',
      mode: '2p',
    });
    assert.equal(store.hasVirtue('li'), false);
    assert.equal(store.hasWonMiniGame('li_ritual'), false);
    assert.equal(store.hasWonMiniGame('cuju_ball'), false);
    assert.equal(store.getBestScore('li_ritual'), 520);
    assert.equal(store.getBestScore('cuju_ball'), 0);

    // Discover first secret -> deduplicated & persisted
    assert.equal(store.discoverSecret('sishu_chamber').added, true);
    assert.equal(store.discoverSecret('sishu_chamber').added, false);
    assert.deepEqual(store.getSecretCounts(), { discovered: 1, total: 2 });

    // Discover second secret -> 2/2 persisted
    assert.equal(store.discoverSecret('elder_koi_pond').added, true);
    assert.deepEqual(store.getSecretCounts(), { discovered: 2, total: 2 });

    // Simulate page refresh with a brand-new ProgressStore instance
    const reloaded = new ProgressStore(storage);
    assert.equal(reloaded.hasDiscoveredSecret('sishu_chamber'), true);
    assert.equal(reloaded.hasDiscoveredSecret('elder_koi_pond'), true);
    assert.deepEqual(reloaded.getDiscoveredSecrets(), ['sishu_chamber', 'elder_koi_pond']);
    assert.deepEqual(reloaded.getSecretCounts(), { discovered: 2, total: 2 });
    // Previous Stage 4A progress remains completely intact
    assert.equal(reloaded.hasVirtue('ren'), true);
    assert.equal(reloaded.hasWonBonusMiniGame('shu_calligraphy'), true);
    assert.equal(reloaded.hasCollectedItem('coin_naga_1'), true);

    // Recording a normal 1P mini-game result keeps discoveredSecrets intact
    reloaded.recordMiniGameResult({
      miniGameId: 'li_ritual',
      won: true,
      score: 700,
      maxScore: 800,
      virtueEarned: 'li',
      mode: '1p',
    });
    const after1pReload = new ProgressStore(storage);
    assert.equal(after1pReload.hasVirtue('li'), true);
    assert.deepEqual(after1pReload.getDiscoveredSecrets(), ['sishu_chamber', 'elder_koi_pond']);

    // Sanitizes corrupted discoveredSecrets entries
    storage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        version: 5,
        virtues: [],
        discoveredSecrets: ['elder_koi_pond', 'fake_cave', 'elder_koi_pond', 123],
      }),
    );
    const sanitizedSecrets = new ProgressStore(storage);
    assert.deepEqual(sanitizedSecrets.getDiscoveredSecrets(), ['elder_koi_pond']);

    // Reset clears secrets cleanly
    sanitizedSecrets.reset();
    assert.deepEqual(sanitizedSecrets.getSecretCounts(), { discovered: 0, total: 2 });
  });
});
