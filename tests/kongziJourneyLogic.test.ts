import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import { JOURNEY_VIRTUE_REWARD } from '../src/game/virtues.js';
import {
  JOURNEY_STATE_MILESTONES,
  KONGZI_JOURNEY_CONFIG,
  calculateJourneyProgressRatio,
  calculateJourneyScore,
  calculateJourneySpeed,
  canSprintInJourney,
  createInitialJourneyState,
  evaluateKongziJourneyMatch,
  getTerrainAtDistance,
  stepKongziJourneyState,
  type KongziJourneyState,
} from '../src/minigames/journey/kongziJourneyLogic.js';

describe('Pengembaraan Kongzi (Interstate Endurance Run) stamina & pacing logic', () => {
  it('enforces Xiao Li as the sole playable runner and Kongzi strictly as narration/silhouette', () => {
    const initial = createInitialJourneyState();
    assert.equal(KONGZI_JOURNEY_CONFIG.playableCharacter, 'xiao_li');
    assert.equal(KONGZI_JOURNEY_CONFIG.mentorPresence, 'narration_and_silhouette');
    assert.equal(initial.playableCharacter, 'xiao_li');
    assert.equal(initial.stamina, KONGZI_JOURNEY_CONFIG.initialStamina);
    assert.equal(initial.distance, 0);
    assert.equal(initial.remainingSeconds, KONGZI_JOURNEY_CONFIG.timeLimitSeconds);
    assert.equal(JOURNEY_STATE_MILESTONES.length, 4);
  });

  it('drains stamina faster on uphill terrain during sprint and recovers faster in recover mode than steady mode', () => {
    const flatStart: KongziJourneyState = {
      ...createInitialJourneyState(),
      distance: 50,
      stamina: 80,
    };
    assert.equal(getTerrainAtDistance(50), 'flat');
    const afterFlatSprint = stepKongziJourneyState(flatStart, 'sprint', 0.1).state;
    const flatDrain = flatStart.stamina - afterFlatSprint.stamina;

    const uphillStart: KongziJourneyState = {
      ...createInitialJourneyState(),
      distance: 300,
      stamina: 80,
    };
    assert.equal(getTerrainAtDistance(300), 'uphill');
    const afterUphillSprint = stepKongziJourneyState(uphillStart, 'sprint', 0.1).state;
    const uphillDrain = uphillStart.stamina - afterUphillSprint.stamina;

    assert.ok(flatDrain > 0, 'Sprint must consume stamina on flat road');
    assert.ok(
      uphillDrain > flatDrain,
      `Uphill sprint drain (${uphillDrain}) must exceed flat sprint drain (${flatDrain})`,
    );

    const lowStamina: KongziJourneyState = {
      ...createInitialJourneyState(),
      distance: 100,
      stamina: 40,
    };
    const afterSteady = stepKongziJourneyState(lowStamina, 'steady', 0.1).state;
    const afterRecover = stepKongziJourneyState(lowStamina, 'recover', 0.1).state;

    assert.ok(afterSteady.stamina > lowStamina.stamina, 'Steady pace must recover stamina');
    assert.ok(
      afterRecover.stamina > afterSteady.stamina,
      'Recover pace must restore stamina faster than steady pace',
    );
    assert.ok(
      afterSteady.distance > afterRecover.distance,
      'Steady pace must cover more distance than recover pace',
    );
  });

  it('triggers exhaustion when stamina hits 0, slows Xiao Li, and blocks sprinting until recovered', () => {
    const nearZero: KongziJourneyState = {
      ...createInitialJourneyState(),
      distance: 100,
      stamina: 1,
    };

    const exhaustStep = stepKongziJourneyState(nearZero, 'sprint', 0.1);
    assert.equal(exhaustStep.becameExhaustedThisStep, true);
    assert.equal(exhaustStep.state.stamina, 0);
    assert.equal(exhaustStep.state.exhaustionCount, 1);
    assert.equal(exhaustStep.state.effectivePace, 'exhausted');
    assert.equal(canSprintInJourney(exhaustStep.state), false);
    assert.equal(
      calculateJourneySpeed(exhaustStep.state.effectivePace),
      KONGZI_JOURNEY_CONFIG.exhaustedSpeed,
    );

    // Trying to sprint while exhausted keeps Xiao Li in exhausted slowdown
    let state = exhaustStep.state;
    state = stepKongziJourneyState(state, 'sprint', 0.1).state;
    assert.equal(state.effectivePace, 'exhausted');
    assert.ok(state.exhaustedRemainingMs > 0);
    assert.ok(state.stamina > 0, 'Stamina slowly recovers while exhausted');

    // Step through exhaustion timer until exhaustion ends and stamina passes recovery threshold
    for (let i = 0; i < 25 && !canSprintInJourney(state); i += 1) {
      state = stepKongziJourneyState(state, 'steady', 0.1).state;
    }

    assert.equal(state.exhaustedRemainingMs, 0);
    assert.ok(state.stamina >= KONGZI_JOURNEY_CONFIG.minStaminaToResumeSprint);
    assert.equal(canSprintInJourney(state), true);
  });

  it('awards milestone bonus stamina when crossing interstate borders', () => {
    const nearWeiBorder: KongziJourneyState = {
      ...createInitialJourneyState(),
      distance: 373,
      stamina: 50,
      currentStateIndex: 0,
    };

    const step = stepKongziJourneyState(nearWeiBorder, 'steady', 0.1);
    assert.equal(step.milestoneReachedIndex, 1);
    assert.equal(step.state.currentStateIndex, 1);
    assert.ok(
      step.state.stamina >= 50 + KONGZI_JOURNEY_CONFIG.milestoneBonusStamina,
      'Crossing into Negeri Wei should grant milestone stamina bonus',
    );
  });

  it('requires balanced pacing: steady-only and reckless nonstop-sprint both lose, while balanced pacing wins Zhi virtue', () => {
    // 1. Steady-only run: never sprints -> runs out of time before 1500m
    let steadyState = createInitialJourneyState();
    for (let i = 0; i < 400 && steadyState.status === 'playing'; i += 1) {
      steadyState = stepKongziJourneyState(steadyState, 'steady', 0.1).state;
    }
    assert.equal(steadyState.status, 'lost');
    assert.ok(steadyState.distance < KONGZI_JOURNEY_CONFIG.targetDistance);
    const steadyResult = evaluateKongziJourneyMatch(steadyState);
    assert.equal(steadyResult.won, false);
    assert.equal(steadyResult.virtueEarned, null);
    assert.equal(steadyResult.miniGameId, 'journey_run');

    // 2. Nonstop sprint without managing stamina -> repeated exhaustion -> loses
    let recklessState = createInitialJourneyState();
    for (let i = 0; i < 400 && recklessState.status === 'playing'; i += 1) {
      recklessState = stepKongziJourneyState(recklessState, 'sprint', 0.1).state;
    }
    assert.equal(recklessState.status, 'lost');
    assert.ok(recklessState.exhaustionCount >= 5, 'Reckless sprinting must cause repeated exhaustion');

    // 3. Balanced pacing: sprint when stamina is healthy, recover/steady before hitting 0 -> wins cleanly!
    let balancedState = createInitialJourneyState();
    let sprinting = true;
    for (let i = 0; i < 400 && balancedState.status === 'playing'; i += 1) {
      if (sprinting && balancedState.stamina <= 24) {
        sprinting = false;
      } else if (!sprinting && balancedState.stamina >= 76) {
        sprinting = true;
      }
      const mode = sprinting
        ? 'sprint'
        : balancedState.terrain === 'uphill'
          ? 'recover'
          : 'steady';
      balancedState = stepKongziJourneyState(balancedState, mode, 0.1).state;
    }

    assert.equal(balancedState.status, 'won');
    assert.equal(balancedState.distance, KONGZI_JOURNEY_CONFIG.targetDistance);
    assert.equal(balancedState.exhaustionCount, 0);
    assert.equal(calculateJourneyProgressRatio(balancedState.distance), 1);

    const winResult = evaluateKongziJourneyMatch(balancedState);
    assert.equal(winResult.miniGameId, 'journey_run');
    assert.equal(winResult.won, true);
    assert.equal(winResult.virtueEarned, JOURNEY_VIRTUE_REWARD);
    assert.equal(winResult.maxScore, KONGZI_JOURNEY_CONFIG.maxTotalScore);
    assert.equal(winResult.score, calculateJourneyScore(balancedState));
    assert.ok(winResult.score >= 850 && winResult.score <= 1000);
  });
});
