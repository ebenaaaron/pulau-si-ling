import { JOURNEY_VIRTUE_REWARD, type VirtueId } from '../../game/virtues.js';
import type { MiniGameResult } from '../types.js';

export type JourneyPaceMode = 'steady' | 'sprint' | 'recover';
export type EffectiveJourneyPace = 'steady' | 'sprint' | 'recover' | 'exhausted';
export type JourneyTerrain = 'flat' | 'uphill';
export type JourneyStateId = 'lu' | 'wei' | 'chen' | 'cai';
export type JourneyMatchStatus = 'playing' | 'won' | 'lost';

export interface JourneyStateMilestone {
  readonly id: JourneyStateId;
  readonly startDistance: number;
}

export interface JourneyTerrainSegment {
  readonly startDistance: number;
  readonly endDistance: number;
  readonly terrain: JourneyTerrain;
}

export interface KongziJourneyConfig {
  readonly playableCharacter: 'xiao_li';
  readonly mentorPresence: 'narration_and_silhouette';
  readonly targetDistance: number;
  readonly timeLimitSeconds: number;
  readonly maxStamina: number;
  readonly initialStamina: number;
  readonly sprintSpeed: number;
  readonly steadySpeed: number;
  readonly recoverSpeed: number;
  readonly exhaustedSpeed: number;
  readonly sprintDrainFlatPerSec: number;
  readonly sprintDrainUphillPerSec: number;
  readonly steadyRegenPerSec: number;
  readonly recoverRegenPerSec: number;
  readonly exhaustedRegenPerSec: number;
  readonly exhaustionDurationMs: number;
  readonly minStaminaToResumeSprint: number;
  readonly milestoneBonusStamina: number;
  readonly maxDistanceScore: number;
  readonly victoryBonusScore: number;
  readonly maxTimeBonusScore: number;
  readonly maxPacingBonusScore: number;
  readonly exhaustionScorePenalty: number;
  readonly maxTotalScore: number;
}

// TODO(review-matakin): Tinjau urutan nama negeri historis (Lu, Wei, Chen, Cai) sebagai etape
// lari jarak jauh edukatif bertema Pengembaraan Kongzi. Karakter playable tetap Xiao Li;
// Kongzi hanya hadir sebagai suara narasi/petuah dan siluet guru.
export const JOURNEY_STATE_MILESTONES: readonly JourneyStateMilestone[] = [
  { id: 'lu', startDistance: 0 },
  { id: 'wei', startDistance: 375 },
  { id: 'chen', startDistance: 750 },
  { id: 'cai', startDistance: 1125 },
];

export const JOURNEY_UPHILL_SEGMENTS: readonly JourneyTerrainSegment[] = [
  { startDistance: 260, endDistance: 420, terrain: 'uphill' },
  { startDistance: 680, endDistance: 860, terrain: 'uphill' },
  { startDistance: 1080, endDistance: 1260, terrain: 'uphill' },
];

export const KONGZI_JOURNEY_CONFIG: KongziJourneyConfig = {
  playableCharacter: 'xiao_li',
  mentorPresence: 'narration_and_silhouette',
  targetDistance: 1500,
  timeLimitSeconds: 36,
  maxStamina: 100,
  initialStamina: 100,
  sprintSpeed: 62,
  steadySpeed: 34,
  recoverSpeed: 24,
  exhaustedSpeed: 16,
  sprintDrainFlatPerSec: 24,
  sprintDrainUphillPerSec: 32,
  steadyRegenPerSec: 18,
  recoverRegenPerSec: 36,
  exhaustedRegenPerSec: 14,
  exhaustionDurationMs: 1500,
  minStaminaToResumeSprint: 22,
  milestoneBonusStamina: 12,
  maxDistanceScore: 500,
  victoryBonusScore: 200,
  maxTimeBonusScore: 150,
  maxPacingBonusScore: 150,
  exhaustionScorePenalty: 45,
  maxTotalScore: 1000,
};

export interface KongziJourneyState {
  readonly playableCharacter: 'xiao_li';
  readonly distance: number;
  readonly elapsedSeconds: number;
  readonly remainingSeconds: number;
  readonly stamina: number;
  readonly requestedPace: JourneyPaceMode;
  readonly effectivePace: EffectiveJourneyPace;
  readonly terrain: JourneyTerrain;
  readonly currentStateIndex: number;
  readonly exhaustedRemainingMs: number;
  readonly sprintLockUntilRecovery: boolean;
  readonly exhaustionCount: number;
  readonly sprintSeconds: number;
  readonly steadySeconds: number;
  readonly recoverSeconds: number;
  readonly status: JourneyMatchStatus;
}

export interface KongziJourneyStepResult {
  readonly state: KongziJourneyState;
  readonly milestoneReachedIndex: number | null;
  readonly becameExhaustedThisStep: boolean;
  readonly recoveredFromExhaustionThisStep: boolean;
}

export function createInitialJourneyState(): KongziJourneyState {
  return {
    playableCharacter: KONGZI_JOURNEY_CONFIG.playableCharacter,
    distance: 0,
    elapsedSeconds: 0,
    remainingSeconds: KONGZI_JOURNEY_CONFIG.timeLimitSeconds,
    stamina: KONGZI_JOURNEY_CONFIG.initialStamina,
    requestedPace: 'steady',
    effectivePace: 'steady',
    terrain: getTerrainAtDistance(0),
    currentStateIndex: 0,
    exhaustedRemainingMs: 0,
    sprintLockUntilRecovery: false,
    exhaustionCount: 0,
    sprintSeconds: 0,
    steadySeconds: 0,
    recoverSeconds: 0,
    status: 'playing',
  };
}

export function getTerrainAtDistance(distance: number): JourneyTerrain {
  for (const segment of JOURNEY_UPHILL_SEGMENTS) {
    if (distance >= segment.startDistance && distance < segment.endDistance) {
      return segment.terrain;
    }
  }
  return 'flat';
}

export function getJourneyStateIndex(distance: number): number {
  let index = 0;
  for (let i = 0; i < JOURNEY_STATE_MILESTONES.length; i += 1) {
    if (distance >= JOURNEY_STATE_MILESTONES[i].startDistance) {
      index = i;
    }
  }
  return index;
}

export function calculateJourneyProgressRatio(distance: number): number {
  if (!Number.isFinite(distance) || distance <= 0) {
    return 0;
  }
  if (distance >= KONGZI_JOURNEY_CONFIG.targetDistance) {
    return 1;
  }
  return distance / KONGZI_JOURNEY_CONFIG.targetDistance;
}

export function canSprintInJourney(
  state: Pick<
    KongziJourneyState,
    'status' | 'stamina' | 'exhaustedRemainingMs' | 'sprintLockUntilRecovery'
  >,
): boolean {
  if (state.status !== 'playing') {
    return false;
  }
  if (state.exhaustedRemainingMs > 0) {
    return false;
  }
  if (
    state.sprintLockUntilRecovery &&
    state.stamina < KONGZI_JOURNEY_CONFIG.minStaminaToResumeSprint
  ) {
    return false;
  }
  return state.stamina > 0;
}

export function resolveEffectivePace(
  state: Pick<
    KongziJourneyState,
    'status' | 'stamina' | 'exhaustedRemainingMs' | 'sprintLockUntilRecovery'
  >,
  requestedMode: JourneyPaceMode,
): EffectiveJourneyPace {
  if (state.exhaustedRemainingMs > 0) {
    return 'exhausted';
  }
  if (requestedMode === 'sprint') {
    return canSprintInJourney(state) ? 'sprint' : 'steady';
  }
  return requestedMode;
}

export function calculateJourneySpeed(effectivePace: EffectiveJourneyPace): number {
  switch (effectivePace) {
    case 'sprint':
      return KONGZI_JOURNEY_CONFIG.sprintSpeed;
    case 'steady':
      return KONGZI_JOURNEY_CONFIG.steadySpeed;
    case 'recover':
      return KONGZI_JOURNEY_CONFIG.recoverSpeed;
    case 'exhausted':
      return KONGZI_JOURNEY_CONFIG.exhaustedSpeed;
  }
}

function clampStamina(value: number): number {
  return Math.min(KONGZI_JOURNEY_CONFIG.maxStamina, Math.max(0, value));
}

export function stepKongziJourneyState(
  state: KongziJourneyState,
  requestedPace: JourneyPaceMode,
  dtSeconds: number,
): KongziJourneyStepResult {
  if (state.status !== 'playing') {
    return {
      state,
      milestoneReachedIndex: null,
      becameExhaustedThisStep: false,
      recoveredFromExhaustionThisStep: false,
    };
  }

  const dt = Math.min(Math.max(dtSeconds, 0), 0.1);
  const dtMs = dt * 1000;
  const terrain = getTerrainAtDistance(state.distance);

  const effectivePace = resolveEffectivePace(state, requestedPace);
  const speed = calculateJourneySpeed(effectivePace);

  const nextDistance = Math.min(
    KONGZI_JOURNEY_CONFIG.targetDistance,
    state.distance + speed * dt,
  );
  const nextElapsed = state.elapsedSeconds + dt;
  const nextRemaining = Math.max(0, KONGZI_JOURNEY_CONFIG.timeLimitSeconds - nextElapsed);

  let nextStamina = state.stamina;
  let nextExhaustedMs = state.exhaustedRemainingMs;
  let nextSprintLock = state.sprintLockUntilRecovery;
  let nextExhaustionCount = state.exhaustionCount;
  let becameExhaustedThisStep = false;
  let recoveredFromExhaustionThisStep = false;

  let sprintSeconds = state.sprintSeconds;
  let steadySeconds = state.steadySeconds;
  let recoverSeconds = state.recoverSeconds;

  if (effectivePace === 'exhausted') {
    nextExhaustedMs = Math.max(0, state.exhaustedRemainingMs - dtMs);
    nextStamina = clampStamina(
      state.stamina + KONGZI_JOURNEY_CONFIG.exhaustedRegenPerSec * dt,
    );
    if (nextExhaustedMs === 0) {
      recoveredFromExhaustionThisStep = true;
    }
  } else if (effectivePace === 'sprint') {
    const drainRate =
      terrain === 'uphill'
        ? KONGZI_JOURNEY_CONFIG.sprintDrainUphillPerSec
        : KONGZI_JOURNEY_CONFIG.sprintDrainFlatPerSec;
    nextStamina = clampStamina(state.stamina - drainRate * dt);
    sprintSeconds += dt;

    if (nextStamina <= 0) {
      nextStamina = 0;
      nextExhaustedMs = KONGZI_JOURNEY_CONFIG.exhaustionDurationMs;
      nextSprintLock = true;
      nextExhaustionCount += 1;
      becameExhaustedThisStep = true;
    }
  } else if (effectivePace === 'recover') {
    nextStamina = clampStamina(
      state.stamina + KONGZI_JOURNEY_CONFIG.recoverRegenPerSec * dt,
    );
    recoverSeconds += dt;
  } else {
    nextStamina = clampStamina(
      state.stamina + KONGZI_JOURNEY_CONFIG.steadyRegenPerSec * dt,
    );
    steadySeconds += dt;
  }

  // Check if Xiao Li crossed into a new state milestone along the interstate road
  const nextStateIndex = getJourneyStateIndex(nextDistance);
  let milestoneReachedIndex: number | null = null;
  if (nextStateIndex > state.currentStateIndex) {
    milestoneReachedIndex = nextStateIndex;
    nextStamina = clampStamina(
      nextStamina + KONGZI_JOURNEY_CONFIG.milestoneBonusStamina,
    );
  }

  // Unlock sprint once exhaustion timer has ended AND stamina has recovered above safety threshold
  if (
    nextSprintLock &&
    nextExhaustedMs <= 0 &&
    nextStamina >= KONGZI_JOURNEY_CONFIG.minStaminaToResumeSprint
  ) {
    nextSprintLock = false;
  }

  let status: JourneyMatchStatus = 'playing';
  if (nextDistance >= KONGZI_JOURNEY_CONFIG.targetDistance) {
    status = 'won';
  } else if (nextRemaining <= 0) {
    status = 'lost';
  }

  const nextTerrain = getTerrainAtDistance(nextDistance);
  const nextEffectivePace: EffectiveJourneyPace =
    nextExhaustedMs > 0 ? 'exhausted' : effectivePace;

  return {
    state: {
      playableCharacter: KONGZI_JOURNEY_CONFIG.playableCharacter,
      distance: nextDistance,
      elapsedSeconds: nextElapsed,
      remainingSeconds: nextRemaining,
      stamina: nextStamina,
      requestedPace,
      effectivePace: nextEffectivePace,
      terrain: nextTerrain,
      currentStateIndex: nextStateIndex,
      exhaustedRemainingMs: nextExhaustedMs,
      sprintLockUntilRecovery: nextSprintLock,
      exhaustionCount: nextExhaustionCount,
      sprintSeconds,
      steadySeconds,
      recoverSeconds,
      status,
    },
    milestoneReachedIndex,
    becameExhaustedThisStep,
    recoveredFromExhaustionThisStep,
  };
}

export function calculateJourneyScore(
  state: Pick<
    KongziJourneyState,
    'distance' | 'remainingSeconds' | 'exhaustionCount' | 'status'
  >,
): number {
  const distanceScore = Math.round(
    calculateJourneyProgressRatio(state.distance) *
      KONGZI_JOURNEY_CONFIG.maxDistanceScore,
  );
  const exhaustions = Math.max(0, Math.floor(state.exhaustionCount));

  if (state.status === 'won') {
    const timeBonus = Math.min(
      KONGZI_JOURNEY_CONFIG.maxTimeBonusScore,
      Math.round(Math.max(0, state.remainingSeconds) * 22),
    );
    const pacingBonus = Math.max(
      0,
      KONGZI_JOURNEY_CONFIG.maxPacingBonusScore -
        exhaustions * KONGZI_JOURNEY_CONFIG.exhaustionScorePenalty,
    );
    return Math.min(
      KONGZI_JOURNEY_CONFIG.maxTotalScore,
      distanceScore +
        KONGZI_JOURNEY_CONFIG.victoryBonusScore +
        timeBonus +
        pacingBonus,
    );
  }

  const partialPacingBonus = Math.max(0, 80 - exhaustions * 25);
  return Math.min(580, distanceScore + partialPacingBonus);
}

export function evaluateKongziJourneyMatch(
  state: Pick<
    KongziJourneyState,
    'distance' | 'remainingSeconds' | 'exhaustionCount' | 'status'
  >,
  virtueReward: VirtueId = JOURNEY_VIRTUE_REWARD,
): MiniGameResult {
  const won =
    state.status === 'won' &&
    state.distance >= KONGZI_JOURNEY_CONFIG.targetDistance;
  const score = calculateJourneyScore(state);

  return {
    miniGameId: 'journey_run',
    won,
    score,
    maxScore: KONGZI_JOURNEY_CONFIG.maxTotalScore,
    virtueEarned: won ? virtueReward : null,
  };
}
