import { PLAYER_SPEED } from './config.js';

export const MOBILITY_CONFIG = {
  baseSpeed: PLAYER_SPEED,
  sprintSpeed: 228,
  dashBurstSpeed: 276,
  dashBurstDurationSec: 0.16,
  maxEnergy: 100,
  energyDrainPerSec: 28,
  energyRechargePerSec: 52,
  dashBurstEnergyCost: 12,
  minEnergyToStartSprint: 10,
  minEnergyToDash: 18,
} as const;

export interface PlayerMobilityState {
  energy: number;
  isSprinting: boolean;
  dashTimerSec: number;
  wasShiftDown: boolean;
}

export interface MobilityStepResult {
  readonly speed: number;
  readonly isSprinting: boolean;
  readonly isDashing: boolean;
  readonly dashTriggered: boolean;
  readonly energyRatio: number;
}

export function createPlayerMobilityState(): PlayerMobilityState {
  return {
    energy: MOBILITY_CONFIG.maxEnergy,
    isSprinting: false,
    dashTimerSec: 0,
    wasShiftDown: false,
  };
}

export function updatePlayerMobility(
  state: PlayerMobilityState,
  shiftDown: boolean,
  isMoving: boolean,
  dtSec: number,
): MobilityStepResult {
  const safeDt = Number.isFinite(dtSec) && dtSec > 0 ? Math.min(dtSec, 0.1) : 0;
  const shiftJustPressed = shiftDown && !state.wasShiftDown;
  let dashTriggered = false;

  if (state.dashTimerSec > 0) {
    state.dashTimerSec = Math.max(0, state.dashTimerSec - safeDt);
  }

  if (
    shiftJustPressed &&
    isMoving &&
    state.dashTimerSec <= 0 &&
    state.energy >= MOBILITY_CONFIG.minEnergyToDash
  ) {
    state.dashTimerSec = MOBILITY_CONFIG.dashBurstDurationSec;
    state.energy = Math.max(0, state.energy - MOBILITY_CONFIG.dashBurstEnergyCost);
    state.isSprinting = true;
    dashTriggered = true;
  }

  const wantsSprint = shiftDown && isMoving;
  if (wantsSprint) {
    if (
      state.isSprinting ||
      state.energy >= MOBILITY_CONFIG.minEnergyToStartSprint
    ) {
      if (state.energy > 0) {
        state.isSprinting = true;
        state.energy = Math.max(
          0,
          state.energy - MOBILITY_CONFIG.energyDrainPerSec * safeDt,
        );
        if (state.energy <= 0) {
          state.isSprinting = false;
        }
      } else {
        state.isSprinting = false;
      }
    }
  } else {
    state.isSprinting = false;
    state.energy = Math.min(
      MOBILITY_CONFIG.maxEnergy,
      state.energy + MOBILITY_CONFIG.energyRechargePerSec * safeDt,
    );
  }

  state.wasShiftDown = shiftDown;

  const isDashing = isMoving && state.dashTimerSec > 0;
  let speed: number = MOBILITY_CONFIG.baseSpeed;
  if (isDashing) {
    speed = MOBILITY_CONFIG.dashBurstSpeed;
  } else if (state.isSprinting && isMoving) {
    speed = MOBILITY_CONFIG.sprintSpeed;
  }

  return {
    speed,
    isSprinting: state.isSprinting && isMoving,
    isDashing,
    dashTriggered,
    energyRatio: state.energy / MOBILITY_CONFIG.maxEnergy,
  };
}
