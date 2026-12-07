import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import { YU_VIRTUE_REWARD } from '../src/game/virtues.js';
import {
  YU_CHARIOT_CONFIG,
  activateBoost,
  calculateObstacleSpacing,
  calculatePlayerSpeed,
  calculateRaceProgressRatio,
  calculateRivalSpeed,
  calculateYuChariotScore,
  canActivateBoost,
  createInitialYuState,
  evaluateYuChariotMatch,
  generateTrackObstacle,
  isChariotObstacleColliding,
  stepYuChariotState,
  toggleChariotLane,
  type ChariotObstacle,
  type YuChariotState,
} from '../src/minigames/yu/yuChariotLogic.js';

describe('Yu (Chariot Race) racing, obstacle & scoring logic', () => {
  it('switches cleanly between the two track lanes with single-button toggle', () => {
    assert.equal(toggleChariotLane(0), 1);
    assert.equal(toggleChariotLane(1), 0);
  });

  it('activates boost when energy is sufficient and adjusts player speed states', () => {
    const initial = createInitialYuState();
    assert.equal(canActivateBoost(initial), true);
    assert.equal(calculatePlayerSpeed(initial), YU_CHARIOT_CONFIG.playerBaseSpeed);

    const { state: boosted, activated } = activateBoost(initial);
    assert.equal(activated, true);
    assert.equal(boosted.boostUsedCount, 1);
    assert.equal(
      boosted.boostEnergy,
      initial.boostEnergy - YU_CHARIOT_CONFIG.boostActivationCost,
    );
    assert.equal(boosted.boostRemainingMs, YU_CHARIOT_CONFIG.boostDurationMs);
    assert.equal(calculatePlayerSpeed(boosted), YU_CHARIOT_CONFIG.playerBoostSpeed);

    // Cannot re-trigger boost while already boosting
    const secondAttempt = activateBoost(boosted);
    assert.equal(secondAttempt.activated, false);

    // Cannot boost while energy is below threshold or while stumbling
    const lowEnergyState: YuChariotState = {
      ...initial,
      boostEnergy: YU_CHARIOT_CONFIG.boostActivationCost - 1,
    };
    assert.equal(canActivateBoost(lowEnergyState), false);

    const stumblingState: YuChariotState = {
      ...initial,
      stumbleRemainingMs: 400,
    };
    assert.equal(canActivateBoost(stumblingState), false);
    assert.equal(
      calculatePlayerSpeed(stumblingState),
      YU_CHARIOT_CONFIG.playerStumbleSpeed,
    );
  });

  it('generates single-lane obstacles with bounded same-lane streak and safe spacing', () => {
    // Even with a constant RNG that always rolls 0, streak cap forces lane alternation
    let lastLane: 0 | 1 | null = null;
    let streak = 0;
    const spawnedLanes: (0 | 1)[] = [];

    for (let i = 0; i < 8; i += 1) {
      const { obstacle, nextStreak } = generateTrackObstacle(
        i + 1,
        150 + i * 90,
        lastLane,
        streak,
        () => 0,
      );
      spawnedLanes.push(obstacle.lane);
      assert.ok(obstacle.lane === 0 || obstacle.lane === 1);
      assert.ok(obstacle.kind === 'hurdle' || obstacle.kind === 'rock');
      assert.ok(nextStreak <= 2, 'Same-lane streak must never exceed 2');
      lastLane = obstacle.lane;
      streak = nextStreak;
    }

    assert.ok(spawnedLanes.includes(0));
    assert.ok(spawnedLanes.includes(1));

    const earlySpacing = calculateObstacleSpacing(0);
    const lateSpacing = calculateObstacleSpacing(1);
    assert.equal(earlySpacing, YU_CHARIOT_CONFIG.obstacleSpacingMax);
    assert.equal(lateSpacing, YU_CHARIOT_CONFIG.obstacleSpacingMin);
    assert.ok(lateSpacing < earlySpacing);
  });

  it('detects collisions accurately, applies stumble slowdown, and grants invulnerability', () => {
    const obs: ChariotObstacle = {
      id: 1,
      lane: 0,
      kind: 'hurdle',
      distance: 105,
      hit: false,
    };
    assert.equal(isChariotObstacleColliding(obs, 0, 100), true);
    assert.equal(isChariotObstacleColliding(obs, 1, 100), false);
    assert.equal(isChariotObstacleColliding(obs, 0, 70), false);
    assert.equal(isChariotObstacleColliding({ ...obs, hit: true }, 0, 100), false);

    const stateWithTwoObstacles: YuChariotState = {
      ...createInitialYuState(),
      lane: 0,
      playerDistance: 100,
      boostEnergy: 80,
      nextObstacleDistance: 9999,
      obstacles: [
        { id: 1, lane: 0, kind: 'hurdle', distance: 104, hit: false },
        { id: 2, lane: 0, kind: 'rock', distance: 106, hit: false },
      ],
    };

    const step1 = stepYuChariotState(stateWithTwoObstacles, 0.02, () => 0.5);
    assert.equal(step1.hitThisStep, true);
    assert.equal(step1.state.obstacleHits, 1);
    assert.ok(step1.state.stumbleRemainingMs > 0);
    assert.ok(step1.state.invulnerableMs > 0);
    assert.equal(
      step1.state.boostEnergy,
      stateWithTwoObstacles.boostEnergy - YU_CHARIOT_CONFIG.boostHitPenalty,
    );
  });

  it('scales rival speed and race progress ratio cleanly', () => {
    assert.equal(calculateRaceProgressRatio(-10), 0);
    assert.equal(calculateRaceProgressRatio(0), 0);
    assert.equal(calculateRaceProgressRatio(600), 0.5);
    assert.equal(calculateRaceProgressRatio(2000), 1);

    const startRivalSpeed = calculateRivalSpeed(0);
    const midRivalSpeed = calculateRivalSpeed(600);
    const endRivalSpeed = calculateRivalSpeed(YU_CHARIOT_CONFIG.targetDistance);
    assert.equal(startRivalSpeed, YU_CHARIOT_CONFIG.rivalBaseSpeed);
    assert.ok(midRivalSpeed > startRivalSpeed && midRivalSpeed < endRivalSpeed);
    assert.equal(endRivalSpeed, YU_CHARIOT_CONFIG.rivalFinalStretchSpeed);
  });

  it('evaluates head-to-head victory with Yi reward and loss when rival finishes first', () => {
    // Player sprints cleanly ahead of rival to cross 1200m first
    let winState: YuChariotState = {
      ...createInitialYuState(),
      playerDistance: 1160,
      rivalDistance: 1090,
      nextObstacleDistance: 9999,
      obstacles: [],
    };
    winState = activateBoost(winState).state;
    for (let i = 0; i < 30 && winState.status === 'playing'; i += 1) {
      winState = stepYuChariotState(winState, 0.05, () => 0.4).state;
    }

    assert.equal(winState.status, 'won');
    assert.equal(winState.playerDistance, YU_CHARIOT_CONFIG.targetDistance);
    assert.ok(winState.rivalDistance < YU_CHARIOT_CONFIG.targetDistance);

    const winResult = evaluateYuChariotMatch(winState);
    assert.equal(winResult.miniGameId, 'yu_chariot');
    assert.equal(winResult.won, true);
    assert.equal(winResult.virtueEarned, YU_VIRTUE_REWARD);
    assert.equal(winResult.maxScore, YU_CHARIOT_CONFIG.maxTotalScore);
    assert.ok(winResult.score >= 900 && winResult.score <= 1000);

    // Rival finishes first while player is far behind after collisions
    let loseState: YuChariotState = {
      ...createInitialYuState(),
      playerDistance: 960,
      rivalDistance: 1185,
      obstacleHits: 3,
      nextObstacleDistance: 9999,
      obstacles: [],
    };
    for (let i = 0; i < 20 && loseState.status === 'playing'; i += 1) {
      loseState = stepYuChariotState(loseState, 0.05, () => 0.4).state;
    }

    assert.equal(loseState.status, 'lost');
    assert.equal(loseState.rivalDistance, YU_CHARIOT_CONFIG.targetDistance);

    const loseResult = evaluateYuChariotMatch(loseState);
    assert.equal(loseResult.miniGameId, 'yu_chariot');
    assert.equal(loseResult.won, false);
    assert.equal(loseResult.virtueEarned, null);
    assert.equal(loseResult.score, calculateYuChariotScore(loseState));
    assert.ok(loseResult.score > 0 && loseResult.score <= 600);
  });
});
