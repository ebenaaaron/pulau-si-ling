import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import { LI_VIRTUE_REWARD } from '../src/game/virtues.js';
import {
  LI_RITUAL_CONFIG,
  LI_TWO_PLAYER_CONFIG,
  countMistakes,
  evaluateEtiquetteResponse,
  evaluateLiRitualMatch,
  evaluateLiTwoPlayerMatch,
  generateEtiquetteSequence,
  getExchangeTravelDurationMs,
  getLiTwoPlayerReceiver,
  getLiTwoPlayerTravelDurationMs,
  hasExceededMistakeLimit,
  summarizeLiOutcomes,
  type ExchangeOutcome,
} from '../src/minigames/li/liRitualLogic.js';

describe('Li (Ritual & Etiquette) scoring & timing logic', () => {
  it('grades perfect, good, early, late, and wrong-move etiquette responses accurately', () => {
    const perfect = evaluateEtiquetteResponse({
      expectedMove: 'salute',
      playerMove: 'salute',
      progress: 0.87,
    });
    assert.equal(perfect.grade, 'perfect');
    assert.equal(perfect.score, LI_RITUAL_CONFIG.perfectScore);
    assert.equal(perfect.matched, true);

    const goodEarlyEdge = evaluateEtiquetteResponse({
      expectedMove: 'bow',
      playerMove: 'bow',
      progress: LI_RITUAL_CONFIG.goodWindowMin,
    });
    assert.equal(goodEarlyEdge.grade, 'good');
    assert.equal(goodEarlyEdge.score, LI_RITUAL_CONFIG.goodScore);
    assert.equal(goodEarlyEdge.matched, true);

    const goodLateEdge = evaluateEtiquetteResponse({
      expectedMove: 'salute',
      playerMove: 'salute',
      progress: LI_RITUAL_CONFIG.goodWindowMax,
    });
    assert.equal(goodLateEdge.grade, 'good');
    assert.equal(goodLateEdge.score, LI_RITUAL_CONFIG.goodScore);
    assert.equal(goodLateEdge.matched, true);

    const tooEarly = evaluateEtiquetteResponse({
      expectedMove: 'salute',
      playerMove: 'salute',
      progress: 0.45,
    });
    assert.equal(tooEarly.grade, 'early');
    assert.equal(tooEarly.score, 0);
    assert.equal(tooEarly.matched, false);

    const wrongMove = evaluateEtiquetteResponse({
      expectedMove: 'bow',
      playerMove: 'salute',
      progress: 0.86,
    });
    assert.equal(wrongMove.grade, 'wrong_move');
    assert.equal(wrongMove.score, 0);
    assert.equal(wrongMove.matched, false);

    const missedLate = evaluateEtiquetteResponse({
      expectedMove: 'bow',
      playerMove: null,
      progress: 1.03,
    });
    assert.equal(missedLate.grade, 'late');
    assert.equal(missedLate.score, 0);
    assert.equal(missedLate.matched, false);
  });

  it('accelerates rally speed progressively and clamps at minimum duration', () => {
    const first = getExchangeTravelDurationMs(0);
    const fourth = getExchangeTravelDurationMs(3);
    const farFuture = getExchangeTravelDurationMs(99);

    assert.equal(first, LI_RITUAL_CONFIG.baseTravelDurationMs);
    assert.ok(fourth < first);
    assert.equal(farFuture, LI_RITUAL_CONFIG.minTravelDurationMs);
  });

  it('generates varied etiquette sequences containing both moves without long streaks', () => {
    // Even with a constant RNG that always returns 0, sequence must mix both moves
    const constantZeroSeq = generateEtiquetteSequence(8, () => 0);
    assert.equal(constantZeroSeq.length, 8);
    assert.ok(constantZeroSeq.includes('salute'));
    assert.ok(constantZeroSeq.includes('bow'));

    for (let i = 2; i < constantZeroSeq.length; i += 1) {
      const threeInARow =
        constantZeroSeq[i] === constantZeroSeq[i - 1] &&
        constantZeroSeq[i - 1] === constantZeroSeq[i - 2];
      assert.equal(threeInARow, false, 'Should not generate 3 identical moves in a row');
    }
  });

  it('evaluates win, low-score loss, and mistake-limit loss conditions correctly', () => {
    const winningOutcomes: ExchangeOutcome[] = [
      evaluateEtiquetteResponse({ expectedMove: 'salute', playerMove: 'salute', progress: 0.85 }), // 100
      evaluateEtiquetteResponse({ expectedMove: 'bow', playerMove: 'bow', progress: 0.85 }), // 100
      evaluateEtiquetteResponse({ expectedMove: 'salute', playerMove: 'salute', progress: 0.72 }), // 70
      evaluateEtiquetteResponse({ expectedMove: 'bow', playerMove: 'bow', progress: 0.72 }), // 70
      evaluateEtiquetteResponse({ expectedMove: 'salute', playerMove: 'salute', progress: 0.86 }), // 100
      evaluateEtiquetteResponse({ expectedMove: 'bow', playerMove: 'bow', progress: 0.86 }), // 100
      evaluateEtiquetteResponse({ expectedMove: 'salute', playerMove: 'bow', progress: 0.86 }), // 0 (mistake 1)
      evaluateEtiquetteResponse({ expectedMove: 'bow', playerMove: null, progress: 1.05 }), // 0 (mistake 2)
    ];

    const summary = summarizeLiOutcomes(winningOutcomes);
    assert.equal(summary.perfectCount, 4);
    assert.equal(summary.goodCount, 2);
    assert.equal(summary.mistakeCount, 2);
    assert.equal(summary.totalScore, 540);
    assert.equal(countMistakes(winningOutcomes), 2);
    assert.equal(hasExceededMistakeLimit(winningOutcomes), false);

    const winResult = evaluateLiRitualMatch(winningOutcomes);
    assert.equal(winResult.miniGameId, 'li_ritual');
    assert.equal(winResult.won, true);
    assert.equal(winResult.score, 540);
    assert.equal(winResult.maxScore, LI_RITUAL_CONFIG.maxTotalScore);
    assert.equal(winResult.virtueEarned, LI_VIRTUE_REWARD);

    // 3 mistakes causes immediate loss even if score reached 500
    const tooManyMistakes: ExchangeOutcome[] = [
      ...Array.from({ length: 5 }, () =>
        evaluateEtiquetteResponse({ expectedMove: 'salute', playerMove: 'salute', progress: 0.85 }),
      ),
      ...Array.from({ length: 3 }, () =>
        evaluateEtiquetteResponse({ expectedMove: 'bow', playerMove: 'salute', progress: 0.85 }),
      ),
    ];
    assert.equal(hasExceededMistakeLimit(tooManyMistakes), true);
    const mistakeLoss = evaluateLiRitualMatch(tooManyMistakes);
    assert.equal(mistakeLoss.won, false);
    assert.equal(mistakeLoss.virtueEarned, null);

    // 6 goods + 2 misses = 420 (< 500 passing threshold) -> loss
    const lowScoreOutcomes: ExchangeOutcome[] = [
      ...Array.from({ length: 6 }, () =>
        evaluateEtiquetteResponse({ expectedMove: 'salute', playerMove: 'salute', progress: 0.72 }),
      ),
      ...Array.from({ length: 2 }, () =>
        evaluateEtiquetteResponse({ expectedMove: 'bow', playerMove: null, progress: 1.05 }),
      ),
    ];
    const lowScoreLoss = evaluateLiRitualMatch(lowScoreOutcomes);
    assert.equal(lowScoreLoss.score, 420);
    assert.equal(lowScoreLoss.won, false);
    assert.equal(lowScoreLoss.virtueEarned, null);
  });

  it('alternates receivers and evaluates P1 win, P2 win, and draw accurately in Local 2P mode', () => {
    assert.equal(LI_TWO_PLAYER_CONFIG.totalExchanges, 8);
    assert.equal(getLiTwoPlayerReceiver(0), 'p1');
    assert.equal(getLiTwoPlayerReceiver(1), 'p2');
    assert.equal(getLiTwoPlayerReceiver(2), 'p1');
    assert.equal(getLiTwoPlayerReceiver(7), 'p2');
    assert.ok(getLiTwoPlayerTravelDurationMs(4) < getLiTwoPlayerTravelDurationMs(0));
    assert.equal(getLiTwoPlayerTravelDurationMs(99), LI_TWO_PLAYER_CONFIG.minTravelDurationMs);

    const perfect = evaluateEtiquetteResponse({
      expectedMove: 'salute',
      playerMove: 'salute',
      progress: 0.86,
    }); // 100
    const good = evaluateEtiquetteResponse({
      expectedMove: 'bow',
      playerMove: 'bow',
      progress: 0.72,
    }); // 70
    const miss = evaluateEtiquetteResponse({
      expectedMove: 'bow',
      playerMove: 'salute',
      progress: 0.85,
    }); // 0

    // P1 wins (370 vs 240)
    const p1Win = evaluateLiTwoPlayerMatch(
      [perfect, perfect, perfect, good],
      [perfect, good, good, miss],
    );
    assert.equal(p1Win.winner, 'p1');
    assert.equal(p1Win.p1.totalScore, 370);
    assert.equal(p1Win.p2.totalScore, 240);
    assert.equal(p1Win.scoreDiff, 130);
    assert.equal(p1Win.totalExchanges, 8);

    // P2 wins (140 vs 300)
    const p2Win = evaluateLiTwoPlayerMatch(
      [good, good, miss, miss],
      [perfect, perfect, perfect, miss],
    );
    assert.equal(p2Win.winner, 'p2');
    assert.equal(p2Win.p1.totalScore, 140);
    assert.equal(p2Win.p2.totalScore, 300);
    assert.equal(p2Win.scoreDiff, 160);

    // Draw (270 vs 270)
    const draw = evaluateLiTwoPlayerMatch(
      [perfect, perfect, good, miss],
      [perfect, good, perfect, miss],
    );
    assert.equal(draw.winner, 'draw');
    assert.equal(draw.p1.totalScore, 270);
    assert.equal(draw.p2.totalScore, 270);
    assert.equal(draw.scoreDiff, 0);
  });
});
