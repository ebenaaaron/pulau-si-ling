import { LI_VIRTUE_REWARD, type VirtueId } from '../../game/virtues.js';
import type { MiniGameResult } from '../types.js';

// TODO(review-matakin): Tinjau dua gerakan tata krama hormat umum (salam merangkup tangan &
// membungkuk sopan) untuk cabang Seni Li agar selaras dengan etika Khong Hu Cu tanpa mengarang ritual.
export type EtiquetteMove = 'salute' | 'bow';

export type ReturnTimingGrade = 'perfect' | 'good' | 'early' | 'late' | 'wrong_move';

export interface LiRitualConfig {
  readonly totalExchanges: number;
  readonly maxMistakes: number;
  readonly perfectScore: number;
  readonly goodScore: number;
  readonly maxTotalScore: number;
  readonly passingScore: number;
  readonly goodWindowMin: number;
  readonly goodWindowMax: number;
  readonly perfectWindowMin: number;
  readonly perfectWindowMax: number;
  readonly baseTravelDurationMs: number;
  readonly speedStepMs: number;
  readonly minTravelDurationMs: number;
}

export const LI_RITUAL_CONFIG: LiRitualConfig = {
  totalExchanges: 8,
  maxMistakes: 3,
  perfectScore: 100,
  goodScore: 70,
  maxTotalScore: 800,
  passingScore: 500,
  goodWindowMin: 0.68,
  goodWindowMax: 1.0,
  perfectWindowMin: 0.8,
  perfectWindowMax: 0.94,
  baseTravelDurationMs: 1750,
  speedStepMs: 85,
  minTravelDurationMs: 1120,
};

export interface EtiquetteResponseInput {
  readonly expectedMove: EtiquetteMove;
  readonly playerMove: EtiquetteMove | null;
  readonly progress: number;
}

export interface ExchangeOutcome {
  readonly expectedMove: EtiquetteMove;
  readonly playerMove: EtiquetteMove | null;
  readonly progressAtInput: number;
  readonly grade: ReturnTimingGrade;
  readonly score: number;
  readonly matched: boolean;
}

export function getExchangeTravelDurationMs(exchangeIndex: number): number {
  const safeIndex = Math.max(0, Math.floor(exchangeIndex));
  const rawDuration =
    LI_RITUAL_CONFIG.baseTravelDurationMs - safeIndex * LI_RITUAL_CONFIG.speedStepMs;
  return Math.max(LI_RITUAL_CONFIG.minTravelDurationMs, rawDuration);
}

export function evaluateEtiquetteResponse(
  input: EtiquetteResponseInput,
): ExchangeOutcome {
  const { expectedMove, playerMove, progress } = input;

  if (playerMove === null || progress > LI_RITUAL_CONFIG.goodWindowMax) {
    return {
      expectedMove,
      playerMove,
      progressAtInput: progress,
      grade: 'late',
      score: 0,
      matched: false,
    };
  }

  if (progress < LI_RITUAL_CONFIG.goodWindowMin) {
    return {
      expectedMove,
      playerMove,
      progressAtInput: progress,
      grade: 'early',
      score: 0,
      matched: false,
    };
  }

  if (playerMove !== expectedMove) {
    return {
      expectedMove,
      playerMove,
      progressAtInput: progress,
      grade: 'wrong_move',
      score: 0,
      matched: false,
    };
  }

  if (
    progress >= LI_RITUAL_CONFIG.perfectWindowMin &&
    progress <= LI_RITUAL_CONFIG.perfectWindowMax
  ) {
    return {
      expectedMove,
      playerMove,
      progressAtInput: progress,
      grade: 'perfect',
      score: LI_RITUAL_CONFIG.perfectScore,
      matched: true,
    };
  }

  return {
    expectedMove,
    playerMove,
    progressAtInput: progress,
    grade: 'good',
    score: LI_RITUAL_CONFIG.goodScore,
    matched: true,
  };
}

export function generateEtiquetteSequence(
  count: number = LI_RITUAL_CONFIG.totalExchanges,
  rng: () => number = Math.random,
): readonly EtiquetteMove[] {
  const safeCount = Math.max(0, Math.floor(count));
  const sequence: EtiquetteMove[] = [];

  for (let i = 0; i < safeCount; i += 1) {
    // Prevent more than 2 identical moves in a row so rallies stay engaging.
    if (i >= 2 && sequence[i - 1] === sequence[i - 2]) {
      sequence.push(sequence[i - 1] === 'salute' ? 'bow' : 'salute');
      continue;
    }

    const roll = Math.min(Math.max(rng(), 0), 0.999999);
    sequence.push(roll < 0.5 ? 'salute' : 'bow');
  }

  // Ensure a multi-exchange sequence always includes both etiquette moves.
  if (safeCount >= 2 && sequence.every((move) => move === sequence[0])) {
    const alternate: EtiquetteMove = sequence[0] === 'salute' ? 'bow' : 'salute';
    sequence[safeCount - 1] = alternate;
  }

  return sequence;
}

export function countMistakes(outcomes: readonly ExchangeOutcome[]): number {
  let mistakes = 0;
  for (const outcome of outcomes) {
    if (!outcome.matched) {
      mistakes += 1;
    }
  }
  return mistakes;
}

export function hasExceededMistakeLimit(
  outcomes: readonly ExchangeOutcome[],
): boolean {
  return countMistakes(outcomes) >= LI_RITUAL_CONFIG.maxMistakes;
}

export function summarizeLiOutcomes(outcomes: readonly ExchangeOutcome[]): {
  readonly perfectCount: number;
  readonly goodCount: number;
  readonly mistakeCount: number;
  readonly totalScore: number;
} {
  let perfectCount = 0;
  let goodCount = 0;
  let mistakeCount = 0;
  let totalScore = 0;

  for (const outcome of outcomes) {
    totalScore += outcome.score;
    if (outcome.grade === 'perfect') {
      perfectCount += 1;
    } else if (outcome.grade === 'good') {
      goodCount += 1;
    } else {
      mistakeCount += 1;
    }
  }

  return { perfectCount, goodCount, mistakeCount, totalScore };
}

export function evaluateLiRitualMatch(
  outcomes: readonly ExchangeOutcome[],
  virtueReward: VirtueId = LI_VIRTUE_REWARD,
): MiniGameResult {
  const { totalScore, mistakeCount } = summarizeLiOutcomes(outcomes);
  const completedAllExchanges = outcomes.length >= LI_RITUAL_CONFIG.totalExchanges;
  const won =
    completedAllExchanges &&
    mistakeCount < LI_RITUAL_CONFIG.maxMistakes &&
    totalScore >= LI_RITUAL_CONFIG.passingScore;

  return {
    miniGameId: 'li_ritual',
    won,
    score: totalScore,
    maxScore: LI_RITUAL_CONFIG.maxTotalScore,
    virtueEarned: won ? virtueReward : null,
  };
}

// ============================================================================
// Stage 4B — Local 2-Player Etiquette Duel Logic (Alternating Ping-Pong Rally)
// ============================================================================

export type LiPlayerSlot = 'p1' | 'p2';
export type LocalVersusWinner = 'p1' | 'p2' | 'draw';

export interface LiTwoPlayerConfig {
  readonly exchangesPerPlayer: number;
  readonly totalExchanges: number;
  readonly baseTravelDurationMs: number;
  readonly speedStepMs: number;
  readonly minTravelDurationMs: number;
}

export const LI_TWO_PLAYER_CONFIG: LiTwoPlayerConfig = {
  exchangesPerPlayer: 4,
  totalExchanges: 8,
  baseTravelDurationMs: 1700,
  speedStepMs: 70,
  minTravelDurationMs: 1120,
};

export interface LiTwoPlayerSummary {
  readonly perfectCount: number;
  readonly goodCount: number;
  readonly mistakeCount: number;
  readonly totalScore: number;
}

export interface LiTwoPlayerMatchResult {
  readonly p1: LiTwoPlayerSummary;
  readonly p2: LiTwoPlayerSummary;
  readonly winner: LocalVersusWinner;
  readonly scoreDiff: number;
  readonly totalExchanges: number;
}

export function getLiTwoPlayerReceiver(exchangeIndex: number): LiPlayerSlot {
  const safeIndex = Math.max(0, Math.floor(exchangeIndex));
  return safeIndex % 2 === 0 ? 'p1' : 'p2';
}

export function getLiTwoPlayerTravelDurationMs(exchangeIndex: number): number {
  const safeIndex = Math.max(0, Math.floor(exchangeIndex));
  const rawDuration =
    LI_TWO_PLAYER_CONFIG.baseTravelDurationMs -
    safeIndex * LI_TWO_PLAYER_CONFIG.speedStepMs;
  return Math.max(LI_TWO_PLAYER_CONFIG.minTravelDurationMs, rawDuration);
}

export function evaluateLiTwoPlayerMatch(
  p1Outcomes: readonly ExchangeOutcome[],
  p2Outcomes: readonly ExchangeOutcome[],
): LiTwoPlayerMatchResult {
  const p1 = summarizeLiOutcomes(p1Outcomes);
  const p2 = summarizeLiOutcomes(p2Outcomes);

  let winner: LocalVersusWinner = 'draw';
  if (p1.totalScore > p2.totalScore) {
    winner = 'p1';
  } else if (p2.totalScore > p1.totalScore) {
    winner = 'p2';
  }

  return {
    p1,
    p2,
    winner,
    scoreDiff: Math.abs(p1.totalScore - p2.totalScore),
    totalExchanges: p1Outcomes.length + p2Outcomes.length,
  };
}
