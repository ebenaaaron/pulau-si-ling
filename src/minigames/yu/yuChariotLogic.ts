import { YU_VIRTUE_REWARD, type VirtueId } from '../../game/virtues.js';
import type { MiniGameResult } from '../types.js';

export type ChariotLane = 0 | 1;
export type ChariotObstacleKind = 'hurdle' | 'rock';
export type YuRaceStatus = 'playing' | 'won' | 'lost';

export interface YuChariotConfig {
  readonly laneCount: number;
  readonly targetDistance: number;
  readonly playerBaseSpeed: number;
  readonly playerBoostSpeed: number;
  readonly playerStumbleSpeed: number;
  readonly rivalBaseSpeed: number;
  readonly rivalFinalStretchSpeed: number;
  readonly boostMaxEnergy: number;
  readonly boostActivationCost: number;
  readonly boostDurationMs: number;
  readonly boostRechargePerSec: number;
  readonly boostHitPenalty: number;
  readonly stumbleDurationMs: number;
  readonly invulnerabilityDurationMs: number;
  readonly obstacleFirstDistance: number;
  readonly obstacleStopMargin: number;
  readonly obstacleSpacingMin: number;
  readonly obstacleSpacingMax: number;
  readonly collisionMinRelativeMeters: number;
  readonly collisionMaxRelativeMeters: number;
  readonly maxDistanceScore: number;
  readonly victoryBonusScore: number;
  readonly maxCleanDrivingBonus: number;
  readonly obstacleHitScorePenalty: number;
  readonly maxLeadBonus: number;
  readonly maxTotalScore: number;
}

// TODO(review-matakin): Tinjau konfigurasi cabang Seni Yu (mengemudi kereta mistis)
// agar merefleksikan nilai ketertiban jalur, ketenangan kendali, dan kebajikan Yi (Kebenaran).
export const YU_CHARIOT_CONFIG: YuChariotConfig = {
  laneCount: 2,
  targetDistance: 1200,
  playerBaseSpeed: 45,
  playerBoostSpeed: 70,
  playerStumbleSpeed: 20,
  rivalBaseSpeed: 42,
  rivalFinalStretchSpeed: 46,
  boostMaxEnergy: 100,
  boostActivationCost: 35,
  boostDurationMs: 1150,
  boostRechargePerSec: 18,
  boostHitPenalty: 25,
  stumbleDurationMs: 950,
  invulnerabilityDurationMs: 1250,
  obstacleFirstDistance: 135,
  obstacleStopMargin: 75,
  obstacleSpacingMin: 74,
  obstacleSpacingMax: 112,
  collisionMinRelativeMeters: -8,
  collisionMaxRelativeMeters: 12,
  maxDistanceScore: 500,
  victoryBonusScore: 200,
  maxCleanDrivingBonus: 200,
  obstacleHitScorePenalty: 45,
  maxLeadBonus: 100,
  maxTotalScore: 1000,
};

export interface ChariotObstacle {
  readonly id: number;
  readonly lane: ChariotLane;
  readonly kind: ChariotObstacleKind;
  readonly distance: number;
  readonly hit: boolean;
}

export interface YuChariotState {
  readonly lane: ChariotLane;
  readonly playerDistance: number;
  readonly rivalDistance: number;
  readonly elapsedSeconds: number;
  readonly boostEnergy: number;
  readonly boostRemainingMs: number;
  readonly stumbleRemainingMs: number;
  readonly invulnerableMs: number;
  readonly obstacleHits: number;
  readonly dodgedCount: number;
  readonly boostUsedCount: number;
  readonly nextObstacleId: number;
  readonly nextObstacleDistance: number;
  readonly lastObstacleLane: ChariotLane | null;
  readonly sameLaneStreak: number;
  readonly obstacles: readonly ChariotObstacle[];
  readonly status: YuRaceStatus;
}

export interface YuStepResult {
  readonly state: YuChariotState;
  readonly hitThisStep: boolean;
  readonly dodgedThisStep: number;
}

export function createInitialYuState(): YuChariotState {
  return {
    lane: 0,
    playerDistance: 0,
    rivalDistance: 0,
    elapsedSeconds: 0,
    boostEnergy: 60,
    boostRemainingMs: 0,
    stumbleRemainingMs: 0,
    invulnerableMs: 0,
    obstacleHits: 0,
    dodgedCount: 0,
    boostUsedCount: 0,
    nextObstacleId: 1,
    nextObstacleDistance: YU_CHARIOT_CONFIG.obstacleFirstDistance,
    lastObstacleLane: null,
    sameLaneStreak: 0,
    obstacles: [],
    status: 'playing',
  };
}

export function toggleChariotLane(currentLane: ChariotLane): ChariotLane {
  return currentLane === 0 ? 1 : 0;
}

export function canActivateBoost(state: YuChariotState): boolean {
  return (
    state.status === 'playing' &&
    state.boostRemainingMs <= 0 &&
    state.stumbleRemainingMs <= 0 &&
    state.boostEnergy >= YU_CHARIOT_CONFIG.boostActivationCost
  );
}

export function activateBoost(state: YuChariotState): {
  readonly state: YuChariotState;
  readonly activated: boolean;
} {
  if (!canActivateBoost(state)) {
    return { state, activated: false };
  }

  return {
    state: {
      ...state,
      boostEnergy: Math.max(
        0,
        state.boostEnergy - YU_CHARIOT_CONFIG.boostActivationCost,
      ),
      boostRemainingMs: YU_CHARIOT_CONFIG.boostDurationMs,
      boostUsedCount: state.boostUsedCount + 1,
    },
    activated: true,
  };
}

export function calculateRaceProgressRatio(distance: number): number {
  if (!Number.isFinite(distance) || distance <= 0) {
    return 0;
  }
  if (distance >= YU_CHARIOT_CONFIG.targetDistance) {
    return 1;
  }
  return distance / YU_CHARIOT_CONFIG.targetDistance;
}

export function calculatePlayerSpeed(
  state: Pick<YuChariotState, 'boostRemainingMs' | 'stumbleRemainingMs'>,
): number {
  if (state.stumbleRemainingMs > 0) {
    return YU_CHARIOT_CONFIG.playerStumbleSpeed;
  }
  if (state.boostRemainingMs > 0) {
    return YU_CHARIOT_CONFIG.playerBoostSpeed;
  }
  return YU_CHARIOT_CONFIG.playerBaseSpeed;
}

export function calculateRivalSpeed(rivalDistance: number): number {
  const ratio = calculateRaceProgressRatio(rivalDistance);
  return (
    YU_CHARIOT_CONFIG.rivalBaseSpeed +
    (YU_CHARIOT_CONFIG.rivalFinalStretchSpeed - YU_CHARIOT_CONFIG.rivalBaseSpeed) *
      ratio
  );
}

function normalizedRoll(rng: () => number): number {
  return Math.min(Math.max(rng(), 0), 0.999999);
}

export function generateTrackObstacle(
  id: number,
  distance: number,
  lastLane: ChariotLane | null,
  sameLaneStreak: number,
  rng: () => number = Math.random,
): {
  readonly obstacle: ChariotObstacle;
  readonly nextStreak: number;
} {
  // Always spawn a single obstacle on 1 of the 2 lanes so the other lane remains open,
  // and prevent more than 2 consecutive obstacles on the same lane so switching stays engaging.
  let lane: ChariotLane;
  if (lastLane !== null && sameLaneStreak >= 2) {
    lane = toggleChariotLane(lastLane);
  } else {
    lane = normalizedRoll(rng) < 0.5 ? 0 : 1;
  }

  const nextStreak = lastLane === lane ? sameLaneStreak + 1 : 1;
  const kind: ChariotObstacleKind = normalizedRoll(rng) < 0.55 ? 'hurdle' : 'rock';

  return {
    obstacle: {
      id,
      lane,
      kind,
      distance,
      hit: false,
    },
    nextStreak,
  };
}

export function calculateObstacleSpacing(progressRatio: number): number {
  const clamped = Math.min(Math.max(progressRatio, 0), 1);
  return Math.round(
    YU_CHARIOT_CONFIG.obstacleSpacingMax -
      (YU_CHARIOT_CONFIG.obstacleSpacingMax - YU_CHARIOT_CONFIG.obstacleSpacingMin) *
        clamped,
  );
}

export function isChariotObstacleColliding(
  obstacle: ChariotObstacle,
  playerLane: ChariotLane,
  playerDistance: number,
): boolean {
  if (obstacle.hit || obstacle.lane !== playerLane) {
    return false;
  }
  const relativeMeters = obstacle.distance - playerDistance;
  return (
    relativeMeters >= YU_CHARIOT_CONFIG.collisionMinRelativeMeters &&
    relativeMeters <= YU_CHARIOT_CONFIG.collisionMaxRelativeMeters
  );
}

export function stepYuChariotState(
  state: YuChariotState,
  dtSeconds: number,
  rng: () => number = Math.random,
): YuStepResult {
  if (state.status !== 'playing') {
    return { state, hitThisStep: false, dodgedThisStep: 0 };
  }

  const dt = Math.min(Math.max(dtSeconds, 0), 0.1);
  const dtMs = dt * 1000;

  let boostRemainingMs = Math.max(0, state.boostRemainingMs - dtMs);
  let stumbleRemainingMs = Math.max(0, state.stumbleRemainingMs - dtMs);
  let invulnerableMs = Math.max(0, state.invulnerableMs - dtMs);
  let boostEnergy = state.boostEnergy;

  const currentSpeed = calculatePlayerSpeed({
    boostRemainingMs: state.boostRemainingMs,
    stumbleRemainingMs: state.stumbleRemainingMs,
  });
  const rivalSpeed = calculateRivalSpeed(state.rivalDistance);

  const rawPlayerDistance = state.playerDistance + currentSpeed * dt;
  const rawRivalDistance = state.rivalDistance + rivalSpeed * dt;
  const nextPlayerDistance = Math.min(
    YU_CHARIOT_CONFIG.targetDistance,
    rawPlayerDistance,
  );
  const nextRivalDistance = Math.min(
    YU_CHARIOT_CONFIG.targetDistance,
    rawRivalDistance,
  );

  let obstacleHits = state.obstacleHits;
  let hitThisStep = false;
  let dodgedThisStep = 0;

  // Spawn upcoming obstacles ahead of the visible horizon (~200 m ahead of player).
  let nextObstacleId = state.nextObstacleId;
  let nextObstacleDistance = state.nextObstacleDistance;
  let lastObstacleLane = state.lastObstacleLane;
  let sameLaneStreak = state.sameLaneStreak;
  const spawnHorizon = nextPlayerDistance + 210;
  const maxSpawnDistance =
    YU_CHARIOT_CONFIG.targetDistance - YU_CHARIOT_CONFIG.obstacleStopMargin;

  const workingObstacles: ChariotObstacle[] = [...state.obstacles];
  while (
    nextObstacleDistance <= spawnHorizon &&
    nextObstacleDistance <= maxSpawnDistance
  ) {
    const generated = generateTrackObstacle(
      nextObstacleId,
      nextObstacleDistance,
      lastObstacleLane,
      sameLaneStreak,
      rng,
    );
    workingObstacles.push(generated.obstacle);
    nextObstacleId += 1;
    lastObstacleLane = generated.obstacle.lane;
    sameLaneStreak = generated.nextStreak;

    const spacing = calculateObstacleSpacing(
      calculateRaceProgressRatio(nextObstacleDistance),
    );
    nextObstacleDistance += spacing;
  }

  const remainingObstacles: ChariotObstacle[] = [];
  for (const obs of workingObstacles) {
    const relativeMeters = obs.distance - nextPlayerDistance;

    if (
      invulnerableMs <= 0 &&
      isChariotObstacleColliding(obs, state.lane, nextPlayerDistance)
    ) {
      obstacleHits += 1;
      hitThisStep = true;
      boostRemainingMs = 0;
      stumbleRemainingMs = YU_CHARIOT_CONFIG.stumbleDurationMs;
      invulnerableMs = YU_CHARIOT_CONFIG.invulnerabilityDurationMs;
      boostEnergy = Math.max(0, boostEnergy - YU_CHARIOT_CONFIG.boostHitPenalty);
      remainingObstacles.push({ ...obs, hit: true });
      continue;
    }

    if (relativeMeters < -36) {
      if (!obs.hit) {
        dodgedThisStep += 1;
      }
      continue;
    }

    remainingObstacles.push(obs);
  }

  // Recharge boost energy when cruising cleanly (not hit, boosting, or stumbling).
  if (!hitThisStep && boostRemainingMs <= 0 && stumbleRemainingMs <= 0) {
    boostEnergy = Math.min(
      YU_CHARIOT_CONFIG.boostMaxEnergy,
      boostEnergy + YU_CHARIOT_CONFIG.boostRechargePerSec * dt,
    );
  }

  let status: YuRaceStatus = 'playing';
  const playerFinished = nextPlayerDistance >= YU_CHARIOT_CONFIG.targetDistance;
  const rivalFinished = nextRivalDistance >= YU_CHARIOT_CONFIG.targetDistance;

  if (playerFinished && rivalFinished) {
    // Resolve exact same-tick photo finish using overshoot ratio.
    const playerOvershoot = rawPlayerDistance - YU_CHARIOT_CONFIG.targetDistance;
    const rivalOvershoot = rawRivalDistance - YU_CHARIOT_CONFIG.targetDistance;
    status = playerOvershoot >= rivalOvershoot ? 'won' : 'lost';
  } else if (playerFinished) {
    status = 'won';
  } else if (rivalFinished) {
    status = 'lost';
  }

  return {
    state: {
      lane: state.lane,
      playerDistance: nextPlayerDistance,
      rivalDistance: nextRivalDistance,
      elapsedSeconds: state.elapsedSeconds + dt,
      boostEnergy,
      boostRemainingMs,
      stumbleRemainingMs,
      invulnerableMs,
      obstacleHits,
      dodgedCount: state.dodgedCount + dodgedThisStep,
      boostUsedCount: state.boostUsedCount,
      nextObstacleId,
      nextObstacleDistance,
      lastObstacleLane,
      sameLaneStreak,
      obstacles: remainingObstacles,
      status,
    },
    hitThisStep,
    dodgedThisStep,
  };
}

export function calculateYuChariotScore(
  state: Pick<
    YuChariotState,
    'playerDistance' | 'rivalDistance' | 'obstacleHits' | 'status'
  >,
): number {
  const distanceScore = Math.round(
    calculateRaceProgressRatio(state.playerDistance) *
      YU_CHARIOT_CONFIG.maxDistanceScore,
  );
  const hits = Math.max(0, Math.floor(state.obstacleHits));

  if (state.status === 'won') {
    const cleanDrivingBonus = Math.max(
      0,
      YU_CHARIOT_CONFIG.maxCleanDrivingBonus -
        hits * YU_CHARIOT_CONFIG.obstacleHitScorePenalty,
    );
    const leadMeters = Math.max(0, state.playerDistance - state.rivalDistance);
    const leadBonus = Math.min(
      YU_CHARIOT_CONFIG.maxLeadBonus,
      Math.round(leadMeters * 1.25),
    );
    return Math.min(
      YU_CHARIOT_CONFIG.maxTotalScore,
      distanceScore +
        YU_CHARIOT_CONFIG.victoryBonusScore +
        cleanDrivingBonus +
        leadBonus,
    );
  }

  const partialCleanBonus = Math.max(0, 100 - hits * 25);
  return Math.min(600, distanceScore + partialCleanBonus);
}

export function evaluateYuChariotMatch(
  state: Pick<
    YuChariotState,
    'playerDistance' | 'rivalDistance' | 'obstacleHits' | 'status'
  >,
  virtueReward: VirtueId = YU_VIRTUE_REWARD,
): MiniGameResult {
  const won =
    state.status === 'won' &&
    state.playerDistance >= YU_CHARIOT_CONFIG.targetDistance;
  const score = calculateYuChariotScore(state);

  return {
    miniGameId: 'yu_chariot',
    won,
    score,
    maxScore: YU_CHARIOT_CONFIG.maxTotalScore,
    virtueEarned: won ? virtueReward : null,
  };
}
