import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import {
  MATH_ABACUS_CONFIG,
  adjustAbacusDigit,
  calculateSpeedBonus,
  createInitialMathState,
  decomposeDigitToCountingRods,
  decomposeDigitToSuanpan,
  decomposeNumberToSuanpan,
  evaluateMathAbacusMatch,
  evaluateSuanpanValue,
  generateMathRounds,
  getCurrentAbacusValue,
  getCurrentMathRound,
  selectAbacusColumn,
  setEarthBeads,
  stepMathState,
  submitAbacusAnswer,
  toggleAbacusColumn,
  toggleHeavenBead,
  type MathRoundQuestion,
} from '../src/minigames/math/mathAbacusLogic.js';

function createSeededRng(seed = 42): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe('Bonus Seni Shu — Hitung Sempoa & Tongkat Hitung (mathAbacusLogic)', () => {
  it('decomposes digits 0..9 accurately into traditional Suanpan beads (5 heaven + 1 earth) and Counting Rods', () => {
    for (let d = 0; d <= 9; d += 1) {
      const suanpan = decomposeDigitToSuanpan(d);
      assert.equal(suanpan.digit, d);
      assert.equal(suanpan.heavenBeads * 5 + suanpan.earthBeads, d);
      assert.ok(suanpan.heavenBeads === 0 || suanpan.heavenBeads === 1);
      assert.ok(suanpan.earthBeads >= 0 && suanpan.earthBeads <= 4);

      const rods = decomposeDigitToCountingRods(d);
      assert.equal(rods.digit, d);
      if (d === 0) {
        assert.equal(rods.hasFiveBar, false);
        assert.equal(rods.unitRods, 0);
      } else {
        assert.equal((rods.hasFiveBar ? 5 : 0) + rods.unitRods, d);
      }
    }

    assert.equal(evaluateSuanpanValue(3, 7), 37);
    const broken = decomposeNumberToSuanpan(58);
    assert.equal(broken.tens.heavenBeads, 1);
    assert.equal(broken.tens.earthBeads, 0);
    assert.equal(broken.ones.heavenBeads, 1);
    assert.equal(broken.ones.earthBeads, 3);
  });

  it('generates 6 valid progressive arithmetic rounds whose exact answers fit on a 2-column Suanpan (1..89)', () => {
    const rounds = generateMathRounds(MATH_ABACUS_CONFIG.totalRounds, createSeededRng(1234));
    assert.equal(rounds.length, 6);

    for (let i = 0; i < rounds.length; i += 1) {
      const q = rounds[i];
      assert.equal(q.roundIndex, i);
      assert.ok(q.leftOperand > 0 && q.rightOperand > 0);
      const expected =
        q.operator === '+'
          ? q.leftOperand + q.rightOperand
          : q.operator === '-'
            ? q.leftOperand - q.rightOperand
            : q.leftOperand * q.rightOperand;
      assert.equal(q.answer, expected);
      assert.ok(q.answer >= 1 && q.answer <= 89, `Answer ${q.answer} must fit 2-column Suanpan`);
    }
  });

  it('supports simple Suanpan column switching, wrapping ±1 bead adjustments, heaven ±5 toggle, and direct earth bead setting', () => {
    let state = createInitialMathState(undefined, createSeededRng(7));
    assert.equal(state.activeColumn, 'tens');
    assert.equal(getCurrentAbacusValue(state), 0);

    // Decrement from 0 wraps cleanly to 9
    state = adjustAbacusDigit(state, -1);
    assert.equal(state.tensDigit, 9);
    assert.equal(getCurrentAbacusValue(state), 90);

    // Increment from 9 wraps cleanly to 0, then +2 -> 20
    state = adjustAbacusDigit(state, 1);
    state = adjustAbacusDigit(state, 1);
    state = adjustAbacusDigit(state, 1);
    assert.equal(state.tensDigit, 2);

    // Toggle column to ones, toggle heaven bead (+5), set earth beads (3) -> 28
    state = toggleAbacusColumn(state);
    assert.equal(state.activeColumn, 'ones');
    state = toggleHeavenBead(state);
    assert.equal(state.onesDigit, 5);
    state = setEarthBeads(state, 3);
    assert.equal(state.onesDigit, 8);
    assert.equal(getCurrentAbacusValue(state), 28);

    // Toggle heaven bead off (-5) -> 23
    state = toggleHeavenBead(state);
    assert.equal(getCurrentAbacusValue(state), 23);
  });

  it('awards base points + speed bonus on correct submission, resets streak on wrong answer, and handles round timeout', () => {
    const fixedRounds: readonly MathRoundQuestion[] = [
      { roundIndex: 0, leftOperand: 8, operator: '+', rightOperand: 7, answer: 15 },
      { roundIndex: 1, leftOperand: 20, operator: '-', rightOperand: 6, answer: 14 },
      { roundIndex: 2, leftOperand: 4, operator: '×', rightOperand: 6, answer: 24 },
      { roundIndex: 3, leftOperand: 15, operator: '+', rightOperand: 17, answer: 32 },
      { roundIndex: 4, leftOperand: 35, operator: '-', rightOperand: 12, answer: 23 },
      { roundIndex: 5, leftOperand: 6, operator: '×', rightOperand: 7, answer: 42 },
    ];

    let state = createInitialMathState(fixedRounds);

    // Round 1: answer 15 quickly after 3 seconds -> correct + speed bonus
    state = stepMathState(state, 3000).state;
    const expectedBonus = calculateSpeedBonus(MATH_ABACUS_CONFIG.roundTimeLimitMs - 3000);
    state = selectAbacusColumn(state, 'tens');
    state = setEarthBeads(state, 1);
    state = selectAbacusColumn(state, 'ones');
    state = toggleHeavenBead(state);
    assert.equal(getCurrentAbacusValue(state), 15);

    const r1 = submitAbacusAnswer(state);
    assert.equal(r1.outcome, 'correct');
    assert.equal(r1.speedBonus, expectedBonus);
    assert.equal(r1.points, MATH_ABACUS_CONFIG.baseCorrectPoints + expectedBonus);
    assert.equal(r1.state.streak, 1);
    assert.equal(r1.state.correctCount, 1);
    assert.equal(getCurrentAbacusValue(r1.state), 0, 'Beads reset cleanly for next round');

    // Round 2: submit wrong value (0 instead of 14) -> 0 pts, streak resets
    const r2 = submitAbacusAnswer(r1.state);
    assert.equal(r2.outcome, 'wrong');
    assert.equal(r2.points, 0);
    assert.equal(r2.expectedAnswer, 14);
    assert.equal(r2.state.wrongCount, 1);
    assert.equal(r2.state.streak, 0);

    // Round 3: let timer expire -> timeout record & advances to round 4
    const timeoutStep = stepMathState(r2.state, MATH_ABACUS_CONFIG.roundTimeLimitMs + 250);
    assert.equal(timeoutStep.timedOut, true);
    assert.equal(timeoutStep.timedOutRecord?.outcome, 'timeout');
    assert.equal(timeoutStep.state.timeoutCount, 1);
    assert.equal(getCurrentMathRound(timeoutStep.state)?.roundIndex, 3);

    // Rounds 4, 5, 6: answer all 3 correctly quickly -> total 4/6 correct and score >= 640 -> WIN!
    state = timeoutStep.state;
    while (state.status === 'playing') {
      const q = getCurrentMathRound(state)!;
      const tens = Math.floor(q.answer / 10);
      const ones = q.answer % 10;
      const tb = decomposeDigitToSuanpan(tens);
      const ob = decomposeDigitToSuanpan(ones);
      state = selectAbacusColumn(state, 'tens');
      if (tb.heavenBeads === 1) state = toggleHeavenBead(state);
      state = setEarthBeads(state, tb.earthBeads);
      state = selectAbacusColumn(state, 'ones');
      if (ob.heavenBeads === 1) state = toggleHeavenBead(state);
      state = setEarthBeads(state, ob.earthBeads);
      state = submitAbacusAnswer(state).state;
    }

    assert.equal(state.status, 'finished');
    assert.equal(state.correctCount, 4);
    assert.equal(state.wrongCount, 1);
    assert.equal(state.timeoutCount, 1);

    const matchResult = evaluateMathAbacusMatch(state);
    assert.equal(matchResult.miniGameId, 'shu_math');
    assert.equal(matchResult.won, true);
    assert.ok(matchResult.score >= MATH_ABACUS_CONFIG.passingScore);
    assert.equal(matchResult.maxScore, MATH_ABACUS_CONFIG.maxTotalScore);
    assert.equal(matchResult.virtueEarned, null);
    assert.equal(matchResult.bonusBadgeEarned, 'shu_math');
  });

  it('fails match when fewer than 4 rounds are answered correctly', () => {
    let state = createInitialMathState(undefined, createSeededRng(99));
    // Answer only first 3 rounds correctly, time out the last 3
    for (let i = 0; i < 3; i += 1) {
      const q = getCurrentMathRound(state)!;
      const tb = decomposeDigitToSuanpan(Math.floor(q.answer / 10));
      const ob = decomposeDigitToSuanpan(q.answer % 10);
      state = selectAbacusColumn(state, 'tens');
      if (tb.heavenBeads === 1) state = toggleHeavenBead(state);
      state = setEarthBeads(state, tb.earthBeads);
      state = selectAbacusColumn(state, 'ones');
      if (ob.heavenBeads === 1) state = toggleHeavenBead(state);
      state = setEarthBeads(state, ob.earthBeads);
      state = submitAbacusAnswer(state).state;
    }
    while (state.status === 'playing') {
      state = stepMathState(state, MATH_ABACUS_CONFIG.roundTimeLimitMs + 100).state;
    }

    assert.equal(state.correctCount, 3);
    const result = evaluateMathAbacusMatch(state);
    assert.equal(result.won, false);
    assert.equal(result.virtueEarned, null);
    assert.equal(result.bonusBadgeEarned, null);
  });
});
