import { CUJU_VIRTUE_REWARD, type VirtueId } from '../../game/virtues.js';
import type { MiniGameResult } from '../types.js';

export type CujuLane = 0 | 1 | 2;
export type CujuTeam = 'player' | 'opponent';
export type CujuActorId =
  | 'xiao_li'
  | 'teammate_top'
  | 'teammate_bot'
  | 'opp_striker'
  | 'opp_mid'
  | 'opp_keeper';
export type CujuBallMode = 'carried' | 'passing' | 'shooting';
export type CujuMatchStatus = 'playing' | 'goal_pause' | 'won' | 'lost';
export type CujuActionFeedback =
  | 'pass'
  | 'shoot'
  | 'teammate_shoot'
  | 'teammate_pass'
  | 'tackle_success'
  | 'tackle_miss'
  | 'none';
export type CujuContextualAction = 'pass' | 'shoot' | 'tackle';

export interface CujuConfig {
  readonly matchDurationSeconds: number;
  readonly targetGoalsForMercyWin: number;
  readonly laneCount: number;
  readonly fieldLength: number;
  readonly shootZoneMinX: number;
  readonly opponentShootMaxX: number;
  readonly playerCarrySpeed: number;
  readonly teammateCarrySpeed: number;
  readonly opponentCarrySpeed: number;
  readonly aiSupportSpeed: number;
  readonly ballPassSpeed: number;
  readonly ballShotSpeed: number;
  readonly keeperLaneSpeed: number;
  readonly tackleRangeX: number;
  readonly opponentStealRangeX: number;
  readonly tackleCooldownMs: number;
  readonly possessionGraceMs: number;
  readonly goalCelebrationMs: number;
  readonly maxTotalScore: number;
}

// TODO(review-matakin): Tinjau konfigurasi mini-game Cuju (sepak bola kuno Tiongkok format tim)
// yang menonjolkan kerja sama tim, operan antar-rekan, dan kebajikan Ren (Cinta Kasih).
export const CUJU_CONFIG: CujuConfig = {
  matchDurationSeconds: 60,
  targetGoalsForMercyWin: 5,
  laneCount: 3,
  fieldLength: 100,
  shootZoneMinX: 58,
  opponentShootMaxX: 22,
  playerCarrySpeed: 28,
  teammateCarrySpeed: 25,
  opponentCarrySpeed: 19,
  aiSupportSpeed: 22,
  ballPassSpeed: 84,
  ballShotSpeed: 98,
  keeperLaneSpeed: 1.55,
  tackleRangeX: 22,
  opponentStealRangeX: 5.5,
  tackleCooldownMs: 550,
  possessionGraceMs: 800,
  goalCelebrationMs: 1100,
  maxTotalScore: 1000,
};

export interface CujuActor {
  readonly id: CujuActorId;
  readonly team: CujuTeam;
  readonly role: 'captain' | 'teammate' | 'field' | 'keeper';
  readonly x: number;
  readonly lane: CujuLane;
  readonly lanePos: number;
}

export interface CujuBall {
  readonly mode: CujuBallMode;
  readonly x: number;
  readonly lanePos: number;
  readonly carrierId: CujuActorId | null;
  readonly fromActorId: CujuActorId | null;
  readonly targetActorId: CujuActorId | null;
  readonly targetLane: CujuLane;
  readonly shotByTeam: CujuTeam | null;
}

export interface CujuState {
  readonly actors: Readonly<Record<CujuActorId, CujuActor>>;
  readonly ball: CujuBall;
  readonly playerGoals: number;
  readonly opponentGoals: number;
  readonly passesCompleted: number;
  readonly shotsTaken: number;
  readonly tacklesWon: number;
  readonly savesByKeeper: number;
  readonly remainingSeconds: number;
  readonly goalPauseMs: number;
  readonly tackleCooldownMs: number;
  readonly possessionGraceMs: number;
  readonly lastScorerTeam: CujuTeam | null;
  readonly status: CujuMatchStatus;
}

export interface CujuActionResult {
  readonly state: CujuState;
  readonly action: CujuActionFeedback;
}

export interface CujuStepResult {
  readonly state: CujuState;
  readonly scoredBy: CujuTeam | null;
  readonly savedByKeeper: boolean;
  readonly blockedByPlayerTeam: boolean;
  readonly stolenByOpponent: boolean;
  readonly passCompletedThisStep: boolean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function moveToward(current: number, target: number, maxDelta: number): number {
  const diff = target - current;
  if (Math.abs(diff) <= maxDelta) {
    return target;
  }
  return current + Math.sign(diff) * maxDelta;
}

function createKickoffActors(kickoffTeam: CujuTeam): Record<CujuActorId, CujuActor> {
  const playerStartsWithBall = kickoffTeam === 'player';
  return {
    xiao_li: {
      id: 'xiao_li',
      team: 'player',
      role: 'captain',
      x: playerStartsWithBall ? 42 : 38,
      lane: 1,
      lanePos: 1,
    },
    teammate_top: {
      id: 'teammate_top',
      team: 'player',
      role: 'teammate',
      x: 52,
      lane: 0,
      lanePos: 0,
    },
    teammate_bot: {
      id: 'teammate_bot',
      team: 'player',
      role: 'teammate',
      x: 48,
      lane: 2,
      lanePos: 2,
    },
    opp_striker: {
      id: 'opp_striker',
      team: 'opponent',
      role: 'field',
      x: playerStartsWithBall ? 60 : 56,
      lane: playerStartsWithBall ? 1 : 1,
      lanePos: 1,
    },
    opp_mid: {
      id: 'opp_mid',
      team: 'opponent',
      role: 'field',
      x: 72,
      lane: 2,
      lanePos: 2,
    },
    opp_keeper: {
      id: 'opp_keeper',
      team: 'opponent',
      role: 'keeper',
      x: 94,
      lane: 1,
      lanePos: 1,
    },
  };
}

function createKickoffBall(
  actors: Readonly<Record<CujuActorId, CujuActor>>,
  kickoffTeam: CujuTeam,
): CujuBall {
  const carrierId: CujuActorId = kickoffTeam === 'player' ? 'xiao_li' : 'opp_striker';
  const carrier = actors[carrierId];
  return {
    mode: 'carried',
    x: carrier.x,
    lanePos: carrier.lanePos,
    carrierId,
    fromActorId: null,
    targetActorId: null,
    targetLane: carrier.lane,
    shotByTeam: null,
  };
}

export function createInitialCujuState(): CujuState {
  const actors = createKickoffActors('player');
  return {
    actors,
    ball: createKickoffBall(actors, 'player'),
    playerGoals: 0,
    opponentGoals: 0,
    passesCompleted: 0,
    shotsTaken: 0,
    tacklesWon: 0,
    savesByKeeper: 0,
    remainingSeconds: CUJU_CONFIG.matchDurationSeconds,
    goalPauseMs: 0,
    tackleCooldownMs: 0,
    possessionGraceMs: CUJU_CONFIG.possessionGraceMs,
    lastScorerTeam: null,
    status: 'playing',
  };
}

export function moveCujuLane(
  currentLane: CujuLane,
  direction: 'up' | 'down' | 'cycle',
): CujuLane {
  if (direction === 'up') {
    return currentLane > 0 ? ((currentLane - 1) as CujuLane) : 0;
  }
  if (direction === 'down') {
    return currentLane < 2 ? ((currentLane + 1) as CujuLane) : 2;
  }
  return ((currentLane + 1) % 3) as CujuLane;
}

export function switchXiaoLiLane(
  state: CujuState,
  direction: 'up' | 'down' | 'cycle',
): CujuState {
  if (state.status !== 'playing') {
    return state;
  }

  const current = state.actors.xiao_li;
  const nextLane = moveCujuLane(current.lane, direction);
  if (nextLane === current.lane) {
    return state;
  }

  const nextXiaoLi: CujuActor = {
    ...current,
    lane: nextLane,
    lanePos: nextLane,
  };

  const nextActors: Record<CujuActorId, CujuActor> = {
    ...state.actors,
    xiao_li: nextXiaoLi,
  };

  // Keep ball synced immediately when Xiao Li carries it
  const nextBall: CujuBall =
    state.ball.mode === 'carried' && state.ball.carrierId === 'xiao_li'
      ? {
          ...state.ball,
          lanePos: nextLane,
          targetLane: nextLane,
        }
      : state.ball;

  return {
    ...state,
    actors: nextActors,
    ball: nextBall,
  };
}

export function getContextualCujuAction(state: CujuState): CujuContextualAction {
  if (state.ball.mode !== 'carried' || !state.ball.carrierId) {
    return 'tackle';
  }
  const carrier = state.actors[state.ball.carrierId];
  if (carrier.team === 'opponent') {
    return 'tackle';
  }
  if (carrier.id === 'xiao_li') {
    return carrier.x >= CUJU_CONFIG.shootZoneMinX ? 'shoot' : 'pass';
  }
  return carrier.x >= CUJU_CONFIG.shootZoneMinX - 4 ? 'shoot' : 'pass';
}

function chooseBestPassTeammate(state: CujuState): CujuActorId {
  const candidates: readonly CujuActorId[] = ['teammate_top', 'teammate_bot'];
  const oppStriker = state.actors.opp_striker;
  const oppMid = state.actors.opp_mid;

  let bestId: CujuActorId = candidates[0];
  let bestScore = Number.NEGATIVE_INFINITY;

  for (const id of candidates) {
    const mate = state.actors[id];
    const openFromStriker = mate.lane !== oppStriker.lane ? 25 : 0;
    const openFromMid = mate.lane !== oppMid.lane ? 25 : 0;
    const openFromKeeper = mate.lane !== state.actors.opp_keeper.lane ? 20 : 0;
    const forwardBonus = mate.x;
    const score = forwardBonus + openFromStriker + openFromMid + openFromKeeper;
    if (score > bestScore) {
      bestScore = score;
      bestId = id;
    }
  }

  return bestId;
}

export function performCujuAction(state: CujuState): CujuActionResult {
  if (state.status !== 'playing' || state.ball.mode !== 'carried' || !state.ball.carrierId) {
    return { state, action: 'none' };
  }

  const carrier = state.actors[state.ball.carrierId];

  // Case 1: Xiao Li carries the ball -> shoot if inside attacking zone, otherwise pass to teammate
  if (carrier.id === 'xiao_li') {
    if (carrier.x >= CUJU_CONFIG.shootZoneMinX) {
      return {
        state: {
          ...state,
          shotsTaken: state.shotsTaken + 1,
          ball: {
            mode: 'shooting',
            x: carrier.x + 2,
            lanePos: carrier.lane,
            carrierId: null,
            fromActorId: 'xiao_li',
            targetActorId: null,
            targetLane: carrier.lane,
            shotByTeam: 'player',
          },
        },
        action: 'shoot',
      };
    }

    const targetTeammateId = chooseBestPassTeammate(state);
    const targetMate = state.actors[targetTeammateId];
    return {
      state: {
        ...state,
        ball: {
          mode: 'passing',
          x: carrier.x + 2,
          lanePos: carrier.lane,
          carrierId: null,
          fromActorId: 'xiao_li',
          targetActorId: targetTeammateId,
          targetLane: targetMate.lane,
          shotByTeam: null,
        },
      },
      action: 'pass',
    };
  }

  // Case 2: Teammate carries the ball -> shoot on goal if forward, otherwise return pass to Xiao Li
  if (carrier.team === 'player') {
    if (carrier.x >= CUJU_CONFIG.shootZoneMinX - 4) {
      return {
        state: {
          ...state,
          shotsTaken: state.shotsTaken + 1,
          ball: {
            mode: 'shooting',
            x: carrier.x + 2,
            lanePos: carrier.lane,
            carrierId: null,
            fromActorId: carrier.id,
            targetActorId: null,
            targetLane: carrier.lane,
            shotByTeam: 'player',
          },
        },
        action: 'teammate_shoot',
      };
    }

    const xiaoLi = state.actors.xiao_li;
    return {
      state: {
        ...state,
        ball: {
          mode: 'passing',
          x: carrier.x,
          lanePos: carrier.lane,
          carrierId: null,
          fromActorId: carrier.id,
          targetActorId: 'xiao_li',
          targetLane: xiaoLi.lane,
          shotByTeam: null,
        },
      },
      action: 'teammate_pass',
    };
  }

  // Case 3: Opponent carries the ball -> intercept/tackle if Xiao Li or teammate is aligned in range
  if (state.tackleCooldownMs > 0) {
    return { state, action: 'none' };
  }

  const xiaoLi = state.actors.xiao_li;
  const xiaoLiAligned =
    xiaoLi.lane === carrier.lane &&
    Math.abs(xiaoLi.x - carrier.x) <= CUJU_CONFIG.tackleRangeX;

  if (xiaoLiAligned) {
    const nextXiaoLi: CujuActor = {
      ...xiaoLi,
      x: clamp(carrier.x - 1, 14, 86),
    };
    return {
      state: {
        ...state,
        actors: {
          ...state.actors,
          xiao_li: nextXiaoLi,
        },
        ball: {
          mode: 'carried',
          x: nextXiaoLi.x,
          lanePos: nextXiaoLi.lane,
          carrierId: 'xiao_li',
          fromActorId: null,
          targetActorId: null,
          targetLane: nextXiaoLi.lane,
          shotByTeam: null,
        },
        tacklesWon: state.tacklesWon + 1,
        tackleCooldownMs: CUJU_CONFIG.tackleCooldownMs,
        possessionGraceMs: CUJU_CONFIG.possessionGraceMs,
      },
      action: 'tackle_success',
    };
  }

  // Also allow nearby aligned teammate to win the ball when player calls pressure
  for (const mateId of ['teammate_top', 'teammate_bot'] as const) {
    const mate = state.actors[mateId];
    if (mate.lane === carrier.lane && Math.abs(mate.x - carrier.x) <= 16) {
      return {
        state: {
          ...state,
          ball: {
            mode: 'carried',
            x: mate.x,
            lanePos: mate.lane,
            carrierId: mateId,
            fromActorId: null,
            targetActorId: null,
            targetLane: mate.lane,
            shotByTeam: null,
          },
          tacklesWon: state.tacklesWon + 1,
          tackleCooldownMs: CUJU_CONFIG.tackleCooldownMs,
          possessionGraceMs: CUJU_CONFIG.possessionGraceMs,
        },
        action: 'tackle_success',
      };
    }
  }

  return {
    state: {
      ...state,
      tackleCooldownMs: Math.round(CUJU_CONFIG.tackleCooldownMs * 0.75),
    },
    action: 'tackle_miss',
  };
}

function resolveTeammateTargetLanes(xiaoLiLane: CujuLane): readonly [CujuLane, CujuLane] {
  if (xiaoLiLane === 0) {
    return [1, 2];
  }
  if (xiaoLiLane === 1) {
    return [0, 2];
  }
  return [0, 1];
}

export function stepCujuState(
  state: CujuState,
  dtSeconds: number,
): CujuStepResult {
  if (state.status === 'won' || state.status === 'lost') {
    return {
      state,
      scoredBy: null,
      savedByKeeper: false,
      blockedByPlayerTeam: false,
      stolenByOpponent: false,
      passCompletedThisStep: false,
    };
  }

  const dt = Math.min(Math.max(dtSeconds, 0), 0.1);
  const dtMs = dt * 1000;

  if (state.status === 'goal_pause') {
    const nextPause = Math.max(0, state.goalPauseMs - dtMs);
    if (nextPause > 0) {
      return {
        state: { ...state, goalPauseMs: nextPause },
        scoredBy: null,
        savedByKeeper: false,
        blockedByPlayerTeam: false,
        stolenByOpponent: false,
        passCompletedThisStep: false,
      };
    }

    // Resume play with kick-off by the team that conceded
    const kickoffTeam: CujuTeam =
      state.lastScorerTeam === 'player' ? 'opponent' : 'player';
    const freshActors = createKickoffActors(kickoffTeam);
    return {
      state: {
        ...state,
        actors: freshActors,
        ball: createKickoffBall(freshActors, kickoffTeam),
        goalPauseMs: 0,
        tackleCooldownMs: 0,
        possessionGraceMs: CUJU_CONFIG.possessionGraceMs,
        status: 'playing',
      },
      scoredBy: null,
      savedByKeeper: false,
      blockedByPlayerTeam: false,
      stolenByOpponent: false,
      passCompletedThisStep: false,
    };
  }

  const nextRemaining = Math.max(0, state.remainingSeconds - dt);
  const nextTackleCooldown = Math.max(0, state.tackleCooldownMs - dtMs);
  let nextPossessionGrace = Math.max(0, state.possessionGraceMs - dtMs);

  const actors: Record<CujuActorId, CujuActor> = {
    xiao_li: { ...state.actors.xiao_li },
    teammate_top: { ...state.actors.teammate_top },
    teammate_bot: { ...state.actors.teammate_bot },
    opp_striker: { ...state.actors.opp_striker },
    opp_mid: { ...state.actors.opp_mid },
    opp_keeper: { ...state.actors.opp_keeper },
  };
  let ball: CujuBall = { ...state.ball };

  let playerGoals = state.playerGoals;
  let opponentGoals = state.opponentGoals;
  let passesCompleted = state.passesCompleted;
  let shotsTaken = state.shotsTaken;
  let savesByKeeper = state.savesByKeeper;
  let lastScorerTeam = state.lastScorerTeam;
  let scoredBy: CujuTeam | null = null;
  let savedByKeeper = false;
  let blockedByPlayerTeam = false;
  let stolenByOpponent = false;
  let passCompletedThisStep = false;

  const carrier = ball.mode === 'carried' && ball.carrierId ? actors[ball.carrierId] : null;
  const playerTeamAttacking =
    (carrier !== null && carrier.team === 'player') ||
    ball.mode === 'passing' ||
    (ball.mode === 'shooting' && ball.shotByTeam === 'player');

  // 1. Update ball & carrier movement
  if (ball.mode === 'carried' && carrier) {
    if (carrier.id === 'xiao_li') {
      const nextX = clamp(carrier.x + CUJU_CONFIG.playerCarrySpeed * dt, 12, 84);
      actors.xiao_li = { ...carrier, x: nextX };
      ball = { ...ball, x: nextX, lanePos: carrier.lane };
    } else if (carrier.team === 'player') {
      const nextX = clamp(carrier.x + CUJU_CONFIG.teammateCarrySpeed * dt, 18, 82);
      actors[carrier.id] = { ...carrier, x: nextX };
      ball = { ...ball, x: nextX, lanePos: carrier.lane };

      // Auto-shoot if teammate reaches the edge of the penalty area
      if (nextX >= 80) {
        shotsTaken += 1;
        ball = {
          mode: 'shooting',
          x: nextX + 2,
          lanePos: carrier.lane,
          carrierId: null,
          fromActorId: carrier.id,
          targetActorId: null,
          targetLane: carrier.lane,
          shotByTeam: 'player',
        };
      }
    } else {
      // Opponent field player advances toward Xiao Li's goal (x = 0)
      const nextX = clamp(carrier.x - CUJU_CONFIG.opponentCarrySpeed * dt, 16, 90);
      actors[carrier.id] = { ...carrier, x: nextX };
      ball = { ...ball, x: nextX, lanePos: carrier.lane };

      if (nextX <= CUJU_CONFIG.opponentShootMaxX) {
        ball = {
          mode: 'shooting',
          x: nextX - 2,
          lanePos: carrier.lane,
          carrierId: null,
          fromActorId: carrier.id,
          targetActorId: null,
          targetLane: carrier.lane,
          shotByTeam: 'opponent',
        };
      }
    }
  } else if (ball.mode === 'passing' && ball.targetActorId) {
    const target = actors[ball.targetActorId];
    const dx = target.x - ball.x;
    const dy = target.lane - ball.lanePos;
    const dist = Math.hypot(dx, dy * 18);
    const step = CUJU_CONFIG.ballPassSpeed * dt;

    if (dist <= step + 2) {
      ball = {
        mode: 'carried',
        x: target.x,
        lanePos: target.lane,
        carrierId: target.id,
        fromActorId: null,
        targetActorId: null,
        targetLane: target.lane,
        shotByTeam: null,
      };
      nextPossessionGrace = CUJU_CONFIG.possessionGraceMs;
      if (target.team === 'player') {
        passesCompleted += 1;
        passCompletedThisStep = true;
      }
    } else {
      const ratio = step / dist;
      ball = {
        ...ball,
        x: ball.x + dx * ratio,
        lanePos: clamp(ball.lanePos + dy * ratio, 0, 2),
      };
    }
  } else if (ball.mode === 'shooting' && ball.shotByTeam) {
    const direction = ball.shotByTeam === 'player' ? 1 : -1;
    const nextX = ball.x + direction * CUJU_CONFIG.ballShotSpeed * dt;
    const nextLanePos = moveToward(ball.lanePos, ball.targetLane, 4 * dt);

    if (ball.shotByTeam === 'player' && nextX >= 93) {
      const keeper = actors.opp_keeper;
      const keeperBlocks = Math.abs(keeper.lanePos - ball.targetLane) <= 0.42;
      if (keeperBlocks) {
        // Goalkeeper saves and sends ball to opponent striker
        savedByKeeper = true;
        savesByKeeper += 1;
        actors.opp_striker = {
          ...actors.opp_striker,
          x: 72,
          lane: keeper.lane,
          lanePos: keeper.lane,
        };
        ball = {
          mode: 'carried',
          x: 72,
          lanePos: keeper.lane,
          carrierId: 'opp_striker',
          fromActorId: null,
          targetActorId: null,
          targetLane: keeper.lane,
          shotByTeam: null,
        };
        nextPossessionGrace = CUJU_CONFIG.possessionGraceMs;
      } else {
        // GOAL for Team Xiao Li!
        playerGoals += 1;
        scoredBy = 'player';
        lastScorerTeam = 'player';
        ball = { ...ball, x: 98, lanePos: ball.targetLane };
      }
    } else if (ball.shotByTeam === 'opponent' && nextX <= 7) {
      // Check if Xiao Li or a teammate is defending the shot lane near goal
      const xiaoLiBlocks =
        actors.xiao_li.lane === ball.targetLane && actors.xiao_li.x <= 34;
      const mateBlocks =
        (actors.teammate_top.lane === ball.targetLane && actors.teammate_top.x <= 28) ||
        (actors.teammate_bot.lane === ball.targetLane && actors.teammate_bot.x <= 28);

      if (xiaoLiBlocks || mateBlocks) {
        blockedByPlayerTeam = true;
        actors.xiao_li = {
          ...actors.xiao_li,
          x: clamp(actors.xiao_li.x, 16, 30),
        };
        ball = {
          mode: 'carried',
          x: actors.xiao_li.x,
          lanePos: actors.xiao_li.lane,
          carrierId: 'xiao_li',
          fromActorId: null,
          targetActorId: null,
          targetLane: actors.xiao_li.lane,
          shotByTeam: null,
        };
        nextPossessionGrace = CUJU_CONFIG.possessionGraceMs;
      } else {
        opponentGoals += 1;
        scoredBy = 'opponent';
        lastScorerTeam = 'opponent';
        ball = { ...ball, x: 2, lanePos: ball.targetLane };
      }
    } else {
      ball = { ...ball, x: nextX, lanePos: nextLanePos };
    }
  }

  // 2. Update non-carrying actors' positioning if no goal was just scored
  if (!scoredBy) {
    // Xiao Li adjusts X automatically when off the ball so player focuses on lane tactics & action timing
    if (ball.carrierId !== 'xiao_li') {
      const targetXiaoLiX = playerTeamAttacking
        ? clamp(ball.x - 10, 26, 74)
        : clamp(ball.x - 8, 18, 66);
      actors.xiao_li = {
        ...actors.xiao_li,
        x: moveToward(actors.xiao_li.x, targetXiaoLiX, CUJU_CONFIG.aiSupportSpeed * dt),
      };
    }

    // Teammates spread cleanly across the 2 open lanes not occupied by Xiao Li
    const [topLane, botLane] = resolveTeammateTargetLanes(actors.xiao_li.lane);
    const mateEntries: readonly { id: 'teammate_top' | 'teammate_bot'; lane: CujuLane; offset: number }[] = [
      { id: 'teammate_top', lane: topLane, offset: 15 },
      { id: 'teammate_bot', lane: botLane, offset: 10 },
    ];
    for (const entry of mateEntries) {
      if (ball.carrierId === entry.id) {
        continue;
      }
      const mate = actors[entry.id];
      const desiredX = playerTeamAttacking
        ? clamp(ball.x + entry.offset, 36, 78)
        : clamp(ball.x - 6, 20, 62);
      const nextLanePos = moveToward(mate.lanePos, entry.lane, 3.2 * dt);
      actors[entry.id] = {
        ...mate,
        x: moveToward(mate.x, desiredX, CUJU_CONFIG.aiSupportSpeed * dt),
        lanePos: nextLanePos,
        lane: Math.round(nextLanePos) as CujuLane,
      };
    }

    // Opponent striker chases the ball carrier horizontally & shifts lanes deliberately
    if (ball.carrierId !== 'opp_striker') {
      const striker = actors.opp_striker;
      const desiredX = playerTeamAttacking
        ? clamp(ball.x + 8, 28, 84)
        : clamp(ball.x - 10, 20, 74);
      const nextLanePos = moveToward(striker.lanePos, ball.lanePos, 1.35 * dt);
      actors.opp_striker = {
        ...striker,
        x: moveToward(striker.x, desiredX, 17 * dt),
        lanePos: nextLanePos,
        lane: Math.round(nextLanePos) as CujuLane,
      };
    }

    // Opponent midfielder guards the secondary lane in front of the box
    if (ball.carrierId !== 'opp_mid') {
      const mid = actors.opp_mid;
      const guardLane: CujuLane = actors.opp_striker.lane === 1 ? 2 : 1;
      const desiredX = playerTeamAttacking
        ? clamp(ball.x + 20, 52, 85)
        : clamp(ball.x + 12, 34, 72);
      const nextLanePos = moveToward(mid.lanePos, guardLane, 1.1 * dt);
      actors.opp_mid = {
        ...mid,
        x: moveToward(mid.x, desiredX, 14 * dt),
        lanePos: nextLanePos,
        lane: Math.round(nextLanePos) as CujuLane,
      };
    }

    // Opponent goalkeeper tracks the ball lane smoothly (slower than quick passes so teamwork beats keeper!)
    const keeper = actors.opp_keeper;
    const keeperTargetLane = ball.mode === 'shooting' && ball.shotByTeam === 'player'
      ? ball.targetLane
      : ball.lanePos;
    const nextKeeperLanePos = moveToward(
      keeper.lanePos,
      keeperTargetLane,
      CUJU_CONFIG.keeperLaneSpeed * dt,
    );
    actors.opp_keeper = {
      ...keeper,
      lanePos: nextKeeperLanePos,
      lane: Math.round(nextKeeperLanePos) as CujuLane,
    };

    // 3. Check if an opponent defender directly tackles the player team's ball carrier
    if (
      nextPossessionGrace <= 0 &&
      ball.mode === 'carried' &&
      ball.carrierId &&
      actors[ball.carrierId].team === 'player'
    ) {
      const activeCarrier = actors[ball.carrierId];
      for (const oppId of ['opp_striker', 'opp_mid'] as const) {
        const opp = actors[oppId];
        if (
          opp.lane === activeCarrier.lane &&
          Math.abs(opp.x - activeCarrier.x) <= CUJU_CONFIG.opponentStealRangeX
        ) {
          stolenByOpponent = true;
          ball = {
            mode: 'carried',
            x: opp.x,
            lanePos: opp.lane,
            carrierId: oppId,
            fromActorId: null,
            targetActorId: null,
            targetLane: opp.lane,
            shotByTeam: null,
          };
          nextPossessionGrace = CUJU_CONFIG.possessionGraceMs;
          break;
        }
      }
    }
  }

  // 4. Determine match status (Mercy win at target goals, goal pause, or full-time)
  let status: CujuMatchStatus = 'playing';
  let goalPauseMs = 0;

  if (
    scoredBy === 'player' &&
    playerGoals >= CUJU_CONFIG.targetGoalsForMercyWin &&
    playerGoals > opponentGoals
  ) {
    status = 'won';
  } else if (scoredBy !== null) {
    status = 'goal_pause';
    goalPauseMs = CUJU_CONFIG.goalCelebrationMs;
  } else if (nextRemaining <= 0) {
    status = playerGoals > opponentGoals ? 'won' : 'lost';
  }

  return {
    state: {
      actors,
      ball,
      playerGoals,
      opponentGoals,
      passesCompleted,
      shotsTaken,
      tacklesWon: state.tacklesWon,
      savesByKeeper,
      remainingSeconds: nextRemaining,
      goalPauseMs,
      tackleCooldownMs: nextTackleCooldown,
      possessionGraceMs: nextPossessionGrace,
      lastScorerTeam,
      status,
    },
    scoredBy,
    savedByKeeper,
    blockedByPlayerTeam,
    stolenByOpponent,
    passCompletedThisStep,
  };
}

export function calculateCujuScore(
  state: Pick<
    CujuState,
    'playerGoals' | 'opponentGoals' | 'passesCompleted' | 'tacklesWon' | 'status'
  >,
): number {
  const goals = Math.max(0, Math.floor(state.playerGoals));
  const conceded = Math.max(0, Math.floor(state.opponentGoals));
  const passes = Math.max(0, Math.floor(state.passesCompleted));
  const tackles = Math.max(0, Math.floor(state.tacklesWon));

  const goalPoints = goals * 150;
  const diffBonus = Math.max(0, goals - conceded) * 65;
  const teamworkBonus = Math.min(180, passes * 30) + Math.min(90, tackles * 30);

  if (state.status === 'won' && goals > conceded) {
    return Math.min(
      CUJU_CONFIG.maxTotalScore,
      goalPoints + diffBonus + teamworkBonus + 220,
    );
  }

  return Math.min(620, goalPoints + teamworkBonus);
}

export function evaluateCujuMatch(
  state: Pick<
    CujuState,
    'playerGoals' | 'opponentGoals' | 'passesCompleted' | 'tacklesWon' | 'status'
  >,
  virtueReward: VirtueId = CUJU_VIRTUE_REWARD,
): MiniGameResult {
  const won = state.status === 'won' && state.playerGoals > state.opponentGoals;
  const score = calculateCujuScore(state);

  return {
    miniGameId: 'cuju_ball',
    won,
    score,
    maxScore: CUJU_CONFIG.maxTotalScore,
    virtueEarned: won ? virtueReward : null,
  };
}

// ============================================================================
// Stage 4B — Local 2-Player Symmetrical 3v3 Cuju Logic
// P1 (team: 'player') controls xiao_li + AI wing teammate_top + AI keeper teammate_bot (x=6)
// P2 (team: 'opponent') controls opp_striker + AI wing opp_mid + AI keeper opp_keeper (x=94)
// ============================================================================

export type CujuPlayerSlot = 'p1' | 'p2';
export type CujuTwoPlayerWinner = 'p1' | 'p2' | 'draw';
export type CujuTwoPlayerMatchStatus = 'playing' | 'goal_pause' | 'finished';

export interface CujuTwoPlayerConfig {
  readonly matchDurationSeconds: number;
  readonly targetGoalsForMercyWin: number;
  readonly p1ShootZoneMinX: number;
  readonly p2ShootZoneMaxX: number;
  readonly captainCarrySpeed: number;
  readonly teammateCarrySpeed: number;
  readonly aiSupportSpeed: number;
  readonly ballPassSpeed: number;
  readonly ballShotSpeed: number;
  readonly keeperLaneSpeed: number;
  readonly tackleRangeX: number;
  readonly tackleCooldownMs: number;
  readonly possessionGraceMs: number;
  readonly goalCelebrationMs: number;
}

export const CUJU_TWO_PLAYER_CONFIG: CujuTwoPlayerConfig = {
  matchDurationSeconds: 60,
  targetGoalsForMercyWin: 5,
  p1ShootZoneMinX: 58,
  p2ShootZoneMaxX: 42,
  captainCarrySpeed: 26,
  teammateCarrySpeed: 23,
  aiSupportSpeed: 22,
  ballPassSpeed: 86,
  ballShotSpeed: 98,
  keeperLaneSpeed: 1.45,
  tackleRangeX: 22,
  tackleCooldownMs: 520,
  possessionGraceMs: 650,
  goalCelebrationMs: 1100,
};

export interface CujuTwoPlayerState {
  readonly actors: Readonly<Record<CujuActorId, CujuActor>>;
  readonly ball: CujuBall;
  readonly p1Goals: number;
  readonly p2Goals: number;
  readonly p1Passes: number;
  readonly p2Passes: number;
  readonly p1Shots: number;
  readonly p2Shots: number;
  readonly p1Tackles: number;
  readonly p2Tackles: number;
  readonly remainingSeconds: number;
  readonly goalPauseMs: number;
  readonly p1TackleCooldownMs: number;
  readonly p2TackleCooldownMs: number;
  readonly possessionGraceMs: number;
  readonly lastScorer: CujuPlayerSlot | null;
  readonly status: CujuTwoPlayerMatchStatus;
}

export interface CujuTwoPlayerActionResult {
  readonly state: CujuTwoPlayerState;
  readonly player: CujuPlayerSlot;
  readonly action: CujuActionFeedback;
}

export interface CujuTwoPlayerStepResult {
  readonly state: CujuTwoPlayerState;
  readonly scoredBy: CujuPlayerSlot | null;
  readonly savedByP1Keeper: boolean;
  readonly savedByP2Keeper: boolean;
  readonly passCompletedBy: CujuPlayerSlot | null;
}

export interface CujuTwoPlayerMatchResult {
  readonly winner: CujuTwoPlayerWinner;
  readonly p1Goals: number;
  readonly p2Goals: number;
  readonly p1Score: number;
  readonly p2Score: number;
  readonly p1Passes: number;
  readonly p2Passes: number;
  readonly p1Tackles: number;
  readonly p2Tackles: number;
}

function createTwoPlayerKickoffActors(kickoffPlayer: CujuPlayerSlot): Record<CujuActorId, CujuActor> {
  const p1Starts = kickoffPlayer === 'p1';
  return {
    xiao_li: {
      id: 'xiao_li',
      team: 'player',
      role: 'captain',
      x: p1Starts ? 42 : 36,
      lane: 1,
      lanePos: 1,
    },
    teammate_top: {
      id: 'teammate_top',
      team: 'player',
      role: 'teammate',
      x: 50,
      lane: 0,
      lanePos: 0,
    },
    teammate_bot: {
      id: 'teammate_bot',
      team: 'player',
      role: 'keeper',
      x: 6,
      lane: 1,
      lanePos: 1,
    },
    opp_striker: {
      id: 'opp_striker',
      team: 'opponent',
      role: 'captain',
      x: p1Starts ? 64 : 58,
      lane: 1,
      lanePos: 1,
    },
    opp_mid: {
      id: 'opp_mid',
      team: 'opponent',
      role: 'teammate',
      x: 50,
      lane: 2,
      lanePos: 2,
    },
    opp_keeper: {
      id: 'opp_keeper',
      team: 'opponent',
      role: 'keeper',
      x: 94,
      lane: 1,
      lanePos: 1,
    },
  };
}

function createTwoPlayerKickoffBall(
  actors: Readonly<Record<CujuActorId, CujuActor>>,
  kickoffPlayer: CujuPlayerSlot,
): CujuBall {
  const carrierId: CujuActorId = kickoffPlayer === 'p1' ? 'xiao_li' : 'opp_striker';
  const carrier = actors[carrierId];
  return {
    mode: 'carried',
    x: carrier.x,
    lanePos: carrier.lanePos,
    carrierId,
    fromActorId: null,
    targetActorId: null,
    targetLane: carrier.lane,
    shotByTeam: null,
  };
}

export function createInitialCujuTwoPlayerState(
  kickoffPlayer: CujuPlayerSlot = 'p1',
): CujuTwoPlayerState {
  const actors = createTwoPlayerKickoffActors(kickoffPlayer);
  return {
    actors,
    ball: createTwoPlayerKickoffBall(actors, kickoffPlayer),
    p1Goals: 0,
    p2Goals: 0,
    p1Passes: 0,
    p2Passes: 0,
    p1Shots: 0,
    p2Shots: 0,
    p1Tackles: 0,
    p2Tackles: 0,
    remainingSeconds: CUJU_TWO_PLAYER_CONFIG.matchDurationSeconds,
    goalPauseMs: 0,
    p1TackleCooldownMs: 0,
    p2TackleCooldownMs: 0,
    possessionGraceMs: CUJU_TWO_PLAYER_CONFIG.possessionGraceMs,
    lastScorer: null,
    status: 'playing',
  };
}

export function switchCujuTwoPlayerLane(
  state: CujuTwoPlayerState,
  player: CujuPlayerSlot,
  direction: 'up' | 'down' | 'cycle',
): CujuTwoPlayerState {
  if (state.status !== 'playing') {
    return state;
  }

  const captainId: CujuActorId = player === 'p1' ? 'xiao_li' : 'opp_striker';
  const current = state.actors[captainId];
  const nextLane = moveCujuLane(current.lane, direction);
  if (nextLane === current.lane) {
    return state;
  }

  const nextCaptain: CujuActor = {
    ...current,
    lane: nextLane,
    lanePos: nextLane,
  };

  const nextActors: Record<CujuActorId, CujuActor> = {
    ...state.actors,
    [captainId]: nextCaptain,
  };

  const nextBall: CujuBall =
    state.ball.mode === 'carried' && state.ball.carrierId === captainId
      ? {
          ...state.ball,
          lanePos: nextLane,
          targetLane: nextLane,
        }
      : state.ball;

  return {
    ...state,
    actors: nextActors,
    ball: nextBall,
  };
}

export function getContextualCujuTwoPlayerAction(
  state: CujuTwoPlayerState,
  player: CujuPlayerSlot,
): CujuContextualAction {
  if (state.ball.mode !== 'carried' || !state.ball.carrierId) {
    return 'tackle';
  }
  const team: CujuTeam = player === 'p1' ? 'player' : 'opponent';
  const captainId: CujuActorId = player === 'p1' ? 'xiao_li' : 'opp_striker';
  const carrier = state.actors[state.ball.carrierId];

  if (carrier.team !== team) {
    return 'tackle';
  }

  if (player === 'p1') {
    const threshold =
      carrier.id === captainId
        ? CUJU_TWO_PLAYER_CONFIG.p1ShootZoneMinX
        : CUJU_TWO_PLAYER_CONFIG.p1ShootZoneMinX - 4;
    return carrier.x >= threshold ? 'shoot' : 'pass';
  }

  const threshold =
    carrier.id === captainId
      ? CUJU_TWO_PLAYER_CONFIG.p2ShootZoneMaxX
      : CUJU_TWO_PLAYER_CONFIG.p2ShootZoneMaxX + 4;
  return carrier.x <= threshold ? 'shoot' : 'pass';
}

export function performCujuTwoPlayerAction(
  state: CujuTwoPlayerState,
  player: CujuPlayerSlot,
): CujuTwoPlayerActionResult {
  if (state.status !== 'playing' || state.ball.mode !== 'carried' || !state.ball.carrierId) {
    return { state, player, action: 'none' };
  }

  const team: CujuTeam = player === 'p1' ? 'player' : 'opponent';
  const captainId: CujuActorId = player === 'p1' ? 'xiao_li' : 'opp_striker';
  const wingId: CujuActorId = player === 'p1' ? 'teammate_top' : 'opp_mid';
  const carrier = state.actors[state.ball.carrierId];
  const shootDir = player === 'p1' ? 1 : -1;

  // Own captain carries the ball -> shoot inside zone, otherwise pass to AI wing teammate
  if (carrier.id === captainId) {
    const canShoot =
      player === 'p1'
        ? carrier.x >= CUJU_TWO_PLAYER_CONFIG.p1ShootZoneMinX
        : carrier.x <= CUJU_TWO_PLAYER_CONFIG.p2ShootZoneMaxX;

    if (canShoot) {
      return {
        state: {
          ...state,
          p1Shots: player === 'p1' ? state.p1Shots + 1 : state.p1Shots,
          p2Shots: player === 'p2' ? state.p2Shots + 1 : state.p2Shots,
          ball: {
            mode: 'shooting',
            x: carrier.x + shootDir * 2,
            lanePos: carrier.lane,
            carrierId: null,
            fromActorId: captainId,
            targetActorId: null,
            targetLane: carrier.lane,
            shotByTeam: team,
          },
        },
        player,
        action: 'shoot',
      };
    }

    const targetWing = state.actors[wingId];
    return {
      state: {
        ...state,
        ball: {
          mode: 'passing',
          x: carrier.x + shootDir * 2,
          lanePos: carrier.lane,
          carrierId: null,
          fromActorId: captainId,
          targetActorId: wingId,
          targetLane: targetWing.lane,
          shotByTeam: null,
        },
      },
      player,
      action: 'pass',
    };
  }

  // Own wing teammate carries the ball -> shoot if forward, else return pass to captain
  if (carrier.id === wingId) {
    const canShoot =
      player === 'p1'
        ? carrier.x >= CUJU_TWO_PLAYER_CONFIG.p1ShootZoneMinX - 4
        : carrier.x <= CUJU_TWO_PLAYER_CONFIG.p2ShootZoneMaxX + 4;

    if (canShoot) {
      return {
        state: {
          ...state,
          p1Shots: player === 'p1' ? state.p1Shots + 1 : state.p1Shots,
          p2Shots: player === 'p2' ? state.p2Shots + 1 : state.p2Shots,
          ball: {
            mode: 'shooting',
            x: carrier.x + shootDir * 2,
            lanePos: carrier.lane,
            carrierId: null,
            fromActorId: wingId,
            targetActorId: null,
            targetLane: carrier.lane,
            shotByTeam: team,
          },
        },
        player,
        action: 'teammate_shoot',
      };
    }

    const captain = state.actors[captainId];
    return {
      state: {
        ...state,
        ball: {
          mode: 'passing',
          x: carrier.x,
          lanePos: carrier.lane,
          carrierId: null,
          fromActorId: wingId,
          targetActorId: captainId,
          targetLane: captain.lane,
          shotByTeam: null,
        },
      },
      player,
      action: 'teammate_pass',
    };
  }

  // Opponent carries the ball -> attempt tackle if off cooldown & aligned in range
  const myCooldown = player === 'p1' ? state.p1TackleCooldownMs : state.p2TackleCooldownMs;
  if (myCooldown > 0) {
    return { state, player, action: 'none' };
  }

  const captain = state.actors[captainId];
  const captainAligned =
    captain.lane === carrier.lane &&
    Math.abs(captain.x - carrier.x) <= CUJU_TWO_PLAYER_CONFIG.tackleRangeX;

  if (captainAligned) {
    const nextCaptain: CujuActor = {
      ...captain,
      x: clamp(carrier.x - shootDir, 14, 86),
    };
    return {
      state: {
        ...state,
        actors: {
          ...state.actors,
          [captainId]: nextCaptain,
        },
        ball: {
          mode: 'carried',
          x: nextCaptain.x,
          lanePos: nextCaptain.lane,
          carrierId: captainId,
          fromActorId: null,
          targetActorId: null,
          targetLane: nextCaptain.lane,
          shotByTeam: null,
        },
        p1Tackles: player === 'p1' ? state.p1Tackles + 1 : state.p1Tackles,
        p2Tackles: player === 'p2' ? state.p2Tackles + 1 : state.p2Tackles,
        p1TackleCooldownMs:
          player === 'p1' ? CUJU_TWO_PLAYER_CONFIG.tackleCooldownMs : state.p1TackleCooldownMs,
        p2TackleCooldownMs:
          player === 'p2' ? CUJU_TWO_PLAYER_CONFIG.tackleCooldownMs : state.p2TackleCooldownMs,
        possessionGraceMs: CUJU_TWO_PLAYER_CONFIG.possessionGraceMs,
      },
      player,
      action: 'tackle_success',
    };
  }

  const wing = state.actors[wingId];
  if (wing.lane === carrier.lane && Math.abs(wing.x - carrier.x) <= 16) {
    return {
      state: {
        ...state,
        ball: {
          mode: 'carried',
          x: wing.x,
          lanePos: wing.lane,
          carrierId: wingId,
          fromActorId: null,
          targetActorId: null,
          targetLane: wing.lane,
          shotByTeam: null,
        },
        p1Tackles: player === 'p1' ? state.p1Tackles + 1 : state.p1Tackles,
        p2Tackles: player === 'p2' ? state.p2Tackles + 1 : state.p2Tackles,
        p1TackleCooldownMs:
          player === 'p1' ? CUJU_TWO_PLAYER_CONFIG.tackleCooldownMs : state.p1TackleCooldownMs,
        p2TackleCooldownMs:
          player === 'p2' ? CUJU_TWO_PLAYER_CONFIG.tackleCooldownMs : state.p2TackleCooldownMs,
        possessionGraceMs: CUJU_TWO_PLAYER_CONFIG.possessionGraceMs,
      },
      player,
      action: 'tackle_success',
    };
  }

  const missCooldown = Math.round(CUJU_TWO_PLAYER_CONFIG.tackleCooldownMs * 0.75);
  return {
    state: {
      ...state,
      p1TackleCooldownMs: player === 'p1' ? missCooldown : state.p1TackleCooldownMs,
      p2TackleCooldownMs: player === 'p2' ? missCooldown : state.p2TackleCooldownMs,
    },
    player,
    action: 'tackle_miss',
  };
}

function resolveWingOpenLane(captainLane: CujuLane, preferTop: boolean): CujuLane {
  if (preferTop) {
    return captainLane === 0 ? 2 : 0;
  }
  return captainLane === 2 ? 0 : 2;
}

export function stepCujuTwoPlayerState(
  state: CujuTwoPlayerState,
  dtSeconds: number,
): CujuTwoPlayerStepResult {
  if (state.status === 'finished') {
    return {
      state,
      scoredBy: null,
      savedByP1Keeper: false,
      savedByP2Keeper: false,
      passCompletedBy: null,
    };
  }

  const dt = Math.min(Math.max(dtSeconds, 0), 0.1);
  const dtMs = dt * 1000;

  if (state.status === 'goal_pause') {
    const nextPause = Math.max(0, state.goalPauseMs - dtMs);
    if (nextPause > 0) {
      return {
        state: { ...state, goalPauseMs: nextPause },
        scoredBy: null,
        savedByP1Keeper: false,
        savedByP2Keeper: false,
        passCompletedBy: null,
      };
    }

    const kickoffPlayer: CujuPlayerSlot = state.lastScorer === 'p1' ? 'p2' : 'p1';
    const freshActors = createTwoPlayerKickoffActors(kickoffPlayer);
    return {
      state: {
        ...state,
        actors: freshActors,
        ball: createTwoPlayerKickoffBall(freshActors, kickoffPlayer),
        goalPauseMs: 0,
        p1TackleCooldownMs: 0,
        p2TackleCooldownMs: 0,
        possessionGraceMs: CUJU_TWO_PLAYER_CONFIG.possessionGraceMs,
        status: 'playing',
      },
      scoredBy: null,
      savedByP1Keeper: false,
      savedByP2Keeper: false,
      passCompletedBy: null,
    };
  }

  const nextRemaining = Math.max(0, state.remainingSeconds - dt);
  const nextP1Cooldown = Math.max(0, state.p1TackleCooldownMs - dtMs);
  const nextP2Cooldown = Math.max(0, state.p2TackleCooldownMs - dtMs);
  let nextPossessionGrace = Math.max(0, state.possessionGraceMs - dtMs);

  const actors: Record<CujuActorId, CujuActor> = {
    xiao_li: { ...state.actors.xiao_li },
    teammate_top: { ...state.actors.teammate_top },
    teammate_bot: { ...state.actors.teammate_bot },
    opp_striker: { ...state.actors.opp_striker },
    opp_mid: { ...state.actors.opp_mid },
    opp_keeper: { ...state.actors.opp_keeper },
  };
  let ball: CujuBall = { ...state.ball };

  let p1Goals = state.p1Goals;
  let p2Goals = state.p2Goals;
  let p1Passes = state.p1Passes;
  let p2Passes = state.p2Passes;
  let p1Shots = state.p1Shots;
  let p2Shots = state.p2Shots;
  let lastScorer = state.lastScorer;
  let scoredBy: CujuPlayerSlot | null = null;
  let savedByP1Keeper = false;
  let savedByP2Keeper = false;
  let passCompletedBy: CujuPlayerSlot | null = null;

  const carrier = ball.mode === 'carried' && ball.carrierId ? actors[ball.carrierId] : null;
  const p1Attacking =
    (carrier !== null && carrier.team === 'player') ||
    (ball.mode === 'passing' &&
      ball.targetActorId !== null &&
      actors[ball.targetActorId].team === 'player') ||
    (ball.mode === 'shooting' && ball.shotByTeam === 'player');

  // 1. Update ball & active carrier movement
  if (ball.mode === 'carried' && carrier) {
    if (carrier.id === 'xiao_li') {
      const nextX = clamp(carrier.x + CUJU_TWO_PLAYER_CONFIG.captainCarrySpeed * dt, 14, 84);
      actors.xiao_li = { ...carrier, x: nextX };
      ball = { ...ball, x: nextX, lanePos: carrier.lane };
    } else if (carrier.id === 'teammate_top') {
      const nextX = clamp(carrier.x + CUJU_TWO_PLAYER_CONFIG.teammateCarrySpeed * dt, 18, 82);
      actors.teammate_top = { ...carrier, x: nextX };
      ball = { ...ball, x: nextX, lanePos: carrier.lane };
      if (nextX >= 80) {
        p1Shots += 1;
        ball = {
          mode: 'shooting',
          x: nextX + 2,
          lanePos: carrier.lane,
          carrierId: null,
          fromActorId: 'teammate_top',
          targetActorId: null,
          targetLane: carrier.lane,
          shotByTeam: 'player',
        };
      }
    } else if (carrier.id === 'opp_striker') {
      const nextX = clamp(carrier.x - CUJU_TWO_PLAYER_CONFIG.captainCarrySpeed * dt, 16, 86);
      actors.opp_striker = { ...carrier, x: nextX };
      ball = { ...ball, x: nextX, lanePos: carrier.lane };
    } else if (carrier.id === 'opp_mid') {
      const nextX = clamp(carrier.x - CUJU_TWO_PLAYER_CONFIG.teammateCarrySpeed * dt, 18, 82);
      actors.opp_mid = { ...carrier, x: nextX };
      ball = { ...ball, x: nextX, lanePos: carrier.lane };
      if (nextX <= 20) {
        p2Shots += 1;
        ball = {
          mode: 'shooting',
          x: nextX - 2,
          lanePos: carrier.lane,
          carrierId: null,
          fromActorId: 'opp_mid',
          targetActorId: null,
          targetLane: carrier.lane,
          shotByTeam: 'opponent',
        };
      }
    }
  } else if (ball.mode === 'passing' && ball.targetActorId) {
    const target = actors[ball.targetActorId];
    const dx = target.x - ball.x;
    const dy = target.lane - ball.lanePos;
    const dist = Math.hypot(dx, dy * 18);
    const step = CUJU_TWO_PLAYER_CONFIG.ballPassSpeed * dt;

    if (dist <= step + 2) {
      ball = {
        mode: 'carried',
        x: target.x,
        lanePos: target.lane,
        carrierId: target.id,
        fromActorId: null,
        targetActorId: null,
        targetLane: target.lane,
        shotByTeam: null,
      };
      nextPossessionGrace = CUJU_TWO_PLAYER_CONFIG.possessionGraceMs;
      if (target.team === 'player') {
        p1Passes += 1;
        passCompletedBy = 'p1';
      } else {
        p2Passes += 1;
        passCompletedBy = 'p2';
      }
    } else {
      const ratio = step / dist;
      ball = {
        ...ball,
        x: ball.x + dx * ratio,
        lanePos: clamp(ball.lanePos + dy * ratio, 0, 2),
      };
    }
  } else if (ball.mode === 'shooting' && ball.shotByTeam) {
    const direction = ball.shotByTeam === 'player' ? 1 : -1;
    const nextX = ball.x + direction * CUJU_TWO_PLAYER_CONFIG.ballShotSpeed * dt;
    const nextLanePos = moveToward(ball.lanePos, ball.targetLane, 4 * dt);

    if (ball.shotByTeam === 'player' && nextX >= 93) {
      const p2Keeper = actors.opp_keeper;
      const blocked = Math.abs(p2Keeper.lanePos - ball.targetLane) <= 0.42;
      if (blocked) {
        savedByP2Keeper = true;
        actors.opp_striker = {
          ...actors.opp_striker,
          x: 72,
          lane: p2Keeper.lane,
          lanePos: p2Keeper.lane,
        };
        ball = {
          mode: 'carried',
          x: 72,
          lanePos: p2Keeper.lane,
          carrierId: 'opp_striker',
          fromActorId: null,
          targetActorId: null,
          targetLane: p2Keeper.lane,
          shotByTeam: null,
        };
        nextPossessionGrace = CUJU_TWO_PLAYER_CONFIG.possessionGraceMs;
      } else {
        p1Goals += 1;
        scoredBy = 'p1';
        lastScorer = 'p1';
        ball = { ...ball, x: 98, lanePos: ball.targetLane };
      }
    } else if (ball.shotByTeam === 'opponent' && nextX <= 7) {
      const p1Keeper = actors.teammate_bot;
      const blocked = Math.abs(p1Keeper.lanePos - ball.targetLane) <= 0.42;
      if (blocked) {
        savedByP1Keeper = true;
        actors.xiao_li = {
          ...actors.xiao_li,
          x: 28,
          lane: p1Keeper.lane,
          lanePos: p1Keeper.lane,
        };
        ball = {
          mode: 'carried',
          x: 28,
          lanePos: p1Keeper.lane,
          carrierId: 'xiao_li',
          fromActorId: null,
          targetActorId: null,
          targetLane: p1Keeper.lane,
          shotByTeam: null,
        };
        nextPossessionGrace = CUJU_TWO_PLAYER_CONFIG.possessionGraceMs;
      } else {
        p2Goals += 1;
        scoredBy = 'p2';
        lastScorer = 'p2';
        ball = { ...ball, x: 2, lanePos: ball.targetLane };
      }
    } else {
      ball = { ...ball, x: nextX, lanePos: nextLanePos };
    }
  }

  // 2. Update off-ball actors & symmetrical AI keepers
  if (!scoredBy) {
    if (ball.carrierId !== 'xiao_li') {
      const targetX = p1Attacking
        ? clamp(ball.x - 10, 22, 74)
        : clamp(ball.x - 10, 18, 72);
      actors.xiao_li = {
        ...actors.xiao_li,
        x: moveToward(actors.xiao_li.x, targetX, CUJU_TWO_PLAYER_CONFIG.aiSupportSpeed * dt),
      };
    }

    if (ball.carrierId !== 'opp_striker') {
      const targetX = !p1Attacking
        ? clamp(ball.x + 10, 26, 78)
        : clamp(ball.x + 10, 28, 82);
      actors.opp_striker = {
        ...actors.opp_striker,
        x: moveToward(actors.opp_striker.x, targetX, CUJU_TWO_PLAYER_CONFIG.aiSupportSpeed * dt),
      };
    }

    // P1 AI wing spreads away from P1 captain's lane
    if (ball.carrierId !== 'teammate_top') {
      const desiredLane = resolveWingOpenLane(actors.xiao_li.lane, true);
      const desiredX = p1Attacking
        ? clamp(ball.x + 14, 34, 78)
        : clamp(ball.x - 6, 22, 62);
      const nextLanePos = moveToward(actors.teammate_top.lanePos, desiredLane, 3.0 * dt);
      actors.teammate_top = {
        ...actors.teammate_top,
        x: moveToward(actors.teammate_top.x, desiredX, CUJU_TWO_PLAYER_CONFIG.aiSupportSpeed * dt),
        lanePos: nextLanePos,
        lane: Math.round(nextLanePos) as CujuLane,
      };
    }

    // P2 AI wing spreads away from P2 captain's lane
    if (ball.carrierId !== 'opp_mid') {
      const desiredLane = resolveWingOpenLane(actors.opp_striker.lane, false);
      const desiredX = !p1Attacking
        ? clamp(ball.x - 14, 22, 66)
        : clamp(ball.x + 6, 38, 78);
      const nextLanePos = moveToward(actors.opp_mid.lanePos, desiredLane, 3.0 * dt);
      actors.opp_mid = {
        ...actors.opp_mid,
        x: moveToward(actors.opp_mid.x, desiredX, CUJU_TWO_PLAYER_CONFIG.aiSupportSpeed * dt),
        lanePos: nextLanePos,
        lane: Math.round(nextLanePos) as CujuLane,
      };
    }

    // Symmetrical AI keepers at x=6 (P1) and x=94 (P2)
    const p1KeeperTarget =
      ball.mode === 'shooting' && ball.shotByTeam === 'opponent'
        ? ball.targetLane
        : ball.lanePos;
    const nextP1KeeperLane = moveToward(
      actors.teammate_bot.lanePos,
      p1KeeperTarget,
      CUJU_TWO_PLAYER_CONFIG.keeperLaneSpeed * dt,
    );
    actors.teammate_bot = {
      ...actors.teammate_bot,
      x: 6,
      lanePos: nextP1KeeperLane,
      lane: Math.round(nextP1KeeperLane) as CujuLane,
    };

    const p2KeeperTarget =
      ball.mode === 'shooting' && ball.shotByTeam === 'player'
        ? ball.targetLane
        : ball.lanePos;
    const nextP2KeeperLane = moveToward(
      actors.opp_keeper.lanePos,
      p2KeeperTarget,
      CUJU_TWO_PLAYER_CONFIG.keeperLaneSpeed * dt,
    );
    actors.opp_keeper = {
      ...actors.opp_keeper,
      x: 94,
      lanePos: nextP2KeeperLane,
      lane: Math.round(nextP2KeeperLane) as CujuLane,
    };
  }

  // 3. Determine match status (Mercy win for either player at 5 goals, goal pause, or full-time)
  let status: CujuTwoPlayerMatchStatus = 'playing';
  let goalPauseMs = 0;

  if (
    (scoredBy === 'p1' &&
      p1Goals >= CUJU_TWO_PLAYER_CONFIG.targetGoalsForMercyWin &&
      p1Goals > p2Goals) ||
    (scoredBy === 'p2' &&
      p2Goals >= CUJU_TWO_PLAYER_CONFIG.targetGoalsForMercyWin &&
      p2Goals > p1Goals)
  ) {
    status = 'finished';
  } else if (scoredBy !== null) {
    status = 'goal_pause';
    goalPauseMs = CUJU_TWO_PLAYER_CONFIG.goalCelebrationMs;
  } else if (nextRemaining <= 0) {
    status = 'finished';
  }

  return {
    state: {
      actors,
      ball,
      p1Goals,
      p2Goals,
      p1Passes,
      p2Passes,
      p1Shots,
      p2Shots,
      p1Tackles: state.p1Tackles,
      p2Tackles: state.p2Tackles,
      remainingSeconds: nextRemaining,
      goalPauseMs,
      p1TackleCooldownMs: nextP1Cooldown,
      p2TackleCooldownMs: nextP2Cooldown,
      possessionGraceMs: nextPossessionGrace,
      lastScorer,
      status,
    },
    scoredBy,
    savedByP1Keeper,
    savedByP2Keeper,
    passCompletedBy,
  };
}

export function evaluateCujuTwoPlayerMatch(
  state: Pick<
    CujuTwoPlayerState,
    'p1Goals' | 'p2Goals' | 'p1Passes' | 'p2Passes' | 'p1Tackles' | 'p2Tackles'
  >,
): CujuTwoPlayerMatchResult {
  const p1Goals = Math.max(0, Math.floor(state.p1Goals));
  const p2Goals = Math.max(0, Math.floor(state.p2Goals));
  const p1Passes = Math.max(0, Math.floor(state.p1Passes));
  const p2Passes = Math.max(0, Math.floor(state.p2Passes));
  const p1Tackles = Math.max(0, Math.floor(state.p1Tackles));
  const p2Tackles = Math.max(0, Math.floor(state.p2Tackles));

  let winner: CujuTwoPlayerWinner = 'draw';
  if (p1Goals > p2Goals) {
    winner = 'p1';
  } else if (p2Goals > p1Goals) {
    winner = 'p2';
  }

  const p1Score = Math.min(
    CUJU_CONFIG.maxTotalScore,
    p1Goals * 150 + Math.min(180, p1Passes * 30) + Math.min(90, p1Tackles * 30) + (winner === 'p1' ? 200 : 0),
  );
  const p2Score = Math.min(
    CUJU_CONFIG.maxTotalScore,
    p2Goals * 150 + Math.min(180, p2Passes * 30) + Math.min(90, p2Tackles * 30) + (winner === 'p2' ? 200 : 0),
  );

  return {
    winner,
    p1Goals,
    p2Goals,
    p1Score,
    p2Score,
    p1Passes,
    p2Passes,
    p1Tackles,
    p2Tackles,
  };
}
