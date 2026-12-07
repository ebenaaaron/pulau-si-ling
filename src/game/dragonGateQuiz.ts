export const DRAGON_GATE_QUIZ_TOTAL = 5;
export const DRAGON_GATE_QUIZ_PASS_SCORE = 3;

export type QuizQuestionId =
  | 'q1_wuchang'
  | 'q2_liuyi'
  | 'q3_kongzi_era'
  | 'q4_xiushen'
  | 'q5_yi_fairness';

export interface QuizQuestionSpec {
  readonly id: QuizQuestionId;
  /** Zero-based index of the correct answer among the 4 options (0..3 -> keys 1..4) */
  readonly correctIndex: 0 | 1 | 2 | 3;
}

export const DRAGON_GATE_QUIZ_SPECS: readonly QuizQuestionSpec[] = [
  { id: 'q1_wuchang', correctIndex: 1 },
  { id: 'q2_liuyi', correctIndex: 2 },
  { id: 'q3_kongzi_era', correctIndex: 0 },
  { id: 'q4_xiushen', correctIndex: 3 },
  { id: 'q5_yi_fairness', correctIndex: 1 },
];

export type QuizPhase = 'question' | 'feedback' | 'result';

export interface DragonGateQuizState {
  readonly currentIndex: number;
  readonly score: number;
  readonly phase: QuizPhase;
  readonly lastChosenIndex: number | null;
  readonly lastAnswerCorrect: boolean | null;
  readonly answeredCount: number;
}

export function createDragonGateQuizState(): DragonGateQuizState {
  return {
    currentIndex: 0,
    score: 0,
    phase: 'question',
    lastChosenIndex: null,
    lastAnswerCorrect: null,
    answeredCount: 0,
  };
}

export function submitDragonGateQuizAnswer(
  state: DragonGateQuizState,
  choiceIndex: 0 | 1 | 2 | 3,
): DragonGateQuizState {
  if (state.phase !== 'question') {
    return state;
  }
  const spec = DRAGON_GATE_QUIZ_SPECS[state.currentIndex];
  if (!spec) {
    return state;
  }
  const isCorrect = choiceIndex === spec.correctIndex;
  return {
    currentIndex: state.currentIndex,
    score: isCorrect ? state.score + 1 : state.score,
    phase: 'feedback',
    lastChosenIndex: choiceIndex,
    lastAnswerCorrect: isCorrect,
    answeredCount: state.answeredCount + 1,
  };
}

export function advanceDragonGateQuiz(state: DragonGateQuizState): DragonGateQuizState {
  if (state.phase !== 'feedback') {
    return state;
  }
  const nextIndex = state.currentIndex + 1;
  if (nextIndex >= DRAGON_GATE_QUIZ_SPECS.length) {
    return {
      ...state,
      phase: 'result',
    };
  }
  return {
    ...state,
    currentIndex: nextIndex,
    phase: 'question',
    lastChosenIndex: null,
    lastAnswerCorrect: null,
  };
}

export function isDragonGateQuizPassed(score: number): boolean {
  return score >= DRAGON_GATE_QUIZ_PASS_SCORE;
}
