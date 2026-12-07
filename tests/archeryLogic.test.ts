import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import {
  ARCHERY_CONFIG,
  calculateArrowLanding,
  calculateIdealAimX,
  evaluateArcheryMatch,
  evaluateArrowShot,
  generateNextWind,
  scoreFromDistance,
} from '../src/minigames/archery/archeryLogic.js';

describe('She (Archery) scoring & wind logic', () => {
  it('deflects arrows proportionally to wind strength and direction', () => {
    const calm = calculateArrowLanding({ aimX: 10, aimY: 5, windX: 0 });
    assert.deepEqual(calm, { landingX: 10, landingY: 5 });

    const rightWind = calculateArrowLanding({ aimX: 0, aimY: 0, windX: 3 });
    assert.deepEqual(rightWind, {
      landingX: 3 * ARCHERY_CONFIG.windDeflectionPerUnit,
      landingY: 0,
    });

    const leftWind = calculateArrowLanding({ aimX: 20, aimY: -4, windX: -2 });
    assert.deepEqual(leftWind, {
      landingX: 20 - 2 * ARCHERY_CONFIG.windDeflectionPerUnit,
      landingY: -4,
    });
  });

  it('lands dead center when compensating with ideal aim against wind', () => {
    for (let wind = ARCHERY_CONFIG.windMin; wind <= ARCHERY_CONFIG.windMax; wind += 1) {
      const idealAimX = calculateIdealAimX(wind);
      const outcome = evaluateArrowShot({ aimX: idealAimX, aimY: 0, windX: wind });
      assert.equal(outcome.landingX, 0);
      assert.equal(outcome.distanceFromCenter, 0);
      assert.equal(outcome.tier, 'bullseye');
      assert.equal(outcome.score, 100);
      assert.equal(outcome.missed, false);
    }
  });

  it('scores concentric rings accurately at boundary distances', () => {
    assert.deepEqual(scoreFromDistance(0), { tier: 'bullseye', score: 100 });
    assert.deepEqual(scoreFromDistance(18), { tier: 'bullseye', score: 100 });
    assert.deepEqual(scoreFromDistance(18.1), { tier: 'inner', score: 75 });
    assert.deepEqual(scoreFromDistance(38), { tier: 'inner', score: 75 });
    assert.deepEqual(scoreFromDistance(38.1), { tier: 'middle', score: 50 });
    assert.deepEqual(scoreFromDistance(62), { tier: 'middle', score: 50 });
    assert.deepEqual(scoreFromDistance(62.1), { tier: 'outer', score: 25 });
    assert.deepEqual(scoreFromDistance(88), { tier: 'outer', score: 25 });
    assert.deepEqual(scoreFromDistance(88.1), { tier: 'miss', score: 0 });
  });

  it('uses Euclidean distance for 2D aim coordinates and marks misses properly', () => {
    const bullseye2d = evaluateArrowShot({ aimX: 12, aimY: 12, windX: 0 });
    assert.equal(bullseye2d.tier, 'bullseye');
    assert.equal(bullseye2d.score, 100);

    const missedWithWind = evaluateArrowShot({ aimX: 60, aimY: 0, windX: 4 });
    assert.equal(missedWithWind.tier, 'miss');
    assert.equal(missedWithWind.score, 0);
    assert.equal(missedWithWind.missed, true);
  });

  it('generates changing non-zero wind within configured bounds', () => {
    const samples = [0, 0.15, 0.35, 0.5, 0.72, 0.99];
    let prev: number | null = null;

    for (const s of samples) {
      const next = generateNextWind(prev, () => s);
      assert.ok(next >= ARCHERY_CONFIG.windMin && next <= ARCHERY_CONFIG.windMax);
      assert.notEqual(next, 0);
      if (prev !== null) {
        assert.notEqual(next, prev);
      }
      prev = next;
    }
  });

  it('evaluates match win/lose threshold and virtue reward correctly', () => {
    const losingShots = [
      evaluateArrowShot({ aimX: 50, aimY: 0, windX: 0 }), // 50
      evaluateArrowShot({ aimX: 50, aimY: 0, windX: 0 }), // 50
      evaluateArrowShot({ aimX: 50, aimY: 0, windX: 0 }), // 50
      evaluateArrowShot({ aimX: 70, aimY: 0, windX: 0 }), // 25
      evaluateArrowShot({ aimX: 120, aimY: 0, windX: 0 }), // 0 -> total 175
    ];
    const loseResult = evaluateArcheryMatch(losingShots, 'ren');
    assert.equal(loseResult.score, 175);
    assert.equal(loseResult.won, false);
    assert.equal(loseResult.virtueEarned, null);
    assert.equal(loseResult.maxScore, ARCHERY_CONFIG.maxTotalScore);

    const boundaryWinShots = Array.from({ length: 5 }, () =>
      evaluateArrowShot({ aimX: 50, aimY: 0, windX: 0 }), // 5 x 50 = 250
    );
    const boundaryResult = evaluateArcheryMatch(boundaryWinShots, 'ren');
    assert.equal(boundaryResult.score, 250);
    assert.equal(boundaryResult.won, true);
    assert.equal(boundaryResult.virtueEarned, 'ren');

    const perfectShots = Array.from({ length: 5 }, () =>
      evaluateArrowShot({ aimX: 0, aimY: 0, windX: 0 }), // 5 x 100 = 500
    );
    const perfectResult = evaluateArcheryMatch(perfectShots, 'ren');
    assert.equal(perfectResult.score, 500);
    assert.equal(perfectResult.won, true);
    assert.equal(perfectResult.virtueEarned, 'ren');
  });
});
