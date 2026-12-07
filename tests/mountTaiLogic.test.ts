import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import { MOUNT_TAI_VIRTUE_REWARD } from '../src/game/virtues.js';
import {
  MOUNT_TAI_CONFIG,
  calculateClimbProgressRatio,
  calculateClimbSpeed,
  calculateMountTaiScore,
  createInitialMountTaiState,
  evaluateMountTaiMatch,
  generateObstacleWave,
  isObstacleColliding,
  moveLane,
  stepMountTaiState,
  type ClimbObstacle,
  type MountTaiState,
} from '../src/minigames/mountTai/mountTaiLogic.js';

describe('Mount Tai Climb lane movement, obstacles & scoring logic', () => {
  it('moves cleanly across 3 lanes and clamps at edges with 2-button controls', () => {
    assert.equal(moveLane(1, -1), 0);
    assert.equal(moveLane(0, -1), 0);
    assert.equal(moveLane(0, 1), 1);
    assert.equal(moveLane(1, 1), 2);
    assert.equal(moveLane(2, 1), 2);
  });

  it('calculates climb progress ratio and scales climb speed toward the summit', () => {
    assert.equal(calculateClimbProgressRatio(-50), 0);
    assert.equal(calculateClimbProgressRatio(0), 0);
    assert.equal(calculateClimbProgressRatio(500), 0.5);
    assert.equal(calculateClimbProgressRatio(1500), 1);

    const baseSpeed = calculateClimbSpeed(0);
    const midSpeed = calculateClimbSpeed(500);
    const summitSpeed = calculateClimbSpeed(MOUNT_TAI_CONFIG.targetAltitude);
    assert.equal(baseSpeed, MOUNT_TAI_CONFIG.baseClimbSpeed);
    assert.ok(midSpeed > baseSpeed && midSpeed < summitSpeed);
    assert.equal(summitSpeed, MOUNT_TAI_CONFIG.maxClimbSpeed);
  });

  it('always leaves at least one open safe lane in every generated obstacle wave', () => {
    const ratios = [0, 0.15, 0.35, 0.65, 0.9];
    const seeds = [0, 0.1, 0.25, 0.5, 0.75, 0.95];

    for (const ratio of ratios) {
      for (const seed of seeds) {
        const wave = generateObstacleWave(1, ratio, () => seed);
        assert.ok(wave.length >= 1 && wave.length <= 2, 'Wave must contain 1 or 2 obstacles');

        const blockedLanes = new Set(wave.map((obs) => obs.lane));
        assert.equal(blockedLanes.size, wave.length, 'Obstacles in one wave must occupy distinct lanes');
        assert.ok(blockedLanes.size < MOUNT_TAI_CONFIG.laneCount, 'At least one lane must stay open');
      }
    }
  });

  it('detects collisions accurately and applies invulnerability after a hit', () => {
    const collidingObs: ClimbObstacle = {
      id: 1,
      lane: 1,
      kind: 'boulder',
      progressY: 0.84,
      hit: false,
    };
    assert.equal(isObstacleColliding(collidingObs, 1), true);
    assert.equal(isObstacleColliding(collidingObs, 0), false);
    assert.equal(isObstacleColliding({ ...collidingObs, progressY: 0.5 }, 1), false);
    assert.equal(isObstacleColliding({ ...collidingObs, hit: true }, 1), false);

    const stateWithIncoming: MountTaiState = {
      ...createInitialMountTaiState(),
      lane: 1,
      spawnCooldownMs: 5000,
      obstacles: [
        { id: 1, lane: 1, kind: 'boulder', progressY: 0.82, hit: false },
        { id: 2, lane: 1, kind: 'barrier', progressY: 0.84, hit: false },
      ],
    };

    // First step hits obstacle 1, deducts 1 life, and grants invulnerability shielding obstacle 2
    const step1 = stepMountTaiState(stateWithIncoming, 0.016, () => 0.5);
    assert.equal(step1.hitThisStep, true);
    assert.equal(step1.state.lives, MOUNT_TAI_CONFIG.maxLives - 1);
    assert.ok(step1.state.invulnerableMs > 0);
  });

  it('transitions to won at summit altitude and lost when lives reach zero', () => {
    // Reach summit cleanly with all 3 lives intact
    let climbState: MountTaiState = {
      ...createInitialMountTaiState(),
      altitude: 960,
      spawnCooldownMs: 9999,
      obstacles: [],
    };
    for (let i = 0; i < 30 && climbState.status === 'playing'; i += 1) {
      climbState = stepMountTaiState(climbState, 0.05, () => 0.2).state;
    }
    assert.equal(climbState.status, 'won');
    assert.equal(climbState.altitude, MOUNT_TAI_CONFIG.targetAltitude);

    const winMatch = evaluateMountTaiMatch(climbState);
    assert.equal(winMatch.miniGameId, 'mount_tai_climb');
    assert.equal(winMatch.won, true);
    assert.equal(winMatch.score, MOUNT_TAI_CONFIG.maxTotalScore);
    assert.equal(winMatch.maxScore, MOUNT_TAI_CONFIG.maxTotalScore);
    assert.equal(winMatch.virtueEarned, MOUNT_TAI_VIRTUE_REWARD);

    // Lose on final life halfway up the stairs
    const finalLifeState: MountTaiState = {
      ...createInitialMountTaiState(),
      altitude: 500,
      lane: 2,
      lives: 1,
      spawnCooldownMs: 9999,
      obstacles: [{ id: 10, lane: 2, kind: 'barrier', progressY: 0.83, hit: false }],
    };
    const lostStep = stepMountTaiState(finalLifeState, 0.02, () => 0.5);
    assert.equal(lostStep.state.status, 'lost');
    assert.equal(lostStep.state.lives, 0);

    const loseMatch = evaluateMountTaiMatch(lostStep.state);
    assert.equal(loseMatch.won, false);
    assert.equal(loseMatch.virtueEarned, null);
    assert.equal(
      loseMatch.score,
      calculateMountTaiScore(lostStep.state.altitude, 0, false),
    );
    assert.ok(loseMatch.score > 300 && loseMatch.score < 400);
  });
});
