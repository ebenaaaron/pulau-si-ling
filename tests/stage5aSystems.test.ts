import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import {
  AUDIO_PREFS_STORAGE_KEY,
  AudioPreferencesStore,
} from '../src/game/audioPreferences.js';
import {
  DRAGON_GATE_RETURN_TILE,
  DRAGON_GATE_TILE,
  getMissingVirtues,
  isDragonGateThresholdTile,
  isDragonGateUnlocked,
} from '../src/game/dragonGate.js';
import {
  PROGRESS_STORAGE_KEY,
  ProgressStore,
  createMemoryStorage,
} from '../src/game/progressStore.js';
import { CORE_MINIGAME_VIRTUE_MAP, VIRTUE_ORDER } from '../src/game/virtues.js';

describe('Stage 5A — Dragon Gate unlock logic (4/5 locked vs 5/5 open)', () => {
  it('stays locked at 0/5..4/5 virtues and reports exact missing virtues, then unlocks at 5/5', () => {
    assert.equal(isDragonGateUnlocked([]), false);
    assert.deepEqual(getMissingVirtues([]), ['ren', 'yi', 'li', 'zhi', 'xin']);

    // 4 out of 5 virtues earned (missing Xin)
    const fourVirtues = ['ren', 'yi', 'li', 'zhi'] as const;
    assert.equal(isDragonGateUnlocked(fourVirtues), false);
    assert.deepEqual(getMissingVirtues(fourVirtues), ['xin']);

    // Duplicate entries in an array with only 4 distinct virtues must still stay locked
    assert.equal(isDragonGateUnlocked(['ren', 'ren', 'yi', 'li', 'zhi']), false);

    // All 5 Wu Chang virtues earned -> unlocked!
    assert.equal(isDragonGateUnlocked(VIRTUE_ORDER), true);
    assert.deepEqual(getMissingVirtues(VIRTUE_ORDER), []);
  });

  it('tracks Dragon Gate unlock accurately in ProgressStore as mini-games are won', () => {
    const storage = createMemoryStorage();
    const store = new ProgressStore(storage);

    assert.equal(store.isDragonGateUnlocked(), false);
    assert.equal(store.getMissingVirtues().length, 5);

    // Win 4 distinct virtue branches: She (ren), Li (li), Mount Tai (zhi), Yu (yi)
    const firstFour = [
      { id: 'she_archery', score: 350, max: 500 },
      { id: 'li_ritual', score: 700, max: 800 },
      { id: 'mount_tai_climb', score: 880, max: 1000 },
      { id: 'yu_chariot', score: 910, max: 1000 },
    ] as const;

    for (const run of firstFour) {
      store.recordMiniGameResult({
        miniGameId: run.id,
        won: true,
        score: run.score,
        maxScore: run.max,
        virtueEarned: CORE_MINIGAME_VIRTUE_MAP[run.id],
      });
    }

    // Bonus mini-games & 2P matches must NOT unlock Dragon Gate when still at 4/5
    store.recordMiniGameResult({
      miniGameId: 'shu_calligraphy',
      won: true,
      score: 1050,
      maxScore: 1200,
      virtueEarned: null,
      bonusBadgeEarned: 'shu_calligraphy',
    });
    assert.equal(store.getVirtueCount(), 4);
    assert.equal(store.isDragonGateUnlocked(), false);
    assert.deepEqual(store.getMissingVirtues(), ['xin']);

    // Winning Yue Music grants the 5th virtue (Xin) -> Dragon Gate unlocks!
    store.recordMiniGameResult({
      miniGameId: 'yue_music',
      won: true,
      score: 900,
      maxScore: 1000,
      virtueEarned: CORE_MINIGAME_VIRTUE_MAP.yue_music,
    });
    assert.equal(store.getVirtueCount(), 5);
    assert.equal(store.isDragonGateUnlocked(), true);
    assert.deepEqual(store.getMissingVirtues(), []);

    // Threshold helper checks peak gate vs return tile cleanly
    assert.equal(isDragonGateThresholdTile(DRAGON_GATE_TILE.col, DRAGON_GATE_TILE.row), true);
    assert.equal(
      isDragonGateThresholdTile(DRAGON_GATE_RETURN_TILE.col, DRAGON_GATE_RETURN_TILE.row),
      false,
    );
  });
});

describe('Stage 5A — Dragon Form localStorage persistence & Koi/Dragon switching', () => {
  it('persists dragonFormUnlocked and activeForm across reload and safeguards pre-unlock state', () => {
    const storage = createMemoryStorage();
    const store = new ProgressStore(storage);

    // Locked by default; cannot switch to dragon before unlocking
    assert.equal(store.isDragonFormUnlocked(), false);
    assert.equal(store.getActiveForm(), 'koi');
    store.setActiveForm('dragon');
    assert.equal(store.getActiveForm(), 'koi');
    assert.equal(store.togglePlayerForm(), 'koi');

    // Unlock Dragon Form via Dragon Gate ending
    store.unlockDragonForm();
    assert.equal(store.isDragonFormUnlocked(), true);
    assert.equal(store.getActiveForm(), 'dragon');

    // Reload from localStorage (simulating page refresh)
    const afterRefresh = new ProgressStore(storage);
    assert.equal(afterRefresh.isDragonFormUnlocked(), true);
    assert.equal(afterRefresh.getActiveForm(), 'dragon');
    assert.equal(afterRefresh.hasSavedProgress(), true);

    // Toggle to Koi and verify persistence across reload
    assert.equal(afterRefresh.togglePlayerForm(), 'koi');
    const afterKoiReload = new ProgressStore(storage);
    assert.equal(afterKoiReload.isDragonFormUnlocked(), true);
    assert.equal(afterKoiReload.getActiveForm(), 'koi');

    // Toggle back to Dragon and ensure subsequent mini-game/collectible saves preserve Dragon Form
    assert.equal(afterKoiReload.togglePlayerForm(), 'dragon');
    afterKoiReload.collectItem('coin_naga_1');
    afterKoiReload.recordMiniGameResult({
      miniGameId: 'she_archery',
      won: true,
      score: 400,
      maxScore: 500,
      virtueEarned: 'ren',
    });

    const finalReload = new ProgressStore(storage);
    assert.equal(finalReload.isDragonFormUnlocked(), true);
    assert.equal(finalReload.getActiveForm(), 'dragon');
    assert.equal(finalReload.hasCollectedItem('coin_naga_1'), true);
    assert.equal(finalReload.hasVirtue('ren'), true);

    // Reset clears Dragon Form state back to initial koi
    finalReload.reset();
    assert.equal(finalReload.isDragonFormUnlocked(), false);
    assert.equal(finalReload.getActiveForm(), 'koi');
    assert.equal(finalReload.hasSavedProgress(), false);
  });

  it('migrates Stage 4B v5 saves cleanly without losing prior progress', () => {
    const storage = createMemoryStorage();
    storage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        version: 5,
        virtues: ['ren', 'yi', 'li', 'zhi', 'xin'],
        bestScores: { she_archery: 450 },
        completedMiniGames: ['she_archery'],
        completedBonusMiniGames: ['shu_math'],
        bonusBestScores: { shu_math: 1000 },
        collectedItems: ['scroll_qilin'],
        visitedRegions: ['naga', 'qilin'],
        discoveredSecrets: ['sishu_chamber'],
      }),
    );

    const store = new ProgressStore(storage);
    assert.equal(store.isDragonGateUnlocked(), true);
    assert.equal(store.isDragonFormUnlocked(), false);
    assert.equal(store.getActiveForm(), 'koi');
    assert.equal(store.hasDiscoveredSecret('sishu_chamber'), true);
    assert.equal(store.hasWonBonusMiniGame('shu_math'), true);
  });
});

describe('Stage 5A — Audio Mute preference persistence (AudioPreferencesStore)', () => {
  it('defaults to unmuted, persists mute/unmute across reload, and recovers from corrupted storage', () => {
    const storage = createMemoryStorage();
    const audioPrefs = new AudioPreferencesStore(storage);

    assert.equal(audioPrefs.isMuted(), false);

    // Mute and persist
    audioPrefs.setMuted(true);
    assert.equal(audioPrefs.isMuted(), true);
    assert.ok(storage.getItem(AUDIO_PREFS_STORAGE_KEY) !== null);

    // Simulate page reload with fresh store instance
    const reloaded = new AudioPreferencesStore(storage);
    assert.equal(reloaded.isMuted(), true);

    // Toggle back to unmuted and verify reload
    reloaded.toggleMuted();
    assert.equal(reloaded.isMuted(), false);
    const reloadedAgain = new AudioPreferencesStore(storage);
    assert.equal(reloadedAgain.isMuted(), false);

    // Corrupted JSON falls back cleanly to safe defaults
    storage.setItem(AUDIO_PREFS_STORAGE_KEY, '{corrupt_audio_json!!');
    const recovered = new AudioPreferencesStore(storage);
    assert.equal(recovered.isMuted(), false);
  });
});
