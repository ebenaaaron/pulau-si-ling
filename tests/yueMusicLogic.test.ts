import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import { YUE_VIRTUE_REWARD } from '../src/game/virtues.js';
import {
  DEFAULT_YUE_CHART,
  YUE_MUSIC_CONFIG,
  calculateLiveYueAccuracyPercent,
  calculateSongProgressRatio,
  calculateYueAccuracyPercent,
  createInitialYueState,
  evaluateYueInput,
  evaluateYueMusicMatch,
  stepYueMusicState,
  type YueChartNote,
  type YueMusicState,
} from '../src/minigames/yue/yueMusicLogic.js';

describe('Yue (Music — Guqin & Bronze Bell) rhythm accuracy & scoring logic', () => {
  it('has a valid default chart balancing guqin and bell notes with non-overlapping timing windows', () => {
    assert.equal(DEFAULT_YUE_CHART.length, YUE_MUSIC_CONFIG.totalNotes);

    let guqinCount = 0;
    let bellCount = 0;
    for (let i = 0; i < DEFAULT_YUE_CHART.length; i += 1) {
      const note = DEFAULT_YUE_CHART[i];
      if (note.instrument === 'guqin') {
        guqinCount += 1;
      } else {
        bellCount += 1;
      }
      assert.ok(note.pitchIndex >= 0 && note.pitchIndex <= 4);

      if (i > 0) {
        const gap = note.timeMs - DEFAULT_YUE_CHART[i - 1].timeMs;
        assert.ok(
          gap > YUE_MUSIC_CONFIG.goodWindowMs * 2,
          `Beat gap ${gap}ms between note ${i} and ${i + 1} must exceed 2x goodWindowMs`,
        );
      }
    }

    assert.ok(guqinCount >= 8, 'Chart should include rich guqin notes');
    assert.ok(bellCount >= 8, 'Chart should include rich bronze bell notes');
  });

  it('grades perfect, good, wrong-instrument, early, and stray inputs accurately', () => {
    const miniChart: readonly YueChartNote[] = [
      { id: 1, timeMs: 1000, instrument: 'guqin', pitchIndex: 0 },
      { id: 2, timeMs: 2000, instrument: 'bell', pitchIndex: 2 },
      { id: 3, timeMs: 3000, instrument: 'guqin', pitchIndex: 3 },
      { id: 4, timeMs: 4000, instrument: 'bell', pitchIndex: 4 },
    ];
    let state: YueMusicState = createInitialYueState(miniChart);

    // Stray tap far from any note does not consume notes or break state
    const stray = evaluateYueInput({ ...state, elapsedMs: 300 }, 'guqin');
    assert.equal(stray.grade, 'none');
    assert.equal(stray.matchedNoteId, null);
    assert.equal(stray.state.missCount, 0);

    // Note 1: Perfect hit (within 95ms)
    const hit1 = evaluateYueInput({ ...state, elapsedMs: 1040 }, 'guqin');
    assert.equal(hit1.grade, 'perfect');
    assert.equal(hit1.scoreDelta, YUE_MUSIC_CONFIG.perfectScore);
    assert.equal(hit1.matchedNoteId, 1);
    assert.equal(hit1.state.streak, 1);
    state = hit1.state;

    // Note 2: Good hit (between 95ms and 190ms)
    const hit2 = evaluateYueInput({ ...state, elapsedMs: 2140 }, 'bell');
    assert.equal(hit2.grade, 'good');
    assert.equal(hit2.scoreDelta, YUE_MUSIC_CONFIG.goodScore);
    assert.equal(hit2.matchedNoteId, 2);
    assert.equal(hit2.state.streak, 2);
    assert.equal(hit2.state.maxStreak, 2);
    state = hit2.state;

    // Note 3: Wrong instrument pressed right on top of guqin beat -> miss & streak reset
    const hit3 = evaluateYueInput({ ...state, elapsedMs: 3010 }, 'bell');
    assert.equal(hit3.grade, 'wrong_instrument');
    assert.equal(hit3.scoreDelta, 0);
    assert.equal(hit3.state.missCount, 1);
    assert.equal(hit3.state.streak, 0);
    assert.equal(hit3.state.maxStreak, 2);
    state = hit3.state;

    // Note 4: Pressed too early (230ms before note) -> early miss
    const hit4 = evaluateYueInput({ ...state, elapsedMs: 3770 }, 'bell');
    assert.equal(hit4.grade, 'early');
    assert.equal(hit4.scoreDelta, 0);
    assert.equal(hit4.state.missCount, 2);
    state = hit4.state;

    // Accuracy: (1 * 1.0 + 1 * 0.7) / 4 = 42.5% -> rounds to 43%
    assert.equal(calculateYueAccuracyPercent(state), 43);
    assert.equal(calculateLiveYueAccuracyPercent(state), 43);
  });

  it('auto-misses notes passed beyond the late window and finishes after song outro', () => {
    const miniChart: readonly YueChartNote[] = [
      { id: 1, timeMs: 500, instrument: 'guqin', pitchIndex: 0 },
      { id: 2, timeMs: 1200, instrument: 'bell', pitchIndex: 1 },
    ];
    let state = createInitialYueState(miniChart);
    assert.equal(calculateLiveYueAccuracyPercent(state), 100);
    assert.equal(calculateSongProgressRatio(state), 0);

    // Step past note 1's late window (500 + 190 = 690ms)
    for (let i = 0; i < 8; i += 1) {
      state = stepYueMusicState(state, 100).state;
    }
    assert.equal(state.notes[0].status, 'miss');
    assert.equal(state.missCount, 1);
    assert.equal(state.status, 'playing');

    // Hit note 2 right on time at 1200ms
    for (let i = 0; i < 4; i += 1) {
      state = stepYueMusicState(state, 100).state;
    }
    const hit = evaluateYueInput(state, 'bell');
    assert.equal(hit.grade, 'perfect');
    state = hit.state;

    // Advance past songEndMs (1200 + 900 = 2100ms) -> status transitions to finished
    for (let i = 0; i < 12 && state.status === 'playing'; i += 1) {
      state = stepYueMusicState(state, 100).state;
    }
    assert.equal(state.status, 'finished');
    assert.equal(calculateSongProgressRatio(state), 1);
  });

  it('awards Xin virtue when final accuracy meets or exceeds 70%, and denies it below 70%', () => {
    // 14 perfects + 6 misses across 20 notes => exactly 70% accuracy & 700/1000 score -> WIN
    let winState = createInitialYueState(DEFAULT_YUE_CHART);
    for (let i = 0; i < 14; i += 1) {
      const note = DEFAULT_YUE_CHART[i];
      winState = evaluateYueInput(
        { ...winState, elapsedMs: note.timeMs },
        note.instrument,
      ).state;
    }
    // Let remaining 6 notes expire and song finish
    winState = { ...winState, elapsedMs: winState.songEndMs - 50 };
    winState = stepYueMusicState(winState, 100).state;
    assert.equal(winState.status, 'finished');
    assert.equal(calculateYueAccuracyPercent(winState), 70);

    const winMatch = evaluateYueMusicMatch(winState);
    assert.equal(winMatch.miniGameId, 'yue_music');
    assert.equal(winMatch.won, true);
    assert.equal(winMatch.score, 700);
    assert.equal(winMatch.maxScore, YUE_MUSIC_CONFIG.maxTotalScore);
    assert.equal(winMatch.virtueEarned, YUE_VIRTUE_REWARD);

    // 10 goods + 10 misses => 35% accuracy & 350/1000 score -> LOSE
    let loseState = createInitialYueState(DEFAULT_YUE_CHART);
    for (let i = 0; i < 10; i += 1) {
      const note = DEFAULT_YUE_CHART[i];
      loseState = evaluateYueInput(
        { ...loseState, elapsedMs: note.timeMs + 130 },
        note.instrument,
      ).state;
    }
    loseState = { ...loseState, elapsedMs: loseState.songEndMs - 50 };
    loseState = stepYueMusicState(loseState, 100).state;
    assert.equal(loseState.status, 'finished');
    assert.equal(calculateYueAccuracyPercent(loseState), 35);

    const loseMatch = evaluateYueMusicMatch(loseState);
    assert.equal(loseMatch.miniGameId, 'yue_music');
    assert.equal(loseMatch.won, false);
    assert.equal(loseMatch.score, 350);
    assert.equal(loseMatch.virtueEarned, null);
  });
});
