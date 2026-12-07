import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import {
  MOBILITY_CONFIG,
  createPlayerMobilityState,
  updatePlayerMobility,
} from '../src/game/playerMobility.js';

describe('Xiao Li bubble sprint & light dash (playerMobility)', () => {
  it('moves at base speed when Shift is not held and keeps energy full', () => {
    const state = createPlayerMobilityState();
    const step = updatePlayerMobility(state, false, true, 0.05);

    assert.equal(step.speed, MOBILITY_CONFIG.baseSpeed);
    assert.equal(step.isSprinting, false);
    assert.equal(step.isDashing, false);
    assert.equal(step.energyRatio, 1);
  });

  it('triggers a brief dash impulse when Shift is first pressed while moving, then sustains sprint speed', () => {
    const state = createPlayerMobilityState();
    const initialDash = updatePlayerMobility(state, true, true, 0.05);

    assert.equal(initialDash.dashTriggered, true);
    assert.equal(initialDash.isDashing, true);
    assert.equal(initialDash.speed, MOBILITY_CONFIG.dashBurstSpeed);
    assert.ok(initialDash.energyRatio < 1);

    // Advance past dash duration while holding Shift -> settles into sprint speed
    let afterDash = initialDash;
    for (let i = 0; i < 4; i += 1) {
      afterDash = updatePlayerMobility(state, true, true, 0.06);
    }
    assert.equal(afterDash.isDashing, false);
    assert.equal(afterDash.isSprinting, true);
    assert.equal(afterDash.speed, MOBILITY_CONFIG.sprintSpeed);
  });

  it('drains energy while sprinting and recharges smoothly once Shift is released', () => {
    const state = createPlayerMobilityState();

    // Sprint until energy depletes
    for (let i = 0; i < 60; i += 1) {
      updatePlayerMobility(state, true, true, 0.08);
    }
    const depleted = updatePlayerMobility(state, true, true, 0.08);
    assert.equal(depleted.energyRatio, 0);
    assert.equal(depleted.isSprinting, false);
    assert.equal(depleted.speed, MOBILITY_CONFIG.baseSpeed);

    // Release Shift and allow recharge
    for (let i = 0; i < 30; i += 1) {
      updatePlayerMobility(state, false, true, 0.08);
    }
    const recharged = updatePlayerMobility(state, false, true, 0.08);
    assert.equal(recharged.energyRatio, 1);
  });
});
