/**
 * Pure TypeScript combat, Harmony (Wu Chang) meter, AI pacing, anti-spam counter,
 * anti-stunlock, player i-frames, and round outcome logic for the Final Boss 1v1
 * Honor Duel ("Uji Tanding Kehormatan") against Rival Natan.
 *
 * Tuned for a fun, fair "Normal / Seru" arcade challenge:
 * - Bar Harmoni Wu Chang pacing preserved (+3%/quiz max 15%, +3% J, +6% K, +10% L/S guard).
 * - Rival Natan HP = 120 (slightly thicker than Xiao Li's 100), -35%..-40% damage,
 *   0.9-1.2s recovery windows after attacks/combos, ~20% anti-spam counter chance,
 *   0.48s Shadow Dash telegraph, and mild +10% Phase 2 scaling (<50% HP).
 * - Xiao Li gets ~0.5s invulnerability frames (i-frames) after heavy/combo hits
 *   or corner hits to prevent unfair corner stunlocks.
 */

export const PLAYER_MAX_HP = 100;
/** Rival Natan HP = 120 (modestly thicker than Xiao Li for a fair, fun duel). */
export const BOSS_MAX_HP = 120;
/** Legacy alias preserved for readability (equals player baseline HP). */
export const BOSS_DUEL_MAX_HP = PLAYER_MAX_HP;

export const BOSS_DUEL_ROUND_SECONDS = 99;
export const BOSS_DUEL_HARMONY_MAX = 100;

/**
 * Modest starting bonus from Dragon Gate Quiz: +3% per correct answer (max 15% at 5/5).
 * Preserved pacing: starts low so players actively fight & guard to fill Harmony.
 */
export const HARMONY_BONUS_PER_QUIZ_POINT = 3;
export const MAX_QUIZ_BONUS_POINTS = 5;

/** Perisai Li (L/S) mitigates 80% of incoming damage and is the main Harmony generator. */
export const GUARD_DAMAGE_REDUCTION = 0.8;
export const GUARD_HARMONY_GAIN = 10;

/** Clear 0.48-second (0.45-0.5s) visual telegraph aura before Rival Natan launches Shadow Dash. */
export const SHADOW_DASH_TELEGRAPH_MS = 480;

/** Rival Natan enters a mild Phase 2 below 50% HP (+10% speed & +10% damage). */
export const BOSS_PHASE2_HP_RATIO = 0.5;
export const BOSS_PHASE2_DAMAGE_MULTIPLIER = 1.1;

/** Anti-spam (~20% chance), anti-stunlock, and Xiao Li post-hit i-frames (~0.5s). */
export const LIGHT_SPAM_THRESHOLD = 3;
export const BOSS_ANTI_SPAM_COUNTER_CHANCE = 0.2;
export const BOSS_STUNLOCK_HIT_LIMIT = 3;
export const BOSS_CORNER_STUNLOCK_HIT_LIMIT = 2;
export const BOSS_ANTI_STUNLOCK_INVULN_MS = 480;
export const PLAYER_POST_HIT_IFRAMES_MS = 520;
export const ARENA_CORNER_MARGIN = 56;

/** Side-view 2D tournament arena geometry (640x360 pixel canvas). */
export const ARENA_LEFT_X = 68;
export const ARENA_RIGHT_X = 572;
export const ARENA_GROUND_Y = 270;
export const PLAYER_START_X = 186;
export const BOSS_START_X = 454;

/** Responsive arcade movement & jump physics constants. */
export const PLAYER_MOVE_SPEED = 192;
export const PLAYER_AIR_MOVE_SPEED = 170;
export const PLAYER_JUMP_VELOCITY = -368;
export const FIGHTER_GRAVITY = 940;
export const COMBO_CHAIN_WINDOW_MS = 460;
export const INPUT_BUFFER_WINDOW_MS = 280;

export type PlayerAttackId = 'combo1' | 'combo2' | 'combo3' | 'heavy' | 'ultimate';
export type BossAttackId =
  | 'quick'
  | 'combo_3hit'
  | 'heavy_breaker'
  | 'shadow_dash'
  | 'counter_strike';
export type XiushenChoiceId = 'invite_xiushen' | 'conquer_ego';

export type DuelOutcome =
  | 'ongoing'
  | 'player_ko'
  | 'boss_ko'
  | 'time_player_win'
  | 'time_boss_win';

export interface PlayerAttackSpec {
  readonly id: PlayerAttackId;
  readonly startupMs: number;
  readonly activeMs: number;
  readonly recoveryMs: number;
  readonly damage: number;
  readonly range: number;
  readonly knockback: number;
  readonly harmonyOnHit: number;
  readonly harmonyOnBlocked: number;
  readonly guardChipRatio: number;
  readonly breaksGuard: boolean;
  readonly isHeavyFeedback: boolean;
}

export const PLAYER_ATTACK_SPECS: Readonly<Record<PlayerAttackId, PlayerAttackSpec>> = {
  combo1: {
    id: 'combo1',
    startupMs: 65,
    activeMs: 105,
    recoveryMs: 155,
    damage: 5,
    range: 68,
    knockback: 42,
    harmonyOnHit: 3,
    harmonyOnBlocked: 1,
    guardChipRatio: 0.3,
    breaksGuard: false,
    isHeavyFeedback: false,
  },
  combo2: {
    id: 'combo2',
    startupMs: 65,
    activeMs: 105,
    recoveryMs: 165,
    damage: 6,
    range: 74,
    knockback: 54,
    harmonyOnHit: 3,
    harmonyOnBlocked: 1,
    guardChipRatio: 0.3,
    breaksGuard: false,
    isHeavyFeedback: false,
  },
  combo3: {
    id: 'combo3',
    startupMs: 85,
    activeMs: 125,
    recoveryMs: 225,
    damage: 8,
    range: 82,
    knockback: 124,
    harmonyOnHit: 3,
    harmonyOnBlocked: 1,
    guardChipRatio: 0.35,
    breaksGuard: false,
    isHeavyFeedback: true,
  },
  heavy: {
    id: 'heavy',
    startupMs: 145,
    activeMs: 130,
    recoveryMs: 275,
    damage: 13,
    range: 88,
    knockback: 168,
    harmonyOnHit: 6,
    harmonyOnBlocked: 2,
    guardChipRatio: 0.45,
    breaksGuard: false,
    isHeavyFeedback: true,
  },
  ultimate: {
    id: 'ultimate',
    startupMs: 480,
    activeMs: 220,
    recoveryMs: 250,
    damage: 32,
    range: 196,
    knockback: 220,
    harmonyOnHit: 0,
    harmonyOnBlocked: 0,
    guardChipRatio: 0.78,
    breaksGuard: true,
    isHeavyFeedback: true,
  },
};

export interface BossAttackSpec {
  readonly id: BossAttackId;
  readonly telegraphMs: number;
  readonly activeMs: number;
  readonly recoveryMsPhase1: number;
  readonly recoveryMsPhase2: number;
  readonly baseDamage: number;
  readonly maxHits: 1 | 2 | 3;
  readonly range: number;
  readonly knockback: number;
  readonly dashSpeed: number;
  /** Maximum height above ground (px) hit by this move — jumping clears Shadow Dash! */
  readonly maxHitHeight: number;
  readonly harmonyOnPlayerBlock: number;
  readonly isHeavyFeedback: boolean;
}

export const BOSS_ATTACK_SPECS: Readonly<Record<BossAttackId, BossAttackSpec>> = {
  quick: {
    id: 'quick',
    telegraphMs: 155,
    activeMs: 100,
    recoveryMsPhase1: 920,
    recoveryMsPhase2: 860,
    baseDamage: 5, // -37.5% from 8
    maxHits: 1,
    range: 68,
    knockback: 68,
    dashSpeed: 32,
    maxHitHeight: 58,
    harmonyOnPlayerBlock: GUARD_HARMONY_GAIN,
    isHeavyFeedback: false,
  },
  combo_3hit: {
    id: 'combo_3hit',
    telegraphMs: 185,
    activeMs: 370,
    recoveryMsPhase1: 1120,
    recoveryMsPhase2: 980,
    baseDamage: 4, // -33% per hit from 6 (reduced burst, clear counter opening after)
    maxHits: 3,
    range: 74,
    knockback: 96,
    dashSpeed: 54,
    maxHitHeight: 58,
    harmonyOnPlayerBlock: GUARD_HARMONY_GAIN,
    isHeavyFeedback: false,
  },
  heavy_breaker: {
    id: 'heavy_breaker',
    telegraphMs: 290,
    activeMs: 140,
    recoveryMsPhase1: 1150,
    recoveryMsPhase2: 1020,
    baseDamage: 8, // -38.5% from 13
    maxHits: 1,
    range: 90,
    knockback: 138,
    dashSpeed: 175,
    maxHitHeight: 54,
    harmonyOnPlayerBlock: GUARD_HARMONY_GAIN,
    isHeavyFeedback: true,
  },
  shadow_dash: {
    id: 'shadow_dash',
    telegraphMs: SHADOW_DASH_TELEGRAPH_MS, // 480ms (0.45-0.5s clear reaction window)
    activeMs: 315,
    recoveryMsPhase1: 1180,
    recoveryMsPhase2: 1020,
    baseDamage: 9, // -40% from 15
    maxHits: 1,
    range: 62,
    knockback: 145,
    dashSpeed: 445,
    maxHitHeight: 38,
    harmonyOnPlayerBlock: GUARD_HARMONY_GAIN,
    isHeavyFeedback: true,
  },
  counter_strike: {
    id: 'counter_strike',
    telegraphMs: 160,
    activeMs: 105,
    recoveryMsPhase1: 950,
    recoveryMsPhase2: 880,
    baseDamage: 6, // -40% from 10
    maxHits: 1,
    range: 74,
    knockback: 108,
    dashSpeed: 64,
    maxHitHeight: 58,
    harmonyOnPlayerBlock: GUARD_HARMONY_GAIN,
    isHeavyFeedback: true,
  },
};

export interface BossPhaseTuning {
  readonly isPhaseTwo: boolean;
  readonly moveSpeed: number;
  readonly decisionMinMs: number;
  readonly decisionMaxMs: number;
  readonly shadowDashCooldownMs: number;
  readonly guardDurationMs: number;
  readonly damageMultiplier: number;
  readonly dashFollowupChance: number;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.max(min, Math.min(max, value));
}

/**
 * Converts saved Dragon Gate Quiz score (0..5) into Xiao Li's initial Bar Harmoni Wu Chang.
 * Each correct quiz answer grants +3% starting Harmony (max 15% at 5/5, 0% if none).
 */
export function computeInitialHarmonyFromQuizScore(quizScore: number): number {
  const safeScore = clampNumber(
    Number.isFinite(quizScore) ? Math.floor(quizScore) : 0,
    0,
    MAX_QUIZ_BONUS_POINTS,
  );
  return clampNumber(safeScore * HARMONY_BONUS_PER_QUIZ_POINT, 0, BOSS_DUEL_HARMONY_MAX);
}

export function addHarmony(currentHarmony: number, delta: number): number {
  return clampNumber(currentHarmony + delta, 0, BOSS_DUEL_HARMONY_MAX);
}

export function canActivateUltimate(harmony: number): boolean {
  return harmony >= BOSS_DUEL_HARMONY_MAX;
}

export function isBossPhaseTwo(
  bossHp: number,
  maxHp: number = BOSS_MAX_HP,
): boolean {
  return bossHp > 0 && bossHp < maxHp * BOSS_PHASE2_HP_RATIO;
}

export function getBossPhaseTuning(
  bossHp: number,
  maxHp: number = BOSS_MAX_HP,
): BossPhaseTuning {
  const phaseTwo = isBossPhaseTwo(bossHp, maxHp);
  if (phaseTwo) {
    return {
      isPhaseTwo: true,
      moveSpeed: 150, // ~+10% faster than Phase 1
      decisionMinMs: 360,
      decisionMaxMs: 580,
      shadowDashCooldownMs: 3900,
      guardDurationMs: 400,
      damageMultiplier: BOSS_PHASE2_DAMAGE_MULTIPLIER, // +10%
      dashFollowupChance: 0.25,
    };
  }
  return {
    isPhaseTwo: false,
    moveSpeed: 136,
    decisionMinMs: 440,
    decisionMaxMs: 700,
    shadowDashCooldownMs: 4600,
    guardDurationMs: 420,
    damageMultiplier: 1,
    dashFollowupChance: 0,
  };
}

/**
 * Computes Rival Natan's attack damage for the current phase (+10% mild boost in Phase 2).
 */
export function computeBossAttackDamage(
  attackId: BossAttackId,
  bossHp: number,
  maxHp: number = BOSS_MAX_HP,
): number {
  const base = BOSS_ATTACK_SPECS[attackId].baseDamage;
  const mult = isBossPhaseTwo(bossHp, maxHp) ? BOSS_PHASE2_DAMAGE_MULTIPLIER : 1;
  return Math.round(base * mult);
}

export interface DamageToPlayerResult {
  readonly finalDamage: number;
  readonly harmonyGain: number;
  readonly blocked: boolean;
  readonly knockbackFactor: number;
}

/**
 * Resolves damage taken by Xiao Li from Rival Natan.
 * Holding Perisai Li (L or S) reduces damage by 80% and grants +10% Bar Harmoni Wu Chang.
 */
export function computeIncomingDamageToPlayer(
  rawDamage: number,
  isPlayerGuarding: boolean,
  attackId: BossAttackId,
): DamageToPlayerResult {
  const safeRaw = Math.max(1, Math.round(rawDamage));
  const spec = BOSS_ATTACK_SPECS[attackId];

  if (isPlayerGuarding) {
    const mitigated = Math.max(1, Math.round(safeRaw * (1 - GUARD_DAMAGE_REDUCTION)));
    return {
      finalDamage: mitigated,
      harmonyGain: spec.harmonyOnPlayerBlock,
      blocked: true,
      knockbackFactor: 0.24,
    };
  }

  return {
    finalDamage: safeRaw,
    harmonyGain: 2,
    blocked: false,
    knockbackFactor: 1,
  };
}

export interface DamageToBossResult {
  readonly finalDamage: number;
  readonly harmonyGain: number;
  readonly blocked: boolean;
  readonly guardBroken: boolean;
  readonly knockback: number;
}

/**
 * Resolves damage dealt by Xiao Li's Wu Chang martial strikes to Rival Natan.
 */
export function computeIncomingDamageToBoss(
  attackId: PlayerAttackId,
  isBossGuarding: boolean,
): DamageToBossResult {
  const spec = PLAYER_ATTACK_SPECS[attackId];
  if (isBossGuarding) {
    const chip = Math.max(1, Math.round(spec.damage * spec.guardChipRatio));
    return {
      finalDamage: chip,
      harmonyGain: spec.harmonyOnBlocked,
      blocked: !spec.breaksGuard,
      guardBroken: spec.breaksGuard,
      knockback: spec.breaksGuard ? spec.knockback : Math.round(spec.knockback * 0.45),
    };
  }

  return {
    finalDamage: spec.damage,
    harmonyGain: spec.harmonyOnHit,
    blocked: false,
    guardBroken: false,
    knockback: spec.knockback,
  };
}

/**
 * Light anti-spam guard & counter trigger when Xiao Li spams J repeatedly (3+ times).
 * Kept around ~20% probability so player's J-J-J combos and K strikes feel rewarding and reliable.
 */
export function shouldBossAntiSpamCounter(
  consecutiveLightCount: number,
  isPhaseTwo: boolean,
  roll: number,
): boolean {
  if (consecutiveLightCount < LIGHT_SPAM_THRESHOLD) {
    return false;
  }
  const chance = isPhaseTwo
    ? BOSS_ANTI_SPAM_COUNTER_CHANCE + 0.02
    : BOSS_ANTI_SPAM_COUNTER_CHANCE;
  return clampNumber(roll, 0, 0.9999) < chance;
}

export function isNearArenaCorner(x: number): boolean {
  return (
    x <= ARENA_LEFT_X + ARENA_CORNER_MARGIN ||
    x >= ARENA_RIGHT_X - ARENA_CORNER_MARGIN
  );
}

export function isBossNearCorner(bossX: number): boolean {
  return isNearArenaCorner(bossX);
}

/**
 * Determines whether Natan should trigger an anti-stunlock break (brief invulnerability +
 * corner escape) after absorbing a full 3-hit combo or corner knockback pressure.
 */
export function shouldBossTriggerAntiStunlock(params: {
  readonly consecutiveHitsTaken: number;
  readonly attackId: PlayerAttackId;
  readonly bossX: number;
}): boolean {
  if (params.attackId === 'combo3') {
    return true;
  }
  if (params.consecutiveHitsTaken >= BOSS_STUNLOCK_HIT_LIMIT) {
    return true;
  }
  const nearCorner = isBossNearCorner(params.bossX);
  if (
    nearCorner &&
    (params.consecutiveHitsTaken >= BOSS_CORNER_STUNLOCK_HIT_LIMIT ||
      params.attackId === 'heavy' ||
      params.attackId === 'ultimate')
  ) {
    return true;
  }
  return false;
}

/**
 * Grants Xiao Li ~0.5s invulnerability frames (i-frames) after taking a heavy strike,
 * combo finisher/multi-hit, or any unblocked corner hit so the player cannot be corner-stunlocked.
 */
export function shouldGrantPlayerPostHitIframes(params: {
  readonly attackId: BossAttackId;
  readonly isComboFinisher: boolean;
  readonly consecutiveUnblockedHits: number;
  readonly playerX: number;
}): boolean {
  const spec = BOSS_ATTACK_SPECS[params.attackId];
  if (spec.isHeavyFeedback || params.isComboFinisher) {
    return true;
  }
  if (params.consecutiveUnblockedHits >= 2) {
    return true;
  }
  return isNearArenaCorner(params.playerX);
}

export function evaluateDuelOutcome(
  playerHp: number,
  bossHp: number,
  timeRemainingSeconds: number,
  playerMaxHp: number = PLAYER_MAX_HP,
  bossMaxHp: number = BOSS_MAX_HP,
): DuelOutcome {
  if (bossHp <= 0) {
    return 'boss_ko';
  }
  if (playerHp <= 0) {
    return 'player_ko';
  }
  if (timeRemainingSeconds <= 0) {
    const playerRatio = playerHp / Math.max(1, playerMaxHp);
    const bossRatio = bossHp / Math.max(1, bossMaxHp);
    return playerRatio >= bossRatio ? 'time_player_win' : 'time_boss_win';
  }
  return 'ongoing';
}

export type BossAiIntent =
  | 'approach'
  | 'retreat'
  | 'guard'
  | 'quick'
  | 'combo_3hit'
  | 'heavy_breaker'
  | 'shadow_dash';

export interface BossAiContext {
  readonly distance: number;
  readonly bossHp: number;
  readonly bossMaxHp?: number;
  readonly playerAttacking: boolean;
  readonly shadowDashReady: boolean;
  /** Uniform random value in [0, 1) */
  readonly roll: number;
}

/**
 * Fun, fair "Normal / Seru" AI decision tree for Rival Natan.
 * Mixes readable spacing, occasional guard (~18%), varied combos, heavy gap-breakers,
 * and telegraphed Shadow Dashes while giving casual players clear counter windows.
 */
export function selectBossAiIntent(ctx: BossAiContext): BossAiIntent {
  const phaseTwo = isBossPhaseTwo(ctx.bossHp, ctx.bossMaxHp ?? BOSS_MAX_HP);
  const r = clampNumber(ctx.roll, 0, 0.9999);

  // Close range (<= 82px)
  if (ctx.distance <= 82) {
    if (ctx.playerAttacking && r < (phaseTwo ? 0.22 : 0.18)) {
      return 'guard';
    }
    if (r < (phaseTwo ? 0.34 : 0.3)) {
      return 'combo_3hit';
    }
    if (r < (phaseTwo ? 0.62 : 0.6)) {
      return 'quick';
    }
    if (r < (phaseTwo ? 0.78 : 0.74)) {
      return 'heavy_breaker';
    }
    if (r < 0.88) {
      return 'retreat';
    }
    return 'guard';
  }

  // Mid range (82..195px)
  if (ctx.distance <= 195) {
    if (ctx.shadowDashReady && r < (phaseTwo ? 0.42 : 0.34)) {
      return 'shadow_dash';
    }
    if (ctx.distance <= 125 && r < (phaseTwo ? 0.64 : 0.56)) {
      return 'heavy_breaker';
    }
    if (r < 0.88) {
      return 'approach';
    }
    return 'retreat';
  }

  // Far range (> 195px)
  if (ctx.shadowDashReady && r < (phaseTwo ? 0.56 : 0.46)) {
    return 'shadow_dash';
  }
  return 'approach';
}

export function getNextComboAttack(
  currentStep: 0 | 1 | 2 | 3,
  withinChainWindow: boolean,
): PlayerAttackId {
  if (!withinChainWindow || currentStep === 0 || currentStep === 3) {
    return 'combo1';
  }
  return currentStep === 1 ? 'combo2' : 'combo3';
}
