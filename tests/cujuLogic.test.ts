import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import { CUJU_VIRTUE_REWARD } from '../src/game/virtues.js';
import {
  CUJU_CONFIG,
  CUJU_TWO_PLAYER_CONFIG,
  calculateCujuScore,
  createInitialCujuState,
  createInitialCujuTwoPlayerState,
  evaluateCujuMatch,
  evaluateCujuTwoPlayerMatch,
  getContextualCujuAction,
  getContextualCujuTwoPlayerAction,
  moveCujuLane,
  performCujuAction,
  performCujuTwoPlayerAction,
  stepCujuState,
  stepCujuTwoPlayerState,
  switchCujuTwoPlayerLane,
  switchXiaoLiLane,
  type CujuState,
  type CujuTwoPlayerState,
} from '../src/minigames/cuju/cujuLogic.js';

describe('Cuju (Ancient Chinese Team Football) teamwork, goal & scoring logic', () => {
  it('switches Xiao Li smoothly across the 3 pitch lanes and keeps ball aligned while carrying', () => {
    assert.equal(moveCujuLane(1, 'up'), 0);
    assert.equal(moveCujuLane(0, 'up'), 0);
    assert.equal(moveCujuLane(1, 'down'), 2);
    assert.equal(moveCujuLane(2, 'down'), 2);
    assert.equal(moveCujuLane(0, 'cycle'), 1);
    assert.equal(moveCujuLane(2, 'cycle'), 0);

    const initial = createInitialCujuState();
    assert.equal(initial.actors.xiao_li.lane, 1);
    assert.equal(initial.ball.carrierId, 'xiao_li');
    assert.equal(getContextualCujuAction(initial), 'pass');

    const movedUp = switchXiaoLiLane(initial, 'up');
    assert.equal(movedUp.actors.xiao_li.lane, 0);
    assert.equal(movedUp.ball.lanePos, 0);
  });

  it('supports team passing from Xiao Li to an open teammate and tracks passesCompleted', () => {
    const initial = createInitialCujuState();
    const passAction = performCujuAction(initial);
    assert.equal(passAction.action, 'pass');
    assert.equal(passAction.state.ball.mode, 'passing');
    assert.ok(
      passAction.state.ball.targetActorId === 'teammate_top' ||
        passAction.state.ball.targetActorId === 'teammate_bot',
    );

    let state = passAction.state;
    let completed = false;
    for (let i = 0; i < 30 && state.ball.mode === 'passing'; i += 1) {
      const step = stepCujuState(state, 0.05);
      state = step.state;
      if (step.passCompletedThisStep) {
        completed = true;
      }
    }

    assert.equal(completed, true);
    assert.equal(state.passesCompleted, 1);
    assert.equal(state.ball.mode, 'carried');
    assert.ok(
      state.ball.carrierId === 'teammate_top' || state.ball.carrierId === 'teammate_bot',
    );
  });

  it('scores a goal when shooting into an open lane away from the opponent goalkeeper, and blocks when keeper covers the lane', () => {
    const base = createInitialCujuState();

    // Open lane shot: Xiao Li in lane 0 at x=75, keeper stuck in lane 2
    const openShotState: CujuState = {
      ...base,
      actors: {
        ...base.actors,
        xiao_li: { ...base.actors.xiao_li, x: 75, lane: 0, lanePos: 0 },
        opp_keeper: { ...base.actors.opp_keeper, lane: 2, lanePos: 2 },
      },
      ball: {
        ...base.ball,
        x: 75,
        lanePos: 0,
        carrierId: 'xiao_li',
        targetLane: 0,
      },
    };
    assert.equal(getContextualCujuAction(openShotState), 'shoot');

    const shot = performCujuAction(openShotState);
    assert.equal(shot.action, 'shoot');
    assert.equal(shot.state.shotsTaken, 1);

    let state = shot.state;
    let scoredBy: 'player' | 'opponent' | null = null;
    for (let i = 0; i < 20 && scoredBy === null; i += 1) {
      const step = stepCujuState(state, 0.05);
      state = step.state;
      scoredBy = step.scoredBy;
    }

    assert.equal(scoredBy, 'player');
    assert.equal(state.playerGoals, 1);
    assert.equal(state.status, 'goal_pause');

    // Blocked shot: Xiao Li shoots directly into lane 1 while keeper stands on lane 1
    const coveredShotState: CujuState = {
      ...base,
      actors: {
        ...base.actors,
        xiao_li: { ...base.actors.xiao_li, x: 76, lane: 1, lanePos: 1 },
        opp_keeper: { ...base.actors.opp_keeper, lane: 1, lanePos: 1 },
      },
      ball: {
        ...base.ball,
        x: 76,
        lanePos: 1,
        carrierId: 'xiao_li',
        targetLane: 1,
      },
    };

    let blockedState = performCujuAction(coveredShotState).state;
    let saved = false;
    for (let i = 0; i < 20 && !saved; i += 1) {
      const step = stepCujuState(blockedState, 0.05);
      blockedState = step.state;
      if (step.savedByKeeper) {
        saved = true;
      }
    }

    assert.equal(saved, true);
    assert.equal(blockedState.playerGoals, 0);
    assert.equal(blockedState.savesByKeeper, 1);
  });

  it('allows Xiao Li to intercept the ball when aligned in range of the opponent carrier', () => {
    const base = createInitialCujuState();
    const oppPossession: CujuState = {
      ...base,
      actors: {
        ...base.actors,
        xiao_li: { ...base.actors.xiao_li, x: 46, lane: 2, lanePos: 2 },
        teammate_top: { ...base.actors.teammate_top, x: 30, lane: 0, lanePos: 0 },
        teammate_bot: { ...base.actors.teammate_bot, x: 25, lane: 1, lanePos: 1 },
        opp_striker: { ...base.actors.opp_striker, x: 54, lane: 2, lanePos: 2 },
      },
      ball: {
        mode: 'carried',
        x: 54,
        lanePos: 2,
        carrierId: 'opp_striker',
        fromActorId: null,
        targetActorId: null,
        targetLane: 2,
        shotByTeam: null,
      },
    };
    assert.equal(getContextualCujuAction(oppPossession), 'tackle');

    // Misaligned tackle misses when neither Xiao Li nor teammates cover lane 2 in range
    const misaligned = switchXiaoLiLane(oppPossession, 'up');
    const missOutcome = performCujuAction(misaligned);
    assert.equal(missOutcome.action, 'tackle_miss');
    assert.equal(missOutcome.state.ball.carrierId, 'opp_striker');

    // Aligned tackle succeeds and steals ball for Team Xiao Li
    const winOutcome = performCujuAction(oppPossession);
    assert.equal(winOutcome.action, 'tackle_success');
    assert.equal(winOutcome.state.ball.carrierId, 'xiao_li');
    assert.equal(winOutcome.state.tacklesWon, 1);
  });

  it('evaluates victory by time-up lead or mercy goal target with Ren reward, and denies virtue on draw/loss', () => {
    const base = createInitialCujuState();

    // Mercy win when scoring the 5th goal ahead of opponent
    const mercySetup: CujuState = {
      ...base,
      playerGoals: CUJU_CONFIG.targetGoalsForMercyWin - 1,
      opponentGoals: 1,
      passesCompleted: 4,
      tacklesWon: 2,
      actors: {
        ...base.actors,
        xiao_li: { ...base.actors.xiao_li, x: 80, lane: 0, lanePos: 0 },
        opp_keeper: { ...base.actors.opp_keeper, lane: 2, lanePos: 2 },
      },
      ball: {
        ...base.ball,
        x: 80,
        lanePos: 0,
        carrierId: 'xiao_li',
        targetLane: 0,
      },
    };
    let mercyState = performCujuAction(mercySetup).state;
    for (let i = 0; i < 15 && mercyState.status === 'playing'; i += 1) {
      mercyState = stepCujuState(mercyState, 0.05).state;
    }
    assert.equal(mercyState.status, 'won');
    assert.equal(mercyState.playerGoals, CUJU_CONFIG.targetGoalsForMercyWin);

    const winResult = evaluateCujuMatch(mercyState);
    assert.equal(winResult.miniGameId, 'cuju_ball');
    assert.equal(winResult.won, true);
    assert.equal(winResult.virtueEarned, CUJU_VIRTUE_REWARD);
    assert.equal(winResult.maxScore, CUJU_CONFIG.maxTotalScore);
    assert.equal(winResult.score, calculateCujuScore(mercyState));
    assert.ok(winResult.score >= 900 && winResult.score <= 1000);

    // Time expires with a draw (2-2) -> not a win, no virtue earned
    const drawEnding: CujuState = {
      ...base,
      playerGoals: 2,
      opponentGoals: 2,
      passesCompleted: 3,
      remainingSeconds: 0.04,
    };
    const afterFullTimeDraw = stepCujuState(drawEnding, 0.08).state;
    assert.equal(afterFullTimeDraw.status, 'lost');

    const drawResult = evaluateCujuMatch(afterFullTimeDraw);
    assert.equal(drawResult.won, false);
    assert.equal(drawResult.virtueEarned, null);
    assert.ok(drawResult.score > 0 && drawResult.score <= 620);

    // Time expires with Team Xiao Li ahead (2-1) -> win & Ren virtue earned
    const leadEnding: CujuState = {
      ...base,
      playerGoals: 2,
      opponentGoals: 1,
      passesCompleted: 2,
      remainingSeconds: 0.04,
    };
    const afterFullTimeWin = stepCujuState(leadEnding, 0.08).state;
    assert.equal(afterFullTimeWin.status, 'won');

    const timeWinResult = evaluateCujuMatch(afterFullTimeWin);
    assert.equal(timeWinResult.won, true);
    assert.equal(timeWinResult.virtueEarned, CUJU_VIRTUE_REWARD);
  });

  it('supports independent P1 and P2 controls, symmetrical goals, mercy win, and P1/P2/draw evaluation in Local 2P mode', () => {
    const init2p = createInitialCujuTwoPlayerState('p1');
    assert.equal(init2p.actors.xiao_li.lane, 1);
    assert.equal(init2p.actors.opp_striker.lane, 1);
    assert.equal(getContextualCujuTwoPlayerAction(init2p, 'p1'), 'pass');
    assert.equal(getContextualCujuTwoPlayerAction(init2p, 'p2'), 'tackle');

    // Independent lane switching for P1 and P2
    const movedBoth = switchCujuTwoPlayerLane(
      switchCujuTwoPlayerLane(init2p, 'p1', 'up'),
      'p2',
      'down',
    );
    assert.equal(movedBoth.actors.xiao_li.lane, 0);
    assert.equal(movedBoth.actors.opp_striker.lane, 2);
    assert.equal(movedBoth.ball.lanePos, 0);

    // P2 aligned tackle steals possession cleanly
    const stealSetup: CujuTwoPlayerState = {
      ...init2p,
      actors: {
        ...init2p.actors,
        xiao_li: { ...init2p.actors.xiao_li, x: 48, lane: 1, lanePos: 1 },
        opp_striker: { ...init2p.actors.opp_striker, x: 56, lane: 1, lanePos: 1 },
      },
      ball: { ...init2p.ball, x: 48, lanePos: 1, carrierId: 'xiao_li', targetLane: 1 },
    };
    const p2Tackle = performCujuTwoPlayerAction(stealSetup, 'p2');
    assert.equal(p2Tackle.action, 'tackle_success');
    assert.equal(p2Tackle.state.ball.carrierId, 'opp_striker');
    assert.equal(p2Tackle.state.p2Tackles, 1);

    // P2 shoots from left attacking zone past P1 keeper -> scores goal & triggers P2 mercy win at 5 goals
    const p2MercySetup: CujuTwoPlayerState = {
      ...init2p,
      p1Goals: 2,
      p2Goals: CUJU_TWO_PLAYER_CONFIG.targetGoalsForMercyWin - 1,
      actors: {
        ...init2p.actors,
        opp_striker: { ...init2p.actors.opp_striker, x: 24, lane: 2, lanePos: 2 },
        teammate_bot: { ...init2p.actors.teammate_bot, x: 6, lane: 0, lanePos: 0 },
      },
      ball: {
        mode: 'carried',
        x: 24,
        lanePos: 2,
        carrierId: 'opp_striker',
        fromActorId: null,
        targetActorId: null,
        targetLane: 2,
        shotByTeam: null,
      },
    };
    assert.equal(getContextualCujuTwoPlayerAction(p2MercySetup, 'p2'), 'shoot');
    let p2ShotState = performCujuTwoPlayerAction(p2MercySetup, 'p2').state;
    for (let i = 0; i < 15 && p2ShotState.status === 'playing'; i += 1) {
      p2ShotState = stepCujuTwoPlayerState(p2ShotState, 0.05).state;
    }
    assert.equal(p2ShotState.status, 'finished');
    assert.equal(p2ShotState.p2Goals, CUJU_TWO_PLAYER_CONFIG.targetGoalsForMercyWin);

    const p2WinEval = evaluateCujuTwoPlayerMatch(p2ShotState);
    assert.equal(p2WinEval.winner, 'p2');
    assert.ok(p2WinEval.p2Score > p2WinEval.p1Score);

    // P1 win evaluation & Draw evaluation on time expiry
    const p1WinEval = evaluateCujuTwoPlayerMatch({
      p1Goals: 3,
      p2Goals: 1,
      p1Passes: 2,
      p2Passes: 1,
      p1Tackles: 1,
      p2Tackles: 0,
    });
    assert.equal(p1WinEval.winner, 'p1');
    assert.ok(p1WinEval.p1Score > p1WinEval.p2Score);

    const drawEnding: CujuTwoPlayerState = {
      ...init2p,
      p1Goals: 2,
      p2Goals: 2,
      remainingSeconds: 0.03,
    };
    const afterFullTime = stepCujuTwoPlayerState(drawEnding, 0.08).state;
    assert.equal(afterFullTime.status, 'finished');
    const drawEval = evaluateCujuTwoPlayerMatch(afterFullTime);
    assert.equal(drawEval.winner, 'draw');
    assert.equal(drawEval.p1Goals, 2);
    assert.equal(drawEval.p2Goals, 2);
  });
});
