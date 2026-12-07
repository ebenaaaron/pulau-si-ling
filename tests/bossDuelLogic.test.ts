import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SCENE_KEYS } from '../src/game/config.js';
import { ID_TEXT } from '../src/i18n/id.js';
import {
  ARENA_LEFT_X,
  ARENA_RIGHT_X,
  BOSS_ANTI_SPAM_COUNTER_CHANCE,
  BOSS_ATTACK_SPECS,
  BOSS_DUEL_HARMONY_MAX,
  BOSS_DUEL_ROUND_SECONDS,
  BOSS_MAX_HP,
  BOSS_PHASE2_DAMAGE_MULTIPLIER,
  FIGHTER_GRAVITY,
  GUARD_DAMAGE_REDUCTION,
  GUARD_HARMONY_GAIN,
  HARMONY_BONUS_PER_QUIZ_POINT,
  PLAYER_ATTACK_SPECS,
  PLAYER_JUMP_VELOCITY,
  PLAYER_MAX_HP,
  PLAYER_POST_HIT_IFRAMES_MS,
  SHADOW_DASH_TELEGRAPH_MS,
  addHarmony,
  canActivateUltimate,
  computeBossAttackDamage,
  computeIncomingDamageToBoss,
  computeIncomingDamageToPlayer,
  computeInitialHarmonyFromQuizScore,
  evaluateDuelOutcome,
  getBossPhaseTuning,
  getNextComboAttack,
  isBossNearCorner,
  isBossPhaseTwo,
  selectBossAiIntent,
  shouldBossAntiSpamCounter,
  shouldBossTriggerAntiStunlock,
  shouldGrantPlayerPostHitIframes,
} from '../src/minigames/bossDuel/bossDuelLogic.js';

describe('Boss Duel — Uji Tanding Kehormatan (Normal Difficulty & Balanced Harmony)', () => {
  it('preserves modest starting Bar Harmoni (+3% per quiz answer, max 15%) and guard-focused charge pacing', () => {
    assert.equal(HARMONY_BONUS_PER_QUIZ_POINT, 3);
    assert.equal(computeInitialHarmonyFromQuizScore(0), 0);
    assert.equal(computeInitialHarmonyFromQuizScore(3), 9);
    assert.equal(computeInitialHarmonyFromQuizScore(4), 12);
    assert.equal(computeInitialHarmonyFromQuizScore(5), 15);
    assert.equal(computeInitialHarmonyFromQuizScore(10), 15);
    assert.equal(computeInitialHarmonyFromQuizScore(-2), 0);

    // Preserved pacing: J = +3%, K = +6%, Perisai Li guard = +10%
    assert.equal(PLAYER_ATTACK_SPECS.combo1.harmonyOnHit, 3);
    assert.equal(PLAYER_ATTACK_SPECS.combo2.harmonyOnHit, 3);
    assert.equal(PLAYER_ATTACK_SPECS.combo3.harmonyOnHit, 3);
    assert.equal(PLAYER_ATTACK_SPECS.heavy.harmonyOnHit, 6);
    assert.equal(GUARD_HARMONY_GAIN, 10);

    assert.equal(addHarmony(90, 25), BOSS_DUEL_HARMONY_MAX);
    assert.equal(canActivateUltimate(99), false);
    assert.equal(canActivateUltimate(100), true);
  });

  it('mitigates 80% incoming damage when holding Perisai Li (L/S) and awards +10% Harmony per block', () => {
    assert.equal(GUARD_DAMAGE_REDUCTION, 0.8);

    const blockedDash = computeIncomingDamageToPlayer(10, true, 'shadow_dash');
    assert.equal(blockedDash.blocked, true);
    assert.equal(blockedDash.finalDamage, 2); // exact 80% mitigation
    assert.equal(blockedDash.harmonyGain, 10);

    const unblockedDash = computeIncomingDamageToPlayer(10, false, 'shadow_dash');
    assert.equal(unblockedDash.blocked, false);
    assert.equal(unblockedDash.finalDamage, 10);
    assert.ok(unblockedDash.harmonyGain <= 3);
  });

  it('chains 3-hit quick combo smoothly, empowers Tebasan Yi (K), and breaks guard with Jurus Harmoni', () => {
    assert.equal(getNextComboAttack(0, false), 'combo1');
    assert.equal(getNextComboAttack(1, true), 'combo2');
    assert.equal(getNextComboAttack(2, true), 'combo3');
    assert.equal(getNextComboAttack(3, true), 'combo1');
    assert.equal(getNextComboAttack(2, false), 'combo1');

    assert.ok(PLAYER_ATTACK_SPECS.heavy.damage > PLAYER_ATTACK_SPECS.combo1.damage);
    assert.ok(PLAYER_ATTACK_SPECS.heavy.knockback > PLAYER_ATTACK_SPECS.combo1.knockback);
    assert.ok(PLAYER_ATTACK_SPECS.ultimate.damage > PLAYER_ATTACK_SPECS.heavy.damage);

    const ultVsGuard = computeIncomingDamageToBoss('ultimate', true);
    assert.equal(ultVsGuard.guardBroken, true);
    assert.equal(ultVsGuard.blocked, false);
    assert.ok(ultVsGuard.finalDamage >= 20);

    const lightVsGuard = computeIncomingDamageToBoss('combo1', true);
    assert.equal(lightVsGuard.blocked, true);
    assert.equal(lightVsGuard.guardBroken, false);
    assert.ok(lightVsGuard.harmonyGain > 0);
  });

  it('tunes Rival Natan to Normal difficulty (HP 115-120, -35%-40% dmg, 0.9-1.2s recovery, ~20% counter, 0.45-0.5s telegraph, +10% Phase 2, and ~0.5s Xiao Li i-frames)', () => {
    assert.equal(PLAYER_MAX_HP, 100);
    assert.ok(
      BOSS_MAX_HP >= 115 && BOSS_MAX_HP <= 120,
      `Rival Natan Max HP (${BOSS_MAX_HP}) should be within 115-120`,
    );

    // 0.45-0.5s Shadow Dash telegraph
    assert.ok(
      SHADOW_DASH_TELEGRAPH_MS >= 450 && SHADOW_DASH_TELEGRAPH_MS <= 500,
      `Shadow Dash telegraph (${SHADOW_DASH_TELEGRAPH_MS}ms) must be 450-500ms`,
    );
    assert.equal(BOSS_ATTACK_SPECS.shadow_dash.telegraphMs, SHADOW_DASH_TELEGRAPH_MS);

    // Clear 0.9-1.2s recovery breathing room in Phase 1 after every attack/combo
    for (const spec of Object.values(BOSS_ATTACK_SPECS)) {
      assert.ok(
        spec.recoveryMsPhase1 >= 900 && spec.recoveryMsPhase1 <= 1200,
        `${spec.id} Phase 1 recovery (${spec.recoveryMsPhase1}ms) should be 900-1200ms`,
      );
    }

    // Reduced Normal-mode damage
    assert.equal(BOSS_ATTACK_SPECS.quick.baseDamage, 5);
    assert.equal(BOSS_ATTACK_SPECS.combo_3hit.baseDamage, 4);
    assert.equal(BOSS_ATTACK_SPECS.heavy_breaker.baseDamage, 8);
    assert.equal(BOSS_ATTACK_SPECS.shadow_dash.baseDamage, 9);
    assert.equal(BOSS_ATTACK_SPECS.counter_strike.baseDamage, 6);

    // Jump apex height comfortably clears Shadow Dash hitbox
    const jumpPeakHeight = (PLAYER_JUMP_VELOCITY * PLAYER_JUMP_VELOCITY) / (2 * FIGHTER_GRAVITY);
    assert.ok(jumpPeakHeight > BOSS_ATTACK_SPECS.shadow_dash.maxHitHeight + 20);

    // Mild +10% Phase 2 scaling below 50% HP (60)
    assert.equal(BOSS_PHASE2_DAMAGE_MULTIPLIER, 1.1);
    assert.equal(isBossPhaseTwo(60, BOSS_MAX_HP), false);
    assert.equal(isBossPhaseTwo(59, BOSS_MAX_HP), true);
    assert.equal(computeBossAttackDamage('shadow_dash', 100, BOSS_MAX_HP), 9);
    assert.equal(computeBossAttackDamage('shadow_dash', 45, BOSS_MAX_HP), 10); // +10%

    const p1 = getBossPhaseTuning(100, BOSS_MAX_HP);
    const p2 = getBossPhaseTuning(45, BOSS_MAX_HP);
    assert.equal(p1.isPhaseTwo, false);
    assert.equal(p2.isPhaseTwo, true);
    assert.ok(p2.moveSpeed > p1.moveSpeed && p2.moveSpeed <= p1.moveSpeed * 1.15);

    // ~20% anti-spam counter probability (does not trigger on 1-2 light hits)
    assert.equal(BOSS_ANTI_SPAM_COUNTER_CHANCE, 0.2);
    assert.equal(shouldBossAntiSpamCounter(2, false, 0.05), false);
    assert.equal(shouldBossAntiSpamCounter(3, false, 0.15), true);
    assert.equal(shouldBossAntiSpamCounter(3, false, 0.35), false);

    // Xiao Li ~0.5s post-hit i-frames on heavy hits, combo finishers, multi-hits, or corner hits
    assert.ok(PLAYER_POST_HIT_IFRAMES_MS >= 450 && PLAYER_POST_HIT_IFRAMES_MS <= 600);
    assert.equal(
      shouldGrantPlayerPostHitIframes({
        attackId: 'shadow_dash',
        isComboFinisher: false,
        consecutiveUnblockedHits: 1,
        playerX: 320,
      }),
      true,
    );
    assert.equal(
      shouldGrantPlayerPostHitIframes({
        attackId: 'quick',
        isComboFinisher: false,
        consecutiveUnblockedHits: 1,
        playerX: ARENA_LEFT_X + 10,
      }),
      true,
    );
    assert.equal(
      shouldGrantPlayerPostHitIframes({
        attackId: 'quick',
        isComboFinisher: false,
        consecutiveUnblockedHits: 1,
        playerX: 320,
      }),
      false,
    );

    // Boss anti-corner-stunlock safeguard preserved
    assert.equal(isBossNearCorner(ARENA_RIGHT_X - 20), true);
    assert.equal(
      shouldBossTriggerAntiStunlock({ consecutiveHitsTaken: 3, attackId: 'combo3', bossX: 320 }),
      true,
    );

    // Varied AI intents still functional
    assert.equal(
      selectBossAiIntent({
        distance: 150,
        bossHp: 45,
        playerAttacking: false,
        shadowDashReady: true,
        roll: 0.1,
      }),
      'shadow_dash',
    );
  });

  it('evaluates K.O. and 99-second timeout outcomes accurately by HP percentage ratio', () => {
    assert.equal(BOSS_DUEL_ROUND_SECONDS, 99);

    assert.equal(evaluateDuelOutcome(60, 80, 42), 'ongoing');
    assert.equal(evaluateDuelOutcome(55, 0, 30), 'boss_ko');
    assert.equal(evaluateDuelOutcome(0, 75, 30), 'player_ko');
    // 60/100 (60%) vs 60/120 (50%) -> Xiao Li ahead on HP ratio!
    assert.equal(evaluateDuelOutcome(60, 60, 0), 'time_player_win');
    // 40/100 (40%) vs 72/120 (60%) -> Rival Natan ahead on HP ratio!
    assert.equal(evaluateDuelOutcome(40, 72, 0), 'time_boss_win');
  });

  it('wires BossDuelScene cleanly with non-overlapping top HUD, topmost modals, and complete Indonesian texts', () => {
    assert.equal(SCENE_KEYS.BOSS_DUEL, 'BossDuelScene');

    const mainSrc = readFileSync('src/main.ts', 'utf8');
    assert.ok(mainSrc.includes('BossDuelScene'), 'BossDuelScene must be registered in src/main.ts');

    const quizSrc = readFileSync('src/scenes/DragonGateQuizScene.ts', 'utf8');
    assert.ok(
      quizSrc.includes('SCENE_KEYS.BOSS_DUEL'),
      'DragonGateQuizScene must transition into SCENE_KEYS.BOSS_DUEL after passing',
    );
    assert.ok(
      ID_TEXT.dragonGateQuiz.passNatanShockLines.some((line) =>
        line.includes('Teori kebajikan di atas kertas itu mudah'),
      ),
      'Rival Natan post-quiz challenge quote must appear before entering BossDuelScene',
    );

    const duelSrc = readFileSync('src/scenes/BossDuelScene.ts', 'utf8');
    // Non-overlapping top HUD layout checks:
    // UJI TANDING KEHORMATAN placed cleanly below timer (y=46) and HP numbers placed inside outer bar edges (x=24 / GAME_WIDTH-24)
    assert.ok(
      duelSrc.includes('.text(cx, 46, t.topBannerLabel'),
      'Top banner label must sit cleanly below timer box to avoid overlapping HP numbers',
    );
    assert.ok(
      duelSrc.includes('.text(24, 29.5,') && duelSrc.includes('.text(GAME_WIDTH - 24, 29.5,'),
      'HP numeric values must sit inside outer edges of each HP bar well away from center timer',
    );
    assert.ok(duelSrc.includes('PLAYER_POST_HIT_IFRAMES_MS'), 'BossDuelScene must grant post-hit i-frames to Xiao Li');
    assert.ok(duelSrc.includes('this.scene.restart('), 'Defeat rematch must restart BossDuelScene directly');
    assert.ok(duelSrc.includes('setDepth(9000)'), 'Modal backdrop must sit at topmost depth above HUD');
    assert.ok(duelSrc.includes('setDepth(9020)'), 'Defeat modal must sit at topmost depth above HUD');
    assert.ok(duelSrc.includes('setDepth(9024)'), 'Xiushen modal must sit at topmost depth above HUD');
    assert.ok(duelSrc.includes('setDepth(9026)'), 'Resolution dialogue modal must sit at topmost depth above HUD');
    assert.ok(duelSrc.includes('setDepth(9030)'), 'Controls guide modal must sit at topmost depth above HUD');
    assert.ok(
      duelSrc.includes('CONTROLS_GUIDE_INPUT_GUARD_MS = 400'),
      'Controls guide modal must enforce a 400ms keyboard guard before Enter/Space can dismiss it',
    );
    assert.ok(
      duelSrc.includes('skipControlsGuide: true'),
      'Defeat rematch must pass skipControlsGuide: true so players skip the guide on rematch',
    );
    assert.ok(
      duelSrc.includes('SCENE_KEYS.DRAGON_GATE_ENDING'),
      'BossDuelScene must automatically transition to DragonGateEndingScene after resolution',
    );

    // Check required Confucian Wude / Xiushen / Phase 2 / Masters appreciation i18n strings
    const bd = ID_TEXT.bossDuel;
    assert.equal(bd.topBannerLabel, 'UJI TANDING KEHORMATAN');
    assert.equal(bd.harmonyBarLabel, 'BAR HARMONI WU CHANG');
    assert.equal(bd.roundStartGo, 'FINAL ROUND — MULAI!');
    assert.equal(bd.koBanner, 'K.O.');
    assert.equal(bd.bossPhase2Callout, 'Rival Natan mulai serius!');
    assert.equal(bd.controlsGuideModal.heading, 'PANDUAN UJI TANDING KEHORMATAN');
    assert.equal(bd.controlsGuideModal.entries.length, 6);
    assert.equal(bd.controlsGuideModal.closeButton, 'Tutup & Mulai Duel');
    assert.ok(
      bd.controlsGuideModal.tipText.includes('Shadow Dash'),
      'Controls guide tip must explain how to counter Shadow Dash',
    );
    assert.equal(bd.defeatModal.rematchButton, 'Tanding Ulang Duel');
    assert.equal(bd.xiushenModal.choices.length, 2);
    assert.ok(bd.xiushenModal.choices[0].label.includes('Xiushen'));
    assert.ok(bd.xiushenModal.choices[1].label.includes('menaklukkan ego'));

    const speakers = bd.resolution.mastersAppreciation.map((m) => m.speakerKey);
    assert.deepEqual(speakers, ['master_eben', 'master_nanda', 'master_ardo', 'kongzi']);
  });
});
