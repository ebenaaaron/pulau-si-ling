import { MOUNT_TAI_VIRTUE_REWARD, type VirtueId } from '../../game/virtues.js';
import type { MiniGameResult } from '../types.js';

export type ClimbLane = 0 | 1 | 2;
export type ObstacleKind = 'boulder' | 'barrier';
export type MountTaiStatus = 'playing' | 'won' | 'lost';

export interface MountTaiConfig {
  readonly laneCount: number;
  readonly targetAltitude: number;
  readonly maxLives: number;
  readonly baseClimbSpeed: number;
  readonly maxClimbSpeed: number;
  readonly obstacleBaseSpeed: number;
  readonly obstacleMaxSpeed: number;
  readonly spawnIntervalBaseMs: number;
  readonly spawnIntervalMinMs: number;
  readonly playerHitZoneMin: number;
  readonly playerHitZoneMax: number;
  readonly invulnerabilityDurationMs: number;
  readonly maxAltitudeScore: number;
  readonly lifeBonusScore: number;
  readonly maxTotalScore: number;
}

export const MOUNT_TAI_CONFIG: MountTaiConfig = {
  laneCount: 3,
  targetAltitude: 1000,
  maxLives: 3,
  baseClimbSpeed: 42,
  maxClimbSpeed: 60,
  obstacleBaseSpeed: 0.44,
  obstacleMaxSpeed: 0.66,
  spawnIntervalBaseMs: 1160,
  spawnIntervalMinMs: 740,
  playerHitZoneMin: 0.78,
  playerHitZoneMax: 0.9,
  invulnerabilityDurationMs: 1100,
  maxAltitudeScore: 700,
  lifeBonusScore: 100,
  maxTotalScore: 1000,
};

export interface ClimbObstacle {
  readonly id: number;
  readonly lane: ClimbLane;
  readonly kind: ObstacleKind;
  readonly progressY: number;
  readonly hit: boolean;
}

export interface MountTaiState {
  readonly altitude: number;
  readonly lane: ClimbLane;
  readonly lives: number;
  readonly invulnerableMs: number;
  readonly spawnCooldownMs: number;
  readonly nextObstacleId: number;
  readonly obstacles: readonly ClimbObstacle[];
  readonly status: MountTaiStatus;
  readonly dodgedCount: number;
}

export interface MountTaiStepResult {
  readonly state: MountTaiState;
  readonly hitThisStep: boolean;
  readonly dodgedThisStep: number;
}

export function createInitialMountTaiState(): MountTaiState {
  return {
    altitude: 0,
    lane: 1,
    lives: MOUNT_TAI_CONFIG.maxLives,
    invulnerableMs: 0,
    spawnCooldownMs: 650,
    nextObstacleId: 1,
    obstacles: [],
    status: 'playing',
    dodgedCount: 0,
  };
}

export function moveLane(currentLane: ClimbLane, direction: -1 | 1): ClimbLane {
  const next = currentLane + direction;
  if (next <= 0) {
    return 0;
  }
  if (next >= 2) {
    return 2;
  }
  return 1;
}

export function calculateClimbProgressRatio(altitude: number): number {
  if (!Number.isFinite(altitude) || altitude <= 0) {
    return 0;
  }
  if (altitude >= MOUNT_TAI_CONFIG.targetAltitude) {
    return 1;
  }
  return altitude / MOUNT_TAI_CONFIG.targetAltitude;
}

export function calculateClimbSpeed(altitude: number): number {
  const ratio = calculateClimbProgressRatio(altitude);
  return (
    MOUNT_TAI_CONFIG.baseClimbSpeed +
    (MOUNT_TAI_CONFIG.maxClimbSpeed - MOUNT_TAI_CONFIG.baseClimbSpeed) * ratio
  );
}

export function calculateObstacleSpeed(altitude: number): number {
  const ratio = calculateClimbProgressRatio(altitude);
  return (
    MOUNT_TAI_CONFIG.obstacleBaseSpeed +
    (MOUNT_TAI_CONFIG.obstacleMaxSpeed - MOUNT_TAI_CONFIG.obstacleBaseSpeed) * ratio
  );
}

export function calculateSpawnIntervalMs(altitude: number): number {
  const ratio = calculateClimbProgressRatio(altitude);
  return Math.round(
    MOUNT_TAI_CONFIG.spawnIntervalBaseMs -
      (MOUNT_TAI_CONFIG.spawnIntervalBaseMs - MOUNT_TAI_CONFIG.spawnIntervalMinMs) *
        ratio,
  );
}

function normalizedRoll(rng: () => number): number {
  return Math.min(Math.max(rng(), 0), 0.999999);
}

export function generateObstacleWave(
  startId: number,
  progressRatio: number,
  rng: () => number = Math.random,
): readonly ClimbObstacle[] {
  const safeRatio = Math.min(Math.max(progressRatio, 0), 1);
  const allLanes: readonly ClimbLane[] = [0, 1, 2];

  // Always reserve at least one open safe lane so every wave is passable.
  const safeLaneIndex = Math.floor(normalizedRoll(rng) * allLanes.length);
  const safeLane = allLanes[safeLaneIndex] ?? 1;
  const candidateLanes = allLanes.filter((lane) => lane !== safeLane);

  const doubleWaveChance =
    safeRatio < 0.25 ? 0 : safeRatio < 0.65 ? 0.4 : 0.65;
  const obstacleCount =
    normalizedRoll(rng) < doubleWaveChance ? 2 : 1;

  const chosenLanes =
    obstacleCount === 2
      ? candidateLanes
      : [candidateLanes[Math.floor(normalizedRoll(rng) * candidateLanes.length)] ?? candidateLanes[0]];

  return chosenLanes.map((lane, idx) => {
    const kind: ObstacleKind =
      normalizedRoll(rng) < 0.55 ? 'boulder' : 'barrier';
    return {
      id: startId + idx,
      lane,
      kind,
      progressY: -0.06,
      hit: false,
    };
  });
}

export function isObstacleColliding(
  obstacle: ClimbObstacle,
  playerLane: ClimbLane,
): boolean {
  if (obstacle.hit || obstacle.lane !== playerLane) {
    return false;
  }
  return (
    obstacle.progressY >= MOUNT_TAI_CONFIG.playerHitZoneMin &&
    obstacle.progressY <= MOUNT_TAI_CONFIG.playerHitZoneMax
  );
}

export function stepMountTaiState(
  state: MountTaiState,
  dtSeconds: number,
  rng: () => number = Math.random,
): MountTaiStepResult {
  if (state.status !== 'playing') {
    return { state, hitThisStep: false, dodgedThisStep: 0 };
  }

  const dt = Math.min(Math.max(dtSeconds, 0), 0.1);
  const dtMs = dt * 1000;

  let invulnerableMs = Math.max(0, state.invulnerableMs - dtMs);
  let lives = state.lives;
  let hitThisStep = false;
  let dodgedThisStep = 0;

  // Brief stumble slowdown right after a hit while keeping forward climb momentum.
  const stumbleFactor = invulnerableMs > 700 ? 0.65 : 1;
  const climbSpeed = calculateClimbSpeed(state.altitude) * stumbleFactor;
  const nextAltitude = Math.min(
    MOUNT_TAI_CONFIG.targetAltitude,
    state.altitude + climbSpeed * dt,
  );
  const obstacleSpeed = calculateObstacleSpeed(state.altitude);

  const remainingObstacles: ClimbObstacle[] = [];
  for (const obs of state.obstacles) {
    const moved: ClimbObstacle = {
      ...obs,
      progressY: obs.progressY + obstacleSpeed * dt,
    };

    if (invulnerableMs <= 0 && isObstacleColliding(moved, state.lane)) {
      lives = Math.max(0, lives - 1);
      invulnerableMs = MOUNT_TAI_CONFIG.invulnerabilityDurationMs;
      hitThisStep = true;
      remainingObstacles.push({ ...moved, hit: true });
      continue;
    }

    if (moved.progressY > 1.08) {
      if (!moved.hit) {
        dodgedThisStep += 1;
      }
      continue;
    }

    remainingObstacles.push(moved);
  }

  let spawnCooldownMs = state.spawnCooldownMs - dtMs;
  let nextObstacleId = state.nextObstacleId;

  // Stop spawning new obstacles near the final stretch to clear the summit approach.
  const canSpawn =
    lives > 0 && nextAltitude < MOUNT_TAI_CONFIG.targetAltitude - 85;
  if (canSpawn && spawnCooldownMs <= 0) {
    const wave = generateObstacleWave(
      nextObstacleId,
      calculateClimbProgressRatio(nextAltitude),
      rng,
    );
    remainingObstacles.push(...wave);
    nextObstacleId += wave.length;
    spawnCooldownMs = calculateSpawnIntervalMs(nextAltitude);
  }

  let status: MountTaiStatus = 'playing';
  if (lives <= 0) {
    status = 'lost';
  } else if (nextAltitude >= MOUNT_TAI_CONFIG.targetAltitude) {
    status = 'won';
  }

  return {
    state: {
      altitude: nextAltitude,
      lane: state.lane,
      lives,
      invulnerableMs,
      spawnCooldownMs,
      nextObstacleId,
      obstacles: remainingObstacles,
      status,
      dodgedCount: state.dodgedCount + dodgedThisStep,
    },
    hitThisStep,
    dodgedThisStep,
  };
}

export function calculateMountTaiScore(
  altitude: number,
  livesRemaining: number,
  won: boolean,
): number {
  const altitudeScore = Math.round(
    calculateClimbProgressRatio(altitude) * MOUNT_TAI_CONFIG.maxAltitudeScore,
  );
  const clampedLives = Math.max(
    0,
    Math.min(Math.floor(livesRemaining), MOUNT_TAI_CONFIG.maxLives),
  );
  const lifeBonus = won ? clampedLives * MOUNT_TAI_CONFIG.lifeBonusScore : 0;

  return Math.min(MOUNT_TAI_CONFIG.maxTotalScore, altitudeScore + lifeBonus);
}

export function evaluateMountTaiMatch(
  state: Pick<MountTaiState, 'altitude' | 'lives' | 'status'>,
  virtueReward: VirtueId = MOUNT_TAI_VIRTUE_REWARD,
): MiniGameResult {
  const won =
    state.status === 'won' &&
    state.lives > 0 &&
    state.altitude >= MOUNT_TAI_CONFIG.targetAltitude;
  const score = calculateMountTaiScore(state.altitude, state.lives, won);

  return {
    miniGameId: 'mount_tai_climb',
    won,
    score,
    maxScore: MOUNT_TAI_CONFIG.maxTotalScore,
    virtueEarned: won ? virtueReward : null,
  };
}
