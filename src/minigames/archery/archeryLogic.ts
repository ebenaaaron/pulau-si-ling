import { SHE_VIRTUE_REWARD, type VirtueId } from '../../game/virtues.js';
import type { MiniGameResult } from '../types.js';

export type HitTier = 'bullseye' | 'inner' | 'middle' | 'outer' | 'miss';

export interface ArcheryConfig {
  readonly totalArrows: number;
  readonly maxScorePerArrow: number;
  readonly maxTotalScore: number;
  readonly passingScore: number;
  readonly windMin: number;
  readonly windMax: number;
  readonly windDeflectionPerUnit: number;
  readonly reticleLimit: number;
  readonly ringRadii: {
    readonly bullseye: number;
    readonly inner: number;
    readonly middle: number;
    readonly outer: number;
  };
}

export const ARCHERY_CONFIG: ArcheryConfig = {
  totalArrows: 5,
  maxScorePerArrow: 100,
  maxTotalScore: 500,
  passingScore: 250,
  windMin: -4,
  windMax: 4,
  windDeflectionPerUnit: 14,
  reticleLimit: 118,
  ringRadii: {
    bullseye: 18,
    inner: 38,
    middle: 62,
    outer: 88,
  },
};

export interface ArrowShotInput {
  readonly aimX: number;
  readonly aimY: number;
  readonly windX: number;
  readonly windY?: number;
}

export interface ArrowLanding {
  readonly landingX: number;
  readonly landingY: number;
}

export interface ArrowShotOutcome {
  readonly aimX: number;
  readonly aimY: number;
  readonly windX: number;
  readonly windY: number;
  readonly landingX: number;
  readonly landingY: number;
  readonly distanceFromCenter: number;
  readonly tier: HitTier;
  readonly score: number;
  readonly missed: boolean;
}

export function calculateArrowLanding(input: ArrowShotInput): ArrowLanding {
  const windY = input.windY ?? 0;
  return {
    landingX: input.aimX + input.windX * ARCHERY_CONFIG.windDeflectionPerUnit,
    landingY: input.aimY + windY * ARCHERY_CONFIG.windDeflectionPerUnit,
  };
}

export function calculateIdealAimX(windX: number): number {
  return -windX * ARCHERY_CONFIG.windDeflectionPerUnit;
}

export function scoreFromDistance(distanceFromCenter: number): {
  readonly tier: HitTier;
  readonly score: number;
} {
  const d = Math.abs(distanceFromCenter);
  const { ringRadii } = ARCHERY_CONFIG;

  if (d <= ringRadii.bullseye) {
    return { tier: 'bullseye', score: 100 };
  }
  if (d <= ringRadii.inner) {
    return { tier: 'inner', score: 75 };
  }
  if (d <= ringRadii.middle) {
    return { tier: 'middle', score: 50 };
  }
  if (d <= ringRadii.outer) {
    return { tier: 'outer', score: 25 };
  }
  return { tier: 'miss', score: 0 };
}

export function evaluateArrowShot(input: ArrowShotInput): ArrowShotOutcome {
  const windY = input.windY ?? 0;
  const { landingX, landingY } = calculateArrowLanding(input);
  const distanceFromCenter = Math.hypot(landingX, landingY);
  const { tier, score } = scoreFromDistance(distanceFromCenter);

  return {
    aimX: input.aimX,
    aimY: input.aimY,
    windX: input.windX,
    windY,
    landingX,
    landingY,
    distanceFromCenter,
    tier,
    score,
    missed: tier === 'miss',
  };
}

export function generateNextWind(
  previousWind: number | null,
  rng: () => number = Math.random,
): number {
  const candidates: number[] = [];
  for (let w = ARCHERY_CONFIG.windMin; w <= ARCHERY_CONFIG.windMax; w += 1) {
    if (w === 0) {
      continue;
    }
    if (previousWind !== null && w === previousWind) {
      continue;
    }
    candidates.push(w);
  }

  const normalized = Math.min(Math.max(rng(), 0), 0.999999);
  const index = Math.floor(normalized * candidates.length);
  return candidates[index] ?? 1;
}

export function evaluateArcheryMatch(
  shots: readonly ArrowShotOutcome[],
  virtueReward: VirtueId = SHE_VIRTUE_REWARD,
): MiniGameResult {
  const totalScore = shots.reduce((sum, shot) => sum + shot.score, 0);
  const won = totalScore >= ARCHERY_CONFIG.passingScore;

  return {
    miniGameId: 'she_archery',
    won,
    score: totalScore,
    maxScore: ARCHERY_CONFIG.maxTotalScore,
    virtueEarned: won ? virtueReward : null,
  };
}
