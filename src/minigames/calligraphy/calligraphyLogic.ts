import type { MiniGameResult } from '../types.js';

// TODO(review-matakin): Tinjau daftar aksara Hanzi klasik (工 Gong/Ketekunan, 仁 Ren/Cinta Kasih,
// 正 Zheng/Kelurusan Hati) dan ketepatan urutan goresan tradisional (bishun) untuk cabang Seni Shu (Kaligrafi).

export type StrokeDirection = 'left_sweep' | 'vertical' | 'horizontal';

export type CalligraphyCharacterId = 'gong' | 'ren' | 'zheng';

export type StrokeGrade = 'perfect' | 'good' | 'off_rhythm' | 'wrong_direction';

export type CalligraphyStatus = 'playing' | 'finished';

export interface CalligraphyStrokeDef {
  readonly order: number;
  readonly direction: StrokeDirection;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  /** Optional quadratic bezier control point for curved strokes (e.g. Pie / sapuan kiri) */
  readonly cx?: number;
  readonly cy?: number;
}

export interface CalligraphyCharacterDef {
  readonly id: CalligraphyCharacterId;
  readonly hanzi: string;
  readonly pinyin: string;
  readonly cycleDurationMs: number;
  readonly strokes: readonly CalligraphyStrokeDef[];
}

export interface CompletedStrokeRecord {
  readonly characterId: CalligraphyCharacterId;
  readonly strokeIndex: number;
  readonly direction: StrokeDirection;
  readonly grade: Exclude<StrokeGrade, 'wrong_direction'>;
  readonly points: number;
}

export interface CalligraphyState {
  readonly status: CalligraphyStatus;
  readonly characterIndex: number;
  readonly strokeIndex: number;
  readonly selectedDirection: StrokeDirection;
  readonly rhythmPhaseMs: number;
  readonly score: number;
  readonly streak: number;
  readonly maxStreak: number;
  readonly perfectCount: number;
  readonly goodCount: number;
  readonly offRhythmCount: number;
  readonly wrongDirectionCount: number;
  readonly totalAttempts: number;
  readonly weightedAccuracySum: number;
  readonly completedStrokesCount: number;
  readonly completedCharacterCount: number;
  readonly completedRecords: readonly CompletedStrokeRecord[];
}

export interface CalligraphyStrokeAttemptOutcome {
  readonly state: CalligraphyState;
  readonly grade: StrokeGrade;
  readonly points: number;
  readonly strokeCompleted: boolean;
  readonly characterCompleted: boolean;
  readonly completedCharacterId: CalligraphyCharacterId | null;
  readonly expectedDirection: StrokeDirection;
  readonly rhythmPosition: number;
}

export const CALLIGRAPHY_CHARACTERS: readonly CalligraphyCharacterDef[] = [
  {
    id: 'gong',
    hanzi: '工',
    pinyin: 'Gōng',
    cycleDurationMs: 1800,
    strokes: [
      { order: 1, direction: 'horizontal', x1: 0.24, y1: 0.24, x2: 0.76, y2: 0.24 },
      { order: 2, direction: 'vertical', x1: 0.5, y1: 0.24, x2: 0.5, y2: 0.78 },
      { order: 3, direction: 'horizontal', x1: 0.16, y1: 0.78, x2: 0.84, y2: 0.78 },
    ],
  },
  {
    id: 'ren',
    hanzi: '仁',
    pinyin: 'Rén',
    cycleDurationMs: 1550,
    strokes: [
      {
        order: 1,
        direction: 'left_sweep',
        x1: 0.36,
        y1: 0.16,
        x2: 0.14,
        y2: 0.54,
        cx: 0.28,
        cy: 0.36,
      },
      { order: 2, direction: 'vertical', x1: 0.26, y1: 0.4, x2: 0.26, y2: 0.86 },
      { order: 3, direction: 'horizontal', x1: 0.46, y1: 0.36, x2: 0.82, y2: 0.36 },
      { order: 4, direction: 'horizontal', x1: 0.38, y1: 0.74, x2: 0.88, y2: 0.74 },
    ],
  },
  {
    id: 'zheng',
    hanzi: '正',
    pinyin: 'Zhèng',
    cycleDurationMs: 1350,
    strokes: [
      { order: 1, direction: 'horizontal', x1: 0.2, y1: 0.2, x2: 0.8, y2: 0.2 },
      { order: 2, direction: 'vertical', x1: 0.5, y1: 0.2, x2: 0.5, y2: 0.8 },
      { order: 3, direction: 'horizontal', x1: 0.5, y1: 0.48, x2: 0.78, y2: 0.48 },
      { order: 4, direction: 'vertical', x1: 0.28, y1: 0.44, x2: 0.28, y2: 0.8 },
      { order: 5, direction: 'horizontal', x1: 0.14, y1: 0.8, x2: 0.86, y2: 0.8 },
    ],
  },
];

export const STROKE_DIRECTION_ORDER: readonly StrokeDirection[] = [
  'left_sweep',
  'vertical',
  'horizontal',
];

const TOTAL_STROKES = CALLIGRAPHY_CHARACTERS.reduce(
  (sum, ch) => sum + ch.strokes.length,
  0,
);

export const CALLIGRAPHY_CONFIG = {
  totalCharacters: CALLIGRAPHY_CHARACTERS.length,
  totalStrokes: TOTAL_STROKES,
  perfectPoints: 100,
  goodPoints: 70,
  offRhythmPoints: 30,
  perfectAccuracyWeight: 1.0,
  goodAccuracyWeight: 0.75,
  offRhythmAccuracyWeight: 0.35,
  rhythmCenter: 0.5,
  perfectHalfWindow: 0.13,
  goodHalfWindow: 0.27,
  maxWrongDirections: 5,
  maxTotalScore: TOTAL_STROKES * 100,
  passingScore: 780,
  passingAccuracyPercent: 70,
} as const;

export function createInitialCalligraphyState(): CalligraphyState {
  return {
    status: 'playing',
    characterIndex: 0,
    strokeIndex: 0,
    selectedDirection: 'horizontal',
    rhythmPhaseMs: 0,
    score: 0,
    streak: 0,
    maxStreak: 0,
    perfectCount: 0,
    goodCount: 0,
    offRhythmCount: 0,
    wrongDirectionCount: 0,
    totalAttempts: 0,
    weightedAccuracySum: 0,
    completedStrokesCount: 0,
    completedCharacterCount: 0,
    completedRecords: [],
  };
}

export function getCurrentCalligraphyCharacter(
  state: CalligraphyState,
): CalligraphyCharacterDef {
  const safeIndex = Math.max(
    0,
    Math.min(state.characterIndex, CALLIGRAPHY_CHARACTERS.length - 1),
  );
  return CALLIGRAPHY_CHARACTERS[safeIndex];
}

export function getExpectedCalligraphyStroke(
  state: CalligraphyState,
): CalligraphyStrokeDef | null {
  if (state.status !== 'playing') {
    return null;
  }
  const character = CALLIGRAPHY_CHARACTERS[state.characterIndex];
  if (!character) {
    return null;
  }
  return character.strokes[state.strokeIndex] ?? null;
}

/**
 * Smooth triangle wave in [0, 1] with peak calm rhythm window centered at 0.5.
 */
export function getRhythmPosition(phaseMs: number, cycleDurationMs: number): number {
  const safeDuration = cycleDurationMs > 0 ? cycleDurationMs : 1600;
  const normalized = (((phaseMs % safeDuration) + safeDuration) % safeDuration) / safeDuration;
  if (normalized <= 0.5) {
    return normalized * 2;
  }
  return (1 - normalized) * 2;
}

export function getCurrentRhythmPosition(state: CalligraphyState): number {
  const character = getCurrentCalligraphyCharacter(state);
  return getRhythmPosition(state.rhythmPhaseMs, character.cycleDurationMs);
}

export function evaluateRhythmGrade(
  rhythmPosition: number,
): Exclude<StrokeGrade, 'wrong_direction'> {
  const distance = Math.abs(rhythmPosition - CALLIGRAPHY_CONFIG.rhythmCenter);
  if (distance <= CALLIGRAPHY_CONFIG.perfectHalfWindow) {
    return 'perfect';
  }
  if (distance <= CALLIGRAPHY_CONFIG.goodHalfWindow) {
    return 'good';
  }
  return 'off_rhythm';
}

export function stepCalligraphyState(
  state: CalligraphyState,
  deltaMs: number,
): CalligraphyState {
  if (state.status !== 'playing') {
    return state;
  }
  const safeDelta = Number.isFinite(deltaMs) && deltaMs > 0 ? deltaMs : 0;
  return {
    ...state,
    rhythmPhaseMs: state.rhythmPhaseMs + safeDelta,
  };
}

export function selectStrokeDirection(
  state: CalligraphyState,
  direction: StrokeDirection,
): CalligraphyState {
  if (state.status !== 'playing') {
    return state;
  }
  return {
    ...state,
    selectedDirection: direction,
  };
}

export function cycleStrokeDirection(
  state: CalligraphyState,
  step: -1 | 1,
): CalligraphyState {
  if (state.status !== 'playing') {
    return state;
  }
  const currentIdx = STROKE_DIRECTION_ORDER.indexOf(state.selectedDirection);
  const safeIdx = currentIdx >= 0 ? currentIdx : 0;
  const nextIdx =
    (safeIdx + step + STROKE_DIRECTION_ORDER.length) % STROKE_DIRECTION_ORDER.length;
  return {
    ...state,
    selectedDirection: STROKE_DIRECTION_ORDER[nextIdx],
  };
}

export function attemptCalligraphyStroke(
  state: CalligraphyState,
  explicitDirection?: StrokeDirection,
): CalligraphyStrokeAttemptOutcome {
  const expected = getExpectedCalligraphyStroke(state);
  const currentChar = getCurrentCalligraphyCharacter(state);
  const rhythmPosition = getCurrentRhythmPosition(state);

  if (!expected || state.status !== 'playing') {
    return {
      state,
      grade: 'off_rhythm',
      points: 0,
      strokeCompleted: false,
      characterCompleted: false,
      completedCharacterId: null,
      expectedDirection: currentChar.strokes[0].direction,
      rhythmPosition,
    };
  }

  const chosenDirection = explicitDirection ?? state.selectedDirection;

  // Validate stroke order direction first
  if (chosenDirection !== expected.direction) {
    const nextWrong = state.wrongDirectionCount + 1;
    const exceededLimit = nextWrong >= CALLIGRAPHY_CONFIG.maxWrongDirections;
    const nextState: CalligraphyState = {
      ...state,
      selectedDirection: chosenDirection,
      streak: 0,
      wrongDirectionCount: nextWrong,
      totalAttempts: state.totalAttempts + 1,
      status: exceededLimit ? 'finished' : 'playing',
    };

    return {
      state: nextState,
      grade: 'wrong_direction',
      points: 0,
      strokeCompleted: false,
      characterCompleted: false,
      completedCharacterId: null,
      expectedDirection: expected.direction,
      rhythmPosition,
    };
  }

  // Direction matches stroke order -> grade brush rhythm timing
  const rhythmGrade = evaluateRhythmGrade(rhythmPosition);
  const points =
    rhythmGrade === 'perfect'
      ? CALLIGRAPHY_CONFIG.perfectPoints
      : rhythmGrade === 'good'
        ? CALLIGRAPHY_CONFIG.goodPoints
        : CALLIGRAPHY_CONFIG.offRhythmPoints;
  const accuracyWeight =
    rhythmGrade === 'perfect'
      ? CALLIGRAPHY_CONFIG.perfectAccuracyWeight
      : rhythmGrade === 'good'
        ? CALLIGRAPHY_CONFIG.goodAccuracyWeight
        : CALLIGRAPHY_CONFIG.offRhythmAccuracyWeight;

  const nextStreak = rhythmGrade === 'off_rhythm' ? 0 : state.streak + 1;
  const nextMaxStreak = Math.max(state.maxStreak, nextStreak);
  const nextCompletedStrokes = state.completedStrokesCount + 1;

  const newRecord: CompletedStrokeRecord = {
    characterId: currentChar.id,
    strokeIndex: state.strokeIndex,
    direction: expected.direction,
    grade: rhythmGrade,
    points,
  };

  const nextStrokeIdx = state.strokeIndex + 1;
  const finishedCurrentChar = nextStrokeIdx >= currentChar.strokes.length;
  const nextCharIdx = finishedCurrentChar ? state.characterIndex + 1 : state.characterIndex;
  const finishedAll = finishedCurrentChar && nextCharIdx >= CALLIGRAPHY_CHARACTERS.length;

  const nextState: CalligraphyState = {
    ...state,
    status: finishedAll ? 'finished' : 'playing',
    characterIndex: finishedAll ? state.characterIndex : nextCharIdx,
    strokeIndex: finishedAll ? currentChar.strokes.length : finishedCurrentChar ? 0 : nextStrokeIdx,
    selectedDirection: chosenDirection,
    rhythmPhaseMs: finishedCurrentChar ? 0 : state.rhythmPhaseMs,
    score: state.score + points,
    streak: nextStreak,
    maxStreak: nextMaxStreak,
    perfectCount: state.perfectCount + (rhythmGrade === 'perfect' ? 1 : 0),
    goodCount: state.goodCount + (rhythmGrade === 'good' ? 1 : 0),
    offRhythmCount: state.offRhythmCount + (rhythmGrade === 'off_rhythm' ? 1 : 0),
    totalAttempts: state.totalAttempts + 1,
    weightedAccuracySum: state.weightedAccuracySum + accuracyWeight,
    completedStrokesCount: nextCompletedStrokes,
    completedCharacterCount: state.completedCharacterCount + (finishedCurrentChar ? 1 : 0),
    completedRecords: [...state.completedRecords, newRecord],
  };

  return {
    state: nextState,
    grade: rhythmGrade,
    points,
    strokeCompleted: true,
    characterCompleted: finishedCurrentChar,
    completedCharacterId: finishedCurrentChar ? currentChar.id : null,
    expectedDirection: expected.direction,
    rhythmPosition,
  };
}

export function calculateCalligraphyAccuracyPercent(state: CalligraphyState): number {
  if (state.totalAttempts <= 0) {
    return 100;
  }
  const ratio = state.weightedAccuracySum / state.totalAttempts;
  return Math.round(Math.max(0, Math.min(1, ratio)) * 100);
}

export function evaluateCalligraphyMatch(state: CalligraphyState): MiniGameResult {
  const completedAll = state.completedStrokesCount >= CALLIGRAPHY_CONFIG.totalStrokes;
  const accuracyPercent = calculateCalligraphyAccuracyPercent(state);
  const won =
    completedAll &&
    state.score >= CALLIGRAPHY_CONFIG.passingScore &&
    accuracyPercent >= CALLIGRAPHY_CONFIG.passingAccuracyPercent;

  return {
    miniGameId: 'shu_calligraphy',
    won,
    score: state.score,
    maxScore: CALLIGRAPHY_CONFIG.maxTotalScore,
    virtueEarned: null,
    bonusBadgeEarned: won ? 'shu_calligraphy' : null,
  };
}
