import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import {
  CALLIGRAPHY_CHARACTERS,
  CALLIGRAPHY_CONFIG,
  attemptCalligraphyStroke,
  calculateCalligraphyAccuracyPercent,
  createInitialCalligraphyState,
  cycleStrokeDirection,
  evaluateCalligraphyMatch,
  evaluateRhythmGrade,
  getCurrentCalligraphyCharacter,
  getCurrentRhythmPosition,
  getExpectedCalligraphyStroke,
  getRhythmPosition,
  selectStrokeDirection,
  stepCalligraphyState,
} from '../src/minigames/calligraphy/calligraphyLogic.js';

describe('Bonus Seni Shu — Kaligrafi (calligraphyLogic)', () => {
  it('initializes with 3 classical characters totaling 12 ordered strokes', () => {
    const state = createInitialCalligraphyState();
    assert.equal(state.status, 'playing');
    assert.equal(CALLIGRAPHY_CHARACTERS.length, 3);
    assert.equal(CALLIGRAPHY_CONFIG.totalStrokes, 12);
    assert.equal(getCurrentCalligraphyCharacter(state).id, 'gong');
    assert.equal(getExpectedCalligraphyStroke(state)?.order, 1);
    assert.equal(getExpectedCalligraphyStroke(state)?.direction, 'horizontal');
    assert.equal(calculateCalligraphyAccuracyPercent(state), 100);
  });

  it('computes smooth triangle-wave rhythm position and grades perfect/good/off_rhythm windows', () => {
    const cycle = 2000;
    assert.equal(getRhythmPosition(0, cycle), 0);
    assert.equal(getRhythmPosition(500, cycle), 0.5);
    assert.equal(getRhythmPosition(1000, cycle), 1);
    assert.equal(getRhythmPosition(1500, cycle), 0.5);
    assert.equal(getRhythmPosition(2000, cycle), 0);

    assert.equal(evaluateRhythmGrade(0.5), 'perfect');
    assert.equal(evaluateRhythmGrade(0.5 + CALLIGRAPHY_CONFIG.perfectHalfWindow), 'perfect');
    assert.equal(evaluateRhythmGrade(0.5 + CALLIGRAPHY_CONFIG.perfectHalfWindow + 0.05), 'good');
    assert.equal(evaluateRhythmGrade(0.5 - CALLIGRAPHY_CONFIG.goodHalfWindow), 'good');
    assert.equal(evaluateRhythmGrade(0.05), 'off_rhythm');
    assert.equal(evaluateRhythmGrade(0.95), 'off_rhythm');
  });

  it('validates stroke direction order, rejects wrong directions, and ends as loss when mistake limit is reached', () => {
    let state = createInitialCalligraphyState();
    // First stroke of 工 expects 'horizontal'; cycling & selecting 'vertical' must fail without advancing
    state = selectStrokeDirection(state, 'vertical');
    const wrongOutcome = attemptCalligraphyStroke(state);
    assert.equal(wrongOutcome.grade, 'wrong_direction');
    assert.equal(wrongOutcome.points, 0);
    assert.equal(wrongOutcome.strokeCompleted, false);
    assert.equal(wrongOutcome.state.strokeIndex, 0);
    assert.equal(wrongOutcome.state.wrongDirectionCount, 1);
    assert.equal(wrongOutcome.state.streak, 0);

    // Cycle direction helper wraps across all 3 stroke directions cleanly
    const cycled = cycleStrokeDirection(selectStrokeDirection(state, 'horizontal'), 1);
    assert.equal(cycled.selectedDirection, 'left_sweep');

    // Repeat wrong directions until maxWrongDirections (5) finishes the match as a loss
    state = wrongOutcome.state;
    for (let i = 1; i < CALLIGRAPHY_CONFIG.maxWrongDirections; i += 1) {
      const res = attemptCalligraphyStroke(state, 'left_sweep');
      state = res.state;
    }

    assert.equal(state.status, 'finished');
    assert.equal(state.wrongDirectionCount, CALLIGRAPHY_CONFIG.maxWrongDirections);
    const match = evaluateCalligraphyMatch(state);
    assert.equal(match.miniGameId, 'shu_calligraphy');
    assert.equal(match.won, false);
    assert.equal(match.virtueEarned, null);
    assert.equal(match.bonusBadgeEarned, null);
  });

  it('wins and grants shu_calligraphy bonus badge (with virtueEarned null) when all 12 strokes are drawn accurately in rhythm', () => {
    let state = createInitialCalligraphyState();
    let completedCharCount = 0;

    while (state.status === 'playing') {
      const charDef = getCurrentCalligraphyCharacter(state);
      const expected = getExpectedCalligraphyStroke(state);
      assert.ok(expected, 'Expected stroke must exist while playing');

      // Advance rhythm timer so position lands exactly at 0.5 (quarter of cycle from 0, or step carefully)
      const currentPos = getCurrentRhythmPosition(state);
      if (Math.abs(currentPos - 0.5) > 0.05) {
        // Compute exact delta to land at quarter cycle (pos = 0.5)
        const targetPhase = charDef.cycleDurationMs * 0.25;
        const remainder = state.rhythmPhaseMs % charDef.cycleDurationMs;
        const deltaToTarget =
          remainder <= targetPhase
            ? targetPhase - remainder
            : charDef.cycleDurationMs - remainder + targetPhase;
        state = stepCalligraphyState(state, deltaToTarget);
      }

      state = selectStrokeDirection(state, expected.direction);
      const outcome = attemptCalligraphyStroke(state);
      assert.equal(outcome.strokeCompleted, true);
      assert.equal(outcome.grade, 'perfect');
      assert.equal(outcome.points, CALLIGRAPHY_CONFIG.perfectPoints);
      if (outcome.characterCompleted) {
        completedCharCount += 1;
      }
      state = outcome.state;
    }

    assert.equal(completedCharCount, 3);
    assert.equal(state.completedStrokesCount, 12);
    assert.equal(state.score, 1200);
    assert.equal(state.maxStreak, 12);
    assert.equal(calculateCalligraphyAccuracyPercent(state), 100);

    const result = evaluateCalligraphyMatch(state);
    assert.equal(result.miniGameId, 'shu_calligraphy');
    assert.equal(result.won, true);
    assert.equal(result.score, 1200);
    assert.equal(result.maxScore, 1200);
    assert.equal(result.virtueEarned, null);
    assert.equal(result.bonusBadgeEarned, 'shu_calligraphy');
  });

  it('marks match as loss when all 12 strokes finish strictly off-rhythm below passing score & accuracy', () => {
    let state = createInitialCalligraphyState();

    while (state.status === 'playing') {
      const charDef = getCurrentCalligraphyCharacter(state);
      const expected = getExpectedCalligraphyStroke(state)!;
      // Align rhythm to exact cycle start (pos = 0.0 -> off_rhythm)
      const remainder = state.rhythmPhaseMs % charDef.cycleDurationMs;
      if (remainder > 0) {
        state = stepCalligraphyState(state, charDef.cycleDurationMs - remainder);
      }
      const outcome = attemptCalligraphyStroke(state, expected.direction);
      assert.equal(outcome.grade, 'off_rhythm');
      assert.equal(outcome.points, CALLIGRAPHY_CONFIG.offRhythmPoints);
      state = outcome.state;
    }

    assert.equal(state.completedStrokesCount, 12);
    assert.equal(state.score, 12 * CALLIGRAPHY_CONFIG.offRhythmPoints);
    assert.equal(calculateCalligraphyAccuracyPercent(state), 35);

    const result = evaluateCalligraphyMatch(state);
    assert.equal(result.won, false);
    assert.equal(result.virtueEarned, null);
    assert.equal(result.bonusBadgeEarned, null);
  });
});
