import { YUE_VIRTUE_REWARD, type VirtueId } from '../../game/virtues.js';
import type { MiniGameResult } from '../types.js';

// TODO(review-matakin): Tinjau penggambaran instrumen klasik guqin dan lonceng perunggu
// (bianzhong) serta skala nada pentatonis dalam cabang Seni Yue.
export type YueInstrument = 'guqin' | 'bell';
export type YueNoteStatus = 'pending' | 'perfect' | 'good' | 'miss';
export type YueHitGrade =
  | 'perfect'
  | 'good'
  | 'early'
  | 'wrong_instrument'
  | 'miss'
  | 'none';
export type YueSongStatus = 'playing' | 'finished';

export interface YueMusicConfig {
  readonly totalNotes: number;
  readonly perfectWindowMs: number;
  readonly goodWindowMs: number;
  readonly earlyWindowMs: number;
  readonly wrongInstrumentWindowMs: number;
  readonly perfectScore: number;
  readonly goodScore: number;
  readonly maxTotalScore: number;
  readonly passingAccuracyPercent: number;
  readonly approachDurationMs: number;
  readonly outroDurationMs: number;
}

export const YUE_MUSIC_CONFIG: YueMusicConfig = {
  totalNotes: 20,
  perfectWindowMs: 95,
  goodWindowMs: 190,
  earlyWindowMs: 270,
  wrongInstrumentWindowMs: 155,
  perfectScore: 50,
  goodScore: 35,
  maxTotalScore: 1000,
  passingAccuracyPercent: 70,
  approachDurationMs: 2200,
  outroDurationMs: 900,
};

export interface YueChartNote {
  readonly id: number;
  readonly timeMs: number;
  readonly instrument: YueInstrument;
  readonly pitchIndex: 0 | 1 | 2 | 3 | 4;
}

export interface YueNoteState extends YueChartNote {
  readonly status: YueNoteStatus;
}

export interface YueMusicState {
  readonly elapsedMs: number;
  readonly songEndMs: number;
  readonly notes: readonly YueNoteState[];
  readonly perfectCount: number;
  readonly goodCount: number;
  readonly missCount: number;
  readonly streak: number;
  readonly maxStreak: number;
  readonly score: number;
  readonly status: YueSongStatus;
}

export interface YueInputOutcome {
  readonly state: YueMusicState;
  readonly grade: YueHitGrade;
  readonly scoreDelta: number;
  readonly matchedNoteId: number | null;
  readonly pitchIndex: 0 | 1 | 2 | 3 | 4;
}

export interface YueStepOutcome {
  readonly state: YueMusicState;
  readonly missedThisStep: number;
}

// Curated 20-note pentatonic phrase balancing 10 guqin plucks & 10 bronze bell chimes.
// Minimum beat spacing is 650 ms (> 2 * goodWindowMs) so timing windows never collide.
export const DEFAULT_YUE_CHART: readonly YueChartNote[] = [
  { id: 1, timeMs: 2000, instrument: 'guqin', pitchIndex: 0 },
  { id: 2, timeMs: 2850, instrument: 'guqin', pitchIndex: 1 },
  { id: 3, timeMs: 3700, instrument: 'bell', pitchIndex: 2 },
  { id: 4, timeMs: 4550, instrument: 'guqin', pitchIndex: 3 },
  { id: 5, timeMs: 5400, instrument: 'bell', pitchIndex: 4 },
  { id: 6, timeMs: 6200, instrument: 'guqin', pitchIndex: 2 },
  { id: 7, timeMs: 7000, instrument: 'bell', pitchIndex: 3 },
  { id: 8, timeMs: 7750, instrument: 'guqin', pitchIndex: 1 },
  { id: 9, timeMs: 8500, instrument: 'guqin', pitchIndex: 2 },
  { id: 10, timeMs: 9250, instrument: 'bell', pitchIndex: 4 },
  { id: 11, timeMs: 10050, instrument: 'bell', pitchIndex: 3 },
  { id: 12, timeMs: 10800, instrument: 'guqin', pitchIndex: 0 },
  { id: 13, timeMs: 11500, instrument: 'bell', pitchIndex: 2 },
  { id: 14, timeMs: 12200, instrument: 'guqin', pitchIndex: 3 },
  { id: 15, timeMs: 12900, instrument: 'bell', pitchIndex: 4 },
  { id: 16, timeMs: 13650, instrument: 'guqin', pitchIndex: 2 },
  { id: 17, timeMs: 14350, instrument: 'bell', pitchIndex: 1 },
  { id: 18, timeMs: 15050, instrument: 'guqin', pitchIndex: 3 },
  { id: 19, timeMs: 15800, instrument: 'bell', pitchIndex: 2 },
  { id: 20, timeMs: 16650, instrument: 'bell', pitchIndex: 0 },
];

export function createInitialYueState(
  chart: readonly YueChartNote[] = DEFAULT_YUE_CHART,
): YueMusicState {
  const notes: YueNoteState[] = chart.map((note) => ({
    ...note,
    status: 'pending',
  }));
  const lastNoteTime = notes.length > 0 ? notes[notes.length - 1].timeMs : 0;

  return {
    elapsedMs: 0,
    songEndMs: lastNoteTime + YUE_MUSIC_CONFIG.outroDurationMs,
    notes,
    perfectCount: 0,
    goodCount: 0,
    missCount: 0,
    streak: 0,
    maxStreak: 0,
    score: 0,
    status: notes.length === 0 ? 'finished' : 'playing',
  };
}

export function calculateSongProgressRatio(
  state: Pick<YueMusicState, 'elapsedMs' | 'songEndMs'>,
): number {
  if (state.songEndMs <= 0 || state.elapsedMs <= 0) {
    return 0;
  }
  if (state.elapsedMs >= state.songEndMs) {
    return 1;
  }
  return state.elapsedMs / state.songEndMs;
}

export function calculateYueAccuracyPercent(
  state: Pick<YueMusicState, 'perfectCount' | 'goodCount' | 'notes'>,
): number {
  const totalNotes = state.notes.length;
  if (totalNotes <= 0) {
    return 0;
  }
  const weightedHits = state.perfectCount * 1 + state.goodCount * 0.7;
  return Math.min(100, Math.max(0, Math.round((weightedHits / totalNotes) * 100)));
}

export function calculateLiveYueAccuracyPercent(
  state: Pick<YueMusicState, 'perfectCount' | 'goodCount' | 'missCount'>,
): number {
  const judged = state.perfectCount + state.goodCount + state.missCount;
  if (judged <= 0) {
    return 100;
  }
  const weightedHits = state.perfectCount * 1 + state.goodCount * 0.7;
  return Math.min(100, Math.max(0, Math.round((weightedHits / judged) * 100)));
}

export function evaluateYueInput(
  state: YueMusicState,
  instrument: YueInstrument,
): YueInputOutcome {
  if (state.status !== 'playing') {
    return {
      state,
      grade: 'none',
      scoreDelta: 0,
      matchedNoteId: null,
      pitchIndex: 0,
    };
  }

  const now = state.elapsedMs;

  // 1. Find earliest pending note matching the pressed instrument within the good timing window.
  let matchingIndex = -1;
  let matchingAbsDelta = Number.POSITIVE_INFINITY;
  for (let i = 0; i < state.notes.length; i += 1) {
    const note = state.notes[i];
    if (note.status !== 'pending' || note.instrument !== instrument) {
      continue;
    }
    const absDelta = Math.abs(now - note.timeMs);
    if (absDelta <= YUE_MUSIC_CONFIG.goodWindowMs && absDelta < matchingAbsDelta) {
      matchingIndex = i;
      matchingAbsDelta = absDelta;
    }
  }

  if (matchingIndex !== -1) {
    const target = state.notes[matchingIndex];
    const isPerfect = matchingAbsDelta <= YUE_MUSIC_CONFIG.perfectWindowMs;
    const nextStatus: YueNoteStatus = isPerfect ? 'perfect' : 'good';
    const scoreDelta = isPerfect
      ? YUE_MUSIC_CONFIG.perfectScore
      : YUE_MUSIC_CONFIG.goodScore;
    const nextStreak = state.streak + 1;

    const updatedNotes = state.notes.map((note, idx) =>
      idx === matchingIndex ? { ...note, status: nextStatus } : note,
    );

    return {
      state: {
        ...state,
        notes: updatedNotes,
        perfectCount: state.perfectCount + (isPerfect ? 1 : 0),
        goodCount: state.goodCount + (isPerfect ? 0 : 1),
        streak: nextStreak,
        maxStreak: Math.max(state.maxStreak, nextStreak),
        score: state.score + scoreDelta,
      },
      grade: isPerfect ? 'perfect' : 'good',
      scoreDelta,
      matchedNoteId: target.id,
      pitchIndex: target.pitchIndex,
    };
  }

  // 2. Check if the player pressed the wrong instrument right on top of the other instrument's beat.
  let wrongIndex = -1;
  let wrongAbsDelta = Number.POSITIVE_INFINITY;
  for (let i = 0; i < state.notes.length; i += 1) {
    const note = state.notes[i];
    if (note.status !== 'pending' || note.instrument === instrument) {
      continue;
    }
    const absDelta = Math.abs(now - note.timeMs);
    if (
      absDelta <= YUE_MUSIC_CONFIG.wrongInstrumentWindowMs &&
      absDelta < wrongAbsDelta
    ) {
      wrongIndex = i;
      wrongAbsDelta = absDelta;
    }
  }

  if (wrongIndex !== -1) {
    const target = state.notes[wrongIndex];
    const updatedNotes = state.notes.map((note, idx) =>
      idx === wrongIndex ? { ...note, status: 'miss' as const } : note,
    );

    return {
      state: {
        ...state,
        notes: updatedNotes,
        missCount: state.missCount + 1,
        streak: 0,
      },
      grade: 'wrong_instrument',
      scoreDelta: 0,
      matchedNoteId: target.id,
      pitchIndex: target.pitchIndex,
    };
  }

  // 3. Check if the player pressed slightly too early for an imminent matching-instrument note.
  let earlyIndex = -1;
  let earlyDiff = Number.POSITIVE_INFINITY;
  for (let i = 0; i < state.notes.length; i += 1) {
    const note = state.notes[i];
    if (note.status !== 'pending' || note.instrument !== instrument) {
      continue;
    }
    const timeUntilNote = note.timeMs - now;
    if (
      timeUntilNote > YUE_MUSIC_CONFIG.goodWindowMs &&
      timeUntilNote <= YUE_MUSIC_CONFIG.earlyWindowMs &&
      timeUntilNote < earlyDiff
    ) {
      earlyIndex = i;
      earlyDiff = timeUntilNote;
    }
  }

  if (earlyIndex !== -1) {
    const target = state.notes[earlyIndex];
    const updatedNotes = state.notes.map((note, idx) =>
      idx === earlyIndex ? { ...note, status: 'miss' as const } : note,
    );

    return {
      state: {
        ...state,
        notes: updatedNotes,
        missCount: state.missCount + 1,
        streak: 0,
      },
      grade: 'early',
      scoreDelta: 0,
      matchedNoteId: target.id,
      pitchIndex: target.pitchIndex,
    };
  }

  // 4. Stray tap with no note nearby: play instrument resonance without ruining distant notes.
  return {
    state,
    grade: 'none',
    scoreDelta: 0,
    matchedNoteId: null,
    pitchIndex: instrument === 'guqin' ? 0 : 2,
  };
}

export function stepYueMusicState(
  state: YueMusicState,
  dtMs: number,
): YueStepOutcome {
  if (state.status !== 'playing') {
    return { state, missedThisStep: 0 };
  }

  const clampedDt = Math.min(Math.max(dtMs, 0), 100);
  const nextElapsedMs = state.elapsedMs + clampedDt;

  let missedThisStep = 0;
  let hasPendingNotes = false;

  const updatedNotes = state.notes.map((note) => {
    if (note.status !== 'pending') {
      return note;
    }
    if (nextElapsedMs - note.timeMs > YUE_MUSIC_CONFIG.goodWindowMs) {
      missedThisStep += 1;
      return { ...note, status: 'miss' as const };
    }
    hasPendingNotes = true;
    return note;
  });

  const isFinished = !hasPendingNotes && nextElapsedMs >= state.songEndMs;

  return {
    state: {
      ...state,
      elapsedMs: nextElapsedMs,
      notes: updatedNotes,
      missCount: state.missCount + missedThisStep,
      streak: missedThisStep > 0 ? 0 : state.streak,
      status: isFinished ? 'finished' : 'playing',
    },
    missedThisStep,
  };
}

export function evaluateYueMusicMatch(
  state: Pick<
    YueMusicState,
    'notes' | 'perfectCount' | 'goodCount' | 'score' | 'status'
  >,
  virtueReward: VirtueId = YUE_VIRTUE_REWARD,
): MiniGameResult {
  const accuracy = calculateYueAccuracyPercent(state);
  const maxScore = state.notes.length * YUE_MUSIC_CONFIG.perfectScore;
  const clampedScore = Math.min(maxScore, Math.max(0, Math.round(state.score)));
  const won =
    state.status === 'finished' &&
    accuracy >= YUE_MUSIC_CONFIG.passingAccuracyPercent;

  return {
    miniGameId: 'yue_music',
    won,
    score: clampedScore,
    maxScore,
    virtueEarned: won ? virtueReward : null,
  };
}
