import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BONUS_MINIGAME_SPOTS,
  MINIGAME_PLACEHOLDERS,
  PLAYABLE_MINIGAME_SPOTS,
} from '../src/game/islandMapData.js';
import { REGION_ORDER } from '../src/game/islandRegions.js';
import {
  ISLAND_BUILDINGS,
  ISLAND_COLLECTIBLES,
  ISLAND_RESIDENTS,
  ISLAND_SIGNPOSTS,
  ISLAND_STELES,
  SECRET_AREA_ORDER,
  SISHU_BOOKS,
  type VirtueReactionTier,
} from '../src/game/islandWorldData.js';
import { ID_TEXT } from '../src/i18n/id.js';

function assertNonEmptyString(value: unknown, label: string): void {
  assert.equal(typeof value, 'string', `${label} must be a string`);
  assert.ok((value as string).trim().length > 0, `${label} must be non-empty`);
}

function assertNonEmptyLines(lines: readonly string[], label: string): void {
  assert.ok(Array.isArray(lines) && lines.length > 0, `${label} must have at least 1 line`);
  lines.forEach((line, idx) => assertNonEmptyString(line, `${label}[${idx}]`));
}

describe('i18n completeness for regions, NPC dialogs, and placeholders', () => {
  it('provides Indonesian metadata for all four Si Ling regions', () => {
    for (const regionId of REGION_ORDER) {
      const entry = ID_TEXT.regions[regionId];
      assert.ok(entry, `Missing region i18n for ${regionId}`);
      assertNonEmptyString(entry.name, `regions.${regionId}.name`);
      assertNonEmptyString(entry.shortName, `regions.${regionId}.shortName`);
      assertNonEmptyString(entry.mapCode, `regions.${regionId}.mapCode`);
      assertNonEmptyString(entry.subtitle, `regions.${regionId}.subtitle`);
    }
  });

  it('preserves complete Xiezhi archery arbiter dialogs from Stage 1', () => {
    assertNonEmptyString(ID_TEXT.island.npcNameXiezhi, 'island.npcNameXiezhi');
    assertNonEmptyString(ID_TEXT.island.interactPrompt, 'island.interactPrompt');
    assertNonEmptyString(ID_TEXT.island.acceptChallenge, 'island.acceptChallenge');
    assertNonEmptyString(ID_TEXT.island.declineChallenge, 'island.declineChallenge');
    assertNonEmptyLines(ID_TEXT.island.xiezhiIntroLines, 'island.xiezhiIntroLines');
    assertNonEmptyLines(
      ID_TEXT.island.xiezhiVictoryRepeatLines,
      'island.xiezhiVictoryRepeatLines',
    );
  });

  it('provides complete Pixiu merchant dialog and placeholder shop souvenir catalog', () => {
    const pixiu = ID_TEXT.npcs.pixiu;
    assertNonEmptyString(pixiu.name, 'npcs.pixiu.name');
    assertNonEmptyString(pixiu.shortLabel, 'npcs.pixiu.shortLabel');
    assertNonEmptyString(pixiu.interactPrompt, 'npcs.pixiu.interactPrompt');
    assertNonEmptyLines(pixiu.greetingLines, 'npcs.pixiu.greetingLines');
    assertNonEmptyString(pixiu.openShopChoice, 'npcs.pixiu.openShopChoice');
    assertNonEmptyString(pixiu.declineChoice, 'npcs.pixiu.declineChoice');

    assertNonEmptyString(pixiu.shop.title, 'npcs.pixiu.shop.title');
    assertNonEmptyString(pixiu.shop.comingSoonBadge, 'npcs.pixiu.shop.comingSoonBadge');
    assert.ok(pixiu.shop.items.length >= 4, 'Pixiu shop should showcase souvenirs for all regions');

    const seenIds = new Set<string>();
    for (const item of pixiu.shop.items) {
      assertNonEmptyString(item.id, 'shop item id');
      assert.ok(!seenIds.has(item.id), `Duplicate shop item id: ${item.id}`);
      seenIds.add(item.id);
      assertNonEmptyString(item.name, `shop.${item.id}.name`);
      assertNonEmptyString(item.regionTag, `shop.${item.id}.regionTag`);
      assertNonEmptyString(item.description, `shop.${item.id}.description`);
      assertNonEmptyString(item.merchantNote, `shop.${item.id}.merchantNote`);
    }
  });

  it('provides complete Baize encyclopedia covering Pulau Si Ling, Wu Chang, and Enam Seni', () => {
    const baize = ID_TEXT.npcs.baize;
    assertNonEmptyString(baize.name, 'npcs.baize.name');
    assertNonEmptyString(baize.shortLabel, 'npcs.baize.shortLabel');
    assertNonEmptyString(baize.interactPrompt, 'npcs.baize.interactPrompt');
    assertNonEmptyString(baize.menuTitle, 'npcs.baize.menuTitle');
    assertNonEmptyString(baize.menuGreeting, 'npcs.baize.menuGreeting');

    const topicIds = baize.topics.map((t) => t.id);
    assert.deepEqual(topicIds, ['island', 'virtues', 'sixArts']);

    for (const topic of baize.topics) {
      assertNonEmptyString(topic.title, `baize.topics.${topic.id}.title`);
      assertNonEmptyLines(topic.lines, `baize.topics.${topic.id}.lines`);
    }

    const virtuesText = baize.topics.find((t) => t.id === 'virtues')!.lines.join(' ');
    for (const virtueName of ['Ren', 'Yi', 'Li', 'Zhi', 'Xin']) {
      assert.ok(
        virtuesText.includes(virtueName),
        `Baize Wu Chang topic must explain virtue '${virtueName}'`,
      );
    }

    const sixArtsText = baize.topics.find((t) => t.id === 'sixArts')!.lines.join(' ');
    assert.ok(sixArtsText.includes('Enam Seni'), 'Baize sixArts topic must mention Enam Seni');
  });

  it('provides Shishi gatekeeper dialogs for every one of the four regions', () => {
    for (const regionId of REGION_ORDER) {
      const shishi = ID_TEXT.npcs.shishi[regionId];
      assert.ok(shishi, `Missing Shishi dialog for region ${regionId}`);
      assertNonEmptyString(shishi.name, `shishi.${regionId}.name`);
      assertNonEmptyString(shishi.shortLabel, `shishi.${regionId}.shortLabel`);
      assertNonEmptyString(shishi.interactPrompt, `shishi.${regionId}.interactPrompt`);
      assertNonEmptyLines(shishi.lines, `shishi.${regionId}.lines`);
    }
  });

  it('activates all 7 core island mini-game branches with zero remaining core placeholders', () => {
    assert.equal(
      MINIGAME_PLACEHOLDERS.length,
      0,
      'All 7 core mini-game spots (Xiezhi She + 6 playable spots) should now be active',
    );
    assert.equal(
      PLAYABLE_MINIGAME_SPOTS.length,
      6,
      'PLAYABLE_MINIGAME_SPOTS must include all 6 non-Xiezhi core branches',
    );

    for (const spot of MINIGAME_PLACEHOLDERS) {
      const text = ID_TEXT.placeholders[spot.id];
      assert.ok(text, `Missing placeholder i18n for ${spot.id}`);
      assertNonEmptyString(text.title, `placeholders.${spot.id}.title`);
      assertNonEmptyString(text.mapLabel, `placeholders.${spot.id}.mapLabel`);
      assertNonEmptyString(text.interactPrompt, `placeholders.${spot.id}.interactPrompt`);
      assertNonEmptyLines(text.lines, `placeholders.${spot.id}.lines`);
    }
  });

  it('provides Indonesian dialogs and UI texts for active Stage 3A mini-games (Li & Mount Tai)', () => {
    assert.ok(PLAYABLE_MINIGAME_SPOTS.length >= 2, 'Must include Li and Mount Tai active spots');

    for (const spot of PLAYABLE_MINIGAME_SPOTS) {
      const text = ID_TEXT.playableSpots[spot.id];
      assert.ok(text, `Missing playable spot i18n for ${spot.id}`);
      assertNonEmptyString(text.title, `playableSpots.${spot.id}.title`);
      assertNonEmptyString(text.mapLabel, `playableSpots.${spot.id}.mapLabel`);
      assertNonEmptyString(text.interactPrompt, `playableSpots.${spot.id}.interactPrompt`);
      assertNonEmptyLines(text.introLines, `playableSpots.${spot.id}.introLines`);
      assertNonEmptyLines(
        text.victoryRepeatLines,
        `playableSpots.${spot.id}.victoryRepeatLines`,
      );
    }

    assertNonEmptyString(ID_TEXT.liRitual.title, 'liRitual.title');
    assertNonEmptyString(ID_TEXT.liRitual.controlsHint, 'liRitual.controlsHint');
    assertNonEmptyString(ID_TEXT.liRitual.moves.salute.name, 'liRitual.moves.salute.name');
    assertNonEmptyString(ID_TEXT.liRitual.moves.bow.name, 'liRitual.moves.bow.name');
    assertNonEmptyString(ID_TEXT.liRitual.resultHeadingWin, 'liRitual.resultHeadingWin');
    assertNonEmptyString(ID_TEXT.liRitual.resultHeadingLose, 'liRitual.resultHeadingLose');

    assertNonEmptyString(ID_TEXT.mountTai.title, 'mountTai.title');
    assertNonEmptyString(ID_TEXT.mountTai.controlsHint, 'mountTai.controlsHint');
    assertNonEmptyString(ID_TEXT.mountTai.summitLabel, 'mountTai.summitLabel');
    assertNonEmptyString(ID_TEXT.mountTai.resultHeadingWin, 'mountTai.resultHeadingWin');
    assertNonEmptyString(ID_TEXT.mountTai.resultHeadingLose, 'mountTai.resultHeadingLose');
  });

  it('provides Indonesian dialogs and UI texts for active Stage 3B mini-games (Yu & Yue)', () => {
    assert.ok(
      PLAYABLE_MINIGAME_SPOTS.some((spot) => spot.id === 'yu_chariot'),
      'PLAYABLE_MINIGAME_SPOTS must include yu_chariot',
    );
    assert.ok(
      PLAYABLE_MINIGAME_SPOTS.some((spot) => spot.id === 'yue_music'),
      'PLAYABLE_MINIGAME_SPOTS must include yue_music',
    );

    assertNonEmptyString(ID_TEXT.yuChariot.title, 'yuChariot.title');
    assertNonEmptyString(ID_TEXT.yuChariot.switchLaneButton, 'yuChariot.switchLaneButton');
    assertNonEmptyString(ID_TEXT.yuChariot.boostButton, 'yuChariot.boostButton');
    assertNonEmptyString(ID_TEXT.yuChariot.controlsHint, 'yuChariot.controlsHint');
    assertNonEmptyString(ID_TEXT.yuChariot.resultHeadingWin, 'yuChariot.resultHeadingWin');
    assertNonEmptyString(ID_TEXT.yuChariot.resultHeadingLose, 'yuChariot.resultHeadingLose');

    assertNonEmptyString(ID_TEXT.yueMusic.title, 'yueMusic.title');
    assertNonEmptyString(ID_TEXT.yueMusic.controlsHint, 'yueMusic.controlsHint');
    assertNonEmptyString(
      ID_TEXT.yueMusic.instruments.guqin.name,
      'yueMusic.instruments.guqin.name',
    );
    assertNonEmptyString(
      ID_TEXT.yueMusic.instruments.bell.name,
      'yueMusic.instruments.bell.name',
    );
    assertNonEmptyString(ID_TEXT.yueMusic.resultHeadingWin, 'yueMusic.resultHeadingWin');
    assertNonEmptyString(ID_TEXT.yueMusic.resultHeadingLose, 'yueMusic.resultHeadingLose');
  });

  it('provides Indonesian dialogs and UI texts for Stage 3C mini-games (Pengembaraan Kongzi & Cuju)', () => {
    assert.ok(
      PLAYABLE_MINIGAME_SPOTS.some((spot) => spot.id === 'journey_run'),
      'PLAYABLE_MINIGAME_SPOTS must include journey_run',
    );
    assert.ok(
      PLAYABLE_MINIGAME_SPOTS.some((spot) => spot.id === 'cuju_ball'),
      'PLAYABLE_MINIGAME_SPOTS must include cuju_ball',
    );

    const journey = ID_TEXT.kongziJourney;
    assertNonEmptyString(journey.title, 'kongziJourney.title');
    assert.equal(journey.runnerLabel, 'Xiao Li');
    assertNonEmptyString(journey.mentorBadge, 'kongziJourney.mentorBadge');
    assertNonEmptyString(journey.sprintButton, 'kongziJourney.sprintButton');
    assertNonEmptyString(journey.recoverButton, 'kongziJourney.recoverButton');
    assertNonEmptyString(journey.controlsHint, 'kongziJourney.controlsHint');
    assertNonEmptyString(journey.resultHeadingWin, 'kongziJourney.resultHeadingWin');
    assertNonEmptyString(journey.resultHeadingLose, 'kongziJourney.resultHeadingLose');
    for (const stateId of ['lu', 'wei', 'chen', 'cai'] as const) {
      assertNonEmptyString(journey.states[stateId].name, `kongziJourney.states.${stateId}.name`);
      assertNonEmptyString(
        journey.states[stateId].wisdomQuote,
        `kongziJourney.states.${stateId}.wisdomQuote`,
      );
    }

    const cuju = ID_TEXT.cuju;
    assertNonEmptyString(cuju.title, 'cuju.title');
    assertNonEmptyString(cuju.playerTeamName, 'cuju.playerTeamName');
    assertNonEmptyString(cuju.opponentTeamName, 'cuju.opponentTeamName');
    assertNonEmptyString(cuju.moveButton, 'cuju.moveButton');
    assertNonEmptyString(cuju.contextualButtons.pass, 'cuju.contextualButtons.pass');
    assertNonEmptyString(cuju.contextualButtons.shoot, 'cuju.contextualButtons.shoot');
    assertNonEmptyString(cuju.contextualButtons.tackle, 'cuju.contextualButtons.tackle');
    assertNonEmptyString(cuju.resultHeadingWin, 'cuju.resultHeadingWin');
    assertNonEmptyString(cuju.resultHeadingLose, 'cuju.resultHeadingLose');
  });

  it('annotates Confucian/religious terms in src/i18n/id.ts with TODO(review-matakin)', () => {
    const i18nSource = readFileSync('src/i18n/id.ts', 'utf8');
    const matches = i18nSource.match(/TODO\(review-matakin\)/g) ?? [];
    assert.ok(
      matches.length >= 34,
      `Expected TODO(review-matakin) annotations on religious/cultural terms including Bonus Kaligrafi & Hitung in src/i18n/id.ts (found ${matches.length})`,
    );
  });

  it('provides complete Indonesian i18n texts for Stage 4A Bonus Enam Seni mini-games (Kaligrafi Shu & Hitung Shu)', () => {
    assert.equal(BONUS_MINIGAME_SPOTS.length, 2);
    for (const spot of BONUS_MINIGAME_SPOTS) {
      const text = ID_TEXT.bonusSpots[spot.id];
      assert.ok(text, `Missing bonus spot i18n for ${spot.id}`);
      assertNonEmptyString(text.title, `bonusSpots.${spot.id}.title`);
      assertNonEmptyString(text.mapLabel, `bonusSpots.${spot.id}.mapLabel`);
      assertNonEmptyString(text.interactPrompt, `bonusSpots.${spot.id}.interactPrompt`);
      assertNonEmptyLines(text.introLines, `bonusSpots.${spot.id}.introLines`);
      assertNonEmptyLines(text.victoryRepeatLines, `bonusSpots.${spot.id}.victoryRepeatLines`);
    }

    // Calligraphy UI strings
    const cal = ID_TEXT.calligraphy;
    assertNonEmptyString(cal.title, 'calligraphy.title');
    assertNonEmptyString(cal.controlsHint, 'calligraphy.controlsHint');
    assertNonEmptyString(cal.strokeButtonLabel, 'calligraphy.strokeButtonLabel');
    assertNonEmptyString(cal.resultHeadingWin, 'calligraphy.resultHeadingWin');
    assertNonEmptyString(cal.resultHeadingLose, 'calligraphy.resultHeadingLose');
    for (const dir of ['left_sweep', 'vertical', 'horizontal'] as const) {
      assertNonEmptyString(cal.directions[dir].name, `calligraphy.directions.${dir}.name`);
    }
    for (const ch of ['gong', 'ren', 'zheng'] as const) {
      assertNonEmptyString(cal.characters[ch].meaning, `calligraphy.characters.${ch}.meaning`);
      assertNonEmptyString(cal.characters[ch].note, `calligraphy.characters.${ch}.note`);
    }

    // Math Abacus UI strings
    const math = ID_TEXT.mathAbacus;
    assertNonEmptyString(math.title, 'mathAbacus.title');
    assertNonEmptyString(math.controlsHint, 'mathAbacus.controlsHint');
    assertNonEmptyString(math.rodsHeading, 'mathAbacus.rodsHeading');
    assertNonEmptyString(math.suanpanHeading, 'mathAbacus.suanpanHeading');
    assertNonEmptyString(math.resultHeadingWin, 'mathAbacus.resultHeadingWin');
    assertNonEmptyString(math.resultHeadingLose, 'mathAbacus.resultHeadingLose');
    assertNonEmptyString(math.columns.tens.name, 'mathAbacus.columns.tens.name');
    assertNonEmptyString(math.columns.ones.name, 'mathAbacus.columns.ones.name');

    // HUD & menu bonus badge strings
    assertNonEmptyString(ID_TEXT.hud.bonusHeading, 'hud.bonusHeading');
    assertNonEmptyString(ID_TEXT.hud.bonusBadgeNames.shu_calligraphy, 'hud.bonusBadgeNames.shu_calligraphy');
    assertNonEmptyString(ID_TEXT.hud.bonusBadgeNames.shu_math, 'hud.bonusBadgeNames.shu_math');
    assertNonEmptyString(ID_TEXT.menu.bonusBadgesSummary(2, 2), 'menu.bonusBadgesSummary');
  });

  it('provides complete Indonesian i18n keys for resident NPCs, steles, signposts, collectibles, Pixiu integration, HUD, and Shishi fast travel', () => {
    const tiers: readonly VirtueReactionTier[] = [
      'early',
      'growing',
      'nearComplete',
      'complete',
    ];

    for (const resident of ISLAND_RESIDENTS) {
      const entry = ID_TEXT.residents[resident.id];
      assert.ok(entry, `Missing resident i18n for ${resident.id}`);
      assertNonEmptyString(entry.name, `residents.${resident.id}.name`);
      assertNonEmptyString(entry.interactPrompt, `residents.${resident.id}.interactPrompt`);
      for (const tier of tiers) {
        assertNonEmptyLines(
          entry.reactions[tier],
          `residents.${resident.id}.reactions.${tier}`,
        );
      }
    }

    for (const stele of ISLAND_STELES) {
      const entry = ID_TEXT.steles[stele.id];
      assert.ok(entry, `Missing stele i18n for ${stele.id}`);
      assertNonEmptyString(entry.title, `steles.${stele.id}.title`);
      assertNonEmptyString(entry.mapLabel, `steles.${stele.id}.mapLabel`);
      assertNonEmptyString(entry.interactPrompt, `steles.${stele.id}.interactPrompt`);
      assertNonEmptyLines(entry.lines, `steles.${stele.id}.lines`);
    }

    for (const sign of ISLAND_SIGNPOSTS) {
      const entry = ID_TEXT.signposts[sign.id];
      assert.ok(entry, `Missing signpost i18n for ${sign.id}`);
      assertNonEmptyString(entry.title, `signposts.${sign.id}.title`);
      assertNonEmptyString(entry.interactPrompt, `signposts.${sign.id}.interactPrompt`);
      assertNonEmptyLines(entry.lines, `signposts.${sign.id}.lines`);
    }

    assertNonEmptyString(ID_TEXT.collectibles.coinName, 'collectibles.coinName');
    assertNonEmptyString(ID_TEXT.collectibles.scrollName, 'collectibles.scrollName');
    for (const item of ISLAND_COLLECTIBLES) {
      const entry = ID_TEXT.collectibles.items[item.id];
      assert.ok(entry, `Missing collectible i18n for ${item.id}`);
      assertNonEmptyString(entry.name, `collectibles.items.${item.id}.name`);
      assertNonEmptyString(entry.regionNote, `collectibles.items.${item.id}.regionNote`);
    }

    // Pixiu shop collectible integration strings
    assertNonEmptyString(
      ID_TEXT.npcs.pixiu.shop.collectorReadyBadge,
      'pixiu.shop.collectorReadyBadge',
    );
    assertNonEmptyString(
      ID_TEXT.npcs.pixiu.shop.collectibleHeader(2, 8, 1, 4),
      'pixiu.shop.collectibleHeader',
    );
    assertNonEmptyString(
      ID_TEXT.npcs.pixiu.shop.regionProgressLine(1, 2, 1, 1),
      'pixiu.shop.regionProgressLine',
    );
    assertNonEmptyLines(
      ID_TEXT.npcs.pixiu.greetingWithCollectibles(2, 1),
      'pixiu.greetingWithCollectibles',
    );

    // Shishi fast travel UI strings
    const ft = ID_TEXT.npcs.shishiFastTravel;
    assertNonEmptyString(ft.openChoice, 'shishiFastTravel.openChoice');
    assertNonEmptyString(ft.closeChoice, 'shishiFastTravel.closeChoice');
    assertNonEmptyString(ft.panelTitle, 'shishiFastTravel.panelTitle');
    assertNonEmptyString(ft.panelSubtitle, 'shishiFastTravel.panelSubtitle');
    assertNonEmptyString(ft.currentBadge, 'shishiFastTravel.currentBadge');
    assertNonEmptyString(ft.readyBadge, 'shishiFastTravel.readyBadge');
    assertNonEmptyString(ft.lockedBadge, 'shishiFastTravel.lockedBadge');
    assertNonEmptyString(ft.lockedHint, 'shishiFastTravel.lockedHint');
    assertNonEmptyString(ft.closeLabel, 'shishiFastTravel.closeLabel');

    // HUD minimap legend, collectibles counter & sprint hint
    assertNonEmptyString(ID_TEXT.hud.minimapLegend, 'hud.minimapLegend');
    assertNonEmptyString(ID_TEXT.hud.collectiblesHeading, 'hud.collectiblesHeading');
    assert.ok(
      ID_TEXT.hud.controlsCompact.includes('Shift'),
      'HUD controls hint should mention Shift sprint/dash',
    );
  });

  it('provides complete Indonesian i18n texts & TODO(review-matakin) annotations for Stage 4B Local 2P (Li & Cuju) and Hidden Secrets (Si Shu & Kolam Koi Tua)', () => {
    // Li 2P mode select & duel UI texts
    assertNonEmptyString(ID_TEXT.liRitual.modeSelect.heading, 'liRitual.modeSelect.heading');
    assertNonEmptyString(ID_TEXT.liRitual.modeSelect.onePlayerTitle, 'liRitual.modeSelect.onePlayerTitle');
    assertNonEmptyString(ID_TEXT.liRitual.modeSelect.twoPlayerTitle, 'liRitual.modeSelect.twoPlayerTitle');
    assertNonEmptyString(ID_TEXT.liRitual.modeSelect.p1KeysSummary, 'liRitual.modeSelect.p1KeysSummary');
    assertNonEmptyString(ID_TEXT.liRitual.modeSelect.p2KeysSummary, 'liRitual.modeSelect.p2KeysSummary');
    assertNonEmptyString(ID_TEXT.liRitual.twoPlayer.resultHeadingP1Win, 'liRitual.twoPlayer.resultHeadingP1Win');
    assertNonEmptyString(ID_TEXT.liRitual.twoPlayer.resultHeadingP2Win, 'liRitual.twoPlayer.resultHeadingP2Win');
    assertNonEmptyString(ID_TEXT.liRitual.twoPlayer.resultHeadingDraw, 'liRitual.twoPlayer.resultHeadingDraw');
    assertNonEmptyString(ID_TEXT.liRitual.twoPlayer.rematchButton, 'liRitual.twoPlayer.rematchButton');

    // Cuju 2P mode select & duel UI texts
    assertNonEmptyString(ID_TEXT.cuju.modeSelect.heading, 'cuju.modeSelect.heading');
    assertNonEmptyString(ID_TEXT.cuju.modeSelect.onePlayerTitle, 'cuju.modeSelect.onePlayerTitle');
    assertNonEmptyString(ID_TEXT.cuju.modeSelect.twoPlayerTitle, 'cuju.modeSelect.twoPlayerTitle');
    assertNonEmptyString(ID_TEXT.cuju.modeSelect.p1KeysSummary, 'cuju.modeSelect.p1KeysSummary');
    assertNonEmptyString(ID_TEXT.cuju.modeSelect.p2KeysSummary, 'cuju.modeSelect.p2KeysSummary');
    assertNonEmptyString(ID_TEXT.cuju.twoPlayer.resultHeadingP1Win, 'cuju.twoPlayer.resultHeadingP1Win');
    assertNonEmptyString(ID_TEXT.cuju.twoPlayer.resultHeadingP2Win, 'cuju.twoPlayer.resultHeadingP2Win');
    assertNonEmptyString(ID_TEXT.cuju.twoPlayer.resultHeadingDraw, 'cuju.twoPlayer.resultHeadingDraw');
    assertNonEmptyString(ID_TEXT.cuju.twoPlayer.rematchButton, 'cuju.twoPlayer.rematchButton');

    // Four Books of Si Shu texts
    assertNonEmptyString(ID_TEXT.secrets.sishuChamber.plaqueLabel, 'secrets.sishuChamber.plaqueLabel');
    for (const book of SISHU_BOOKS) {
      const text = ID_TEXT.secrets.sishuChamber.books[book.id];
      assert.ok(text, `Missing Si Shu book text for ${book.id}`);
      assertNonEmptyString(text.title, `sishu.${book.id}.title`);
      assertNonEmptyString(text.shortLabel, `sishu.${book.id}.shortLabel`);
      assertNonEmptyString(text.interactPrompt, `sishu.${book.id}.interactPrompt`);
      assertNonEmptyLines(text.lines, `sishu.${book.id}.lines`);
    }

    // Elder Koi Pond NPC adaptive reactions across all 4 virtue tiers
    const tiers: readonly VirtueReactionTier[] = ['early', 'growing', 'nearComplete', 'complete'];
    assertNonEmptyString(ID_TEXT.secrets.elderKoi.name, 'secrets.elderKoi.name');
    assertNonEmptyString(ID_TEXT.secrets.elderKoi.interactPrompt, 'secrets.elderKoi.interactPrompt');
    for (const tier of tiers) {
      assertNonEmptyLines(
        ID_TEXT.secrets.elderKoi.reactions[tier],
        `secrets.elderKoi.reactions.${tier}`,
      );
    }

    // HUD & Menu secrets tracking labels
    assertNonEmptyString(ID_TEXT.hud.secretsCounter(1, 2), 'hud.secretsCounter');
    assertNonEmptyString(ID_TEXT.menu.secretsSummary(2, 2), 'menu.secretsSummary');
    for (const secretId of SECRET_AREA_ORDER) {
      assertNonEmptyString(
        ID_TEXT.hud.secretAreaNames[secretId],
        `hud.secretAreaNames.${secretId}`,
      );
    }

    // Verify TODO(review-matakin) annotations explicitly cover the Si Shu & Elder Koi section
    const i18nSource = readFileSync('src/i18n/id.ts', 'utf8');
    const secretsStart = i18nSource.indexOf('secrets:');
    assert.ok(secretsStart > 0, 'src/i18n/id.ts must define secrets section');
    const secretsSlice = i18nSource.slice(secretsStart);
    const matakinCountInSecrets = (secretsSlice.match(/TODO\(review-matakin\)/g) ?? []).length;
    assert.ok(
      matakinCountInSecrets >= 6,
      `Expected TODO(review-matakin) on Ruang Kitab Si Shu, all 4 books, and Koi Tua (found ${matakinCountInSecrets})`,
    );
  });

  it('provides complete Indonesian i18n texts & TODO(review-matakin) annotations for Stage 5A (Title Screen, Village Buildings, Dragon Gate Ending & Audio)', () => {
    // Stardew-style menu buttons, confirmation modal & info panel
    assertNonEmptyString(ID_TEXT.menu.titlePlaqueFull, 'menu.titlePlaqueFull');
    assertNonEmptyString(ID_TEXT.menu.continueShort, 'menu.continueShort');
    assertNonEmptyString(ID_TEXT.menu.newGameShort, 'menu.newGameShort');
    assertNonEmptyString(ID_TEXT.menu.audioOnButton, 'menu.audioOnButton');
    assertNonEmptyString(ID_TEXT.menu.audioOffButton, 'menu.audioOffButton');
    assertNonEmptyString(ID_TEXT.menu.infoControlsButton, 'menu.infoControlsButton');
    assertNonEmptyString(ID_TEXT.menu.newGameConfirmTitle, 'menu.newGameConfirmTitle');
    assertNonEmptyString(ID_TEXT.menu.newGameConfirmBody, 'menu.newGameConfirmBody');
    assertNonEmptyString(ID_TEXT.menu.infoModalTitle, 'menu.infoModalTitle');
    assertNonEmptyLines(ID_TEXT.menu.infoControlsLines, 'menu.infoControlsLines');
    assertNonEmptyLines(ID_TEXT.menu.infoAboutLines, 'menu.infoAboutLines');

    // HUD audio toggle, Dragon Gate beacon & Dragon/Koi form toggle
    assertNonEmptyString(ID_TEXT.hud.audioOnPill, 'hud.audioOnPill');
    assertNonEmptyString(ID_TEXT.hud.audioOffPill, 'hud.audioOffPill');
    assertNonEmptyString(ID_TEXT.hud.dragonGateReadyPill, 'hud.dragonGateReadyPill');
    assertNonEmptyString(ID_TEXT.hud.formDragonPill, 'hud.formDragonPill');
    assertNonEmptyString(ID_TEXT.hud.formKoiPill, 'hud.formKoiPill');

    // All 7 village & landmark buildings
    for (const building of ISLAND_BUILDINGS) {
      const entry = ID_TEXT.buildings[building.id];
      assert.ok(entry, `Missing building i18n for ${building.id}`);
      assertNonEmptyString(entry.name, `buildings.${building.id}.name`);
      assertNonEmptyString(entry.signLabel, `buildings.${building.id}.signLabel`);
      assertNonEmptyString(entry.interactPrompt, `buildings.${building.id}.interactPrompt`);
      assertNonEmptyString(entry.atmosphereLine, `buildings.${building.id}.atmosphereLine`);
    }

    // Dragon Gate & Ending cutscene / Kongzi closing message / Summary & Credits
    const dg = ID_TEXT.dragonGate;
    assertNonEmptyString(dg.plaqueLabel, 'dragonGate.plaqueLabel');
    assertNonEmptyString(dg.interactPromptLocked, 'dragonGate.interactPromptLocked');
    assertNonEmptyString(dg.interactPromptOpen, 'dragonGate.interactPromptOpen');
    assertNonEmptyLines(
      dg.lockedLines(4, 5, ['Xin (Dapat Dipercaya)']),
      'dragonGate.lockedLines',
    );
    assertNonEmptyLines(dg.openPromptLines, 'dragonGate.openPromptLines');
    assertNonEmptyString(dg.ending.stage1Caption, 'dragonGate.ending.stage1Caption');
    assertNonEmptyString(dg.ending.stage2Caption, 'dragonGate.ending.stage2Caption');
    assertNonEmptyString(dg.ending.kongziVoiceLabel, 'dragonGate.ending.kongziVoiceLabel');
    assertNonEmptyLines(dg.ending.kongziClosingLines, 'dragonGate.ending.kongziClosingLines');
    assertNonEmptyString(dg.ending.summaryTitle, 'dragonGate.ending.summaryTitle');
    assertNonEmptyString(dg.ending.continueExploreButton, 'dragonGate.ending.continueExploreButton');
    assertNonEmptyString(dg.ending.replayEndingButton, 'dragonGate.ending.replayEndingButton');
    assertNonEmptyLines(dg.ending.creditsLines, 'dragonGate.ending.creditsLines');

    // Verify TODO(review-matakin) covers Dragon Gate ending & Kongzi closing message
    const i18nSource = readFileSync('src/i18n/id.ts', 'utf8');
    const dgStart = i18nSource.indexOf('dragonGate:');
    assert.ok(dgStart > 0, 'src/i18n/id.ts must define dragonGate section');
    const dgSlice = i18nSource.slice(dgStart);
    const matakinCountInDragonGate = (dgSlice.match(/TODO\(review-matakin\)/g) ?? []).length;
    assert.ok(
      matakinCountInDragonGate >= 4,
      `Expected TODO(review-matakin) on Dragon Gate & Kongzi ending wisdom texts (found ${matakinCountInDragonGate})`,
    );
  });
});
