import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, NAGA_PALETTE, SCENE_KEYS } from '../game/config.js';
import {
  GAME_EVENTS,
  REGISTRY_KEYS,
  getAudioManager,
  getProgressStore,
} from '../game/gameState.js';
import {
  ANIM_KEYS,
  SHEET_KEYS,
  TEXTURE_KEYS,
} from '../game/textures/textureKeys.js';
import { createPixelPanelGraphics } from '../game/ui/pixelUi.js';
import { VIRTUE_DEFINITIONS, VIRTUE_ORDER } from '../game/virtues.js';
import { ID_TEXT } from '../i18n/id.js';
import {
  ARENA_GROUND_Y,
  ARENA_LEFT_X,
  ARENA_RIGHT_X,
  BOSS_ANTI_STUNLOCK_INVULN_MS,
  BOSS_ATTACK_SPECS,
  BOSS_DUEL_HARMONY_MAX,
  BOSS_DUEL_ROUND_SECONDS,
  BOSS_MAX_HP,
  BOSS_START_X,
  COMBO_CHAIN_WINDOW_MS,
  FIGHTER_GRAVITY,
  INPUT_BUFFER_WINDOW_MS,
  PLAYER_AIR_MOVE_SPEED,
  PLAYER_ATTACK_SPECS,
  PLAYER_JUMP_VELOCITY,
  PLAYER_MAX_HP,
  PLAYER_MOVE_SPEED,
  PLAYER_POST_HIT_IFRAMES_MS,
  PLAYER_START_X,
  addHarmony,
  canActivateUltimate,
  clampNumber,
  computeBossAttackDamage,
  computeIncomingDamageToBoss,
  computeIncomingDamageToPlayer,
  computeInitialHarmonyFromQuizScore,
  evaluateDuelOutcome,
  getBossPhaseTuning,
  getNextComboAttack,
  isBossNearCorner,
  isBossPhaseTwo,
  selectBossAiIntent,
  shouldBossAntiSpamCounter,
  shouldBossTriggerAntiStunlock,
  shouldGrantPlayerPostHitIframes,
  type BossAttackId,
  type DuelOutcome,
  type PlayerAttackId,
  type XiushenChoiceId,
} from '../minigames/bossDuel/bossDuelLogic.js';

export interface BossDuelSceneData {
  readonly quizScore?: number;
  readonly rivalId?: 'rival_natan';
  readonly nextSceneKey?: string;
  readonly skipControlsGuide?: boolean;
}

type DuelScenePhase =
  | 'controls_guide'
  | 'intro'
  | 'fighting'
  | 'ko_slowmo'
  | 'defeat_modal'
  | 'xiushen_choice'
  | 'post_duel_dialogue'
  | 'transitioning';

type PlayerActionState = 'idle' | 'move' | 'guard' | 'attack' | 'hitstun';
type BossActionState =
  | 'idle'
  | 'approach'
  | 'retreat'
  | 'guard'
  | 'evade'
  | 'telegraph'
  | 'attack'
  | 'recovery'
  | 'hitstun'
  | 'kneeling';

interface SparkParticle {
  readonly obj: Phaser.GameObjects.Rectangle;
  vx: number;
  vy: number;
  lifeMs: number;
  maxLifeMs: number;
}

interface WaterfallMistDrop {
  readonly rect: Phaser.GameObjects.Rectangle;
  readonly speed: number;
  readonly baseX: number;
}

interface ResolutionDialogueSlide {
  readonly speakerName: string;
  readonly portraitKey: string;
  readonly accentHex: string;
  readonly borderColor: number;
  readonly body: string;
}

interface XiushenChoiceButton {
  readonly id: XiushenChoiceId;
  readonly bg: Phaser.GameObjects.Rectangle;
  readonly label: Phaser.GameObjects.Text;
}

interface DuelKeyMap {
  readonly a: Phaser.Input.Keyboard.Key;
  readonly d: Phaser.Input.Keyboard.Key;
  readonly w: Phaser.Input.Keyboard.Key;
  readonly s: Phaser.Input.Keyboard.Key;
  readonly j: Phaser.Input.Keyboard.Key;
  readonly k: Phaser.Input.Keyboard.Key;
  readonly l: Phaser.Input.Keyboard.Key;
  readonly space: Phaser.Input.Keyboard.Key;
  readonly left: Phaser.Input.Keyboard.Key;
  readonly right: Phaser.Input.Keyboard.Key;
  readonly up: Phaser.Input.Keyboard.Key;
  readonly down: Phaser.Input.Keyboard.Key;
}

const HP_BAR_WIDTH = 262;
const HP_BAR_HEIGHT = 15;
const HARMONY_BAR_WIDTH = 414;
const HARMONY_BAR_HEIGHT = 12;
const CONTROLS_GUIDE_INPUT_GUARD_MS = 400;

export class BossDuelScene extends Phaser.Scene {
  // Incoming launch config
  private initialQuizScore = 0;
  private nextSceneKey: string = SCENE_KEYS.DRAGON_GATE_ENDING;
  private skipControlsGuide = false;

  // High-level phase & timing
  private phase: DuelScenePhase = 'controls_guide';
  private roundTimeRemaining = BOSS_DUEL_ROUND_SECONDS;
  private hitstopMs = 0;
  private combatTimeScale = 1;
  private koOutcome: DuelOutcome = 'ongoing';
  private modalInputReadyAfter = 0;
  private controlsGuideKeyboardReady = false;

  // Player (Xiao Li) state
  private playerX = PLAYER_START_X;
  private playerY = ARENA_GROUND_Y;
  private playerVx = 0;
  private playerVy = 0;
  private playerFacing: 1 | -1 = 1;
  private playerHp = PLAYER_MAX_HP;
  private displayPlayerHp = PLAYER_MAX_HP;
  private trailPlayerHp = PLAYER_MAX_HP;
  private playerTrailHoldMs = 0;
  private playerHarmony = 0;
  private displayHarmony = 0;
  private playerState: PlayerActionState = 'idle';
  private playerActiveAttack: PlayerAttackId | null = null;
  private playerStateTimerMs = 0;
  private playerAttackPhase: 'startup' | 'active' | 'recovery' = 'startup';
  private playerAttackHitLanded = false;
  private playerComboStep: 0 | 1 | 2 | 3 = 0;
  private playerComboWindowMs = 0;
  private playerComboDisplayCount = 0;
  private playerComboDisplayTimerMs = 0;
  private playerBufferedAttack: 'quick' | 'heavy' | 'ultimate' | null = null;
  private playerBufferTimerMs = 0;
  private playerFlashTimerMs = 0;
  private playerInvulnMs = 0;
  private playerWasGrounded = true;
  private playerRecentLightSpamCount = 0;
  private playerLightSpamDecayMs = 0;
  private playerConsecutiveHitsTaken = 0;
  private playerConsecutiveHitsDecayMs = 0;

  // Boss (Rival Natan) state
  private bossX = BOSS_START_X;
  private bossY = ARENA_GROUND_Y;
  private bossVx = 0;
  private bossFacing: 1 | -1 = -1;
  private bossHp = BOSS_MAX_HP;
  private displayBossHp = BOSS_MAX_HP;
  private trailBossHp = BOSS_MAX_HP;
  private bossTrailHoldMs = 0;
  private bossState: BossActionState = 'idle';
  private bossActiveAttack: BossAttackId | null = null;
  private bossStateTimerMs = 0;
  private bossAttackHitsDone = 0;
  private bossAiDecisionMs = 280;
  private bossShadowDashCooldownMs = 2400;
  private bossDashGhostCooldownMs = 0;
  private bossPhase2Announced = false;
  private bossPhase2AuraFlashMs = 0;
  private bossFlashTimerMs = 0;
  private bossDashDirection: 1 | -1 = -1;
  private bossConsecutiveHitsTaken = 0;
  private bossConsecutiveHitsDecayMs = 0;
  private bossInvulnMs = 0;
  private bossEvadeDir: 1 | -1 = 1;
  private bossPendingCounter = false;
  private bossComboCueCount = 0;

  // Scene Actors & Visual FX
  private waterfallDrops: WaterfallMistDrop[] = [];
  private lanternSprites: Phaser.GameObjects.Container[] = [];
  private sparks: SparkParticle[] = [];
  private playerSprite!: Phaser.GameObjects.Sprite;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private bossSprite!: Phaser.GameObjects.Sprite;
  private bossShadow!: Phaser.GameObjects.Ellipse;
  private effectGraphics!: Phaser.GameObjects.Graphics;
  private shadowDashAlertText!: Phaser.GameObjects.Text;
  private playerGuardRuneText!: Phaser.GameObjects.Text;
  private phase2BannerText!: Phaser.GameObjects.Text;
  private ultimateOverlay!: Phaser.GameObjects.Container;
  private ultimateHanziNodes: Phaser.GameObjects.Container[] = [];
  private spectatorGroup!: Phaser.GameObjects.Container;

  // Top & Bottom Arcade HUD
  private timerText!: Phaser.GameObjects.Text;
  private playerHpValueText!: Phaser.GameObjects.Text;
  private bossHpValueText!: Phaser.GameObjects.Text;
  private bossSubtitleText!: Phaser.GameObjects.Text;
  private playerComboBadge!: Phaser.GameObjects.Text;
  private hpBarsGraphics!: Phaser.GameObjects.Graphics;
  private harmonyBarGraphics!: Phaser.GameObjects.Graphics;
  private harmonyStatusText!: Phaser.GameObjects.Text;
  private harmonyStatusBg!: Phaser.GameObjects.Rectangle;
  private harmonyHanziTexts: Phaser.GameObjects.Text[] = [];
  private muteBtnBg!: Phaser.GameObjects.Rectangle;
  private muteBtnText!: Phaser.GameObjects.Text;

  // Round Start / K.O. Banner (depth 8500)
  private bannerContainer!: Phaser.GameObjects.Container;
  private bannerBg!: Phaser.GameObjects.Rectangle;
  private bannerTitleText!: Phaser.GameObjects.Text;
  private bannerSubText!: Phaser.GameObjects.Text;

  // Topmost Centered Modals (depth 9000..9040, strictly above ALL HUD)
  private modalBackdrop!: Phaser.GameObjects.Rectangle;
  private controlsGuideModal!: Phaser.GameObjects.Container;
  private controlsGuideCloseBg!: Phaser.GameObjects.Rectangle;
  private defeatModal!: Phaser.GameObjects.Container;
  private defeatBodyText!: Phaser.GameObjects.Text;
  private defeatRematchBg!: Phaser.GameObjects.Rectangle;
  private xiushenModal!: Phaser.GameObjects.Container;
  private xiushenChoiceButtons: XiushenChoiceButton[] = [];
  private focusedXiushenIndex: 0 | 1 = 0;
  private resolutionModal!: Phaser.GameObjects.Container;
  private resolutionPortraitFrame!: Phaser.GameObjects.Rectangle;
  private resolutionPortrait!: Phaser.GameObjects.Image;
  private resolutionSpeakerText!: Phaser.GameObjects.Text;
  private resolutionCounterText!: Phaser.GameObjects.Text;
  private resolutionBodyText!: Phaser.GameObjects.Text;
  private resolutionHintText!: Phaser.GameObjects.Text;
  private resolutionSlides: ResolutionDialogueSlide[] = [];
  private resolutionSlideIndex = 0;
  private fadeCurtain!: Phaser.GameObjects.Rectangle;

  // Controls
  private keys: DuelKeyMap | null = null;
  private xiaoLiSheetKey: string = SHEET_KEYS.XIAO_LI_KOI;
  private xiaoLiIdleAnim: string = ANIM_KEYS.XIAO_LI_KOI_IDLE_SIDE;
  private xiaoLiWalkAnim: string = ANIM_KEYS.XIAO_LI_KOI_WALK_SIDE;

  constructor() {
    super(SCENE_KEYS.BOSS_DUEL);
  }

  public init(data?: BossDuelSceneData): void {
    const registryQuiz = this.registry.get(REGISTRY_KEYS.QUIZ_SCORE);
    const resolvedScore =
      typeof data?.quizScore === 'number' && Number.isFinite(data.quizScore)
        ? data.quizScore
        : typeof registryQuiz === 'number' && Number.isFinite(registryQuiz)
          ? registryQuiz
          : 0;

    this.initialQuizScore = clampNumber(Math.round(resolvedScore), 0, 5);
    this.registry.set(REGISTRY_KEYS.QUIZ_SCORE, this.initialQuizScore);
    this.nextSceneKey = data?.nextSceneKey ?? SCENE_KEYS.DRAGON_GATE_ENDING;
    this.skipControlsGuide = Boolean(data?.skipControlsGuide);

    // Reset all combat & round state cleanly for fresh duel / rematch restarts
    this.phase = this.skipControlsGuide ? 'intro' : 'controls_guide';
    this.roundTimeRemaining = BOSS_DUEL_ROUND_SECONDS;
    this.hitstopMs = 0;
    this.combatTimeScale = 1;
    this.koOutcome = 'ongoing';
    this.modalInputReadyAfter = 0;
    this.controlsGuideKeyboardReady = false;

    this.playerX = PLAYER_START_X;
    this.playerY = ARENA_GROUND_Y;
    this.playerVx = 0;
    this.playerVy = 0;
    this.playerFacing = 1;
    this.playerHp = PLAYER_MAX_HP;
    this.displayPlayerHp = PLAYER_MAX_HP;
    this.trailPlayerHp = PLAYER_MAX_HP;
    this.playerTrailHoldMs = 0;
    this.playerHarmony = computeInitialHarmonyFromQuizScore(this.initialQuizScore);
    this.displayHarmony = this.playerHarmony;
    this.playerState = 'idle';
    this.playerActiveAttack = null;
    this.playerStateTimerMs = 0;
    this.playerAttackPhase = 'startup';
    this.playerAttackHitLanded = false;
    this.playerComboStep = 0;
    this.playerComboWindowMs = 0;
    this.playerComboDisplayCount = 0;
    this.playerComboDisplayTimerMs = 0;
    this.playerBufferedAttack = null;
    this.playerBufferTimerMs = 0;
    this.playerFlashTimerMs = 0;
    this.playerInvulnMs = 0;
    this.playerWasGrounded = true;
    this.playerRecentLightSpamCount = 0;
    this.playerLightSpamDecayMs = 0;
    this.playerConsecutiveHitsTaken = 0;
    this.playerConsecutiveHitsDecayMs = 0;

    this.bossX = BOSS_START_X;
    this.bossY = ARENA_GROUND_Y;
    this.bossVx = 0;
    this.bossFacing = -1;
    this.bossHp = BOSS_MAX_HP;
    this.displayBossHp = BOSS_MAX_HP;
    this.trailBossHp = BOSS_MAX_HP;
    this.bossTrailHoldMs = 0;
    this.bossState = 'idle';
    this.bossActiveAttack = null;
    this.bossStateTimerMs = 0;
    this.bossAttackHitsDone = 0;
    this.bossAiDecisionMs = 520;
    this.bossShadowDashCooldownMs = 3400;
    this.bossDashGhostCooldownMs = 0;
    this.bossPhase2Announced = false;
    this.bossPhase2AuraFlashMs = 0;
    this.bossFlashTimerMs = 0;
    this.bossDashDirection = -1;
    this.bossConsecutiveHitsTaken = 0;
    this.bossConsecutiveHitsDecayMs = 0;
    this.bossInvulnMs = 0;
    this.bossEvadeDir = 1;
    this.bossPendingCounter = false;
    this.bossComboCueCount = 0;

    this.waterfallDrops = [];
    this.lanternSprites = [];
    this.sparks = [];
    this.ultimateHanziNodes = [];
    this.harmonyHanziTexts = [];
    this.xiushenChoiceButtons = [];
    this.focusedXiushenIndex = 0;
    this.resolutionSlides = [];
    this.resolutionSlideIndex = 0;
    this.keys = null;
  }

  public create(): void {
    this.cameras.main.roundPixels = true;

    if (this.scene.isActive(SCENE_KEYS.HUD)) {
      this.scene.stop(SCENE_KEYS.HUD);
    }
    this.scene.bringToTop(SCENE_KEYS.BOSS_DUEL);

    const store = getProgressStore(this);
    const isDragon = store.getActiveForm() === 'dragon';
    this.xiaoLiSheetKey = isDragon ? SHEET_KEYS.XIAO_LI_DRAGON : SHEET_KEYS.XIAO_LI_KOI;
    this.xiaoLiIdleAnim = isDragon
      ? ANIM_KEYS.XIAO_LI_DRAGON_IDLE_SIDE
      : ANIM_KEYS.XIAO_LI_KOI_IDLE_SIDE;
    this.xiaoLiWalkAnim = isDragon
      ? ANIM_KEYS.XIAO_LI_DRAGON_WALK_SIDE
      : ANIM_KEYS.XIAO_LI_KOI_WALK_SIDE;

    getAudioManager(this).playBgm('boss_duel');

    this.drawDragonGateArena();
    this.createFightersAndEffects();
    this.createSpectatorsGroup();
    this.createArcadeHud();
    this.createRoundBannerUi();
    this.createUltimateOverlayUi();
    this.createTopmostModals();
    this.setupInputs();

    this.redrawHudBars();
    if (this.skipControlsGuide) {
      this.playRoundIntroBanner();
    } else {
      this.openControlsGuideModal();
    }
  }

  public update(time: number, delta: number): void {
    const rawDtMs = Math.min(delta, 50);
    const rawDtSec = rawDtMs / 1000;

    this.updateAmbientArena(time, rawDtSec);
    this.updateSparks(rawDtMs);
    this.updateSmoothHudBars(rawDtSec, rawDtMs);

    if (this.phase === 'fighting') {
      if (this.hitstopMs > 0) {
        this.hitstopMs = Math.max(0, this.hitstopMs - rawDtMs);
        this.renderCombatOverlayEffects(time);
        return;
      }

      const dtMs = rawDtMs * this.combatTimeScale;
      const dtSec = dtMs / 1000;

      this.updateRoundTimer(dtSec);
      this.updatePlayerCombat(dtMs, dtSec);
      this.updateBossAiAndCombat(dtMs, dtSec);
      this.resolveFighterSeparation();
      this.syncFighterSprites(time);
      this.renderCombatOverlayEffects(time);
      this.checkDuelEndConditions();
      return;
    }

    if (this.phase === 'ko_slowmo') {
      const dtMs = rawDtMs * this.combatTimeScale;
      const dtSec = dtMs / 1000;
      this.updateSlowMoPosture(dtMs, dtSec);
      this.syncFighterSprites(time);
      this.renderCombatOverlayEffects(time);
      return;
    }

    // Gentle idle breathing & kneeling posture while modals or intro are active
    this.syncFighterSprites(time);
    this.playerGuardRuneText.setVisible(false);
    this.effectGraphics.clear();
  }

  // =========================================================================
  // 1. Procedural 16-bit Dragon Gate Tournament Stage Backdrop
  // =========================================================================

  private drawDragonGateArena(): void {
    const cx = GAME_WIDTH / 2;

    // Stepped 16-bit ceremonial twilight-gold sky
    const sky = this.add.graphics().setDepth(0);
    const bands: readonly { readonly y: number; readonly h: number; readonly col: number }[] = [
      { y: 0, h: 56, col: 0x0e192d },
      { y: 56, h: 32, col: 0x182b49 },
      { y: 88, h: 32, col: 0x2a4066 },
      { y: 120, h: 30, col: 0x4b5170 },
      { y: 150, h: 32, col: 0x7f5c5c },
      { y: 182, h: 36, col: 0xb77d4f },
      { y: 218, h: 42, col: 0x16384d },
      { y: 260, h: 100, col: 0x0d1c24 },
    ];
    for (const band of bands) {
      sky.fillStyle(band.col, 1);
      sky.fillRect(0, band.y, GAME_WIDTH, band.h);
    }

    // Radiant ceremonial sun halo behind the Dragon Gate
    this.add
      .image(cx, 152, TEXTURE_KEYS.TITLE_SUN)
      .setScale(2.1)
      .setAlpha(0.55)
      .setDepth(1);

    // Distant sacred peaks & temple silhouettes
    const backdrop = this.add.graphics().setDepth(2);
    for (let x = 0; x < 236; x += 4) {
      const dist = Math.abs(x - 102);
      const topY = Math.min(234, 134 + Math.round(dist * 0.72));
      backdrop.fillStyle(0x1b2b42, 1);
      backdrop.fillRect(x, topY, 4, 238 - topY);
      if (x < 102) {
        backdrop.fillStyle(0x2d4363, 1);
        backdrop.fillRect(x, topY, 4, 5);
      }
    }
    for (let x = 404; x < GAME_WIDTH; x += 4) {
      const dist = Math.abs(x - 538);
      const topY = Math.min(234, 134 + Math.round(dist * 0.72));
      backdrop.fillStyle(0x1b2b42, 1);
      backdrop.fillRect(x, topY, 4, 238 - topY);
      if (x < 538) {
        backdrop.fillStyle(0x2d4363, 1);
        backdrop.fillRect(x, topY, 4, 5);
      }
    }

    // Misty golden waterfall feeding the Dragon Gate
    const waterfall = this.add.graphics().setDepth(3);
    waterfall.fillStyle(0x0284c7, 0.45);
    waterfall.fillRect(cx - 52, 132, 104, 128);
    waterfall.fillStyle(0x38bdf8, 0.46);
    waterfall.fillRect(cx - 34, 136, 68, 124);
    waterfall.fillStyle(0xfef08a, 0.25);
    waterfall.fillRect(cx - 16, 140, 32, 120);

    for (let i = 0; i < 18; i += 1) {
      const baseX = cx - 42 + ((i * 17) % 84);
      const y = 136 + ((i * 23) % 120);
      const drop = this.add
        .rectangle(baseX, y, 3, 10, i % 2 === 0 ? 0xfef9c3 : 0xbae6fd, 0.55)
        .setDepth(4);
      this.waterfallDrops.push({
        rect: drop,
        speed: 48 + (i % 4) * 14,
        baseX,
      });
    }

    // Grand animated Dragon Gate (Gerbang Naga) centerpiece
    const gate = this.add
      .sprite(cx, 174, SHEET_KEYS.DRAGON_GATE_OPEN, 0)
      .setScale(2.1)
      .setDepth(6);
    if (this.anims.exists(ANIM_KEYS.DRAGON_GATE_OPEN_FLOW)) {
      gate.play(ANIM_KEYS.DRAGON_GATE_OPEN_FLOW);
    }

    // Four Si Ling silk tournament banners flanking the Dragon Gate
    const bannerConfigs: readonly { readonly x: number; readonly col: number; readonly trim: number }[] = [
      { x: 146, col: 0x0f766e, trim: 0x5eead4 }, // Naga
      { x: 204, col: 0x9f1239, trim: 0xf4c95d }, // Fenghuang
      { x: 436, col: 0x4c1d95, trim: 0xc084fc }, // Gui
      { x: 494, col: 0xa16207, trim: 0xfef08a }, // Qilin
    ];
    const banners = this.add.graphics().setDepth(7);
    for (const b of bannerConfigs) {
      // Wooden pole
      banners.fillStyle(0x451a03, 1);
      banners.fillRect(b.x - 2, 152, 4, 106);
      banners.fillStyle(0xf4c95d, 1);
      banners.fillRect(b.x - 4, 150, 8, 4);
      banners.fillRect(b.x - 14, 156, 28, 3);
      // Silk cloth
      banners.fillStyle(0x090f18, 0.85);
      banners.fillRect(b.x - 11, 159, 22, 46);
      banners.fillStyle(b.col, 0.94);
      banners.fillRect(b.x - 10, 160, 20, 42);
      banners.fillStyle(b.trim, 0.92);
      banners.fillRect(b.x - 8, 163, 16, 2);
      banners.fillRect(b.x - 6, 173, 12, 12);
      banners.fillStyle(b.col, 1);
      banners.fillRect(b.x - 4, 175, 8, 8);
    }

    // Flanking stone pillars & swaying crimson ceremonial lanterns
    const pillars = this.add.graphics().setDepth(9);
    for (const px of [32, GAME_WIDTH - 32]) {
      pillars.fillStyle(0x27150b, 1);
      pillars.fillRect(px - 12, 92, 24, 174);
      pillars.fillStyle(0x7c1d1d, 1);
      pillars.fillRect(px - 10, 94, 20, 170);
      pillars.fillStyle(0xb91c1c, 0.9);
      pillars.fillRect(px - 6, 94, 6, 170);
      // Golden pillar capitals & base rings
      pillars.fillStyle(0xeab308, 1);
      pillars.fillRect(px - 14, 90, 28, 6);
      pillars.fillRect(px - 14, 246, 28, 8);
      pillars.fillStyle(0xfef08a, 1);
      pillars.fillRect(px - 12, 91, 24, 2);

      // Hanging glowing red lantern beside each pillar
      const lx = px < cx ? px + 24 : px - 24;
      const lantern = this.add.container(lx, 126).setDepth(10);
      const cord = this.add.rectangle(0, -14, 2, 20, 0xf4c95d);
      const glow = this.add.circle(0, 4, 16, 0xf59e0b, 0.22);
      const body = this.add.rectangle(0, 4, 14, 18, 0xdc2626).setStrokeStyle(1.5, 0xfef08a);
      const capTop = this.add.rectangle(0, -6, 10, 3, 0xf4c95d);
      const capBot = this.add.rectangle(0, 14, 10, 3, 0xf4c95d);
      const tassel = this.add.rectangle(0, 20, 2, 8, 0xfef08a);
      lantern.add([cord, glow, body, capTop, capBot, tassel]);
      this.lanternSprites.push(lantern);
    }

    // Carved 16-bit Stone Tournament Platform (y = 256 .. 296)
    const stage = this.add.graphics().setDepth(12);
    // Rear stone balustrade rail
    stage.fillStyle(0x334155, 1);
    stage.fillRect(28, 248, GAME_WIDTH - 56, 10);
    stage.fillStyle(0x64748b, 1);
    stage.fillRect(28, 248, GAME_WIDTH - 56, 2);
    for (let rx = 44; rx <= GAME_WIDTH - 44; rx += 36) {
      stage.fillStyle(0x94a3b8, 1);
      stage.fillRect(rx - 3, 244, 6, 14);
      stage.fillStyle(0xf4c95d, 1);
      stage.fillRect(rx - 2, 242, 4, 3);
    }

    // Main stone tournament deck surface
    stage.fillStyle(0x1e293b, 1);
    stage.fillRect(0, 256, GAME_WIDTH, 42);
    stage.fillStyle(0x475569, 1);
    stage.fillRect(14, 258, GAME_WIDTH - 28, 22);
    stage.fillStyle(0x64748b, 0.92);
    stage.fillRect(16, 259, GAME_WIDTH - 32, 6);
    // Perspective stone tile seams
    stage.lineStyle(1, 0x334155, 0.85);
    for (let sx = 40; sx <= GAME_WIDTH - 40; sx += 40) {
      stage.lineBetween(sx, 258, sx + (sx - cx) * 0.08, 280);
    }
    // Golden border trim along front edge of arena deck
    stage.fillStyle(0xb45309, 1);
    stage.fillRect(0, 280, GAME_WIDTH, 4);
    stage.fillStyle(0xf4c95d, 0.92);
    stage.fillRect(12, 280, GAME_WIDTH - 24, 2);
    // Front carved podium blocks
    stage.fillStyle(0x1e293b, 1);
    stage.fillRect(0, 284, GAME_WIDTH, 14);
    for (let fx = 24; fx < GAME_WIDTH - 24; fx += 32) {
      stage.fillStyle(0x334155, 1);
      stage.fillRect(fx, 286, 24, 8);
      stage.fillStyle(0xf4c95d, 0.4);
      stage.fillRect(fx + 4, 288, 16, 2);
    }

    // Subtle inlaid Wu Chang center ring on the tournament floor
    stage.lineStyle(1.5, 0xf4c95d, 0.42);
    stage.strokeEllipse(cx, 269, 118, 16);
    stage.lineStyle(1, 0x5eead4, 0.35);
    stage.strokeEllipse(cx, 269, 86, 11);

    // Arena edge marker lanterns (subtle visual cue for left/right bounds)
    for (const bx of [ARENA_LEFT_X - 18, ARENA_RIGHT_X + 18]) {
      stage.fillStyle(0x334155, 1);
      stage.fillRect(bx - 5, 252, 10, 12);
      stage.fillStyle(0xfef08a, 0.85);
      stage.fillRect(bx - 3, 247, 6, 6);
    }
  }

  // =========================================================================
  // 2. Fighters, Combat FX Layer & Post-Victory Spectator Cameos
  // =========================================================================

  private createFightersAndEffects(): void {
    // Contact shadows under both fighters
    this.playerShadow = this.add
      .ellipse(this.playerX, ARENA_GROUND_Y + 2, 46, 10, 0x050b12, 0.52)
      .setDepth(32);
    this.bossShadow = this.add
      .ellipse(this.bossX, ARENA_GROUND_Y + 2, 48, 10, 0x050b12, 0.56)
      .setDepth(32);

    // Xiao Li (Left Fighter — blue/gold Wude warrior)
    this.playerSprite = this.add
      .sprite(this.playerX, this.playerY, this.xiaoLiSheetKey, 0)
      .setOrigin(0.5, 1)
      .setScale(2.05)
      .setDepth(48);
    if (this.anims.exists(this.xiaoLiIdleAnim)) {
      this.playerSprite.play(this.xiaoLiIdleAnim);
    }

    // Rival Natan (Right Boss — crimson/purple ambitious challenger)
    this.bossSprite = this.add
      .sprite(this.bossX, this.bossY, SHEET_KEYS.RIVAL_NATAN, 0)
      .setOrigin(0.5, 1)
      .setScale(2.1)
      .setFlipX(true)
      .setDepth(47);
    if (this.anims.exists(ANIM_KEYS.RIVAL_NATAN_IDLE)) {
      this.bossSprite.play(ANIM_KEYS.RIVAL_NATAN_IDLE);
    }

    // Dynamic combat graphics (slash arcs, Perisai Li dome, Shadow Dash telegraph & aura)
    this.effectGraphics = this.add.graphics().setDepth(58);

    // Overhead Shadow Dash telegraph alert (0.5s warning!)
    this.shadowDashAlertText = this.add
      .text(this.bossX, this.bossY - 82, ID_TEXT.bossDuel.shadowDashWarning, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fef08a',
        backgroundColor: '#7f1d1df0',
        stroke: '#1f0707',
        strokeThickness: 2,
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(76)
      .setVisible(false);

    // Floating Li (禮) emblem glowing inside Xiao Li's Perisai Li guard shield
    this.playerGuardRuneText = this.add
      .text(this.playerX, this.playerY - 34, '禮', {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fef08a',
        stroke: '#064e3b',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(60)
      .setVisible(false);

    // Non-blocking Phase 2 callout banner when Natan HP < 50%
    this.phase2BannerText = this.add
      .text(GAME_WIDTH / 2, 76, ID_TEXT.bossDuel.bossPhase2Callout, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fecaca',
        backgroundColor: '#450a0ae6',
        stroke: '#1a0505',
        strokeThickness: 2,
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(78)
      .setVisible(false);
  }

  private createSpectatorsGroup(): void {
    // Master Eben, Master Nanda, Master Ardo & respectful silhouette aura of Guru Kongzi
    // Appear on the temple terrace during the post-duel resolution appreciation dialogue!
    const eben = this.add
      .sprite(94, ARENA_GROUND_Y - 6, SHEET_KEYS.MASTER_EBEN, 0)
      .setOrigin(0.5, 1)
      .setScale(1.6);
    if (this.anims.exists(ANIM_KEYS.MASTER_EBEN_IDLE)) {
      eben.play(ANIM_KEYS.MASTER_EBEN_IDLE);
    }

    const nanda = this.add
      .sprite(148, ARENA_GROUND_Y - 12, SHEET_KEYS.MASTER_NANDA, 0)
      .setOrigin(0.5, 1)
      .setScale(1.55);
    if (this.anims.exists(ANIM_KEYS.MASTER_NANDA_IDLE)) {
      nanda.play(ANIM_KEYS.MASTER_NANDA_IDLE);
    }

    const ardo = this.add
      .sprite(542, ARENA_GROUND_Y - 6, SHEET_KEYS.MASTER_ARDO, 0)
      .setOrigin(0.5, 1)
      .setScale(1.6)
      .setFlipX(true);
    if (this.anims.exists(ANIM_KEYS.MASTER_ARDO_IDLE)) {
      ardo.play(ANIM_KEYS.MASTER_ARDO_IDLE);
    }

    // Respectful non-playable silhouette of Guru Kongzi glowing warmly above the Dragon Gate
    const kongziHalo = this.add.circle(GAME_WIDTH / 2, 134, 34, 0xfef08a, 0.2);
    const kongziSil = this.add
      .image(GAME_WIDTH / 2, 134, TEXTURE_KEYS.KONGZI_SILHOUETTE)
      .setScale(1.35)
      .setAlpha(0.92);

    this.spectatorGroup = this.add
      .container(0, 0, [kongziHalo, kongziSil, eben, nanda, ardo])
      .setDepth(38)
      .setAlpha(0)
      .setVisible(false);
  }

  // =========================================================================
  // 3. Tekken-Style Top & Bottom Arcade HUD (Confucian Wude Theme)
  // =========================================================================

  private createArcadeHud(): void {
    const cx = GAME_WIDTH / 2;
    const t = ID_TEXT.bossDuel;

    // Top HUD backing bar (depth 500) — clean 3-row spacing with zero overlap
    const topBacking = this.add.graphics().setDepth(500);
    topBacking.fillStyle(0x07131a, 0.9);
    topBacking.fillRect(0, 0, GAME_WIDTH, 58);
    topBacking.fillStyle(0xf4c95d, 0.65);
    topBacking.fillRect(0, 57, GAME_WIDTH, 1.5);

    // Center 99-second arcade timer box (x: 294..346, y: 7..35)
    createPixelPanelGraphics(this, cx, 21, 52, 28, 'gold', {
      alpha: 0.96,
      withShadow: false,
    }).setDepth(506);
    this.timerText = this.add
      .text(cx, 21, `${BOSS_DUEL_ROUND_SECONDS}`, {
        fontFamily: 'monospace',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#fffbeb',
        stroke: '#291506',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(512);

    // Center label placed cleanly BELOW the timer box so it never touches HP numbers or names
    this.add
      .text(cx, 46, t.topBannerLabel, {
        fontFamily: 'monospace',
        fontSize: '7.5px',
        fontStyle: 'bold',
        color: '#fef08a',
        stroke: '#09151d',
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setDepth(510);

    // Left fighter header: XIAO LI (well clear of center timer box)
    this.add
      .text(18, 11, t.playerName, {
        fontFamily: 'monospace',
        fontSize: '10.5px',
        fontStyle: 'bold',
        color: '#7dd3fc',
        stroke: '#071a26',
        strokeThickness: 2,
      })
      .setOrigin(0, 0.5)
      .setDepth(510);

    this.add
      .text(72, 11, `• ${t.playerSubtitle}`, {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: '#fef08a',
      })
      .setOrigin(0, 0.5)
      .setDepth(510);

    // HP numeric readout neatly INSIDE the outer-left side of Xiao Li's HP bar (y = 22..37)
    this.playerHpValueText = this.add
      .text(24, 29.5, `${PLAYER_MAX_HP}/${PLAYER_MAX_HP}`, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#06131c',
        strokeThickness: 3,
      })
      .setOrigin(0, 0.5)
      .setDepth(514);

    // Right fighter header: RIVAL NATAN (well clear of center timer box)
    this.add
      .text(GAME_WIDTH - 18, 11, t.bossName, {
        fontFamily: 'monospace',
        fontSize: '10.5px',
        fontStyle: 'bold',
        color: '#fca5a5',
        stroke: '#2a0808',
        strokeThickness: 2,
      })
      .setOrigin(1, 0.5)
      .setDepth(510);

    this.bossSubtitleText = this.add
      .text(GAME_WIDTH - 98, 11, `${t.bossSubtitlePhase1} •`, {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: '#d8b4fe',
      })
      .setOrigin(1, 0.5)
      .setDepth(510);

    // HP numeric readout neatly INSIDE the outer-right side of Rival Natan's HP bar (y = 22..37)
    this.bossHpValueText = this.add
      .text(GAME_WIDTH - 24, 29.5, `${BOSS_MAX_HP}/${BOSS_MAX_HP}`, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#24060a',
        strokeThickness: 3,
      })
      .setOrigin(1, 0.5)
      .setDepth(514);

    // Dynamic HP bar graphics (smooth trailing + vibrant fills)
    this.hpBarsGraphics = this.add.graphics().setDepth(508);

    // Combo counter badge under outer-left Xiao Li HP bar (far from center label)
    this.playerComboBadge = this.add
      .text(18, 47, '', {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fef08a',
        backgroundColor: '#1e3a8ae6',
        padding: { x: 5, y: 1 },
      })
      .setOrigin(0, 0.5)
      .setDepth(512)
      .setVisible(false);

    // =====================================================================
    // Bottom HUD: BAR HARMONI WU CHANG + Always-Visible Controls Bar
    // =====================================================================
    const bottomBacking = this.add.graphics().setDepth(500);
    bottomBacking.fillStyle(0x07131a, 0.94);
    bottomBacking.fillRect(0, 296, GAME_WIDTH, 64);
    bottomBacking.fillStyle(0x35b89a, 0.85);
    bottomBacking.fillRect(0, 296, GAME_WIDTH, 2);
    // Subtle divider above controls strip
    bottomBacking.fillStyle(0x1e3a46, 0.9);
    bottomBacking.fillRect(0, 336, GAME_WIDTH, 1);

    this.add
      .text(18, 307, t.harmonyBarLabel, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(0, 0.5)
      .setDepth(510);

    // 5 Wu Chang Hanzi dots lighting up at 20% / 40% / 60% / 80% / 100%
    this.harmonyHanziTexts = [];
    VIRTUE_ORDER.forEach((virtueId, idx) => {
      const def = VIRTUE_DEFINITIONS[virtueId];
      const hx = 174 + idx * 24;
      const node = this.add
        .text(hx, 307, def.hanzi, {
          fontFamily: 'monospace',
          fontSize: '9.5px',
          fontStyle: 'bold',
          color: '#475569',
        })
        .setOrigin(0.5)
        .setDepth(510);
      this.harmonyHanziTexts.push(node);
    });

    this.harmonyBarGraphics = this.add.graphics().setDepth(508);

    // Right status pill for Harmony % or [SPASI] JURUS HARMONI SIAP!
    this.harmonyStatusBg = this.add
      .rectangle(534, 317, 178, 22, 0x102930, 0.96)
      .setStrokeStyle(1.5, 0x35b89a)
      .setDepth(508);
    this.harmonyStatusText = this.add
      .text(534, 317, '', {
        fontFamily: 'monospace',
        fontSize: '8.5px',
        fontStyle: 'bold',
        color: '#5eead4',
      })
      .setOrigin(0.5)
      .setDepth(512);

    // Always-visible compact controls bar at the very bottom (y = 337..360)
    this.add
      .text(302, 348, t.controlsBar, {
        fontFamily: 'monospace',
        fontSize: '7.5px',
        fontStyle: 'bold',
        color: '#e2f5ee',
      })
      .setOrigin(0.5)
      .setDepth(510);

    // Small unobtrusive Audio Mute pill on far bottom-right
    const audio = getAudioManager(this);
    this.muteBtnBg = this.add
      .rectangle(616, 348, 36, 15, 0x13363c, 0.96)
      .setStrokeStyle(1, 0x35b89a)
      .setDepth(512)
      .setInteractive({ useHandCursor: true });
    this.muteBtnText = this.add
      .text(616, 348, '', {
        fontFamily: 'monospace',
        fontSize: '7.5px',
        fontStyle: 'bold',
        color: '#a7f3d0',
      })
      .setOrigin(0.5)
      .setDepth(514);

    const syncMutePill = (): void => {
      const muted = audio.isMuted();
      this.muteBtnBg
        .setFillStyle(muted ? 0x451215 : 0x13363c, 0.96)
        .setStrokeStyle(1, muted ? 0xf87171 : 0x35b89a);
      this.muteBtnText
        .setText(muted ? 'M:OFF' : 'M:ON')
        .setColor(muted ? '#fecaca' : '#a7f3d0');
    };
    syncMutePill();
    this.muteBtnBg.on('pointerdown', () => {
      audio.toggleMuted();
      if (!audio.isMuted()) {
        audio.playSfx('menu_click');
      }
      syncMutePill();
    });
    this.game.events.on(GAME_EVENTS.AUDIO_MUTE_CHANGED, syncMutePill, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(GAME_EVENTS.AUDIO_MUTE_CHANGED, syncMutePill, this);
    });
  }

  private redrawHudBars(): void {
    const g = this.hpBarsGraphics;
    g.clear();

    const barY = 22;
    const leftBarX = 18;
    const rightBarX = GAME_WIDTH - 18 - HP_BAR_WIDTH; // 360

    // ---- Left HP Bar (XIAO LI: anchored toward center, drains from outer left) ----
    g.fillStyle(0x070e14, 1);
    g.fillRect(leftBarX - 2, barY - 2, HP_BAR_WIDTH + 4, HP_BAR_HEIGHT + 4);
    g.lineStyle(1.5, 0xf4c95d, 0.95);
    g.strokeRect(leftBarX - 1.5, barY - 1.5, HP_BAR_WIDTH + 3, HP_BAR_HEIGHT + 3);
    g.fillStyle(0x0f1f2b, 1);
    g.fillRect(leftBarX, barY, HP_BAR_WIDTH, HP_BAR_HEIGHT);

    const pTrailW = Math.round(
      (clampNumber(this.trailPlayerHp, 0, PLAYER_MAX_HP) / PLAYER_MAX_HP) *
        HP_BAR_WIDTH,
    );
    const pFillW = Math.round(
      (clampNumber(this.displayPlayerHp, 0, PLAYER_MAX_HP) / PLAYER_MAX_HP) *
        HP_BAR_WIDTH,
    );
    if (pTrailW > 0) {
      g.fillStyle(0xfef08a, 0.92);
      g.fillRect(leftBarX + HP_BAR_WIDTH - pTrailW, barY, pTrailW, HP_BAR_HEIGHT);
    }
    if (pFillW > 0) {
      const fx = leftBarX + HP_BAR_WIDTH - pFillW;
      const lowPlayer = this.playerHp <= PLAYER_MAX_HP * 0.25;
      g.fillStyle(lowPlayer ? 0xd97706 : 0x1d4ed8, 1);
      g.fillRect(fx, barY, pFillW, HP_BAR_HEIGHT);
      g.fillStyle(lowPlayer ? 0xfde047 : 0x38bdf8, 0.92);
      g.fillRect(fx, barY, pFillW, 5);
      // Golden front sheen
      g.fillStyle(0xf4c95d, 0.95);
      g.fillRect(fx, barY, Math.min(4, pFillW), HP_BAR_HEIGHT);
    }

    // ---- Right HP Bar (RIVAL NATAN: anchored toward center, drains from outer right) ----
    g.fillStyle(0x070e14, 1);
    g.fillRect(rightBarX - 2, barY - 2, HP_BAR_WIDTH + 4, HP_BAR_HEIGHT + 4);
    g.lineStyle(1.5, 0xd8b4fe, 0.92);
    g.strokeRect(rightBarX - 1.5, barY - 1.5, HP_BAR_WIDTH + 3, HP_BAR_HEIGHT + 3);
    g.fillStyle(0x210d16, 1);
    g.fillRect(rightBarX, barY, HP_BAR_WIDTH, HP_BAR_HEIGHT);

    const bTrailW = Math.round(
      (clampNumber(this.trailBossHp, 0, BOSS_MAX_HP) / BOSS_MAX_HP) *
        HP_BAR_WIDTH,
    );
    const bFillW = Math.round(
      (clampNumber(this.displayBossHp, 0, BOSS_MAX_HP) / BOSS_MAX_HP) *
        HP_BAR_WIDTH,
    );
    if (bTrailW > 0) {
      g.fillStyle(0xfdba74, 0.92);
      g.fillRect(rightBarX, barY, bTrailW, HP_BAR_HEIGHT);
    }
    if (bFillW > 0) {
      const phase2 = isBossPhaseTwo(this.bossHp, BOSS_MAX_HP);
      g.fillStyle(phase2 ? 0x991b1b : 0xdc2626, 1);
      g.fillRect(rightBarX, barY, bFillW, HP_BAR_HEIGHT);
      g.fillStyle(phase2 ? 0xc084fc : 0xa855f7, 0.88);
      g.fillRect(rightBarX, barY, bFillW, 5);
      // Crimson-gold inner edge sheen
      g.fillStyle(0xfef08a, 0.72);
      g.fillRect(rightBarX + Math.max(0, bFillW - 4), barY, Math.min(4, bFillW), HP_BAR_HEIGHT);
    }

    // Subtle quarter tick dividers on both HP bars
    g.fillStyle(0x050b10, 0.45);
    for (let q = 1; q <= 3; q += 1) {
      const offset = Math.round((HP_BAR_WIDTH * q) / 4);
      g.fillRect(leftBarX + offset, barY, 1, HP_BAR_HEIGHT);
      g.fillRect(rightBarX + offset, barY, 1, HP_BAR_HEIGHT);
    }

    this.playerHpValueText.setText(
      `${Math.max(0, Math.ceil(this.playerHp))}/${PLAYER_MAX_HP}`,
    );
    this.bossHpValueText.setText(
      `${Math.max(0, Math.ceil(this.bossHp))}/${BOSS_MAX_HP}`,
    );

    // ---- Bottom Bar Harmoni Wu Chang ----
    const hg = this.harmonyBarGraphics;
    hg.clear();
    const hx = 18;
    const hy = 317;
    const ready = canActivateUltimate(this.playerHarmony);

    hg.fillStyle(0x050b10, 1);
    hg.fillRect(hx - 2, hy - 2, HARMONY_BAR_WIDTH + 4, HARMONY_BAR_HEIGHT + 4);
    hg.lineStyle(1.5, ready ? 0xfef08a : 0x35b89a, 1);
    hg.strokeRect(hx - 1.5, hy - 1.5, HARMONY_BAR_WIDTH + 3, HARMONY_BAR_HEIGHT + 3);
    hg.fillStyle(0x0d2129, 1);
    hg.fillRect(hx, hy, HARMONY_BAR_WIDTH, HARMONY_BAR_HEIGHT);

    const hFillW = Math.round(
      (clampNumber(this.displayHarmony, 0, BOSS_DUEL_HARMONY_MAX) /
        BOSS_DUEL_HARMONY_MAX) *
        HARMONY_BAR_WIDTH,
    );
    if (hFillW > 0) {
      hg.fillStyle(ready ? 0xeab308 : 0x0d9488, 1);
      hg.fillRect(hx, hy, hFillW, HARMONY_BAR_HEIGHT);
      hg.fillStyle(ready ? 0xfef08a : 0x5eead4, 0.92);
      hg.fillRect(hx, hy, hFillW, 4);
    }

    // 5 segment ticks (20%, 40%, 60%, 80%) matching 5 Wu Chang virtues
    hg.fillStyle(0x061217, 0.55);
    for (let s = 1; s <= 4; s += 1) {
      hg.fillRect(hx + Math.round((HARMONY_BAR_WIDTH * s) / 5), hy, 1, HARMONY_BAR_HEIGHT);
    }

    // Light up the 5 Wu Chang Hanzi dots progressively
    this.harmonyHanziTexts.forEach((txt, idx) => {
      const threshold = (idx + 1) * 20;
      const lit = this.playerHarmony >= threshold;
      txt.setColor(lit ? '#fef08a' : '#475569');
    });

    const pct = Math.floor(clampNumber(this.playerHarmony, 0, BOSS_DUEL_HARMONY_MAX));
    if (ready) {
      this.harmonyStatusBg
        .setFillStyle(0x785016, 0.98)
        .setStrokeStyle(2, 0xfef08a);
      this.harmonyStatusText
        .setText(ID_TEXT.bossDuel.harmonyReadyBadge)
        .setColor('#fffbeb');
    } else {
      this.harmonyStatusBg
        .setFillStyle(0x102930, 0.96)
        .setStrokeStyle(1.5, 0x35b89a);
      this.harmonyStatusText
        .setText(`Harmoni: ${pct}%  (100% = Jurus)`)
        .setColor('#5eead4');
    }
  }

  // =========================================================================
  // 4. Arcade Banners & Ultimate Wu Chang Super-Flash Overlay
  // =========================================================================

  private createRoundBannerUi(): void {
    const cx = GAME_WIDTH / 2;
    const cy = 164;

    this.bannerBg = this.add
      .rectangle(cx, cy, GAME_WIDTH, 66, 0x091620, 0.86)
      .setStrokeStyle(2, 0xf4c95d);
    this.bannerTitleText = this.add
      .text(cx, cy - 6, '', {
        fontFamily: 'monospace',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#fef08a',
        stroke: '#241106',
        strokeThickness: 4,
      })
      .setOrigin(0.5);
    this.bannerSubText = this.add
      .text(cx, cy + 18, '', {
        fontFamily: 'monospace',
        fontSize: '9.5px',
        fontStyle: 'bold',
        color: '#5eead4',
      })
      .setOrigin(0.5);

    this.bannerContainer = this.add
      .container(0, 0, [this.bannerBg, this.bannerTitleText, this.bannerSubText])
      .setDepth(8500)
      .setVisible(false);
  }

  private createUltimateOverlayUi(): void {
    const cx = GAME_WIDTH / 2;
    const dimmer = this.add.rectangle(cx, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x051018, 0.62);
    const ribbon = this.add
      .rectangle(cx, 128, GAME_WIDTH, 50, 0x1e293b, 0.92)
      .setStrokeStyle(2, 0xfef08a);
    const title = this.add
      .text(cx, 121, ID_TEXT.bossDuel.ultimateBanner, {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fef08a',
        stroke: '#291506',
        strokeThickness: 3,
      })
      .setOrigin(0.5);
    const sub = this.add
      .text(cx, 139, ID_TEXT.bossDuel.ultimateSubtitle, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#5eead4',
      })
      .setOrigin(0.5);

    const nodes: Phaser.GameObjects.GameObject[] = [dimmer, ribbon, title, sub];
    this.ultimateHanziNodes = [];
    VIRTUE_ORDER.forEach((vId, idx) => {
      const def = VIRTUE_DEFINITIONS[vId];
      const angle = Phaser.Math.DegToRad(-150 + idx * 30);
      const nx = cx + Math.cos(angle) * 140;
      const ny = 212 + Math.sin(angle) * 52;
      const orb = this.add
        .circle(0, 0, 17, 0xfef08a, 0.25)
        .setStrokeStyle(2, 0xf4c95d);
      const glyph = this.add
        .text(0, 0, def.hanzi, {
          fontFamily: 'monospace',
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#fffbeb',
          stroke: '#451a03',
          strokeThickness: 3,
        })
        .setOrigin(0.5);
      const group = this.add.container(nx, ny, [orb, glyph]);
      this.ultimateHanziNodes.push(group);
      nodes.push(group);
    });

    this.ultimateOverlay = this.add
      .container(0, 0, nodes)
      .setDepth(820)
      .setVisible(false);
  }

  private playRoundIntroBanner(): void {
    const t = ID_TEXT.bossDuel;
    this.phase = 'intro';
    this.bannerContainer.setVisible(true).setAlpha(1);
    this.bannerBg.setFillStyle(0x091620, 0.88).setStrokeStyle(2, 0xf4c95d);
    this.bannerTitleText.setText(t.roundStartPre).setColor('#fffbeb').setScale(0.8);
    this.bannerSubText.setText(
      this.initialQuizScore > 0
        ? t.harmonyQuizBonusToast(this.initialQuizScore, this.playerHarmony)
        : t.topBannerLabel,
    );

    const audio = getAudioManager(this);
    audio.playSfx('dialogue_blip');

    this.tweens.add({
      targets: this.bannerTitleText,
      scaleX: 1,
      scaleY: 1,
      duration: 280,
      ease: 'Back.easeOut',
    });

    this.time.delayedCall(760, () => {
      if (this.phase !== 'intro') {
        return;
      }
      audio.playSfx('collect');
      this.bannerTitleText.setText(t.roundStartGo).setColor('#fef08a').setScale(1.16);
      this.tweens.add({
        targets: this.bannerTitleText,
        scaleX: 1,
        scaleY: 1,
        duration: 220,
        ease: 'Quad.easeOut',
      });
    });

    this.time.delayedCall(1480, () => {
      if (this.phase !== 'intro') {
        return;
      }
      this.tweens.add({
        targets: this.bannerContainer,
        alpha: 0,
        duration: 220,
        onComplete: () => {
          this.bannerContainer.setVisible(false).setAlpha(1);
          this.phase = 'fighting';
        },
      });
    });
  }

  // =========================================================================
  // 5. Topmost Centered Modals (Defeat, Xiushen Choice, Masters Resolution)
  //    Strictly depth 9000..9040 so NO HUD element can ever overlap them!
  // =========================================================================

  private createTopmostModals(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    // Shared dimmed fullscreen backdrop strictly above HUD (depth 9000)
    this.modalBackdrop = this.add
      .rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x050b12, 0.76)
      .setDepth(9000)
      .setInteractive()
      .setVisible(false);

    this.createControlsGuideModal(cx, cy);
    this.createDefeatModal(cx, cy);
    this.createXiushenChoiceModal(cx, cy);
    this.createResolutionDialogueModal(cx, cy);

    // Golden transition fade curtain to Ending Scene
    this.fadeCurtain = this.add
      .rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0xfffbeb, 0)
      .setDepth(9500);
  }

  private createControlsGuideModal(cx: number, cy: number): void {
    const panelW = 592;
    const panelH = 318;
    const left = cx - panelW / 2;
    const top = cy - panelH / 2;
    const gm = ID_TEXT.bossDuel.controlsGuideModal;

    const frame = createPixelPanelGraphics(this, cx, cy, panelW, panelH, 'scroll', {
      alpha: 0.99,
      withRollers: true,
      withShadow: true,
    });

    const heading = this.add
      .text(cx, top + 24, gm.heading, {
        fontFamily: 'monospace',
        fontSize: '13.5px',
        fontStyle: 'bold',
        color: '#fef08a',
        stroke: '#291506',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    const headerDivider = this.add.rectangle(cx, top + 39, panelW - 44, 1.5, 0xe6b84c, 0.72);

    const listBox = this.add
      .rectangle(cx, top + 120, panelW - 36, 150, 0x0d1a21, 0.94)
      .setStrokeStyle(1, 0x2a5462);

    const elements: Phaser.GameObjects.GameObject[] = [
      frame,
      heading,
      headerDivider,
      listBox,
    ];

    const rowStartY = top + 59;
    const rowStep = 24;
    const keyPillW = 156;
    const keyPillX = left + 26 + keyPillW / 2;
    const colonX = left + 189;
    const descX = left + 198;

    gm.entries.forEach((entry, idx) => {
      const rowY = rowStartY + idx * rowStep;
      const isUltimateRow = idx === gm.entries.length - 1;

      const rowStripe = this.add.rectangle(
        cx,
        rowY,
        panelW - 44,
        22,
        idx % 2 === 0 ? 0x132732 : 0x0f1f28,
        0.95,
      );

      const keyPill = this.add
        .rectangle(
          keyPillX,
          rowY,
          keyPillW,
          17,
          isUltimateRow ? 0x5c3c10 : 0x183945,
          0.98,
        )
        .setStrokeStyle(1, isUltimateRow ? 0xfef08a : 0x35b89a);

      const keyLabel = this.add
        .text(keyPillX, rowY, entry.keys, {
          fontFamily: 'monospace',
          fontSize: '8.5px',
          fontStyle: 'bold',
          color: isUltimateRow ? '#fffbeb' : '#fef08a',
        })
        .setOrigin(0.5);

      const colonLabel = this.add
        .text(colonX, rowY, ':', {
          fontFamily: 'monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#5eead4',
        })
        .setOrigin(0.5);

      const descLabel = this.add
        .text(descX, rowY, entry.action, {
          fontFamily: 'monospace',
          fontSize: '9px',
          color: isUltimateRow ? '#fef08a' : '#f8fafc',
          wordWrap: { width: panelW - 224 },
        })
        .setOrigin(0, 0.5);

      elements.push(rowStripe, keyPill, keyLabel, colonLabel, descLabel);
    });

    const tipBox = this.add
      .rectangle(cx, top + 221, panelW - 36, 38, 0x281319, 0.96)
      .setStrokeStyle(1.5, 0xf59e0b);
    const tipText = this.add
      .text(cx, top + 221, gm.tipText, {
        fontFamily: 'monospace',
        fontSize: '8.5px',
        fontStyle: 'italic',
        color: '#fde68a',
        align: 'center',
        wordWrap: { width: panelW - 60 },
        lineSpacing: 3,
      })
      .setOrigin(0.5);

    const btnY = top + 266;
    this.controlsGuideCloseBg = this.add
      .rectangle(cx, btnY, 232, 30, 0x26896d)
      .setStrokeStyle(2, 0xfef08a)
      .setInteractive({ useHandCursor: true });
    const closeLabel = this.add
      .text(cx, btnY, gm.closeButton, {
        fontFamily: 'monospace',
        fontSize: '11.5px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    this.controlsGuideCloseBg.on('pointerover', () =>
      this.controlsGuideCloseBg.setFillStyle(0x2ca07e),
    );
    this.controlsGuideCloseBg.on('pointerout', () =>
      this.controlsGuideCloseBg.setFillStyle(0x26896d),
    );
    this.controlsGuideCloseBg.on('pointerdown', () =>
      this.closeControlsGuideAndStartDuel(false),
    );

    const closeHint = this.add
      .text(cx, top + 296, gm.closeHint, {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: '#9bc4b8',
      })
      .setOrigin(0.5);

    elements.push(tipBox, tipText, this.controlsGuideCloseBg, closeLabel, closeHint);

    this.controlsGuideModal = this.add
      .container(0, 0, elements)
      .setDepth(9030)
      .setVisible(false);
  }

  private openControlsGuideModal(): void {
    this.phase = 'controls_guide';
    this.controlsGuideKeyboardReady = false;
    this.modalInputReadyAfter =
      Math.max(this.time.now, this.game.loop.time) + CONTROLS_GUIDE_INPUT_GUARD_MS;

    this.modalBackdrop.setVisible(true);
    this.controlsGuideModal.setVisible(true);
    this.defeatModal.setVisible(false);
    this.xiushenModal.setVisible(false);
    this.resolutionModal.setVisible(false);

    this.time.delayedCall(CONTROLS_GUIDE_INPUT_GUARD_MS, () => {
      if (this.phase === 'controls_guide') {
        this.controlsGuideKeyboardReady = true;
      }
    });
  }

  private closeControlsGuideAndStartDuel(fromKeyboard = false): void {
    if (this.phase !== 'controls_guide') {
      return;
    }
    if (
      fromKeyboard &&
      (!this.controlsGuideKeyboardReady || this.time.now < this.modalInputReadyAfter)
    ) {
      return;
    }

    getAudioManager(this).playSfx('menu_click');
    this.controlsGuideModal.setVisible(false);
    this.modalBackdrop.setVisible(false);
    this.playRoundIntroBanner();
  }

  private createDefeatModal(cx: number, cy: number): void {
    const panelW = 496;
    const panelH = 228;
    const left = cx - panelW / 2;
    const top = cy - panelH / 2;
    const dm = ID_TEXT.bossDuel.defeatModal;

    const frame = createPixelPanelGraphics(this, cx, cy, panelW, panelH, 'crimson', {
      alpha: 0.99,
      withRollers: true,
      withShadow: true,
    });
    const heading = this.add
      .text(cx, top + 28, dm.heading, {
        fontFamily: 'monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fca5a5',
        stroke: '#260808',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    const portraitBg = this.add
      .rectangle(left + 50, top + 90, 52, 52, 0x2d1115)
      .setStrokeStyle(1.5, 0xef4444);
    const portrait = this.add
      .image(left + 50, top + 90, TEXTURE_KEYS.RIVAL_NATAN)
      .setScale(1.3);

    this.defeatBodyText = this.add.text(left + 88, top + 64, dm.koReason, {
      fontFamily: 'monospace',
      fontSize: '9.5px',
      color: '#fffbeb',
      wordWrap: { width: panelW - 110 },
      lineSpacing: 3,
    });

    const tipBox = this.add
      .rectangle(cx, top + 138, panelW - 36, 40, 0x162430, 0.96)
      .setStrokeStyle(1, 0x35b89a);
    const tipText = this.add
      .text(cx, top + 138, dm.tipText, {
        fontFamily: 'monospace',
        fontSize: '8.5px',
        color: '#a7f3d0',
        align: 'center',
        wordWrap: { width: panelW - 54 },
        lineSpacing: 2,
      })
      .setOrigin(0.5);

    const btnY = top + panelH - 42;
    this.defeatRematchBg = this.add
      .rectangle(cx, btnY, 224, 32, 0x26896d)
      .setStrokeStyle(2, 0xfef08a)
      .setInteractive({ useHandCursor: true });
    const rematchLabel = this.add
      .text(cx, btnY, dm.rematchButton, {
        fontFamily: 'monospace',
        fontSize: '11.5px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    this.defeatRematchBg.on('pointerover', () =>
      this.defeatRematchBg.setFillStyle(0x2ca07e),
    );
    this.defeatRematchBg.on('pointerout', () =>
      this.defeatRematchBg.setFillStyle(0x26896d),
    );
    this.defeatRematchBg.on('pointerdown', () => this.restartDuelOnly());

    const hint = this.add
      .text(cx, top + panelH - 15, dm.rematchHint, {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: '#cbd5e1',
      })
      .setOrigin(0.5);

    this.defeatModal = this.add
      .container(0, 0, [
        frame,
        heading,
        portraitBg,
        portrait,
        this.defeatBodyText,
        tipBox,
        tipText,
        this.defeatRematchBg,
        rematchLabel,
        hint,
      ])
      .setDepth(9020)
      .setVisible(false);
  }

  private createXiushenChoiceModal(cx: number, cy: number): void {
    const panelW = 548;
    const panelH = 248;
    const left = cx - panelW / 2;
    const top = cy - panelH / 2;
    const xm = ID_TEXT.bossDuel.xiushenModal;

    const frame = createPixelPanelGraphics(this, cx, cy, panelW, panelH, 'scroll', {
      alpha: 0.99,
      withRollers: true,
      withShadow: true,
    });

    const badge = this.add
      .text(cx, top + 24, xm.badge, {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fef08a',
        stroke: '#291506',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    const subtitle = this.add
      .text(cx, top + 42, xm.heading, {
        fontFamily: 'monospace',
        fontSize: '9.5px',
        fontStyle: 'bold',
        color: '#5eead4',
      })
      .setOrigin(0.5);

    const promptBox = this.add
      .rectangle(cx, top + 84, panelW - 36, 52, 0x10222b, 0.96)
      .setStrokeStyle(1.5, 0xe6b84c);
    const promptText = this.add
      .text(cx, top + 84, xm.prompt, {
        fontFamily: 'monospace',
        fontSize: '9.5px',
        color: '#fffbeb',
        align: 'center',
        wordWrap: { width: panelW - 58 },
        lineSpacing: 3,
      })
      .setOrigin(0.5);

    const elements: Phaser.GameObjects.GameObject[] = [
      frame,
      badge,
      subtitle,
      promptBox,
      promptText,
    ];

    this.xiushenChoiceButtons = [];
    xm.choices.forEach((choice, idx) => {
      const optY = top + 140 + idx * 46;
      const bg = this.add
        .rectangle(cx, optY, panelW - 36, 38, 0x16323d, 0.98)
        .setStrokeStyle(1.5, 0x35b89a)
        .setInteractive({ useHandCursor: true });
      const label = this.add
        .text(left + 32, optY, choice.label, {
          fontFamily: 'monospace',
          fontSize: '9.5px',
          fontStyle: 'bold',
          color: '#f8fafc',
          wordWrap: { width: panelW - 64 },
          lineSpacing: 2,
        })
        .setOrigin(0, 0.5);

      const optionIndex = idx as 0 | 1;
      bg.on('pointerover', () => {
        if (this.phase !== 'xiushen_choice') {
          return;
        }
        this.focusedXiushenIndex = optionIndex;
        this.renderXiushenChoiceHighlight();
      });
      bg.on('pointerdown', () => {
        if (this.phase === 'xiushen_choice') {
          this.confirmXiushenChoice(choice.id);
        }
      });

      this.xiushenChoiceButtons.push({ id: choice.id, bg, label });
      elements.push(bg, label);
    });

    const hint = this.add
      .text(cx, top + panelH - 18, xm.chooseHint, {
        fontFamily: 'monospace',
        fontSize: '8.5px',
        color: '#9bc4b8',
      })
      .setOrigin(0.5);
    elements.push(hint);

    this.xiushenModal = this.add
      .container(0, 0, elements)
      .setDepth(9024)
      .setVisible(false);
  }

  private createResolutionDialogueModal(cx: number, cy: number): void {
    const panelW = 556;
    const panelH = 166;
    const left = cx - panelW / 2;
    const top = cy - panelH / 2;

    const frame = createPixelPanelGraphics(this, cx, cy, panelW, panelH, 'scroll', {
      alpha: 0.99,
      withRollers: true,
      withShadow: true,
    });

    const clickZone = this.add
      .rectangle(cx, cy, panelW, panelH, 0x000000, 0)
      .setInteractive({ useHandCursor: true });
    clickZone.on('pointerdown', () => this.advanceResolutionDialogue());

    this.resolutionPortraitFrame = this.add
      .rectangle(left + 50, cy, 62, 68, 0x162933)
      .setStrokeStyle(2, 0xf4c95d);
    this.resolutionPortrait = this.add
      .image(left + 50, cy, TEXTURE_KEYS.XIAO_LI)
      .setScale(1.45);

    this.resolutionSpeakerText = this.add.text(left + 94, top + 18, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#fef08a',
    });

    this.resolutionCounterText = this.add
      .text(left + panelW - 20, top + 18, '', {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#9bc4b8',
      })
      .setOrigin(1, 0);

    this.resolutionBodyText = this.add.text(left + 94, top + 40, '', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#fffbeb',
      wordWrap: { width: panelW - 118 },
      lineSpacing: 3.5,
    });

    this.resolutionHintText = this.add
      .text(left + panelW - 20, top + panelH - 18, ID_TEXT.bossDuel.resolution.continueHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#5eead4',
      })
      .setOrigin(1, 0.5);

    this.resolutionModal = this.add
      .container(0, 0, [
        frame,
        clickZone,
        this.resolutionPortraitFrame,
        this.resolutionPortrait,
        this.resolutionSpeakerText,
        this.resolutionCounterText,
        this.resolutionBodyText,
        this.resolutionHintText,
      ])
      .setDepth(9026)
      .setVisible(false);
  }

  // =========================================================================
  // 6. Keyboard Controls (Combat + Modal Navigation)
  // =========================================================================

  private setupInputs(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) {
      return;
    }

    this.keys = {
      a: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      d: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      w: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      s: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      j: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.J),
      k: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.K),
      l: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.L),
      space: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      left: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      right: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      up: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
      down: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
    };

    const audio = getAudioManager(this);

    // Global audio toggle [M]
    keyboard.on('keydown-M', () => {
      audio.toggleMuted();
      if (!audio.isMuted()) {
        audio.playSfx('menu_click');
      }
    });

    // Combat discrete attack/jump triggers + modal handlers
    keyboard.on('keydown-J', () => {
      if (this.phase === 'fighting') {
        this.queueOrExecutePlayerAttack('quick');
      }
    });

    keyboard.on('keydown-K', () => {
      if (this.phase === 'fighting') {
        this.queueOrExecutePlayerAttack('heavy');
      }
    });

    const handleJumpOrModalUp = (): void => {
      if (this.phase === 'fighting') {
        this.tryPlayerJump();
      } else if (this.phase === 'xiushen_choice') {
        this.focusedXiushenIndex = this.focusedXiushenIndex === 0 ? 1 : 0;
        audio.playSfx('menu_hover');
        this.renderXiushenChoiceHighlight();
      }
    };
    keyboard.on('keydown-W', handleJumpOrModalUp);
    keyboard.on('keydown-UP', handleJumpOrModalUp);

    const handleModalDown = (): void => {
      if (this.phase === 'xiushen_choice') {
        this.focusedXiushenIndex = this.focusedXiushenIndex === 0 ? 1 : 0;
        audio.playSfx('menu_hover');
        this.renderXiushenChoiceHighlight();
      }
    };
    keyboard.on('keydown-S', handleModalDown);
    keyboard.on('keydown-DOWN', handleModalDown);

    keyboard.on('keydown-ONE', () => {
      if (this.phase === 'xiushen_choice') {
        this.confirmXiushenChoice('invite_xiushen');
      }
    });
    keyboard.on('keydown-TWO', () => {
      if (this.phase === 'xiushen_choice') {
        this.confirmXiushenChoice('conquer_ego');
      }
    });
    keyboard.on('keydown-NUMPAD_ONE', () => {
      if (this.phase === 'xiushen_choice') {
        this.confirmXiushenChoice('invite_xiushen');
      }
    });
    keyboard.on('keydown-NUMPAD_TWO', () => {
      if (this.phase === 'xiushen_choice') {
        this.confirmXiushenChoice('conquer_ego');
      }
    });

    keyboard.on('keydown-R', () => {
      if (this.phase === 'defeat_modal') {
        this.restartDuelOnly();
      }
    });

    const handleSpaceOrEnter = (isSpace: boolean, event?: KeyboardEvent): void => {
      if (this.phase === 'controls_guide') {
        if (event?.repeat) {
          return;
        }
        this.closeControlsGuideAndStartDuel(true);
        return;
      }
      if (this.phase === 'fighting') {
        if (isSpace) {
          this.queueOrExecutePlayerAttack('ultimate');
        }
        return;
      }
      if (this.time.now < this.modalInputReadyAfter) {
        return;
      }
      if (this.phase === 'defeat_modal') {
        this.restartDuelOnly();
      } else if (this.phase === 'xiushen_choice') {
        const picked = this.xiushenChoiceButtons[this.focusedXiushenIndex];
        if (picked) {
          this.confirmXiushenChoice(picked.id);
        }
      } else if (this.phase === 'post_duel_dialogue') {
        this.advanceResolutionDialogue();
      }
    };

    keyboard.on('keydown-SPACE', (event: KeyboardEvent) => handleSpaceOrEnter(true, event));
    keyboard.on('keydown-ENTER', (event: KeyboardEvent) => handleSpaceOrEnter(false, event));
  }

  // =========================================================================
  // 7. Player Combat Loop (Xiao Li — Wude & Wu Chang Moveset)
  // =========================================================================

  private isPlayerGrounded(): boolean {
    return this.playerY >= ARENA_GROUND_Y - 0.5;
  }

  private tryPlayerJump(): void {
    if (
      !this.isPlayerGrounded() ||
      this.playerState === 'hitstun' ||
      this.playerState === 'attack'
    ) {
      return;
    }
    this.playerVy = PLAYER_JUMP_VELOCITY;
    this.playerState = 'move';
    this.playerWasGrounded = false;
    this.playerRecentLightSpamCount = 0;
    getAudioManager(this).playSfx('dash');
    this.spawnSparks(this.playerX, ARENA_GROUND_Y - 4, 0x5eead4, 6, 75);
    this.spawnFloatingCallout(this.playerX, this.playerY - 68, ID_TEXT.bossDuel.jumpCallout, '#7dd3fc');
  }

  private queueOrExecutePlayerAttack(kind: 'quick' | 'heavy' | 'ultimate'): void {
    if (kind === 'ultimate' && !canActivateUltimate(this.playerHarmony)) {
      return;
    }
    if (this.playerState === 'hitstun') {
      return;
    }
    if (this.playerState === 'attack') {
      // Allow smooth input buffering during attack recovery or late active frames
      this.playerBufferedAttack = kind;
      this.playerBufferTimerMs = INPUT_BUFFER_WINDOW_MS;
      return;
    }
    this.startPlayerAttack(kind);
  }

  private startPlayerAttack(kind: 'quick' | 'heavy' | 'ultimate'): void {
    let attackId: PlayerAttackId;
    if (kind === 'ultimate') {
      if (!canActivateUltimate(this.playerHarmony)) {
        return;
      }
      attackId = 'ultimate';
      this.playerHarmony = 0;
      this.playerComboStep = 0;
      this.playerComboWindowMs = 0;
      this.playerRecentLightSpamCount = 0;
    } else if (kind === 'heavy') {
      attackId = 'heavy';
      this.playerComboStep = 0;
      this.playerComboWindowMs = 0;
      this.playerRecentLightSpamCount = 0;
    } else {
      attackId = getNextComboAttack(
        this.playerComboStep,
        this.playerComboWindowMs > 0,
      );
      this.playerComboStep =
        attackId === 'combo1' ? 1 : attackId === 'combo2' ? 2 : 3;
      this.playerComboWindowMs = COMBO_CHAIN_WINDOW_MS;
      this.playerRecentLightSpamCount += 1;
      this.playerLightSpamDecayMs = 1550;
      this.tryBossAntiSpamGuardReaction();
    }

    const spec = PLAYER_ATTACK_SPECS[attackId];
    this.playerState = 'attack';
    this.playerActiveAttack = attackId;
    this.playerAttackPhase = 'startup';
    this.playerStateTimerMs = spec.startupMs;
    this.playerAttackHitLanded = false;
    this.playerBufferedAttack = null;
    this.playerBufferTimerMs = 0;
    this.playerFacing = this.bossX >= this.playerX ? 1 : -1;

    const audio = getAudioManager(this);
    if (attackId === 'ultimate') {
      this.playerInvulnMs = spec.startupMs + spec.activeMs + 80;
      audio.playSfx('ultimate');
      this.triggerUltimateSuperFlash();
    } else if (attackId === 'heavy') {
      audio.playSfx('dash');
      this.spawnFloatingCallout(
        this.playerX,
        this.playerY - 72,
        ID_TEXT.bossDuel.heavyCallout,
        '#fef08a',
      );
    } else {
      audio.playSfx('step');
    }
  }

  private triggerUltimateSuperFlash(): void {
    this.ultimateOverlay.setVisible(true).setAlpha(0);
    this.tweens.killTweensOf(this.ultimateOverlay);
    this.tweens.add({
      targets: this.ultimateOverlay,
      alpha: 1,
      duration: 120,
      ease: 'Quad.easeOut',
    });

    // Swirl the 5 Wu Chang Hanzi emblems inward toward Xiao Li
    this.ultimateHanziNodes.forEach((node, idx) => {
      const angle = Phaser.Math.DegToRad(-155 + idx * 32);
      const startX = GAME_WIDTH / 2 + Math.cos(angle) * 165;
      const startY = 205 + Math.sin(angle) * 58;
      node.setPosition(startX, startY).setScale(1.25).setAlpha(1);
      this.tweens.killTweensOf(node);
      this.tweens.add({
        targets: node,
        x: this.playerX + this.playerFacing * 28,
        y: this.playerY - 34,
        scaleX: 0.65,
        scaleY: 0.65,
        duration: 420,
        ease: 'Cubic.easeIn',
      });
    });

    this.time.delayedCall(470, () => {
      this.tweens.add({
        targets: this.ultimateOverlay,
        alpha: 0,
        duration: 210,
        onComplete: () => {
          this.ultimateOverlay.setVisible(false);
        },
      });
    });
  }

  private updatePlayerCombat(dtMs: number, dtSec: number): void {
    if (this.playerFlashTimerMs > 0) {
      this.playerFlashTimerMs = Math.max(0, this.playerFlashTimerMs - dtMs);
    }
    if (this.playerInvulnMs > 0) {
      this.playerInvulnMs = Math.max(0, this.playerInvulnMs - dtMs);
    }
    if (this.playerComboWindowMs > 0 && this.playerState !== 'attack') {
      this.playerComboWindowMs = Math.max(0, this.playerComboWindowMs - dtMs);
      if (this.playerComboWindowMs === 0) {
        this.playerComboStep = 0;
      }
    }
    if (this.playerComboDisplayTimerMs > 0) {
      this.playerComboDisplayTimerMs = Math.max(0, this.playerComboDisplayTimerMs - dtMs);
      if (this.playerComboDisplayTimerMs === 0) {
        this.playerComboDisplayCount = 0;
        this.playerComboBadge.setVisible(false);
      }
    }
    if (this.playerBufferTimerMs > 0) {
      this.playerBufferTimerMs = Math.max(0, this.playerBufferTimerMs - dtMs);
      if (this.playerBufferTimerMs === 0) {
        this.playerBufferedAttack = null;
      }
    }
    if (this.playerLightSpamDecayMs > 0) {
      this.playerLightSpamDecayMs = Math.max(0, this.playerLightSpamDecayMs - dtMs);
      if (this.playerLightSpamDecayMs === 0) {
        this.playerRecentLightSpamCount = 0;
      }
    }
    if (this.playerConsecutiveHitsDecayMs > 0 && this.playerState !== 'hitstun') {
      this.playerConsecutiveHitsDecayMs = Math.max(0, this.playerConsecutiveHitsDecayMs - dtMs);
      if (this.playerConsecutiveHitsDecayMs === 0) {
        this.playerConsecutiveHitsTaken = 0;
      }
    }

    const keys = this.keys;
    const moveLeft = Boolean(keys && (keys.a.isDown || keys.left.isDown));
    const moveRight = Boolean(keys && (keys.d.isDown || keys.right.isDown));
    const guardHeld = Boolean(keys && (keys.l.isDown || keys.s.isDown || keys.down.isDown));

    // Apply gravity & vertical motion
    if (!this.isPlayerGrounded() || this.playerVy < 0) {
      this.playerVy += FIGHTER_GRAVITY * dtSec;
      this.playerY += this.playerVy * dtSec;
      if (this.playerY >= ARENA_GROUND_Y) {
        this.playerY = ARENA_GROUND_Y;
        this.playerVy = 0;
        if (!this.playerWasGrounded) {
          this.playerWasGrounded = true;
          this.spawnSparks(this.playerX, ARENA_GROUND_Y, 0x94a3b8, 4, 48);
        }
      }
    }

    // State machine
    if (this.playerState === 'hitstun') {
      this.playerStateTimerMs -= dtMs;
      this.playerX = clampNumber(
        this.playerX + this.playerVx * dtSec,
        ARENA_LEFT_X,
        ARENA_RIGHT_X,
      );
      this.playerVx *= Math.pow(0.06, dtSec);
      if (this.playerStateTimerMs <= 0) {
        this.playerState = 'idle';
        this.playerVx = 0;
      }
      return;
    }

    if (this.playerState === 'attack' && this.playerActiveAttack) {
      const spec = PLAYER_ATTACK_SPECS[this.playerActiveAttack];
      this.playerStateTimerMs -= dtMs;

      // Subtle forward momentum on active strike
      if (this.playerAttackPhase === 'active') {
        const lungeSpeed =
          this.playerActiveAttack === 'ultimate'
            ? 85
            : this.playerActiveAttack === 'heavy'
              ? 64
              : 44;
        this.playerX = clampNumber(
          this.playerX + this.playerFacing * lungeSpeed * dtSec,
          ARENA_LEFT_X,
          ARENA_RIGHT_X,
        );
        if (!this.playerAttackHitLanded) {
          this.tryResolvePlayerHit(this.playerActiveAttack);
        }
      } else if (!this.isPlayerGrounded()) {
        // Gentle air drift while attacking mid-air
        const dir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
        this.playerX = clampNumber(
          this.playerX + dir * (PLAYER_AIR_MOVE_SPEED * 0.45) * dtSec,
          ARENA_LEFT_X,
          ARENA_RIGHT_X,
        );
      }

      if (this.playerStateTimerMs <= 0) {
        if (this.playerAttackPhase === 'startup') {
          this.playerAttackPhase = 'active';
          this.playerStateTimerMs = spec.activeMs;
          if (this.playerActiveAttack === 'ultimate') {
            this.cameras.main.shake(210, 0.0085);
            this.spawnSparks(
              this.playerX + this.playerFacing * 56,
              this.playerY - 34,
              0xfef08a,
              18,
              190,
            );
          }
        } else if (this.playerAttackPhase === 'active') {
          this.playerAttackPhase = 'recovery';
          this.playerStateTimerMs = spec.recoveryMs;
        } else {
          // Attack finished — immediately fire buffered chain combo if queued!
          const nextBuffered = this.playerBufferedAttack;
          this.playerState = 'idle';
          this.playerActiveAttack = null;
          this.playerBufferedAttack = null;
          this.playerBufferTimerMs = 0;
          if (nextBuffered) {
            this.startPlayerAttack(nextBuffered);
          }
        }
      } else if (
        this.playerAttackPhase === 'recovery' &&
        this.playerAttackHitLanded &&
        this.playerBufferedAttack === 'quick' &&
        (this.playerActiveAttack === 'combo1' || this.playerActiveAttack === 'combo2') &&
        this.playerStateTimerMs <= spec.recoveryMs * 0.55
      ) {
        // Snappy arcade combo-cancel on hit for fluid 3-hit J-J-J rhythm!
        this.playerBufferedAttack = null;
        this.playerBufferTimerMs = 0;
        this.startPlayerAttack('quick');
      }
      return;
    }

    // Free movement / Perisai Li guard
    this.playerFacing = this.bossX >= this.playerX ? 1 : -1;

    if (guardHeld && this.isPlayerGrounded()) {
      this.playerState = 'guard';
      this.playerVx = 0;
      return;
    }

    const moveDir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
    if (moveDir !== 0) {
      const speed = this.isPlayerGrounded() ? PLAYER_MOVE_SPEED : PLAYER_AIR_MOVE_SPEED;
      this.playerVx = moveDir * speed;
      this.playerX = clampNumber(
        this.playerX + this.playerVx * dtSec,
        ARENA_LEFT_X,
        ARENA_RIGHT_X,
      );
      this.playerState = 'move';
    } else {
      this.playerVx = 0;
      this.playerState = 'idle';
    }
  }

  private tryBossAntiSpamGuardReaction(): void {
    const dist = Math.abs(this.bossX - this.playerX);
    if (dist > 98 || this.bossInvulnMs > 0) {
      return;
    }
    const canReact =
      this.bossState === 'idle' ||
      this.bossState === 'approach' ||
      this.bossState === 'retreat' ||
      (this.bossState === 'guard' && !this.bossPendingCounter) ||
      (this.bossState === 'recovery' && this.bossStateTimerMs <= 95);
    if (!canReact) {
      return;
    }
    const phaseTwo = isBossPhaseTwo(this.bossHp, BOSS_MAX_HP);
    if (shouldBossAntiSpamCounter(this.playerRecentLightSpamCount, phaseTwo, Math.random())) {
      this.bossState = 'guard';
      this.bossActiveAttack = null;
      this.bossPendingCounter = true;
      this.bossStateTimerMs = 215;
      this.bossFacing = this.playerX >= this.bossX ? 1 : -1;
    }
  }

  private tryResolvePlayerHit(attackId: PlayerAttackId): void {
    const spec = PLAYER_ATTACK_SPECS[attackId];
    const dx = this.bossX - this.playerX;
    const dist = Math.abs(dx);
    const facingTarget = dx * this.playerFacing >= -26;
    const verticalOk = Math.abs(this.bossY - this.playerY) <= 58 || attackId === 'ultimate';

    if (dist > spec.range || !facingTarget || !verticalOk) {
      return;
    }

    // Anti-stunlock invulnerability frames prevent infinite corner juggling
    if (this.bossInvulnMs > 0 && attackId !== 'ultimate') {
      this.playerAttackHitLanded = true;
      this.spawnSparks(this.bossX, this.bossY - 36, 0xd8b4fe, 6, 105);
      return;
    }

    this.playerAttackHitLanded = true;
    const bossGuarding = this.bossState === 'guard';
    const result = computeIncomingDamageToBoss(attackId, bossGuarding);

    this.bossHp = Math.max(0, this.bossHp - result.finalDamage);
    this.bossTrailHoldMs = 240;
    this.playerHarmony = addHarmony(this.playerHarmony, result.harmonyGain);

    const hitX = (this.playerX + this.bossX) / 2 + this.playerFacing * 10;
    const hitY = this.bossY - 36;
    const audio = getAudioManager(this);

    if (result.blocked) {
      audio.playSfx('block');
      this.bossVx = this.playerFacing * result.knockback * 2.1;
      this.bossX = clampNumber(
        this.bossX + this.playerFacing * (result.knockback * 0.22),
        ARENA_LEFT_X,
        ARENA_RIGHT_X,
      );
      this.spawnSparks(hitX, hitY, 0xc084fc, 9, 130);
      this.hitstopMs = 38;

      // Anti-spam immediate counter strike right after blocking Xiao Li's J-spam!
      if (this.bossPendingCounter && this.bossHp > 0) {
        this.bossPendingCounter = false;
        this.playerRecentLightSpamCount = 0;
        this.bossConsecutiveHitsTaken = 0;
        this.spawnFloatingCallout(
          this.bossX,
          this.bossY - 80,
          ID_TEXT.bossDuel.bossCounterCallout,
          '#fca5a5',
        );
        this.startBossAttack(
          'counter_strike',
          getBossPhaseTuning(this.bossHp, BOSS_MAX_HP).shadowDashCooldownMs,
        );
      }
    } else {
      audio.playSfx(spec.isHeavyFeedback ? 'hit_heavy' : 'hit_light');
      this.bossFlashTimerMs = 120;
      this.bossPendingCounter = false;
      this.bossConsecutiveHitsTaken += 1;
      this.bossConsecutiveHitsDecayMs = 1200;
      this.shadowDashAlertText.setVisible(false);

      // Gold & Azure hit sparks (no blood!)
      this.spawnSparks(
        hitX,
        hitY,
        attackId === 'ultimate' ? 0xfef08a : 0x38bdf8,
        spec.isHeavyFeedback ? 14 : 8,
        spec.isHeavyFeedback ? 170 : 115,
      );
      this.spawnSparks(hitX, hitY, 0xf4c95d, spec.isHeavyFeedback ? 10 : 5, 130);

      // Combo counter display
      this.playerComboDisplayCount += 1;
      this.playerComboDisplayTimerMs = 1350;
      if (this.playerComboDisplayCount >= 2) {
        this.playerComboBadge
          .setText(ID_TEXT.bossDuel.comboCallout(this.playerComboDisplayCount))
          .setVisible(true);
      }

      this.hitstopMs = attackId === 'ultimate' ? 110 : spec.isHeavyFeedback ? 72 : 44;
      if (spec.isHeavyFeedback) {
        this.cameras.main.shake(
          attackId === 'ultimate' ? 220 : 120,
          attackId === 'ultimate' ? 0.009 : 0.0045,
        );
      }
      if (result.guardBroken) {
        this.spawnFloatingCallout(this.bossX, this.bossY - 78, 'PERTAHANAN PECAH!', '#fef08a');
      }

      // Check anti-stunlock / anti-corner-trap escape after full 3-hit combo or corner pressure!
      const triggerBreak =
        this.bossHp > 0 &&
        shouldBossTriggerAntiStunlock({
          consecutiveHitsTaken: this.bossConsecutiveHitsTaken,
          attackId,
          bossX: this.bossX,
        });

      if (triggerBreak) {
        this.bossConsecutiveHitsTaken = 0;
        this.playerRecentLightSpamCount = 0;
        this.bossInvulnMs = BOSS_ANTI_STUNLOCK_INVULN_MS;
        this.bossActiveAttack = null;

        const nearCorner = isBossNearCorner(this.bossX);
        if (nearCorner || Math.random() < 0.8) {
          // Invulnerable shadow-evade cleanly away from corner/pressure!
          this.bossState = 'evade';
          this.bossStateTimerMs = 235;
          this.bossDashGhostCooldownMs = 0;
          this.bossEvadeDir = nearCorner
            ? this.bossX < GAME_WIDTH / 2
              ? 1
              : -1
            : this.bossX >= this.playerX
              ? 1
              : -1;
          this.bossVx = 0;
          audio.playSfx('dash');
          this.spawnFloatingCallout(
            this.bossX,
            this.bossY - 82,
            ID_TEXT.bossDuel.bossEvadeCallout,
            '#d8b4fe',
          );
        } else {
          // Brief poise counter right back out of mid-arena combo pressure!
          this.spawnFloatingCallout(
            this.bossX,
            this.bossY - 82,
            ID_TEXT.bossDuel.bossCounterCallout,
            '#fca5a5',
          );
          this.startBossAttack(
            'counter_strike',
            getBossPhaseTuning(this.bossHp, BOSS_MAX_HP).shadowDashCooldownMs,
          );
        }
      } else {
        this.bossState = 'hitstun';
        this.bossActiveAttack = null;
        this.bossStateTimerMs =
          attackId === 'ultimate' ? 350 : attackId === 'heavy' ? 235 : 170;
        this.bossVx = this.playerFacing * result.knockback * 2.25;
      }
    }

    // Trigger Phase 2 red aura flash + "Rival Natan mulai serius!" once HP drops below 50%
    if (!this.bossPhase2Announced && isBossPhaseTwo(this.bossHp, BOSS_MAX_HP)) {
      this.bossPhase2Announced = true;
      this.bossPhase2AuraFlashMs = 720;
      this.bossSubtitleText
        .setText(`${ID_TEXT.bossDuel.bossSubtitlePhase2} •`)
        .setColor('#fca5a5');
      this.phase2BannerText
        .setText(ID_TEXT.bossDuel.bossPhase2Callout)
        .setVisible(true)
        .setAlpha(1);
      audio.playSfx('dash_warn');
      this.cameras.main.shake(150, 0.005);
      this.spawnSparks(this.bossX, this.bossY - 34, 0xef4444, 16, 175);
      this.spawnSparks(this.bossX, this.bossY - 34, 0xc084fc, 12, 145);
      this.time.delayedCall(2200, () => {
        this.tweens.add({
          targets: this.phase2BannerText,
          alpha: 0,
          duration: 300,
          onComplete: () => this.phase2BannerText.setVisible(false).setAlpha(1),
        });
      });
    }
  }

  // =========================================================================
  // 8. Final Boss AI: Rival Natan (Active Pressure, Counters, 0.38s Shadow Dash)
  // =========================================================================

  private updateBossAiAndCombat(dtMs: number, dtSec: number): void {
    if (this.bossFlashTimerMs > 0) {
      this.bossFlashTimerMs = Math.max(0, this.bossFlashTimerMs - dtMs);
    }
    if (this.bossInvulnMs > 0) {
      this.bossInvulnMs = Math.max(0, this.bossInvulnMs - dtMs);
    }
    if (this.bossPhase2AuraFlashMs > 0) {
      this.bossPhase2AuraFlashMs = Math.max(0, this.bossPhase2AuraFlashMs - dtMs);
    }
    if (this.bossShadowDashCooldownMs > 0) {
      this.bossShadowDashCooldownMs = Math.max(0, this.bossShadowDashCooldownMs - dtMs);
    }
    if (this.bossConsecutiveHitsDecayMs > 0 && this.bossState !== 'hitstun') {
      this.bossConsecutiveHitsDecayMs = Math.max(0, this.bossConsecutiveHitsDecayMs - dtMs);
      if (this.bossConsecutiveHitsDecayMs === 0) {
        this.bossConsecutiveHitsTaken = 0;
      }
    }

    const tuning = getBossPhaseTuning(this.bossHp, BOSS_MAX_HP);

    // Invulnerable anti-stunlock corner escape / backstep dash
    if (this.bossState === 'evade') {
      this.bossStateTimerMs -= dtMs;
      this.bossX = clampNumber(
        this.bossX + this.bossEvadeDir * 355 * dtSec,
        ARENA_LEFT_X,
        ARENA_RIGHT_X,
      );
      this.bossFacing = this.playerX >= this.bossX ? 1 : -1;
      this.bossDashGhostCooldownMs -= dtMs;
      if (this.bossDashGhostCooldownMs <= 0) {
        this.bossDashGhostCooldownMs = 58;
        this.spawnBossDashGhost(0x7e22ce);
      }
      // Post-evade short neutral pause so player has space to react
      if (this.bossStateTimerMs <= 0) {
        this.bossState = 'idle';
        this.bossAiDecisionMs = Phaser.Math.Between(240, 380);
      }
      return;
    }

    // Hitstun knockback slide
    if (this.bossState === 'hitstun') {
      this.bossStateTimerMs -= dtMs;
      this.bossX = clampNumber(
        this.bossX + this.bossVx * dtSec,
        ARENA_LEFT_X,
        ARENA_RIGHT_X,
      );
      this.bossVx *= Math.pow(0.05, dtSec);
      if (this.bossStateTimerMs <= 0) {
        this.bossState = 'idle';
        this.bossVx = 0;
        this.bossAiDecisionMs = Phaser.Math.Between(260, 420);
      }
      return;
    }

    // Telegraph phase (0.38s crimson aura for Shadow Dash, distinct windup for Heavy Breaker)
    if (this.bossState === 'telegraph' && this.bossActiveAttack) {
      const spec = BOSS_ATTACK_SPECS[this.bossActiveAttack];
      this.bossStateTimerMs -= dtMs;

      if (this.bossActiveAttack === 'shadow_dash') {
        this.shadowDashAlertText
          .setPosition(this.bossX, this.bossY - 82)
          .setVisible(true);
      }

      if (this.bossStateTimerMs <= 0) {
        this.bossState = 'attack';
        this.bossStateTimerMs = spec.activeMs;
        this.bossAttackHitsDone = 0;
        this.bossComboCueCount = 1;
        this.bossDashGhostCooldownMs = 0;
        this.shadowDashAlertText.setVisible(false);

        const audio = getAudioManager(this);
        if (this.bossActiveAttack === 'shadow_dash' || this.bossActiveAttack === 'heavy_breaker') {
          this.bossDashDirection = this.playerX >= this.bossX ? 1 : -1;
          this.bossFacing = this.bossDashDirection;
          audio.playSfx('dash');
        } else {
          audio.playSfx('step');
        }
      }
      return;
    }

    // Active attack execution
    if (this.bossState === 'attack' && this.bossActiveAttack) {
      const spec = BOSS_ATTACK_SPECS[this.bossActiveAttack];
      this.bossStateTimerMs -= dtMs;

      if (this.bossActiveAttack === 'shadow_dash') {
        this.bossX = clampNumber(
          this.bossX + this.bossDashDirection * spec.dashSpeed * dtSec,
          ARENA_LEFT_X,
          ARENA_RIGHT_X,
        );
        this.bossDashGhostCooldownMs -= dtMs;
        if (this.bossDashGhostCooldownMs <= 0) {
          this.bossDashGhostCooldownMs = 40;
          this.spawnBossDashGhost(0x991b1b);
        }
      } else if (spec.dashSpeed > 0) {
        const moveDir =
          this.bossActiveAttack === 'heavy_breaker' ? this.bossDashDirection : this.bossFacing;
        this.bossX = clampNumber(
          this.bossX + moveDir * spec.dashSpeed * dtSec,
          ARENA_LEFT_X,
          ARENA_RIGHT_X,
        );
      }

      // Multi-hit timing (combo_3hit strikes up to 3 times across its active window!)
      let canCheckHit = this.bossAttackHitsDone === 0;
      if (this.bossActiveAttack === 'combo_3hit') {
        const hit2Ready = this.bossStateTimerMs <= spec.activeMs * 0.66;
        const hit3Ready = this.bossStateTimerMs <= spec.activeMs * 0.33;
        if (hit2Ready && this.bossComboCueCount < 2) {
          this.bossComboCueCount = 2;
          this.bossFacing = this.playerX >= this.bossX ? 1 : -1;
          getAudioManager(this).playSfx('step');
        }
        if (hit3Ready && this.bossComboCueCount < 3) {
          this.bossComboCueCount = 3;
          this.bossFacing = this.playerX >= this.bossX ? 1 : -1;
          getAudioManager(this).playSfx('dash');
        }
        canCheckHit =
          this.bossAttackHitsDone === 0 ||
          (this.bossAttackHitsDone === 1 && hit2Ready) ||
          (this.bossAttackHitsDone === 2 && hit3Ready);
      }

      if (canCheckHit) {
        this.tryResolveBossHit(this.bossActiveAttack);
      }

      if (this.bossStateTimerMs <= 0) {
        // Phase 2 Signature Follow-up: Shadow Dash -> instant Quick Strike chain!
        const distAfterDash = Math.abs(this.playerX - this.bossX);
        if (
          this.bossActiveAttack === 'shadow_dash' &&
          tuning.isPhaseTwo &&
          distAfterDash <= 135 &&
          Math.random() < tuning.dashFollowupChance
        ) {
          this.startBossAttack('quick', tuning.shadowDashCooldownMs);
          return;
        }

        this.bossState = 'recovery';
        this.bossStateTimerMs = tuning.isPhaseTwo
          ? spec.recoveryMsPhase2
          : spec.recoveryMsPhase1;
      }
      return;
    }

    // Post-attack recovery (tight, fair punish window!)
    if (this.bossState === 'recovery') {
      this.bossStateTimerMs -= dtMs;
      if (this.bossStateTimerMs <= 0) {
        this.bossState = 'idle';
        this.bossActiveAttack = null;
        this.bossAiDecisionMs = Phaser.Math.Between(
          tuning.decisionMinMs,
          tuning.decisionMaxMs,
        );
      }
      return;
    }

    // Guarding (reactive block or anti-spam counter stance)
    if (this.bossState === 'guard') {
      this.bossFacing = this.playerX >= this.bossX ? 1 : -1;
      this.bossStateTimerMs -= dtMs;
      if (this.bossStateTimerMs <= 0) {
        const shouldFollowCounter =
          this.bossPendingCounter && Math.abs(this.playerX - this.bossX) <= 95;
        this.bossPendingCounter = false;
        if (shouldFollowCounter) {
          this.startBossAttack('counter_strike', tuning.shadowDashCooldownMs);
        } else {
          this.bossState = 'idle';
          this.bossAiDecisionMs = Phaser.Math.Between(120, 220);
        }
      }
      return;
    }

    // Active Movement & Tactical AI Decisions
    this.bossFacing = this.playerX >= this.bossX ? 1 : -1;
    const dist = Math.abs(this.playerX - this.bossX);

    if (this.bossState === 'approach') {
      if (dist > 58) {
        this.bossX = clampNumber(
          this.bossX + this.bossFacing * tuning.moveSpeed * dtSec,
          ARENA_LEFT_X,
          ARENA_RIGHT_X,
        );
      } else {
        // Closed distance cleanly — act immediately instead of standing idle!
        this.bossAiDecisionMs = Math.min(this.bossAiDecisionMs, 45);
      }
    } else if (this.bossState === 'retreat') {
      this.bossX = clampNumber(
        this.bossX - this.bossFacing * (tuning.moveSpeed * 0.85) * dtSec,
        ARENA_LEFT_X,
        ARENA_RIGHT_X,
      );
    }

    this.bossAiDecisionMs -= dtMs;
    if (this.bossAiDecisionMs > 0) {
      return;
    }

    const intent = selectBossAiIntent({
      distance: dist,
      bossHp: this.bossHp,
      bossMaxHp: BOSS_MAX_HP,
      playerAttacking: this.playerState === 'attack',
      shadowDashReady: this.bossShadowDashCooldownMs <= 0,
      roll: Math.random(),
    });

    if (
      intent === 'quick' ||
      intent === 'combo_3hit' ||
      intent === 'heavy_breaker' ||
      intent === 'shadow_dash'
    ) {
      this.startBossAttack(intent, tuning.shadowDashCooldownMs);
    } else if (intent === 'guard') {
      this.bossState = 'guard';
      this.bossPendingCounter = false;
      this.bossStateTimerMs = tuning.guardDurationMs;
    } else if (intent === 'approach') {
      this.bossState = 'approach';
      this.bossAiDecisionMs = Phaser.Math.Between(
        tuning.decisionMinMs,
        tuning.decisionMaxMs,
      );
    } else {
      this.bossState = 'retreat';
      this.bossAiDecisionMs = Phaser.Math.Between(210, 340);
    }
  }

  private startBossAttack(attackId: BossAttackId, shadowDashCooldownMs: number): void {
    const spec = BOSS_ATTACK_SPECS[attackId];
    this.bossState = 'telegraph';
    this.bossActiveAttack = attackId;
    this.bossStateTimerMs = spec.telegraphMs;
    this.bossFacing = this.playerX >= this.bossX ? 1 : -1;
    this.bossPendingCounter = false;

    if (attackId === 'shadow_dash') {
      this.bossShadowDashCooldownMs = shadowDashCooldownMs;
      this.bossDashDirection = this.bossFacing;
      getAudioManager(this).playSfx('dash_warn');
      this.spawnSparks(this.bossX, this.bossY - 34, 0xef4444, 10, 115);
    } else if (attackId === 'heavy_breaker') {
      this.bossDashDirection = this.bossFacing;
      getAudioManager(this).playSfx('dash');
      this.spawnFloatingCallout(
        this.bossX,
        this.bossY - 80,
        ID_TEXT.bossDuel.bossHeavyBreakerCallout,
        '#d8b4fe',
      );
    }
  }

  private tryResolveBossHit(attackId: BossAttackId): void {
    if (this.playerInvulnMs > 0) {
      return;
    }
    const spec = BOSS_ATTACK_SPECS[attackId];
    const dx = this.playerX - this.bossX;
    const dist = Math.abs(dx);
    const facingPlayer =
      attackId === 'shadow_dash' ? dist <= spec.range : dx * this.bossFacing >= -22;
    const playerAltitude = Math.max(0, ARENA_GROUND_Y - this.playerY);

    // Jumping over Shadow Dash cleanly avoids the strike!
    if (dist > spec.range || !facingPlayer || playerAltitude > spec.maxHitHeight) {
      return;
    }

    this.bossAttackHitsDone += 1;
    const rawDamage = computeBossAttackDamage(attackId, this.bossHp, BOSS_MAX_HP);
    const playerGuarding = this.playerState === 'guard' && this.isPlayerGrounded();
    const res = computeIncomingDamageToPlayer(rawDamage, playerGuarding, attackId);

    this.playerHp = Math.max(0, this.playerHp - res.finalDamage);
    this.playerTrailHoldMs = 240;
    this.playerHarmony = addHarmony(this.playerHarmony, res.harmonyGain);

    const pushDir = this.playerX >= this.bossX ? 1 : -1;
    const hitX = (this.playerX + this.bossX) / 2;
    const hitY = this.playerY - 34;
    const audio = getAudioManager(this);
    const isComboFinisher =
      attackId === 'combo_3hit' && this.bossAttackHitsDone >= spec.maxHits;
    const effectiveHeavy = spec.isHeavyFeedback || isComboFinisher;
    const comboPushScale =
      attackId === 'combo_3hit' && !isComboFinisher ? 0.36 : 1;

    if (res.blocked) {
      // Perisai Li! -80% damage, +10% Bar Harmoni, resets spam & hit streak!
      this.playerRecentLightSpamCount = 0;
      this.playerConsecutiveHitsTaken = 0;
      audio.playSfx('block');
      this.playerX = clampNumber(
        this.playerX + pushDir * (spec.knockback * res.knockbackFactor * 0.42),
        ARENA_LEFT_X,
        ARENA_RIGHT_X,
      );
      this.spawnSparks(hitX, hitY, 0x5eead4, 10, 130);
      this.spawnSparks(hitX, hitY, 0xfef08a, 6, 100);
      this.spawnFloatingCallout(
        this.playerX,
        this.playerY - 76,
        `${ID_TEXT.bossDuel.guardCallout} +${res.harmonyGain}%`,
        '#5eead4',
      );
      this.hitstopMs = 46;
    } else {
      audio.playSfx(effectiveHeavy ? 'hit_heavy' : 'hit_light');
      this.playerFlashTimerMs = 125;
      this.playerState = 'hitstun';
      this.playerActiveAttack = null;
      this.playerStateTimerMs = effectiveHeavy ? 225 : 155;
      this.playerVx = pushDir * spec.knockback * comboPushScale * 2.0;
      this.playerConsecutiveHitsTaken += 1;
      this.playerConsecutiveHitsDecayMs = 1200;

      // Grant ~0.5s i-frames after heavy hits, combo finishers, multi-hits, or corner hits
      // so Xiao Li can never be stunlocked in the corner of the arena!
      if (
        shouldGrantPlayerPostHitIframes({
          attackId,
          isComboFinisher,
          consecutiveUnblockedHits: this.playerConsecutiveHitsTaken,
          playerX: this.playerX,
        })
      ) {
        this.playerInvulnMs = Math.max(this.playerInvulnMs, PLAYER_POST_HIT_IFRAMES_MS);
        this.playerConsecutiveHitsTaken = 0;
      }

      this.spawnSparks(hitX, hitY, 0xf4c95d, effectiveHeavy ? 12 : 7, 145);
      this.spawnSparks(hitX, hitY, 0x38bdf8, 6, 115);
      this.hitstopMs = effectiveHeavy ? 62 : 34;
      if (effectiveHeavy) {
        this.cameras.main.shake(130, 0.005);
      }
    }
  }

  private spawnBossDashGhost(tint: number = 0x991b1b): void {
    const ghost = this.add
      .sprite(this.bossX, this.bossY, SHEET_KEYS.RIVAL_NATAN, 0)
      .setOrigin(0.5, 1)
      .setScale(2.1)
      .setFlipX(this.bossFacing < 0)
      .setTint(tint)
      .setAlpha(0.55)
      .setDepth(45);

    this.tweens.add({
      targets: ghost,
      alpha: 0,
      duration: 210,
      ease: 'Quad.easeOut',
      onComplete: () => ghost.destroy(),
    });
  }

  private resolveFighterSeparation(): void {
    // Allow Shadow Dash, Evade, jumping Xiao Li, or i-frame Xiao Li to cross/escape corners smoothly!
    const crossingAllowed =
      !this.isPlayerGrounded() ||
      this.playerInvulnMs > 0 ||
      this.bossState === 'evade' ||
      (this.bossState === 'attack' && this.bossActiveAttack === 'shadow_dash');
    if (crossingAllowed) {
      return;
    }
    const minDist = 42;
    const dx = this.bossX - this.playerX;
    if (Math.abs(dx) < minDist) {
      const push = (minDist - Math.abs(dx)) / 2;
      const dir = dx >= 0 ? 1 : -1;
      this.playerX = clampNumber(this.playerX - dir * push, ARENA_LEFT_X, ARENA_RIGHT_X);
      this.bossX = clampNumber(this.bossX + dir * push, ARENA_LEFT_X, ARENA_RIGHT_X);
    }
  }

  // =========================================================================
  // 9. Round Timer, End Conditions, K.O. Slow-Motion & Xiushen Resolution
  // =========================================================================

  private updateRoundTimer(dtSec: number): void {
    this.roundTimeRemaining = Math.max(0, this.roundTimeRemaining - dtSec);
    const secs = Math.ceil(this.roundTimeRemaining);
    this.timerText.setText(`${secs}`);
    this.timerText.setColor(secs <= 15 ? '#fca5a5' : '#fffbeb');
  }

  private checkDuelEndConditions(): void {
    const outcome = evaluateDuelOutcome(
      this.playerHp,
      this.bossHp,
      this.roundTimeRemaining,
    );
    if (outcome === 'ongoing') {
      return;
    }

    this.koOutcome = outcome;
    this.phase = 'ko_slowmo';
    this.combatTimeScale = 0.22;
    this.shadowDashAlertText.setVisible(false);
    this.phase2BannerText.setVisible(false);
    this.playerComboBadge.setVisible(false);
    this.playerActiveAttack = null;
    this.bossActiveAttack = null;

    const playerWon = outcome === 'boss_ko' || outcome === 'time_player_win';
    const audio = getAudioManager(this);
    audio.playSfx('ko');
    this.cameras.main.shake(260, 0.008);

    // Big dramatic arcade K.O. / Time-Up banner
    const t = ID_TEXT.bossDuel;
    const title =
      outcome === 'boss_ko' || outcome === 'player_ko'
        ? t.koBanner
        : outcome === 'time_player_win'
          ? t.timeUpWinBanner
          : t.timeUpLoseBanner;
    const sub = playerWon
      ? `${t.playerName} MENANG — WUDE TERUJI!`
      : `${t.bossName} UNGGUL`;

    this.bannerContainer.setVisible(true).setAlpha(1);
    this.bannerBg
      .setFillStyle(playerWon ? 0x0b2621 : 0x2b0b0e, 0.9)
      .setStrokeStyle(2.5, playerWon ? 0xfef08a : 0xf87171);
    this.bannerTitleText
      .setText(title)
      .setColor(playerWon ? '#fef08a' : '#fca5a5')
      .setScale(1.45);
    this.bannerSubText.setText(sub).setColor(playerWon ? '#5eead4' : '#fecaca');

    this.tweens.add({
      targets: this.bannerTitleText,
      scaleX: 1,
      scaleY: 1,
      duration: 360,
      ease: 'Back.easeOut',
    });

    if (playerWon) {
      // Rival Natan staggers back and drops respectfully onto one knee (panting, non-violent)
      this.bossState = 'kneeling';
      const pushDir = this.bossX >= this.playerX ? 1 : -1;
      this.bossVx = pushDir * 175;
      this.playerState = 'idle';
      this.spawnSparks(this.bossX, this.bossY - 34, 0xfef08a, 18, 180);
      this.spawnSparks(this.bossX, this.bossY - 34, 0x5eead4, 12, 150);
    } else {
      this.playerState = 'hitstun';
      this.bossState = 'idle';
      const pushDir = this.playerX >= this.bossX ? 1 : -1;
      this.playerVx = pushDir * 140;
    }

    // After slow-motion beat, open either Xiushen Final Choice (Victory) or Defeat Rematch Modal
    this.time.delayedCall(1550, () => {
      this.combatTimeScale = 1;
      this.tweens.add({
        targets: this.bannerContainer,
        alpha: 0,
        duration: 240,
        onComplete: () => {
          this.bannerContainer.setVisible(false).setAlpha(1);
          if (playerWon) {
            this.openXiushenChoiceModal();
          } else {
            this.openDefeatModal();
          }
        },
      });
    });
  }

  private updateSlowMoPosture(dtMs: number, dtSec: number): void {
    // Settle fighter physics cleanly during slow-motion K.O.
    if (!this.isPlayerGrounded() || this.playerVy < 0) {
      this.playerVy += FIGHTER_GRAVITY * dtSec;
      this.playerY = Math.min(ARENA_GROUND_Y, this.playerY + this.playerVy * dtSec);
      if (this.playerY >= ARENA_GROUND_Y) {
        this.playerVy = 0;
      }
    }
    if (Math.abs(this.bossVx) > 2) {
      this.bossX = clampNumber(
        this.bossX + this.bossVx * dtSec,
        ARENA_LEFT_X,
        ARENA_RIGHT_X,
      );
      this.bossVx *= Math.pow(0.06, dtSec);
    }
    if (Math.abs(this.playerVx) > 2) {
      this.playerX = clampNumber(
        this.playerX + this.playerVx * dtSec,
        ARENA_LEFT_X,
        ARENA_RIGHT_X,
      );
      this.playerVx *= Math.pow(0.06, dtSec);
    }
    if (this.bossFlashTimerMs > 0) {
      this.bossFlashTimerMs = Math.max(0, this.bossFlashTimerMs - dtMs);
    }
    if (this.playerFlashTimerMs > 0) {
      this.playerFlashTimerMs = Math.max(0, this.playerFlashTimerMs - dtMs);
    }
  }

  private openDefeatModal(): void {
    this.phase = 'defeat_modal';
    this.modalInputReadyAfter = this.time.now + 260;
    getAudioManager(this).playSfx('lose');

    const dm = ID_TEXT.bossDuel.defeatModal;
    this.defeatBodyText.setText(
      this.koOutcome === 'time_boss_win' ? dm.timeReason : dm.koReason,
    );
    this.modalBackdrop.setVisible(true);
    this.controlsGuideModal.setVisible(false);
    this.defeatModal.setVisible(true);
    this.xiushenModal.setVisible(false);
    this.resolutionModal.setVisible(false);
  }

  private restartDuelOnly(): void {
    if (this.phase !== 'defeat_modal' || this.time.now < this.modalInputReadyAfter) {
      return;
    }
    getAudioManager(this).playSfx('menu_click');
    // Restart ONLY BossDuelScene — never repeating the quiz, returning to the map, or re-showing controls guide!
    this.scene.restart({
      quizScore: this.initialQuizScore,
      rivalId: 'rival_natan',
      nextSceneKey: this.nextSceneKey,
      skipControlsGuide: true,
    } satisfies BossDuelSceneData);
  }

  private openXiushenChoiceModal(): void {
    this.phase = 'xiushen_choice';
    this.focusedXiushenIndex = 0;
    this.modalInputReadyAfter = this.time.now + 260;
    getAudioManager(this).playSfx('win');

    this.modalBackdrop.setVisible(true);
    this.controlsGuideModal.setVisible(false);
    this.xiushenModal.setVisible(true);
    this.defeatModal.setVisible(false);
    this.resolutionModal.setVisible(false);
    this.renderXiushenChoiceHighlight();
  }

  private renderXiushenChoiceHighlight(): void {
    this.xiushenChoiceButtons.forEach((btn, idx) => {
      const focused = idx === this.focusedXiushenIndex;
      btn.bg
        .setFillStyle(focused ? 0x20545e : 0x132b36, 0.98)
        .setStrokeStyle(focused ? 2 : 1.5, focused ? NAGA_PALETTE.goldAccent : 0x3b6e78);
      btn.label.setColor(focused ? '#fffbeb' : '#cbd5e1');
    });
  }

  private confirmXiushenChoice(choiceId: XiushenChoiceId): void {
    if (this.phase !== 'xiushen_choice' || this.time.now < this.modalInputReadyAfter) {
      return;
    }
    const audio = getAudioManager(this);
    audio.playSfx('collect');

    // Bring Masters & Kongzi's respectful golden silhouette into view on the terrace
    this.spectatorGroup.setVisible(true);
    this.tweens.add({
      targets: this.spectatorGroup,
      alpha: 1,
      duration: 500,
      ease: 'Quad.easeOut',
    });

    // Xiao Li steps warmly near Natan, and Natan rises from kneeling with renewed humility
    const targetPlayerX = clampNumber(this.bossX - 66, ARENA_LEFT_X + 20, GAME_WIDTH / 2);
    this.tweens.add({
      targets: this,
      playerX: targetPlayerX,
      duration: 420,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.playerFacing = this.bossX >= this.playerX ? 1 : -1;
        this.bossFacing = this.playerX >= this.bossX ? 1 : -1;
      },
    });
    this.bossState = 'idle';
    this.spawnSparks((this.playerX + this.bossX) / 2, ARENA_GROUND_Y - 36, 0xfef08a, 14, 120);

    // Build positive Confucian resolution + Masters & Guru Kongzi appreciation slides
    const resText = ID_TEXT.bossDuel.resolution;
    const xiaoPortrait =
      getProgressStore(this).getActiveForm() === 'dragon'
        ? TEXTURE_KEYS.XIAO_LI_DRAGON
        : TEXTURE_KEYS.XIAO_LI;

    const slides: ResolutionDialogueSlide[] = [
      {
        speakerName: resText.xiaoLiSpeaker,
        portraitKey: xiaoPortrait,
        accentHex: '#7dd3fc',
        borderColor: 0x38bdf8,
        body: resText.xiaoLiByChoice[choiceId],
      },
      ...resText.natanLines.map((line) => ({
        speakerName: resText.natanSpeaker,
        portraitKey: TEXTURE_KEYS.RIVAL_NATAN,
        accentHex: '#fde68a',
        borderColor: 0xf4c95d,
        body: line,
      })),
      ...resText.mastersAppreciation.map((entry) => {
        if (entry.speakerKey === 'master_eben') {
          return {
            speakerName: entry.speakerName,
            portraitKey: TEXTURE_KEYS.MASTER_EBEN,
            accentHex: '#6ee7b7',
            borderColor: 0x34d399,
            body: entry.line,
          };
        }
        if (entry.speakerKey === 'master_nanda') {
          return {
            speakerName: entry.speakerName,
            portraitKey: TEXTURE_KEYS.MASTER_NANDA,
            accentHex: '#f9a8d4',
            borderColor: 0xf472b6,
            body: entry.line,
          };
        }
        if (entry.speakerKey === 'master_ardo') {
          return {
            speakerName: entry.speakerName,
            portraitKey: TEXTURE_KEYS.MASTER_ARDO,
            accentHex: '#93c5fd',
            borderColor: 0x60a5fa,
            body: entry.line,
          };
        }
        // Respectful non-playable silhouette & voice of Guru Kongzi (per AGENT.md)
        return {
          speakerName: entry.speakerName,
          portraitKey: TEXTURE_KEYS.KONGZI_SILHOUETTE,
          accentHex: '#fef08a',
          borderColor: 0xf4c95d,
          body: entry.line,
        };
      }),
    ];

    this.resolutionSlides = slides;
    this.resolutionSlideIndex = 0;
    this.phase = 'post_duel_dialogue';
    this.xiushenModal.setVisible(false);
    this.resolutionModal.setVisible(true);
    this.renderCurrentResolutionSlide();
  }

  private renderCurrentResolutionSlide(): void {
    const slide = this.resolutionSlides[this.resolutionSlideIndex];
    if (!slide) {
      return;
    }
    this.modalInputReadyAfter = this.time.now + 220;
    this.resolutionPortraitFrame.setStrokeStyle(2, slide.borderColor);
    const portraitScale =
      slide.portraitKey === TEXTURE_KEYS.KONGZI_SILHOUETTE ? 1.24 : 1.48;
    this.resolutionPortrait.setTexture(slide.portraitKey).setScale(portraitScale);
    this.resolutionSpeakerText
      .setText(slide.speakerName)
      .setColor(slide.accentHex);
    this.resolutionCounterText.setText(
      `${this.resolutionSlideIndex + 1} / ${this.resolutionSlides.length}`,
    );
    this.resolutionBodyText.setText(slide.body);

    const isLast = this.resolutionSlideIndex >= this.resolutionSlides.length - 1;
    this.resolutionHintText.setText(
      isLast
        ? ID_TEXT.bossDuel.resolution.finishToEndingHint
        : ID_TEXT.bossDuel.resolution.continueHint,
    );
    getAudioManager(this).playSfx('dialogue_blip');
  }

  private advanceResolutionDialogue(): void {
    if (this.phase !== 'post_duel_dialogue' || this.time.now < this.modalInputReadyAfter) {
      return;
    }
    if (this.resolutionSlideIndex < this.resolutionSlides.length - 1) {
      this.resolutionSlideIndex += 1;
      this.renderCurrentResolutionSlide();
      return;
    }

    // Automatically transition into the existing Dragon Gate Ending Scene!
    this.phase = 'transitioning';
    getAudioManager(this).playSfx('dragon_transform');
    this.tweens.add({
      targets: this.fadeCurtain,
      alpha: 1,
      duration: 520,
      ease: 'Quad.easeInOut',
      onComplete: () => {
        this.scene.start(this.nextSceneKey || SCENE_KEYS.DRAGON_GATE_ENDING);
      },
    });
  }

  // =========================================================================
  // 10. Visual Sync, Procedural Combat Effects, Sparks & Smooth HUD Lerping
  // =========================================================================

  private updateAmbientArena(time: number, dtSec: number): void {
    for (const drop of this.waterfallDrops) {
      drop.rect.y += drop.speed * dtSec;
      drop.rect.x = Math.round(drop.baseX + Math.sin(time * 0.004 + drop.baseX) * 1.5);
      if (drop.rect.y > 256) {
        drop.rect.y = 136;
      }
    }
    this.lanternSprites.forEach((lantern, idx) => {
      lantern.setRotation(Math.sin(time * 0.0024 + idx * 1.7) * 0.055);
    });
  }

  private updateSmoothHudBars(dtSec: number, dtMs: number): void {
    // Silky HP fill interpolation
    this.displayPlayerHp += (this.playerHp - this.displayPlayerHp) * Math.min(1, 14 * dtSec);
    this.displayBossHp += (this.bossHp - this.displayBossHp) * Math.min(1, 14 * dtSec);

    // Tekken-style delayed white/amber damage trail bar
    if (this.playerTrailHoldMs > 0) {
      this.playerTrailHoldMs = Math.max(0, this.playerTrailHoldMs - dtMs);
    } else if (this.trailPlayerHp > this.playerHp) {
      this.trailPlayerHp = Math.max(this.playerHp, this.trailPlayerHp - 36 * dtSec);
    } else {
      this.trailPlayerHp = this.playerHp;
    }

    if (this.bossTrailHoldMs > 0) {
      this.bossTrailHoldMs = Math.max(0, this.bossTrailHoldMs - dtMs);
    } else if (this.trailBossHp > this.bossHp) {
      this.trailBossHp = Math.max(this.bossHp, this.trailBossHp - 42 * dtSec);
    } else {
      this.trailBossHp = this.bossHp;
    }

    // Smooth Harmony fill bar
    this.displayHarmony +=
      (this.playerHarmony - this.displayHarmony) * Math.min(1, 11 * dtSec);

    this.redrawHudBars();
  }

  private syncFighterSprites(time: number): void {
    // ---- Xiao Li sprite & shadow ----
    const playerAlt = Math.max(0, ARENA_GROUND_Y - this.playerY);
    const pShadowScale = clampNumber(1 - playerAlt / 120, 0.45, 1);
    this.playerShadow.setPosition(Math.round(this.playerX), ARENA_GROUND_Y + 2);
    this.playerShadow.setScale(pShadowScale, pShadowScale);

    const pAttackLunge =
      this.playerState === 'attack' && this.playerAttackPhase === 'active'
        ? this.playerFacing * (this.playerActiveAttack === 'heavy' ? 12 : 7)
        : 0;
    this.playerSprite.setPosition(
      Math.round(this.playerX + pAttackLunge),
      Math.round(this.playerY),
    );
    this.playerSprite.setFlipX(this.playerFacing < 0);

    // Subtle squash/lean posture
    if (this.playerState === 'guard') {
      this.playerSprite.setScale(1.98, 2.02).setAngle(-this.playerFacing * 4);
    } else if (this.playerState === 'hitstun') {
      this.playerSprite.setScale(2.05, 1.96).setAngle(-this.playerFacing * 11);
    } else if (!this.isPlayerGrounded()) {
      this.playerSprite.setScale(1.94, 2.18).setAngle(this.playerFacing * 5);
    } else if (this.playerState === 'attack') {
      this.playerSprite.setScale(2.16, 1.98).setAngle(this.playerFacing * 8);
    } else {
      this.playerSprite.setScale(2.05, 2.05).setAngle(0);
    }

    const desiredPlayerAnim =
      this.playerState === 'move' ? this.xiaoLiWalkAnim : this.xiaoLiIdleAnim;
    if (
      this.anims.exists(desiredPlayerAnim) &&
      this.playerSprite.anims.currentAnim?.key !== desiredPlayerAnim
    ) {
      this.playerSprite.play(desiredPlayerAnim, true);
    }

    if (this.playerFlashTimerMs > 0) {
      this.playerSprite.setTintFill(0xffffff).setAlpha(1);
    } else if (
      this.playerInvulnMs > 0 &&
      this.playerState !== 'attack' &&
      this.phase === 'fighting'
    ) {
      // Crisp 16-bit blink during ~0.5s post-hit i-frames so player sees safe escape window
      this.playerSprite
        .clearTint()
        .setAlpha(Math.floor(time / 65) % 2 === 0 ? 0.48 : 0.96);
    } else {
      this.playerSprite.clearTint().setAlpha(1);
    }

    // ---- Rival Natan sprite & shadow ----
    this.bossShadow.setPosition(Math.round(this.bossX), ARENA_GROUND_Y + 2);
    const bAttackLunge =
      this.bossState === 'attack' && this.bossActiveAttack !== 'shadow_dash'
        ? this.bossFacing * 9
        : 0;

    if (this.bossState === 'kneeling') {
      // Respectful panting kneel posture after K.O. (never brutal/collapsed)
      const pantOffset = Math.sin(time * 0.008) * 1.5;
      this.bossSprite
        .setPosition(Math.round(this.bossX), Math.round(this.bossY + 6 + pantOffset))
        .setFlipX(this.bossFacing < 0)
        .setScale(2.14, 1.66)
        .setAngle(this.bossFacing * 6);
    } else if (this.bossState === 'telegraph' && this.bossActiveAttack === 'shadow_dash') {
      // Dramatic coiled spring-back telegraph pose
      this.bossSprite
        .setPosition(Math.round(this.bossX - this.bossFacing * 6), Math.round(this.bossY))
        .setFlipX(this.bossFacing < 0)
        .setScale(2.26, 1.84)
        .setAngle(-this.bossFacing * 10);
    } else if (this.bossState === 'attack' && this.bossActiveAttack === 'shadow_dash') {
      this.bossSprite
        .setPosition(Math.round(this.bossX), Math.round(this.bossY - 2))
        .setFlipX(this.bossFacing < 0)
        .setScale(2.28, 1.9)
        .setAngle(this.bossFacing * 14);
    } else if (this.bossState === 'evade') {
      this.bossSprite
        .setPosition(Math.round(this.bossX), Math.round(this.bossY - 3))
        .setFlipX(this.bossFacing < 0)
        .setScale(2.18, 1.94)
        .setAngle(this.bossEvadeDir * 12);
    } else if (this.bossState === 'hitstun') {
      this.bossSprite
        .setPosition(Math.round(this.bossX), Math.round(this.bossY))
        .setFlipX(this.bossFacing < 0)
        .setScale(2.08, 1.98)
        .setAngle(-this.bossFacing * 11);
    } else if (this.bossState === 'recovery') {
      // Visible open breathing posture during Natan's 0.9-1.2s recovery window!
      const breathBob = Math.sin(time * 0.011) * 1.2;
      this.bossSprite
        .setPosition(Math.round(this.bossX), Math.round(this.bossY + breathBob))
        .setFlipX(this.bossFacing < 0)
        .setScale(2.12, 2.02)
        .setAngle(this.bossFacing * 3);
    } else {
      this.bossSprite
        .setPosition(Math.round(this.bossX + bAttackLunge), Math.round(this.bossY))
        .setFlipX(this.bossFacing < 0)
        .setScale(2.1, 2.1)
        .setAngle(this.bossState === 'attack' ? this.bossFacing * 8 : 0);
    }

    if (this.bossFlashTimerMs > 0) {
      this.bossSprite.setTintFill(0xffffff).setAlpha(1);
    } else if (this.bossState === 'telegraph' && this.bossActiveAttack === 'shadow_dash') {
      this.bossSprite
        .setTint(Math.floor(time / 55) % 2 === 0 ? 0xfca5a5 : 0xc084fc)
        .setAlpha(1);
    } else if (this.bossInvulnMs > 0) {
      this.bossSprite.setTint(0xd8b4fe).setAlpha(0.72);
    } else {
      this.bossSprite.clearTint().setAlpha(1);
    }
  }

  private renderCombatOverlayEffects(time: number): void {
    const g = this.effectGraphics;
    g.clear();

    // 1. Xiao Li Perisai Li (Guard Barrier Dome — jade & gold Wude shield)
    if (this.playerState === 'guard' && this.phase === 'fighting') {
      const pulse = 0.55 + 0.25 * Math.sin(time * 0.015);
      const sx = this.playerX + this.playerFacing * 14;
      const sy = this.playerY - 34;
      g.fillStyle(0x2dd4bf, 0.2 * pulse);
      g.fillEllipse(sx, sy, 40, 58);
      g.lineStyle(2.5, 0x5eead4, 0.92);
      g.strokeEllipse(sx, sy, 40, 58);
      g.lineStyle(1.5, 0xfef08a, 0.85);
      g.strokeEllipse(sx, sy, 32, 48);
      this.playerGuardRuneText
        .setPosition(Math.round(sx + this.playerFacing * 6), Math.round(sy))
        .setAlpha(0.75 + 0.25 * pulse)
        .setVisible(true);
    } else {
      this.playerGuardRuneText.setVisible(false);
    }

    // 2. Xiao Li Active Attack Arcs & Ultimate Harmony Wave
    if (this.playerState === 'attack' && this.playerActiveAttack) {
      const dir = this.playerFacing;
      const ox = this.playerX + dir * 24;
      const oy = this.playerY - 34;

      if (this.playerAttackPhase === 'active') {
        if (this.playerActiveAttack === 'ultimate') {
          // Radiant Five-Virtue Harmony shockwave
          g.fillStyle(0xfef08a, 0.34);
          g.fillRect(
            dir > 0 ? ox : ox - 172,
            oy - 26,
            172,
            52,
          );
          g.fillStyle(0x5eead4, 0.45);
          g.fillRect(
            dir > 0 ? ox : ox - 156,
            oy - 14,
            156,
            28,
          );
          g.lineStyle(3, 0xffffff, 0.95);
          g.strokeRect(
            dir > 0 ? ox : ox - 172,
            oy - 26,
            172,
            52,
          );
        } else if (this.playerActiveAttack === 'heavy') {
          // Wide golden-jade Tebasan Yi crescent arc
          g.lineStyle(5, 0xf4c95d, 0.96);
          g.beginPath();
          g.arc(
            ox,
            oy,
            40,
            dir > 0 ? -1.15 : Math.PI - 1.15,
            dir > 0 ? 1.15 : Math.PI + 1.15,
            false,
          );
          g.strokePath();
          g.lineStyle(2.5, 0x5eead4, 0.95);
          g.beginPath();
          g.arc(
            ox + dir * 4,
            oy,
            34,
            dir > 0 ? -0.95 : Math.PI - 0.95,
            dir > 0 ? 0.95 : Math.PI + 0.95,
            false,
          );
          g.strokePath();
        } else {
          // Quick 3-hit combo cyan-gold crescent slash
          const r = this.playerActiveAttack === 'combo3' ? 34 : 26;
          const col = this.playerActiveAttack === 'combo3' ? 0xfef08a : 0x38bdf8;
          g.lineStyle(4, col, 0.95);
          g.beginPath();
          g.arc(
            ox,
            oy,
            r,
            dir > 0 ? -0.95 : Math.PI - 0.95,
            dir > 0 ? 0.95 : Math.PI + 0.95,
            false,
          );
          g.strokePath();
        }
      } else if (this.playerAttackPhase === 'startup' && this.playerActiveAttack === 'heavy') {
        // Subtle golden windup glint for Tebasan Yi
        g.lineStyle(2, 0xfef08a, 0.85);
        g.strokeCircle(this.playerX, this.playerY - 34, 24);
      }
    }

    // 3. Rival Natan Phase 2 Subtle Ambient Dark-Crimson Aura (HP < 50%) & Activation Burst
    if (isBossPhaseTwo(this.bossHp, BOSS_MAX_HP) && this.bossState !== 'kneeling') {
      const auraPulse = 26 + Math.sin(time * 0.015) * 4.5;
      g.lineStyle(2, 0xef4444, 0.46);
      g.strokeEllipse(this.bossX, this.bossY - 34, auraPulse * 1.95, auraPulse * 2.45);
      g.lineStyle(1.5, 0xc084fc, 0.45);
      g.strokeEllipse(this.bossX, this.bossY - 34, auraPulse * 1.65, auraPulse * 2.15);
    }
    if (this.bossPhase2AuraFlashMs > 0) {
      const progress = 1 - this.bossPhase2AuraFlashMs / 720;
      const radius = 24 + progress * 74;
      const alpha = (1 - progress) * 0.85;
      g.fillStyle(0xef4444, alpha * 0.28);
      g.fillCircle(this.bossX, this.bossY - 34, radius);
      g.lineStyle(3.5, 0xef4444, alpha);
      g.strokeCircle(this.bossX, this.bossY - 34, radius);
      g.lineStyle(2, 0xfef08a, alpha * 0.85);
      g.strokeCircle(this.bossX, this.bossY - 34, radius * 0.72);
    }

    // 4. Rival Natan Guard Shield
    if (this.bossState === 'guard') {
      const gx = this.bossX + this.bossFacing * 18;
      const gy = this.bossY - 34;
      g.fillStyle(this.bossPendingCounter ? 0xb91c1c : 0x7e22ce, 0.3);
      g.fillRect(gx - 8, gy - 26, 16, 52);
      g.lineStyle(2, this.bossPendingCounter ? 0xfca5a5 : 0xd8b4fe, 0.94);
      g.strokeRect(gx - 8, gy - 26, 16, 52);
    }

    // 5. Rival Natan Visual Telegraphs (0.38s Shadow Dash crimson aura, Heavy Breaker windup)
    if (this.bossState === 'telegraph' && this.bossActiveAttack === 'shadow_dash') {
      const pulse = 0.55 + 0.45 * Math.sin(time * 0.036);
      const bx = this.bossX;
      const by = this.bossY - 34;

      // Intense pulsing crimson & dark-purple warning rings around Natan
      g.fillStyle(0x991b1b, 0.36 * pulse);
      g.fillCircle(bx, by, 38);
      g.lineStyle(3, 0xef4444, 0.96);
      g.strokeCircle(bx, by, 32 + pulse * 8);
      g.lineStyle(2, 0xc084fc, 0.92);
      g.strokeCircle(bx, by, 24);

      // Ground dash lane preview streak so player sees exact incoming lane & can block or jump!
      const dashLen = 176;
      const laneX = this.bossDashDirection > 0 ? bx : bx - dashLen;
      g.fillStyle(0xdc2626, 0.26 + 0.16 * pulse);
      g.fillRect(laneX, ARENA_GROUND_Y - 12, dashLen, 12);
      g.lineStyle(2, 0xfef08a, 0.82);
      g.lineBetween(
        bx,
        ARENA_GROUND_Y - 6,
        bx + this.bossDashDirection * dashLen,
        ARENA_GROUND_Y - 6,
      );
    } else if (this.bossState === 'telegraph' && this.bossActiveAttack === 'heavy_breaker') {
      g.lineStyle(2.5, 0xd8b4fe, 0.9);
      g.strokeCircle(this.bossX, this.bossY - 34, 28);
      g.lineStyle(1.5, 0xf87171, 0.85);
      g.strokeCircle(this.bossX, this.bossY - 34, 20);
    } else if (this.bossState === 'telegraph' && this.bossActiveAttack === 'counter_strike') {
      g.lineStyle(2.5, 0xfef08a, 0.92);
      g.strokeCircle(this.bossX, this.bossY - 34, 24);
    }

    // 6. Rival Natan Active Attack Crimson/Violet Slash Arcs & Shadow Dash Trail
    if (this.bossState === 'attack' && this.bossActiveAttack) {
      const dir = this.bossFacing;
      const ox = this.bossX + dir * 22;
      const oy = this.bossY - 34;

      if (this.bossActiveAttack === 'shadow_dash') {
        g.fillStyle(0x991b1b, 0.35);
        g.fillEllipse(this.bossX, oy, 64, 34);
        g.lineStyle(3, 0xf87171, 0.95);
        g.lineBetween(
          this.bossX - dir * 48,
          oy - 6,
          this.bossX + dir * 28,
          oy - 6,
        );
        g.lineStyle(2, 0xd8b4fe, 0.9);
        g.lineBetween(
          this.bossX - dir * 56,
          oy + 8,
          this.bossX + dir * 24,
          oy + 8,
        );
      } else if (this.bossActiveAttack === 'heavy_breaker') {
        g.lineStyle(5, 0xc084fc, 0.95);
        g.beginPath();
        g.arc(
          ox + dir * 6,
          oy,
          42,
          dir > 0 ? -1.15 : Math.PI - 1.15,
          dir > 0 ? 1.15 : Math.PI + 1.15,
          false,
        );
        g.strokePath();
        g.lineStyle(2.5, 0xef4444, 0.95);
        g.beginPath();
        g.arc(
          ox + dir * 10,
          oy,
          34,
          dir > 0 ? -0.95 : Math.PI - 0.95,
          dir > 0 ? 0.95 : Math.PI + 0.95,
          false,
        );
        g.strokePath();
      } else if (this.bossActiveAttack === 'combo_3hit') {
        const radius = this.bossComboCueCount >= 3 ? 36 : 29;
        const col = this.bossComboCueCount === 2 ? 0xc084fc : 0xf87171;
        g.lineStyle(4, col, 0.95);
        g.beginPath();
        g.arc(
          ox,
          oy,
          radius,
          dir > 0 ? -1.0 : Math.PI - 1.0,
          dir > 0 ? 1.0 : Math.PI + 1.0,
          false,
        );
        g.strokePath();
      } else {
        g.lineStyle(4, this.bossActiveAttack === 'counter_strike' ? 0xfef08a : 0xf87171, 0.95);
        g.beginPath();
        g.arc(
          ox,
          oy,
          31,
          dir > 0 ? -0.95 : Math.PI - 0.95,
          dir > 0 ? 0.95 : Math.PI + 0.95,
          false,
        );
        g.strokePath();
      }
    }
  }

  private spawnSparks(
    x: number,
    y: number,
    color: number,
    count: number,
    speed: number,
  ): void {
    for (let i = 0; i < count; i += 1) {
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const spd = Phaser.Math.FloatBetween(speed * 0.45, speed);
      const size = i % 2 === 0 ? 4 : 3;
      const obj = this.add
        .rectangle(x, y, size, size, color, 1)
        .setDepth(74);
      const maxLifeMs = Phaser.Math.Between(180, 340);
      this.sparks.push({
        obj,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 35,
        lifeMs: maxLifeMs,
        maxLifeMs,
      });
    }
  }

  private updateSparks(dtMs: number): void {
    const dtSec = dtMs / 1000;
    for (let i = this.sparks.length - 1; i >= 0; i -= 1) {
      const sp = this.sparks[i];
      sp.lifeMs -= dtMs;
      if (sp.lifeMs <= 0) {
        sp.obj.destroy();
        this.sparks.splice(i, 1);
        continue;
      }
      sp.vy += 320 * dtSec;
      sp.obj.x += sp.vx * dtSec;
      sp.obj.y += sp.vy * dtSec;
      sp.obj.setAlpha(clampNumber(sp.lifeMs / sp.maxLifeMs, 0, 1));
    }
  }

  private spawnFloatingCallout(
    x: number,
    y: number,
    text: string,
    colorHex: string,
  ): void {
    const clampedX = clampNumber(x, 80, GAME_WIDTH - 80);
    const label = this.add
      .text(clampedX, y, text, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: colorHex,
        stroke: '#07131a',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(78);

    this.tweens.add({
      targets: label,
      y: y - 20,
      alpha: 0,
      duration: 680,
      ease: 'Quad.easeOut',
      onComplete: () => label.destroy(),
    });
  }
}
