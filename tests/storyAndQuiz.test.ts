import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  DRAGON_GATE_QUIZ_PASS_SCORE,
  DRAGON_GATE_QUIZ_SPECS,
  DRAGON_GATE_QUIZ_TOTAL,
  advanceDragonGateQuiz,
  createDragonGateQuizState,
  isDragonGateQuizPassed,
  submitDragonGateQuizAnswer,
} from '../src/game/dragonGateQuiz.js';
import {
  ISLAND_NPCS,
  PLAYER_SPAWN_TILE,
  getTileAt,
  isWalkableTile,
  type TileCoord,
} from '../src/game/islandMapData.js';
import { detectRegionByTile } from '../src/game/islandRegions.js';
import {
  PROGRESS_STORAGE_KEY,
  ProgressStore,
  createMemoryStorage,
} from '../src/game/progressStore.js';
import {
  MASTER_ARDO_MORAL_SPEC,
  MASTER_REGION_SPECS,
  STORY_NPCS,
  evaluateMasterArdoMoralChoice,
  hasCompletedMasterMiniGame,
  hasMoralQuestion,
} from '../src/game/storyContent.js';
import { ANIM_KEYS, SHEET_KEYS, TEXTURE_KEYS } from '../src/game/textures/textureKeys.js';
import { CORE_MINIGAME_VIRTUE_MAP, VIRTUE_ORDER } from '../src/game/virtues.js';
import { ID_TEXT, formatMasterDynamicLines } from '../src/i18n/id.js';

function collectReachableFromSpawn(): Set<string> {
  const visited = new Set<string>();
  const queue: TileCoord[] = [PLAYER_SPAWN_TILE];
  visited.add(`${PLAYER_SPAWN_TILE.col},${PLAYER_SPAWN_TILE.row}`);
  const dirs = [
    { dc: 1, dr: 0 },
    { dc: -1, dr: 0 },
    { dc: 0, dr: 1 },
    { dc: 0, dr: -1 },
  ];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const d of dirs) {
      const nc = cur.col + d.dc;
      const nr = cur.row + d.dr;
      const key = `${nc},${nr}`;
      if (visited.has(key) || !isWalkableTile(nc, nr)) {
        continue;
      }
      visited.add(key);
      queue.push({ col: nc, row: nr });
    }
  }
  return visited;
}

describe('Tugas Akhir Agama Khonghucu — Opening Text Box & Identitas Kelompok', () => {
  it('contains exact required title, Confucian 6th-century BCE summary, 4 full names & NIMs, and clean top-right close UI', () => {
    const box = ID_TEXT.menu.openingBox;
    assert.equal(box.title, 'Pulau Si Ling: Turnamen Enam Seni');
    assert.ok(box.descriptionBody.includes('Khonghucu'));
    assert.ok(box.descriptionBody.includes('abad ke-6 SM'));
    assert.ok(box.descriptionBody.includes('Guru Kongzi'));
    assert.ok(box.descriptionBody.includes('Xiao Li'));
    assert.ok(box.descriptionBody.includes('Liu Yi'));
    assert.ok(box.descriptionBody.includes('Wu Chang'));
    assert.ok(box.descriptionBody.includes('Gerbang Naga'));

    assert.equal(box.teamMembers.length, 4);
    const formatted = box.teamMembers.map((m) => `${m.name} (${m.nim})`);
    assert.deepEqual(formatted, [
      'Ebenhaezer Aaron Kurniawan (71261239)',
      'Naufal Natanael Muhtadi (71261291)',
      'Nathanael Gerardo Arianto (71261241)',
      'Fernanda Margaretha Dias (71261254)',
    ]);
    assert.ok(ID_TEXT.menu.groupInfoButton.includes('Info Kelompok'));
    assert.equal(box.closePillLabel, '× Tutup Info');

    // Verify bottom buttons & shortcut hint were removed from Opening Text Box in MenuScene
    const menuSrc = readFileSync('src/scenes/MenuScene.ts', 'utf8');
    assert.ok(!menuSrc.includes('openingStartBg'), 'Green Mulai/Lanjut button must be removed from Opening Text Box');
    assert.ok(!menuSrc.includes('openingCloseBg'), 'Brown Tutup ke Menu button must be removed from Opening Text Box');
    assert.ok(!menuSrc.includes('startOrContinueButton'), 'Opening Text Box must not reference removed start button');
    assert.ok(menuSrc.includes('const pillY = 26;'), 'Top-right Tutup Info button must be inset safely inside screen top edge');
  });
});

describe('Tugas Akhir Agama Khonghucu — 4 NPC Kelompok, Alur 4 Wilayah & Aturan Wu Chang', () => {
  it('registers distinct 16-bit sprites, sheets, and animations for all 4 group-member NPCs', () => {
    assert.ok(TEXTURE_KEYS.MASTER_EBEN && SHEET_KEYS.MASTER_EBEN && ANIM_KEYS.MASTER_EBEN_IDLE);
    assert.ok(TEXTURE_KEYS.MASTER_NANDA && SHEET_KEYS.MASTER_NANDA && ANIM_KEYS.MASTER_NANDA_IDLE);
    assert.ok(TEXTURE_KEYS.MASTER_ARDO && SHEET_KEYS.MASTER_ARDO && ANIM_KEYS.MASTER_ARDO_IDLE);
    assert.ok(TEXTURE_KEYS.RIVAL_NATAN && SHEET_KEYS.RIVAL_NATAN && ANIM_KEYS.RIVAL_NATAN_IDLE);
  });

  it('places all 4 region Story NPCs on walkable, reachable tiles with Master Nanda well clear of Shishi Gui', () => {
    const reachable = collectReachableFromSpawn();
    assert.equal(STORY_NPCS.length, 5);

    for (const npc of STORY_NPCS) {
      assert.equal(
        detectRegionByTile(npc.tile.col, npc.tile.row),
        npc.regionId,
        `Story NPC ${npc.id} must stand inside region ${npc.regionId}`,
      );
      assert.ok(
        isWalkableTile(npc.tile.col, npc.tile.row),
        `Story NPC ${npc.id} must stand on a walkable tile`,
      );
      assert.ok(
        reachable.has(`${npc.tile.col},${npc.tile.row}`),
        `Story NPC ${npc.id} must be reachable from spawn`,
      );
      if (npc.interceptTile) {
        assert.equal(detectRegionByTile(npc.interceptTile.col, npc.interceptTile.row), npc.regionId);
        assert.ok(isWalkableTile(npc.interceptTile.col, npc.interceptTile.row));
        assert.ok(reachable.has(`${npc.interceptTile.col},${npc.interceptTile.row}`));
      }
    }

    // Master Eben must stand on the stone path (6,13) with >= 4 tiles separation from Rival Natan (10,13)
    const masterEben = STORY_NPCS.find((n) => n.id === 'master_eben')!;
    const rivalNatanIntro = STORY_NPCS.find((n) => n.id === 'rival_natan_intro')!;
    assert.equal(
      getTileAt(masterEben.tile.col, masterEben.tile.row),
      'P',
      'Master Eben must stand on the stone footpath area in Wilayah 1',
    );
    const ebenNatanDist = Math.hypot(
      masterEben.tile.col - rivalNatanIntro.tile.col,
      masterEben.tile.row - rivalNatanIntro.tile.row,
    );
    assert.ok(
      ebenNatanDist >= 4,
      `Master Eben (${masterEben.tile.col},${masterEben.tile.row}) must be >= 4 tiles away from Rival Natan (${rivalNatanIntro.tile.col},${rivalNatanIntro.tile.row}) so nametags never overlap (actual: ${ebenNatanDist.toFixed(2)})`,
    );

    // Master Nanda must be well separated from Shishi Gui so nametags never overlap
    const masterNanda = STORY_NPCS.find((n) => n.id === 'master_nanda')!;
    const shishiGui = ISLAND_NPCS.find((n) => n.id === 'shishi_gui')!;
    const tileDist = Math.hypot(
      masterNanda.tile.col - shishiGui.tile.col,
      masterNanda.tile.row - shishiGui.tile.row,
    );
    assert.ok(
      tileDist >= 3,
      `Master Nanda (${masterNanda.tile.col},${masterNanda.tile.row}) must be >= 3 tiles away from Shishi Gui (${shishiGui.tile.col},${shishiGui.tile.row}) (actual: ${tileDist.toFixed(2)})`,
    );

    assert.equal(ID_TEXT.story.masters.master_eben.nametag, 'Master Eben');
    assert.equal(ID_TEXT.story.masters.master_nanda.nametag, 'Master Nanda');
    assert.equal(ID_TEXT.story.masters.master_ardo.nametag, 'Master Ardo');
    assert.equal(ID_TEXT.story.rivalNatanGate.nametag, 'Rival Natan');

    // Wilayah 1 intro includes Kongzi (non-playable voice/silhouette), Master Eben, and Rival Natan interrupting
    const speakers = new Set(ID_TEXT.story.wilayah1Intro.map((b) => b.speakerKey));
    assert.ok(speakers.has('kongzi'));
    assert.ok(speakers.has('master_eben'));
    assert.ok(speakers.has('rival_natan'));
  });

  it('keeps Master Eben & Master Nanda purely conversational and restricts the 1 Moral Question exclusively to Master Ardo without unlocking Wu Chang', () => {
    assert.equal(hasMoralQuestion('master_eben'), false);
    assert.equal(hasMoralQuestion('master_nanda'), false);
    assert.equal(hasMoralQuestion('master_ardo'), true);
    assert.equal(MASTER_ARDO_MORAL_SPEC.masterId, 'master_ardo');
    assert.equal(MASTER_ARDO_MORAL_SPEC.dilemmaId, 'moral_ardo');

    assert.equal(hasCompletedMasterMiniGame('master_eben', ['li_ritual']), true);
    assert.equal(hasCompletedMasterMiniGame('master_nanda', ['yue_music']), true);
    assert.equal(hasCompletedMasterMiniGame('master_nanda', ['yu_chariot']), true);
    assert.equal(hasCompletedMasterMiniGame('master_ardo', ['cuju_ball']), true);

    // Master Ardo's moral question evaluates right/wrong without granting any Wu Chang virtues
    const ardoWrong = evaluateMasterArdoMoralChoice(1);
    assert.equal(ardoWrong.isCorrect, false);
    const ardoRight = evaluateMasterArdoMoralChoice(0);
    assert.equal(ardoRight.isCorrect, true);

    // Completing Master Ardo's moral step leaves Wu Chang strictly at 0/5
    const store = new ProgressStore(createMemoryStorage());
    store.markStoryStepCompleted('moral_ardo');
    assert.equal(store.getVirtueCount(), 0, 'Answering Master Ardo moral question must NOT unlock any Wu Chang virtue');
    assert.equal(store.isDragonGateUnlocked(), false);

    // Wu Chang 0/5 -> 5/5 is unlocked ONLY by winning core mini-games
    const coreWins = [
      'she_archery',
      'li_ritual',
      'mount_tai_climb',
      'yu_chariot',
      'yue_music',
    ] as const;
    for (const id of coreWins) {
      store.recordMiniGameResult({
        miniGameId: id,
        won: true,
        score: 800,
        maxScore: 1000,
        virtueEarned: CORE_MINIGAME_VIRTUE_MAP[id],
      });
    }
    assert.equal(store.getVirtueCount(), 5);
    assert.equal(store.isDragonGateUnlocked(), true);
    assert.deepEqual(store.getProgress().virtues, VIRTUE_ORDER);

    // ProgressStore must not expose grantVirtues bypass
    assert.equal('grantVirtues' in store, false);
  });

  it('generates dynamic Wu Chang X/5 progress dialogs without floating moral buttons or false 5/5 claims', () => {
    const ardoAt1 = formatMasterDynamicLines({
      masterId: 'master_ardo',
      unlockedCount: 1,
      totalVirtues: 5,
      hasWonRegionMiniGame: false,
    }).join(' ');
    assert.ok(ardoAt1.includes('1/5'), 'Must display actual dynamic 1/5 progress');
    assert.ok(!ardoAt1.includes('5/5'), 'Must NOT falsely claim 5/5 at 1/5 progress');
    assert.ok(!ardoAt1.includes('Gerbang Naga'), 'Must NOT direct to Gerbang Naga before 5/5');
    assert.ok(ardoAt1.includes('Lapangan Cuju'), 'Must direct player to the map Cuju arena');

    // Static praise strings for Master Ardo must never hardcode 5/5
    for (const opt of ID_TEXT.story.masters.master_ardo.moralOptions) {
      assert.ok(!opt.feedback.includes('5/5'), 'Master Ardo feedback must not hardcode 5/5');
    }

    // Revisit Master Ardo after winning Cuju on the map while still at 2/5 -> shows appreciation + 2/5
    const ardoAfterCujuAt2 = formatMasterDynamicLines({
      masterId: 'master_ardo',
      unlockedCount: 2,
      totalVirtues: 5,
      hasWonRegionMiniGame: true,
    }).join(' ');
    assert.ok(ardoAfterCujuAt2.includes('2/5'));
    assert.ok(!ardoAfterCujuAt2.includes('5/5'));
    assert.ok(ardoAfterCujuAt2.includes('diapresiasi'));

    // ONLY when unlockedCount === 5 should it announce 5/5 lengkap and point to Gerbang Naga / Rival Natan
    const atFull5 = formatMasterDynamicLines({
      masterId: 'master_nanda',
      unlockedCount: 5,
      totalVirtues: 5,
      hasWonRegionMiniGame: true,
    }).join(' ');
    assert.ok(atFull5.includes('5/5'));
    assert.ok(atFull5.includes('Gerbang Naga'));
    assert.ok(atFull5.includes('Rival Natan'));
  });

  it('disables Wilayah 1 auto-trigger intro, removes floating moral buttons, opens Master Ardo modal directly after dialogue, and performs full Reset Progres', () => {
    const islandSrc = readFileSync('src/scenes/IslandScene.ts', 'utf8');
    const idSrc = readFileSync('src/i18n/id.ts', 'utf8');
    const gameStateSrc = readFileSync('src/game/gameState.ts', 'utf8');
    const menuSrc = readFileSync('src/scenes/MenuScene.ts', 'utf8');

    assert.ok(!islandSrc.includes('launchStoryMiniGame'), 'Master NPCs must not directly launch mini-games');
    assert.ok(!islandSrc.includes('grantVirtues'), 'IslandScene must never grant Wu Chang outside mini-games');
    assert.ok(!idSrc.includes('Hadapi Ujian Sikap Moral'), 'Floating "Hadapi Ujian Sikap Moral" button text must be removed');
    assert.ok(
      !islandSrc.includes('this.time.delayedCall(220'),
      'Wilayah 1 intro must NOT auto-trigger via delayedCall on spawn',
    );
    assert.ok(
      islandSrc.includes('for (const line of ebenText.conversationLines)') &&
        !ID_TEXT.story.wilayah1Intro.some((b) => b.line.includes('Bicaralah denganku lagi')),
      'Wilayah 1 intro must automatically chain Master Eben personal briefing right after Rival Natan exits',
    );
    assert.ok(
      ID_TEXT.story.masters.master_eben.reminderLine.trim().length > 10 &&
        islandSrc.includes('ebenText.reminderLine'),
      'Revisiting Master Eben must show a concise reminder paired with dynamic Wu Chang X/5 progress',
    );
    assert.ok(
      islandSrc.includes('onClose: () => this.openMoralChoiceModal()'),
      'Master Ardo dialogue must open Moral Question modal automatically after the final line',
    );
    assert.ok(
      islandSrc.includes('setModalHudHidden(true)') && islandSrc.includes('setModalHudHidden(false)'),
      'IslandScene must hide HudScene while centered modals (Moral Choice / Kartu Kebajikan) are open',
    );
    assert.ok(
      islandSrc.includes('this.scene.bringToTop(SCENE_KEYS.ISLAND)'),
      'IslandScene must bring modal layer to top above HudScene while modal is active',
    );
    assert.ok(
      islandSrc.includes('this.sys.settings.data = {}'),
      'IslandScene must clear Phaser settings.data on init to prevent stale coordinates leaking',
    );
    assert.ok(
      gameStateSrc.includes('resetAllGameProgress') &&
        gameStateSrc.includes('REGISTRY_KEYS.QUIZ_SCORE, 0') &&
        menuSrc.includes('resetAllGameProgress(this)') &&
        menuSrc.includes('createCleanIslandStartData()'),
      'Reset Progres must clear localStorage, Phaser Registry, cached scene data, and launch IslandScene cleanly at Wilayah 1',
    );
  });

  it('provides complete Kartu Kebajikan edukasi (nama, arti Khonghucu, contoh sehari-hari) for all 5 Wu Chang virtues', () => {
    for (const v of VIRTUE_ORDER) {
      const card = ID_TEXT.virtueCards.cards[v];
      assert.ok(card.title.trim().length > 0, `Missing title for virtue card ${v}`);
      assert.ok(card.meaning.trim().length > 20, `Missing Confucian meaning for virtue card ${v}`);
      assert.ok(card.dailyExample.trim().length > 20, `Missing daily example for virtue card ${v}`);
    }
    assert.equal(Object.keys(MASTER_REGION_SPECS).length, 3);
  });
});

describe('Tugas Akhir Agama Khonghucu — Kuis Gerbang Naga & Persistensi Progres Cerita', () => {
  it('evaluates 5-question quiz accurately with pass threshold >= 3 and fail < 3', () => {
    assert.equal(DRAGON_GATE_QUIZ_TOTAL, 5);
    assert.equal(DRAGON_GATE_QUIZ_PASS_SCORE, 3);
    assert.equal(DRAGON_GATE_QUIZ_SPECS.length, 5);

    // Verify every question has 4 non-empty options & feedback strings
    for (const spec of DRAGON_GATE_QUIZ_SPECS) {
      const q = ID_TEXT.dragonGateQuiz.questions[spec.id];
      assert.ok(q.prompt.trim().length > 10);
      assert.equal(q.options.length, 4);
      q.options.forEach((opt) => assert.ok(opt.trim().length > 5));
      assert.ok(q.correctFeedback.trim().length > 10);
      assert.ok(q.wrongFeedback.trim().length > 10);
    }

    // Run 1: Pass with 3/5 correct
    let state = createDragonGateQuizState();
    DRAGON_GATE_QUIZ_SPECS.forEach((spec, idx) => {
      const pick = (idx < 3 ? spec.correctIndex : ((spec.correctIndex + 1) % 4)) as 0 | 1 | 2 | 3;
      state = submitDragonGateQuizAnswer(state, pick);
      assert.equal(state.phase, 'feedback');
      assert.equal(state.lastAnswerCorrect, idx < 3);
      state = advanceDragonGateQuiz(state);
    });
    assert.equal(state.phase, 'result');
    assert.equal(state.score, 3);
    assert.equal(isDragonGateQuizPassed(state.score), true);

    // Run 2: Fail with 2/5 correct
    let failState = createDragonGateQuizState();
    DRAGON_GATE_QUIZ_SPECS.forEach((spec, idx) => {
      const pick = (idx < 2 ? spec.correctIndex : ((spec.correctIndex + 1) % 4)) as 0 | 1 | 2 | 3;
      failState = submitDragonGateQuizAnswer(failState, pick);
      failState = advanceDragonGateQuiz(failState);
    });
    assert.equal(failState.phase, 'result');
    assert.equal(failState.score, 2);
    assert.equal(isDragonGateQuizPassed(failState.score), false);
  });

  it('stores quizScore in Phaser Registry and provides a clear BossDuelScene hook in DragonGateQuizScene', () => {
    const src = readFileSync('src/scenes/DragonGateQuizScene.ts', 'utf8');
    assert.ok(
      src.includes("this.registry.set('quizScore'") || src.includes('REGISTRY_KEYS.QUIZ_SCORE'),
      'DragonGateQuizScene must save quizScore into Phaser Registry',
    );
    assert.ok(
      src.includes('BossDuelScene'),
      'DragonGateQuizScene must include a clear transition hook comment for BossDuelScene',
    );
    assert.ok(
      src.includes('SCENE_KEYS.DRAGON_GATE_ENDING'),
      'DragonGateQuizScene must currently route victorious players to DragonGateEndingScene',
    );
  });

  it('persists story steps & bestQuizScore in ProgressStore, migrates Stage 5A v6 saves, and resets 100% cleanly', () => {
    const storage = createMemoryStorage();
    storage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        version: 6,
        virtues: ['ren', 'yi'],
        bestScores: { she_archery: 400 },
        completedMiniGames: ['she_archery'],
        completedBonusMiniGames: ['shu_calligraphy'],
        bonusBestScores: { shu_calligraphy: 900 },
        collectedItems: ['coin_naga_1', 'scroll_naga'],
        visitedRegions: ['naga', 'fenghuang'],
        discoveredSecrets: ['elder_koi_pond'],
        dragonFormUnlocked: false,
        activeForm: 'koi',
      }),
    );

    const store = new ProgressStore(storage);
    assert.deepEqual(store.getCompletedStorySteps(), []);
    assert.equal(store.getBestQuizScore(), 0);

    assert.equal(store.markStoryStepCompleted('wilayah1_intro').added, true);
    assert.equal(store.markStoryStepCompleted('moral_ardo').added, true);
    assert.equal(store.markStoryStepCompleted('dragon_gate_quiz').added, true);
    store.recordQuizScore(4);

    const reloaded = new ProgressStore(storage);
    assert.equal(reloaded.hasCompletedStoryStep('wilayah1_intro'), true);
    assert.equal(reloaded.hasCompletedStoryStep('moral_ardo'), true);
    assert.equal(reloaded.hasCompletedStoryStep('dragon_gate_quiz'), true);
    assert.equal(reloaded.getBestQuizScore(), 4);
    assert.equal(reloaded.hasVirtue('ren'), true);

    // Full reset must zero out every single counter, flag, visited region, and storage key
    reloaded.reset();
    assert.equal(storage.getItem(PROGRESS_STORAGE_KEY), null);
    assert.equal(reloaded.getVirtueCount(), 0);
    assert.deepEqual(reloaded.getCompletedMiniGames(), []);
    assert.deepEqual(reloaded.getCompletedBonusMiniGames(), []);
    assert.equal(reloaded.getCollectibleCounts().coins, 0);
    assert.equal(reloaded.getCollectibleCounts().scrolls, 0);
    assert.equal(reloaded.getSecretCounts().discovered, 0);
    assert.deepEqual(reloaded.getCompletedStorySteps(), []);
    assert.deepEqual(reloaded.getVisitedRegions(), ['naga']);
    assert.equal(reloaded.getBestQuizScore(), 0);
    assert.equal(reloaded.isDragonFormUnlocked(), false);
    assert.equal(reloaded.getActiveForm(), 'koi');
  });
});
