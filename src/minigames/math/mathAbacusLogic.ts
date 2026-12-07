import type { MiniGameResult } from '../types.js';

// TODO(review-matakin): Tinjau penggambaran Seni Shu (Berhitung / 數) dengan alat hitung
// tradisional Sempoa (Suanpan: biji atas bernilai 5, biji bawah bernilai 1) dan Tongkat Hitung
// klasik (Chou Suan) sebagai bagian dari Enam Seni (Liu Yi).

export type MathOperator = '+' | '-' | '×';

export type AbacusColumn = 'tens' | 'ones';

export type MathRoundOutcomeKind = 'correct' | 'wrong' | 'timeout';

export type MathAbacusStatus = 'playing' | 'finished';

export interface SuanpanColumnBeads {
  readonly digit: number;
  /** Upper deck bead (worth 5) moved down toward the central beam */
  readonly heavenBeads: 0 | 1;
  /** Lower deck beads (each worth 1) moved up toward the central beam */
  readonly earthBeads: 0 | 1 | 2 | 3 | 4;
}

export interface SuanpanValueBreakdown {
  readonly value: number;
  readonly tens: SuanpanColumnBeads;
  readonly ones: SuanpanColumnBeads;
}

export interface CountingRodDigitVisual {
  readonly digit: number;
  /** Top perpendicular rod representing value 5 in traditional Chou Suan notation */
  readonly hasFiveBar: boolean;
  /** 0..4 vertical/parallel unit rods representing remainder 0..4 */
  readonly unitRods: number;
}

export interface MathRoundQuestion {
  readonly roundIndex: number;
  readonly leftOperand: number;
  readonly operator: MathOperator;
  readonly rightOperand: number;
  readonly answer: number;
}

export interface MathRoundRecord {
  readonly roundIndex: number;
  readonly question: MathRoundQuestion;
  readonly submittedValue: number | null;
  readonly outcome: MathRoundOutcomeKind;
  readonly points: number;
  readonly speedBonus: number;
  readonly remainingMs: number;
}

export interface MathAbacusState {
  readonly status: MathAbacusStatus;
  readonly rounds: readonly MathRoundQuestion[];
  readonly roundIndex: number;
  readonly activeColumn: AbacusColumn;
  readonly tensDigit: number;
  readonly onesDigit: number;
  readonly roundRemainingMs: number;
  readonly score: number;
  readonly streak: number;
  readonly maxStreak: number;
  readonly correctCount: number;
  readonly wrongCount: number;
  readonly timeoutCount: number;
  readonly totalSpeedBonus: number;
  readonly records: readonly MathRoundRecord[];
}

export interface MathStepOutcome {
  readonly state: MathAbacusState;
  readonly timedOut: boolean;
  readonly timedOutRecord: MathRoundRecord | null;
}

export interface MathSubmissionOutcome {
  readonly state: MathAbacusState;
  readonly outcome: Exclude<MathRoundOutcomeKind, 'timeout'>;
  readonly submittedValue: number;
  readonly expectedAnswer: number;
  readonly points: number;
  readonly speedBonus: number;
  readonly finishedMatch: boolean;
}

export const MATH_ABACUS_CONFIG = {
  totalRounds: 6,
  roundTimeLimitMs: 18000,
  baseCorrectPoints: 140,
  maxSpeedBonus: 60,
  maxRoundPoints: 200,
  maxTotalScore: 6 * 200,
  passingCorrectCount: 4,
  passingScore: 640,
} as const;

function clampDigit(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  const rounded = Math.trunc(value);
  return ((rounded % 10) + 10) % 10;
}

/**
 * Decomposes a decimal digit (0..9) into traditional Suanpan (abacus) bead positions:
 * 1 heaven bead worth 5 + 0..4 earth beads each worth 1.
 */
export function decomposeDigitToSuanpan(digit: number): SuanpanColumnBeads {
  const safe = clampDigit(digit);
  const heavenBeads: 0 | 1 = safe >= 5 ? 1 : 0;
  const earthBeads = (safe % 5) as 0 | 1 | 2 | 3 | 4;
  return {
    digit: safe,
    heavenBeads,
    earthBeads,
  };
}

/**
 * Evaluates a two-column (tens + ones) Suanpan configuration into its numeric value (0..99).
 */
export function evaluateSuanpanValue(tensDigit: number, onesDigit: number): number {
  return clampDigit(tensDigit) * 10 + clampDigit(onesDigit);
}

/**
 * Decomposes any 0..99 integer into tens and ones Suanpan bead configurations.
 */
export function decomposeNumberToSuanpan(value: number): SuanpanValueBreakdown {
  const safe = Number.isFinite(value)
    ? Math.max(0, Math.min(99, Math.round(value)))
    : 0;
  const tensVal = Math.floor(safe / 10);
  const onesVal = safe % 10;
  return {
    value: safe,
    tens: decomposeDigitToSuanpan(tensVal),
    ones: decomposeDigitToSuanpan(onesVal),
  };
}

/**
 * Decomposes a single digit (0..9) into traditional Chinese Counting Rods (Chou Suan) notation:
 * digits 1..4 use 1..4 unit rods; 5..9 use a top five-bar plus 0..4 unit rods.
 */
export function decomposeDigitToCountingRods(digit: number): CountingRodDigitVisual {
  const safe = clampDigit(digit);
  if (safe === 0) {
    return { digit: 0, hasFiveBar: false, unitRods: 0 };
  }
  return {
    digit: safe,
    hasFiveBar: safe >= 5,
    unitRods: safe % 5,
  };
}

function pickInt(min: number, max: number, rng: () => number): number {
  const raw = rng();
  const clamped = Number.isFinite(raw) ? Math.max(0, Math.min(0.999999, raw)) : 0;
  return min + Math.floor(clamped * (max - min + 1));
}

function computeExpression(left: number, operator: MathOperator, right: number): number {
  switch (operator) {
    case '+':
      return left + right;
    case '-':
      return left - right;
    case '×':
      return left * right;
  }
}

/**
 * Generates 6 progressive quick-calculation rounds whose answers always fit cleanly
 * on a 2-column Suanpan (1..89), pairing well with Counting Rod operand displays.
 */
export function generateMathRounds(
  totalRounds: number = MATH_ABACUS_CONFIG.totalRounds,
  rng: () => number = Math.random,
): readonly MathRoundQuestion[] {
  const count = Math.max(1, Math.round(totalRounds));
  const rounds: MathRoundQuestion[] = [];
  const usedKeys = new Set<string>();

  for (let i = 0; i < count; i += 1) {
    let question: MathRoundQuestion | null = null;

    for (let attempt = 0; attempt < 24; attempt += 1) {
      let leftOperand: number;
      let rightOperand: number;
      let operator: MathOperator;

      const stage = i % 6;
      if (stage === 0) {
        // Warm-up single/teen addition (e.g., 7 + 8 = 15, 9 + 6 = 15)
        operator = '+';
        leftOperand = pickInt(6, 14, rng);
        rightOperand = pickInt(5, 13, rng);
      } else if (stage === 1) {
        // Two-digit quick addition (sum 21..48)
        operator = '+';
        leftOperand = pickInt(12, 26, rng);
        rightOperand = pickInt(9, 22, rng);
      } else if (stage === 2) {
        // Clean subtraction (difference 7..25)
        operator = '-';
        leftOperand = pickInt(18, 34, rng);
        rightOperand = pickInt(6, Math.min(15, leftOperand - 6), rng);
      } else if (stage === 3) {
        // Larger subtraction with borrow (difference 12..36)
        operator = '-';
        leftOperand = pickInt(31, 52, rng);
        rightOperand = pickInt(13, Math.min(24, leftOperand - 11), rng);
      } else if (stage === 4) {
        // Traditional quick multiplication (product 12..42)
        operator = '×';
        leftOperand = pickInt(3, 7, rng);
        rightOperand = pickInt(4, 6, rng);
      } else {
        // Finale multiplication (product 24..64)
        operator = '×';
        leftOperand = pickInt(4, 8, rng);
        rightOperand = pickInt(6, 8, rng);
      }

      const answer = computeExpression(leftOperand, operator, rightOperand);
      const signature = `${leftOperand}${operator}${rightOperand}`;
      if (answer >= 1 && answer <= 89 && !usedKeys.has(signature)) {
        usedKeys.add(signature);
        question = {
          roundIndex: i,
          leftOperand,
          operator,
          rightOperand,
          answer,
        };
        break;
      }
    }

    if (!question) {
      // Deterministic safe fallback if rng repeats heavily
      const fallbacks: readonly Omit<MathRoundQuestion, 'roundIndex'>[] = [
        { leftOperand: 8, operator: '+', rightOperand: 7, answer: 15 },
        { leftOperand: 16, operator: '+', rightOperand: 18, answer: 34 },
        { leftOperand: 25, operator: '-', rightOperand: 9, answer: 16 },
        { leftOperand: 42, operator: '-', rightOperand: 17, answer: 25 },
        { leftOperand: 4, operator: '×', rightOperand: 6, answer: 24 },
        { leftOperand: 7, operator: '×', rightOperand: 8, answer: 56 },
      ];
      const fb = fallbacks[i % fallbacks.length];
      question = {
        roundIndex: i,
        ...fb,
      };
    }

    rounds.push(question);
  }

  return rounds;
}

export function createInitialMathState(
  rounds?: readonly MathRoundQuestion[],
  rng: () => number = Math.random,
): MathAbacusState {
  const activeRounds =
    rounds && rounds.length > 0
      ? rounds
      : generateMathRounds(MATH_ABACUS_CONFIG.totalRounds, rng);

  return {
    status: 'playing',
    rounds: activeRounds,
    roundIndex: 0,
    activeColumn: 'tens',
    tensDigit: 0,
    onesDigit: 0,
    roundRemainingMs: MATH_ABACUS_CONFIG.roundTimeLimitMs,
    score: 0,
    streak: 0,
    maxStreak: 0,
    correctCount: 0,
    wrongCount: 0,
    timeoutCount: 0,
    totalSpeedBonus: 0,
    records: [],
  };
}

export function getCurrentMathRound(state: MathAbacusState): MathRoundQuestion | null {
  if (state.status !== 'playing') {
    return null;
  }
  return state.rounds[state.roundIndex] ?? null;
}

export function getCurrentAbacusValue(state: MathAbacusState): number {
  return evaluateSuanpanValue(state.tensDigit, state.onesDigit);
}

export function selectAbacusColumn(
  state: MathAbacusState,
  column: AbacusColumn,
): MathAbacusState {
  if (state.status !== 'playing') {
    return state;
  }
  return {
    ...state,
    activeColumn: column,
  };
}

export function toggleAbacusColumn(state: MathAbacusState): MathAbacusState {
  return selectAbacusColumn(state, state.activeColumn === 'tens' ? 'ones' : 'tens');
}

export function adjustAbacusDigit(
  state: MathAbacusState,
  delta: -1 | 1,
  column?: AbacusColumn,
): MathAbacusState {
  if (state.status !== 'playing') {
    return state;
  }
  const targetColumn = column ?? state.activeColumn;
  if (targetColumn === 'tens') {
    return {
      ...state,
      activeColumn: 'tens',
      tensDigit: clampDigit(state.tensDigit + delta),
    };
  }
  return {
    ...state,
    activeColumn: 'ones',
    onesDigit: clampDigit(state.onesDigit + delta),
  };
}

export function toggleHeavenBead(
  state: MathAbacusState,
  column?: AbacusColumn,
): MathAbacusState {
  if (state.status !== 'playing') {
    return state;
  }
  const targetColumn = column ?? state.activeColumn;
  const currentDigit = targetColumn === 'tens' ? state.tensDigit : state.onesDigit;
  const nextDigit = currentDigit >= 5 ? currentDigit - 5 : currentDigit + 5;
  return targetColumn === 'tens'
    ? { ...state, activeColumn: 'tens', tensDigit: nextDigit }
    : { ...state, activeColumn: 'ones', onesDigit: nextDigit };
}

export function setEarthBeads(
  state: MathAbacusState,
  earthCount: 0 | 1 | 2 | 3 | 4,
  column?: AbacusColumn,
): MathAbacusState {
  if (state.status !== 'playing') {
    return state;
  }
  const targetColumn = column ?? state.activeColumn;
  const clampedEarth = Math.max(0, Math.min(4, Math.round(earthCount)));
  const currentDigit = targetColumn === 'tens' ? state.tensDigit : state.onesDigit;
  const heavenValue = currentDigit >= 5 ? 5 : 0;
  const nextDigit = heavenValue + clampedEarth;
  return targetColumn === 'tens'
    ? { ...state, activeColumn: 'tens', tensDigit: nextDigit }
    : { ...state, activeColumn: 'ones', onesDigit: nextDigit };
}

export function calculateSpeedBonus(remainingMs: number): number {
  const safeRemaining = Math.max(
    0,
    Math.min(MATH_ABACUS_CONFIG.roundTimeLimitMs, remainingMs),
  );
  const ratio = safeRemaining / MATH_ABACUS_CONFIG.roundTimeLimitMs;
  return Math.round(ratio * MATH_ABACUS_CONFIG.maxSpeedBonus);
}

export function stepMathState(
  state: MathAbacusState,
  deltaMs: number,
): MathStepOutcome {
  if (state.status !== 'playing') {
    return { state, timedOut: false, timedOutRecord: null };
  }

  const safeDelta = Number.isFinite(deltaMs) && deltaMs > 0 ? deltaMs : 0;
  const nextRemaining = state.roundRemainingMs - safeDelta;

  if (nextRemaining > 0) {
    return {
      state: {
        ...state,
        roundRemainingMs: nextRemaining,
      },
      timedOut: false,
      timedOutRecord: null,
    };
  }

  const question = getCurrentMathRound(state);
  if (!question) {
    return {
      state: { ...state, status: 'finished', roundRemainingMs: 0 },
      timedOut: false,
      timedOutRecord: null,
    };
  }

  const timeoutRecord: MathRoundRecord = {
    roundIndex: state.roundIndex,
    question,
    submittedValue: null,
    outcome: 'timeout',
    points: 0,
    speedBonus: 0,
    remainingMs: 0,
  };

  const nextRoundIndex = state.roundIndex + 1;
  const finished = nextRoundIndex >= state.rounds.length;

  const nextState: MathAbacusState = {
    ...state,
    status: finished ? 'finished' : 'playing',
    roundIndex: finished ? state.roundIndex : nextRoundIndex,
    activeColumn: 'tens',
    tensDigit: 0,
    onesDigit: 0,
    roundRemainingMs: finished ? 0 : MATH_ABACUS_CONFIG.roundTimeLimitMs,
    streak: 0,
    timeoutCount: state.timeoutCount + 1,
    records: [...state.records, timeoutRecord],
  };

  return {
    state: nextState,
    timedOut: true,
    timedOutRecord: timeoutRecord,
  };
}

export function submitAbacusAnswer(state: MathAbacusState): MathSubmissionOutcome {
  const question = getCurrentMathRound(state);
  const submittedValue = getCurrentAbacusValue(state);

  if (!question || state.status !== 'playing') {
    return {
      state,
      outcome: 'wrong',
      submittedValue,
      expectedAnswer: question?.answer ?? 0,
      points: 0,
      speedBonus: 0,
      finishedMatch: state.status === 'finished',
    };
  }

  const isCorrect = submittedValue === question.answer;
  const speedBonus = isCorrect ? calculateSpeedBonus(state.roundRemainingMs) : 0;
  const points = isCorrect
    ? MATH_ABACUS_CONFIG.baseCorrectPoints + speedBonus
    : 0;
  const outcome: Exclude<MathRoundOutcomeKind, 'timeout'> = isCorrect
    ? 'correct'
    : 'wrong';

  const record: MathRoundRecord = {
    roundIndex: state.roundIndex,
    question,
    submittedValue,
    outcome,
    points,
    speedBonus,
    remainingMs: Math.max(0, Math.round(state.roundRemainingMs)),
  };

  const nextStreak = isCorrect ? state.streak + 1 : 0;
  const nextMaxStreak = Math.max(state.maxStreak, nextStreak);
  const nextRoundIndex = state.roundIndex + 1;
  const finishedMatch = nextRoundIndex >= state.rounds.length;

  const nextState: MathAbacusState = {
    ...state,
    status: finishedMatch ? 'finished' : 'playing',
    roundIndex: finishedMatch ? state.roundIndex : nextRoundIndex,
    activeColumn: 'tens',
    tensDigit: 0,
    onesDigit: 0,
    roundRemainingMs: finishedMatch ? 0 : MATH_ABACUS_CONFIG.roundTimeLimitMs,
    score: state.score + points,
    streak: nextStreak,
    maxStreak: nextMaxStreak,
    correctCount: state.correctCount + (isCorrect ? 1 : 0),
    wrongCount: state.wrongCount + (isCorrect ? 0 : 1),
    totalSpeedBonus: state.totalSpeedBonus + speedBonus,
    records: [...state.records, record],
  };

  return {
    state: nextState,
    outcome,
    submittedValue,
    expectedAnswer: question.answer,
    points,
    speedBonus,
    finishedMatch,
  };
}

export function evaluateMathAbacusMatch(state: MathAbacusState): MiniGameResult {
  const maxScore = state.rounds.length * MATH_ABACUS_CONFIG.maxRoundPoints;
  const won =
    state.correctCount >= MATH_ABACUS_CONFIG.passingCorrectCount &&
    state.score >= MATH_ABACUS_CONFIG.passingScore;

  return {
    miniGameId: 'shu_math',
    won,
    score: state.score,
    maxScore,
    virtueEarned: null,
    bonusBadgeEarned: won ? 'shu_math' : null,
  };
}
