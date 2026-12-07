import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, NAGA_PALETTE, SCENE_KEYS } from '../game/config.js';
import {
  GAME_EVENTS,
  bindMiniGameAudio,
  getAudioManager,
  getProgressStore,
} from '../game/gameState.js';
import {
  ANIM_KEYS,
  SHEET_KEYS,
  TEXTURE_KEYS,
} from '../game/textures/textureKeys.js';
import { createPixelPanelGraphics } from '../game/ui/pixelUi.js';
import { JOURNEY_VIRTUE_REWARD } from '../game/virtues.js';
import { ID_TEXT } from '../i18n/id.js';
import {
  JOURNEY_STATE_MILESTONES,
  KONGZI_JOURNEY_CONFIG,
  calculateJourneyProgressRatio,
  calculateJourneyScore,
  calculateJourneySpeed,
  createInitialJourneyState,
  evaluateKongziJourneyMatch,
  stepKongziJourneyState,
  type JourneyPaceMode,
  type KongziJourneyState,
} from '../minigames/journey/kongziJourneyLogic.js';
import type {
  MiniGame,
  MiniGameConfig,
  MiniGameId,
  MiniGameResult,
} from '../minigames/types.js';

interface KongziJourneySceneData {
  readonly config?: MiniGameConfig;
}

const ROAD_TOP_Y = 186;
const ROAD_BOTTOM_Y = 238;
const PLAYER_SCREEN_X = 148;
const PLAYER_BASE_Y = 212;
const PIXELS_PER_METER = 3.0;

const PROGRESS_BAR_LEFT = 88;
const PROGRESS_BAR_WIDTH = 464;
const PROGRESS_BAR_Y = 63;

const STAMINA_BAR_LEFT = 104;
const STAMINA_BAR_WIDTH = 346;
const STAMINA_BAR_Y = 259;

const STATE_SKY_COLORS: readonly { readonly top: number; readonly bottom: number; readonly hill: number }[] = [
  { top: 0x1e2c30, bottom: 0x3b4d3f, hill: 0x2a453c }, // Lu: jade-amber dawn
  { top: 0x262938, bottom: 0x5c4b34, hill: 0x453b2b }, // Wei: warm sunlit plains
  { top: 0x2b1d28, bottom: 0x6e3d2d, hill: 0x4d2a24 }, // Chen: copper dusk
  { top: 0x212438, bottom: 0x5e5333, hill: 0x3e3927 }, // Cai: golden twilight
];

export class KongziJourneyScene extends Phaser.Scene implements MiniGame {
  public readonly id: MiniGameId = 'journey_run';

  private config!: MiniGameConfig;
  private state: KongziJourneyState = createInitialJourneyState();
  private finalResult: MiniGameResult | null = null;
  private canAcceptInputAfterTime = 0;
  private resultAcceptInputAfterTime = 0;
  private roadScrollOffset = 0;
  private hillScrollOffset = 0;
  private feedbackUntilTime = 0;

  private sprintPointerHeld = false;
  private recoverPointerHeld = false;

  // Stage graphics layers
  private backdropGraphics!: Phaser.GameObjects.Graphics;
  private roadGraphics!: Phaser.GameObjects.Graphics;
  private finishLineGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;

  // Runner (Xiao Li — always the only playable character!) & interstate milestones
  private xiaoLiSprite!: Phaser.GameObjects.Sprite;
  private xiaoLiTag!: Phaser.GameObjects.Text;
  private finishArchSprite!: Phaser.GameObjects.Image;
  private milestoneSprites: Phaser.GameObjects.Image[] = [];
  private milestoneLabels: Phaser.GameObjects.Text[] = [];

  // Mentor narration box (Kongzi appears strictly as non-playable silhouette + voice/quote)
  private mentorBoxBg!: Phaser.GameObjects.Rectangle;
  private mentorBadgeText!: Phaser.GameObjects.Text;
  private mentorQuoteText!: Phaser.GameObjects.Text;

  // HUD text & bars
  private distanceText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private stateNameText!: Phaser.GameObjects.Text;
  private progressFillRect!: Phaser.GameObjects.Rectangle;
  private progressRunnerDot!: Phaser.GameObjects.Rectangle;
  private terrainBadgeBg!: Phaser.GameObjects.Rectangle;
  private terrainBadgeText!: Phaser.GameObjects.Text;

  private staminaBarFill!: Phaser.GameObjects.Rectangle;
  private staminaPercentText!: Phaser.GameObjects.Text;
  private paceStatusBg!: Phaser.GameObjects.Rectangle;
  private paceStatusText!: Phaser.GameObjects.Text;
  private feedbackText!: Phaser.GameObjects.Text;

  // Action buttons
  private recoverBtnBg!: Phaser.GameObjects.Rectangle;
  private sprintBtnBg!: Phaser.GameObjects.Rectangle;

  // Result overlay
  private resultOverlay!: Phaser.GameObjects.Container;
  private resultHeadingText!: Phaser.GameObjects.Text;
  private resultSummaryText!: Phaser.GameObjects.Text;
  private resultStatsText!: Phaser.GameObjects.Text;
  private resultScoreText!: Phaser.GameObjects.Text;
  private resultDetailText!: Phaser.GameObjects.Text;

  // Keyboard bindings
  private leftKey?: Phaser.Input.Keyboard.Key;
  private rightKey?: Phaser.Input.Keyboard.Key;
  private aKey?: Phaser.Input.Keyboard.Key;
  private dKey?: Phaser.Input.Keyboard.Key;
  private spaceKey?: Phaser.Input.Keyboard.Key;
  private enterKey?: Phaser.Input.Keyboard.Key;
  private retryKey?: Phaser.Input.Keyboard.Key;

  constructor() {
    super(SCENE_KEYS.KONGZI_JOURNEY);
  }

  public init(data?: KongziJourneySceneData): void {
    const store = getProgressStore(this);
    this.config = data?.config ?? {
      miniGameId: 'journey_run',
      virtueReward: JOURNEY_VIRTUE_REWARD,
      onComplete: (res: MiniGameResult) => {
        store.recordMiniGameResult(res);
        this.scene.start(SCENE_KEYS.ISLAND);
      },
    };
  }

  public create(): void {
    this.cameras.main.roundPixels = true;
    this.backdropGraphics = this.add.graphics().setDepth(0);
    this.roadGraphics = this.add.graphics().setDepth(2);
    this.finishLineGraphics = this.add.graphics().setDepth(4);
    this.fxGraphics = this.add.graphics().setDepth(14);

    this.createHud();
    this.createProgressBar();
    this.createMentorNarrationPanel();
    this.createRunnerAndMilestones();
    this.createStaminaPanel();
    this.createActionButtons();
    this.createResultOverlay();
    this.setupInput();
    bindMiniGameAudio(this, true);

    this.start(this.config);
  }

  public start(config: MiniGameConfig): void {
    this.config = config;
    this.state = createInitialJourneyState();
    this.finalResult = null;
    this.roadScrollOffset = 0;
    this.hillScrollOffset = 0;
    this.feedbackUntilTime = 0;
    this.sprintPointerHeld = false;
    this.recoverPointerHeld = false;
    this.canAcceptInputAfterTime = this.time.now + 220;
    this.resultAcceptInputAfterTime = 0;

    this.resultOverlay.setVisible(false);
    this.xiaoLiSprite
      .setPosition(PLAYER_SCREEN_X, PLAYER_BASE_Y)
      .setAlpha(1)
      .setScale(1.22);
    this.xiaoLiTag.setPosition(PLAYER_SCREEN_X, PLAYER_BASE_Y - 26);

    this.showMentorWisdom(0, false);
    this.feedbackText
      .setText(ID_TEXT.kongziJourney.controlsHint)
      .setColor('#e5d5b0');

    this.drawBackdropAndRoad();
    this.updateHudDisplays();
    this.syncMilestones();
  }

  public update(time: number, delta: number): void {
    const dtSeconds = Math.min(delta, 50) / 1000;

    if (this.state.status === 'playing') {
      const requestedPace = this.readRequestedPace();
      const stepOutcome = stepKongziJourneyState(this.state, requestedPace, dtSeconds);
      this.state = stepOutcome.state;

      const speed = calculateJourneySpeed(this.state.effectivePace);
      this.roadScrollOffset =
        (this.roadScrollOffset + speed * dtSeconds * PIXELS_PER_METER) % 48;
      this.hillScrollOffset =
        (this.hillScrollOffset + speed * dtSeconds * 0.45) % 160;

      if (stepOutcome.milestoneReachedIndex !== null) {
        const milestone = JOURNEY_STATE_MILESTONES[stepOutcome.milestoneReachedIndex];
        const stateText = ID_TEXT.kongziJourney.states[milestone.id];
        this.showMentorWisdom(stepOutcome.milestoneReachedIndex, true);
        this.feedbackUntilTime = time + 2100;
        this.feedbackText
          .setText(ID_TEXT.kongziJourney.milestoneBonusNotice(stateText.name))
          .setColor('#5eead4');
      } else if (stepOutcome.becameExhaustedThisStep) {
        this.feedbackUntilTime = time + 1800;
        this.feedbackText
          .setText(ID_TEXT.kongziJourney.exhaustedWarning)
          .setColor(NAGA_PALETTE.dangerText);
        this.cameras.main.shake(120, 0.005);
      } else if (stepOutcome.recoveredFromExhaustionThisStep) {
        this.feedbackUntilTime = time + 1400;
        this.feedbackText
          .setText(ID_TEXT.kongziJourney.recoveredNotice)
          .setColor('#fde68a');
      } else if (time >= this.feedbackUntilTime) {
        this.feedbackText
          .setText(ID_TEXT.kongziJourney.controlsHint)
          .setColor('#cbd5e1');
      }

      this.drawBackdropAndRoad();
      this.syncRunnerAndEffects(time);
      this.syncMilestones();
      this.updateHudDisplays();

      if (this.state.status === 'won' || this.state.status === 'lost') {
        this.finishMatch();
      }
      return;
    }

    if (this.finalResult && this.time.now >= this.resultAcceptInputAfterTime) {
      if (
        (this.spaceKey && Phaser.Input.Keyboard.JustDown(this.spaceKey)) ||
        (this.enterKey && Phaser.Input.Keyboard.JustDown(this.enterKey))
      ) {
        this.completeAndExit();
      } else if (this.retryKey && Phaser.Input.Keyboard.JustDown(this.retryKey)) {
        this.start(this.config);
      }
    }
  }

  public result(): MiniGameResult | null {
    return this.finalResult;
  }

  private readRequestedPace(): JourneyPaceMode {
    if (this.time.now < this.canAcceptInputAfterTime) {
      return 'steady';
    }

    const sprintHeld =
      this.sprintPointerHeld ||
      Boolean(this.spaceKey?.isDown || this.rightKey?.isDown || this.dKey?.isDown);
    const recoverHeld =
      this.recoverPointerHeld ||
      Boolean(this.leftKey?.isDown || this.aKey?.isDown);

    if (recoverHeld && !sprintHeld) {
      return 'recover';
    }
    if (sprintHeld) {
      return 'sprint';
    }
    return 'steady';
  }

  // =========================================================================
  // UI Construction
  // =========================================================================

  private createHud(): void {
    this.add
      .rectangle(0, 0, GAME_WIDTH, 48, 0x1c160c, 0.96)
      .setOrigin(0, 0)
      .setDepth(20);
    this.add
      .rectangle(0, 47, GAME_WIDTH, 2, 0xd49a2a, 0.9)
      .setOrigin(0, 0)
      .setDepth(20);

    this.add
      .text(14, 7, ID_TEXT.kongziJourney.title, {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setDepth(21);

    this.distanceText = this.add
      .text(14, 25, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#f8fafc',
      })
      .setDepth(21);

    this.timerText = this.add
      .text(352, 16, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#5eead4',
      })
      .setOrigin(0.5, 0)
      .setDepth(21);

    this.scoreText = this.add
      .text(GAME_WIDTH - 14, 7, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(1, 0)
      .setDepth(21);

    this.stateNameText = this.add
      .text(GAME_WIDTH - 14, 25, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#e5d5b0',
      })
      .setOrigin(1, 0)
      .setDepth(21);
  }

  private createProgressBar(): void {
    this.add
      .rectangle(0, 49, GAME_WIDTH, 26, 0x14120c, 0.92)
      .setOrigin(0, 0)
      .setDepth(18);

    this.add
      .text(14, PROGRESS_BAR_Y, ID_TEXT.kongziJourney.states.lu.shortName, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#e5d5b0',
      })
      .setOrigin(0, 0.5)
      .setDepth(20);

    this.add
      .rectangle(
        PROGRESS_BAR_LEFT,
        PROGRESS_BAR_Y,
        PROGRESS_BAR_WIDTH,
        8,
        0x2e271b,
        1,
      )
      .setOrigin(0, 0.5)
      .setStrokeStyle(1, 0x856630)
      .setDepth(19);

    this.progressFillRect = this.add
      .rectangle(
        PROGRESS_BAR_LEFT,
        PROGRESS_BAR_Y,
        PROGRESS_BAR_WIDTH,
        6,
        0xeab308,
        0.92,
      )
      .setOrigin(0, 0.5)
      .setScale(0, 1)
      .setDepth(20);

    // State milestone markers along the interstate progress bar
    for (let i = 1; i < JOURNEY_STATE_MILESTONES.length; i += 1) {
      const m = JOURNEY_STATE_MILESTONES[i];
      const ratio = calculateJourneyProgressRatio(m.startDistance);
      const mx = PROGRESS_BAR_LEFT + ratio * PROGRESS_BAR_WIDTH;
      this.add
        .rectangle(mx, PROGRESS_BAR_Y, 2, 12, 0xfef08a, 0.85)
        .setDepth(21);
      this.add
        .text(mx, PROGRESS_BAR_Y - 10, ID_TEXT.kongziJourney.states[m.id].shortName, {
          fontFamily: 'monospace',
          fontSize: '8px',
          color: '#fde68a',
        })
        .setOrigin(0.5, 0.5)
        .setDepth(21);
    }

    this.add
      .text(
        PROGRESS_BAR_LEFT + PROGRESS_BAR_WIDTH + 8,
        PROGRESS_BAR_Y,
        ID_TEXT.kongziJourney.finishLabel,
        {
          fontFamily: 'monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#fef08a',
        },
      )
      .setOrigin(0, 0.5)
      .setDepth(20);

    this.progressRunnerDot = this.add
      .rectangle(PROGRESS_BAR_LEFT, PROGRESS_BAR_Y, 8, 8, 0xf97316)
      .setStrokeStyle(1, 0xffffff)
      .setDepth(22);
  }

  private createMentorNarrationPanel(): void {
    // Non-playable silhouette + voice narration box for Guru Kongzi framed as 16-bit scroll
    createPixelPanelGraphics(this, GAME_WIDTH / 2, 106, 616, 52, 'gold', {
      alpha: 0.94,
      withShadow: false,
    }).setDepth(17);

    this.mentorBoxBg = this.add
      .rectangle(GAME_WIDTH / 2, 106, 606, 44, 0x1e180d, 0.35)
      .setStrokeStyle(1.5, 0xd49a2a)
      .setDepth(18);

    this.add
      .rectangle(44, 106, 40, 42, 0x2e2313, 0.95)
      .setStrokeStyle(1, 0xeab308)
      .setDepth(19);

    // Strictly a dim silhouette portrait inside the narration panel — never playable
    this.add
      .image(44, 106, TEXTURE_KEYS.KONGZI_SILHOUETTE)
      .setScale(0.92)
      .setDepth(20);

    this.mentorBadgeText = this.add
      .text(72, 85, ID_TEXT.kongziJourney.mentorBadge, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#facc15',
      })
      .setDepth(20);

    this.mentorQuoteText = this.add
      .text(72, 99, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#fef3c7',
        wordWrap: { width: 544 },
        lineSpacing: 2,
      })
      .setDepth(20);

    // Terrain indicator pill at top-right of the road view
    this.terrainBadgeBg = this.add
      .rectangle(GAME_WIDTH - 14, 150, 174, 20, 0x182b27, 0.9)
      .setOrigin(1, 0.5)
      .setStrokeStyle(1, 0x35b89a)
      .setDepth(16);

    this.terrainBadgeText = this.add
      .text(GAME_WIDTH - 22, 150, ID_TEXT.kongziJourney.terrainFlat, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#5eead4',
      })
      .setOrigin(1, 0.5)
      .setDepth(17);
  }

  private createRunnerAndMilestones(): void {
    this.milestoneSprites = [];
    this.milestoneLabels = [];

    for (let i = 1; i < JOURNEY_STATE_MILESTONES.length; i += 1) {
      const m = JOURNEY_STATE_MILESTONES[i];
      const sprite = this.add
        .image(-100, ROAD_TOP_Y - 12, TEXTURE_KEYS.JOURNEY_MILESTONE)
        .setDepth(7)
        .setVisible(false);
      const label = this.add
        .text(-100, ROAD_TOP_Y - 36, ID_TEXT.kongziJourney.states[m.id].name, {
          fontFamily: 'monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#fef08a',
          backgroundColor: '#291e0ee6',
          padding: { x: 4, y: 1 },
        })
        .setOrigin(0.5)
        .setDepth(8)
        .setVisible(false);
      this.milestoneSprites.push(sprite);
      this.milestoneLabels.push(label);
    }

    // 16-bit Crimson-Gold Interstate Finish Arch appearing near 1500m
    this.finishArchSprite = this.add
      .image(-100, ROAD_TOP_Y - 12, TEXTURE_KEYS.MG_JOURNEY_FINISH_ARCH)
      .setDepth(9)
      .setVisible(false);

    // Playable runner is strictly Xiao Li inside the water bubble
    this.xiaoLiSprite = this.add
      .sprite(PLAYER_SCREEN_X, PLAYER_BASE_Y, SHEET_KEYS.XIAO_LI_KOI, 4)
      .setScale(1.22)
      .setDepth(12);
    this.xiaoLiSprite.play(ANIM_KEYS.XIAO_LI_KOI_WALK_SIDE);

    this.xiaoLiTag = this.add
      .text(PLAYER_SCREEN_X, PLAYER_BASE_Y - 26, ID_TEXT.kongziJourney.runnerLabel, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#0f2d34dd',
        padding: { x: 4, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(13);
  }

  private createStaminaPanel(): void {
    this.add
      .rectangle(0, 242, GAME_WIDTH, 118, 0x16120c, 0.96)
      .setOrigin(0, 0)
      .setDepth(18);
    this.add
      .rectangle(0, 242, GAME_WIDTH, 2, 0x856630, 0.9)
      .setOrigin(0, 0)
      .setDepth(19);

    this.add
      .text(14, STAMINA_BAR_Y, ID_TEXT.kongziJourney.staminaHeading, {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setOrigin(0, 0.5)
      .setDepth(20);

    this.add
      .rectangle(
        STAMINA_BAR_LEFT,
        STAMINA_BAR_Y,
        STAMINA_BAR_WIDTH,
        14,
        0x1f2937,
        1,
      )
      .setOrigin(0, 0.5)
      .setStrokeStyle(1.5, 0x94a3b8)
      .setDepth(19);

    this.staminaBarFill = this.add
      .rectangle(
        STAMINA_BAR_LEFT + 2,
        STAMINA_BAR_Y,
        STAMINA_BAR_WIDTH - 4,
        10,
        0x34d399,
        1,
      )
      .setOrigin(0, 0.5)
      .setDepth(20);

    // Safety recovery threshold notch (22%) so player sees where sprint becomes available again
    const thresholdX =
      STAMINA_BAR_LEFT +
      (KONGZI_JOURNEY_CONFIG.minStaminaToResumeSprint /
        KONGZI_JOURNEY_CONFIG.maxStamina) *
        STAMINA_BAR_WIDTH;
    this.add
      .rectangle(thresholdX, STAMINA_BAR_Y, 2, 16, 0xfef08a, 0.75)
      .setDepth(21);

    this.staminaPercentText = this.add
      .text(STAMINA_BAR_LEFT + STAMINA_BAR_WIDTH + 8, STAMINA_BAR_Y, '100%', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#f8fafc',
      })
      .setOrigin(0, 0.5)
      .setDepth(20);

    this.paceStatusBg = this.add
      .rectangle(GAME_WIDTH - 14, STAMINA_BAR_Y, 120, 20, 0x1e3a3a, 0.95)
      .setOrigin(1, 0.5)
      .setStrokeStyle(1, 0x35b89a)
      .setDepth(19);

    this.paceStatusText = this.add
      .text(GAME_WIDTH - 74, STAMINA_BAR_Y, ID_TEXT.kongziJourney.paceLabels.steady, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#5eead4',
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.feedbackText = this.add
      .text(GAME_WIDTH / 2, 279, ID_TEXT.kongziJourney.controlsHint, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#cbd5e1',
      })
      .setOrigin(0.5)
      .setDepth(20);
  }

  private createActionButtons(): void {
    // Button 1: Recover Breath (hold)
    this.recoverBtnBg = this.add
      .rectangle(180, 314, 248, 36, 0x163c42)
      .setStrokeStyle(2, 0x5eead4)
      .setDepth(20)
      .setInteractive({ useHandCursor: true });

    this.add
      .text(180, 307, ID_TEXT.kongziJourney.recoverButton, {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f0fdfa',
      })
      .setOrigin(0.5)
      .setDepth(21);

    this.add
      .text(180, 323, ID_TEXT.kongziJourney.recoverKeyHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#99f6e4',
      })
      .setOrigin(0.5)
      .setDepth(21);

    this.recoverBtnBg.on('pointerdown', () => {
      this.recoverPointerHeld = true;
    });
    this.recoverBtnBg.on('pointerup', () => {
      this.recoverPointerHeld = false;
    });
    this.recoverBtnBg.on('pointerout', () => {
      this.recoverPointerHeld = false;
    });

    // Button 2: Sprint Pace (hold)
    this.sprintBtnBg = this.add
      .rectangle(460, 314, 248, 36, 0x6b4610)
      .setStrokeStyle(2, 0xfacc15)
      .setDepth(20)
      .setInteractive({ useHandCursor: true });

    this.add
      .text(460, 307, ID_TEXT.kongziJourney.sprintButton, {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fffbeb',
      })
      .setOrigin(0.5)
      .setDepth(21);

    this.add
      .text(460, 323, ID_TEXT.kongziJourney.sprintKeyHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#fde68a',
      })
      .setOrigin(0.5)
      .setDepth(21);

    this.sprintBtnBg.on('pointerdown', () => {
      this.sprintPointerHeld = true;
    });
    this.sprintBtnBg.on('pointerup', () => {
      this.sprintPointerHeld = false;
    });
    this.sprintBtnBg.on('pointerout', () => {
      this.sprintPointerHeld = false;
    });

    // Ensure global pointer up always clears holds
    this.input.on('pointerup', () => {
      this.sprintPointerHeld = false;
      this.recoverPointerHeld = false;
    });

    this.add
      .text(GAME_WIDTH / 2, 347, ID_TEXT.kongziJourney.controlsHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#a8a29e',
      })
      .setOrigin(0.5)
      .setDepth(20);
  }

  private createResultOverlay(): void {
    const dim = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x0b0a08, 0.78)
      .setInteractive();

    const card = createPixelPanelGraphics(
      this,
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      474,
      242,
      'gold',
      { alpha: 0.98, withRollers: true },
    );

    this.resultHeadingText = this.add
      .text(GAME_WIDTH / 2, 92, '', {
        fontFamily: 'monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setOrigin(0.5);

    this.resultSummaryText = this.add
      .text(GAME_WIDTH / 2, 122, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f8fafc',
      })
      .setOrigin(0.5);

    this.resultStatsText = this.add
      .text(GAME_WIDTH / 2, 143, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#e5d5b0',
      })
      .setOrigin(0.5);

    this.resultScoreText = this.add
      .text(GAME_WIDTH / 2, 164, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#5eead4',
      })
      .setOrigin(0.5);

    this.resultDetailText = this.add
      .text(GAME_WIDTH / 2, 198, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#f4f7ec',
        align: 'center',
        wordWrap: { width: 426 },
        lineSpacing: 3,
      })
      .setOrigin(0.5);

    const returnBtn = this.add
      .rectangle(GAME_WIDTH / 2 - 86, 246, 174, 32, 0x26896d)
      .setStrokeStyle(2, NAGA_PALETTE.goldAccent)
      .setInteractive({ useHandCursor: true });
    const returnText = this.add
      .text(GAME_WIDTH / 2 - 86, 246, ID_TEXT.kongziJourney.returnToIslandButton, {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    returnBtn.on('pointerover', () => returnBtn.setFillStyle(0x31a887));
    returnBtn.on('pointerout', () => returnBtn.setFillStyle(0x26896d));
    returnBtn.on('pointerdown', () => this.completeAndExit());

    const retryBtn = this.add
      .rectangle(GAME_WIDTH / 2 + 100, 246, 126, 32, 0x45341b)
      .setStrokeStyle(1.5, 0xd49a2a)
      .setInteractive({ useHandCursor: true });
    const retryText = this.add
      .text(GAME_WIDTH / 2 + 100, 246, ID_TEXT.kongziJourney.playAgainButton, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: NAGA_PALETTE.creamText,
      })
      .setOrigin(0.5);

    retryBtn.on('pointerover', () => retryBtn.setFillStyle(0x614925));
    retryBtn.on('pointerout', () => retryBtn.setFillStyle(0x45341b));
    retryBtn.on('pointerdown', () => this.start(this.config));

    const hint = this.add
      .text(GAME_WIDTH / 2, 281, ID_TEXT.kongziJourney.resultControlsHint, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#e5d5b0',
      })
      .setOrigin(0.5);

    this.resultOverlay = this.add
      .container(0, 0, [
        dim,
        card,
        this.resultHeadingText,
        this.resultSummaryText,
        this.resultStatsText,
        this.resultScoreText,
        this.resultDetailText,
        returnBtn,
        returnText,
        retryBtn,
        retryText,
        hint,
      ])
      .setDepth(50)
      .setVisible(false);
  }

  private setupInput(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) {
      return;
    }
    this.leftKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
    this.rightKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
    this.aKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.dKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.spaceKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.enterKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    this.retryKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);
  }

  // =========================================================================
  // Rendering & Visual Synchronization
  // =========================================================================

  private showMentorWisdom(stateIndex: number, pulse: boolean): void {
    const milestone = JOURNEY_STATE_MILESTONES[stateIndex] ?? JOURNEY_STATE_MILESTONES[0];
    const stateText = ID_TEXT.kongziJourney.states[milestone.id];
    this.mentorBadgeText.setText(
      `${ID_TEXT.kongziJourney.mentorBadge} • ${stateText.name}`,
    );
    this.mentorQuoteText.setText(stateText.wisdomQuote);

    if (pulse) {
      this.mentorBoxBg.setStrokeStyle(2, 0xfef08a);
      this.tweens.add({
        targets: this.mentorBoxBg,
        alpha: 0.72,
        duration: 160,
        yoyo: true,
        repeat: 1,
        onComplete: () => {
          this.mentorBoxBg.setStrokeStyle(1.5, 0xd49a2a);
        },
      });
    }
  }

  private drawBackdropAndRoad(): void {
    const palette = STATE_SKY_COLORS[this.state.currentStateIndex] ?? STATE_SKY_COLORS[0];

    this.backdropGraphics.clear();
    // Stepped 16-bit sky bands for each classical state
    this.backdropGraphics.fillStyle(palette.top, 1);
    this.backdropGraphics.fillRect(0, 75, GAME_WIDTH, 56);
    this.backdropGraphics.fillStyle(palette.hill, 0.55);
    this.backdropGraphics.fillRect(0, 131, GAME_WIDTH, 32);
    this.backdropGraphics.fillStyle(palette.bottom, 1);
    this.backdropGraphics.fillRect(0, 163, GAME_WIDTH, 80);

    // Distant scrolling stepped pixel mountain silhouette ridges
    this.backdropGraphics.fillStyle(palette.hill, 0.9);
    for (let x = -this.hillScrollOffset - 160; x < GAME_WIDTH + 160; x += 160) {
      const rx = Math.round(x);
      this.backdropGraphics.fillRect(rx + 18, 172, 120, 16);
      this.backdropGraphics.fillRect(rx + 36, 158, 84, 16);
      this.backdropGraphics.fillRect(rx + 56, 144, 42, 16);
      this.backdropGraphics.fillRect(rx + 114, 164, 72, 24);
      this.backdropGraphics.fillRect(rx + 132, 152, 36, 14);
    }

    // Interstate stone road surface
    this.roadGraphics.clear();
    const isUphill = this.state.terrain === 'uphill';
    const roadColor = isUphill ? 0x6b533b : 0x7c745c;
    const shoulderColor = isUphill ? 0x9c6d3e : 0xa39778;

    this.roadGraphics.fillStyle(shoulderColor, 1);
    this.roadGraphics.fillRect(0, ROAD_TOP_Y - 5, GAME_WIDTH, 6);
    this.roadGraphics.fillStyle(roadColor, 1);
    this.roadGraphics.fillRect(0, ROAD_TOP_Y, GAME_WIDTH, ROAD_BOTTOM_Y - ROAD_TOP_Y);
    this.roadGraphics.fillStyle(0x473f32, 1);
    this.roadGraphics.fillRect(0, ROAD_BOTTOM_Y, GAME_WIDTH, 4);

    // Scrolling stone slabs & uphill chevron indicators
    for (let x = -this.roadScrollOffset; x < GAME_WIDTH + 48; x += 48) {
      this.roadGraphics.fillStyle(0xd6ccb4, 0.45);
      this.roadGraphics.fillRect(x, ROAD_TOP_Y + 24, 24, 3);
      if (isUphill) {
        this.roadGraphics.fillStyle(0xf59e0b, 0.42);
        this.roadGraphics.fillTriangle(
          x + 8,
          ROAD_TOP_Y + 14,
          x + 18,
          ROAD_TOP_Y + 8,
          x + 18,
          ROAD_TOP_Y + 20,
        );
      }
    }

    // Checkered finish line + 16-bit crimson-gold finish arch when approaching 1500m
    this.finishLineGraphics.clear();
    const metersToFinish = KONGZI_JOURNEY_CONFIG.targetDistance - this.state.distance;
    const finishX = PLAYER_SCREEN_X + metersToFinish * PIXELS_PER_METER;
    if (finishX >= -24 && finishX <= GAME_WIDTH + 32) {
      const sq = 8;
      for (let y = ROAD_TOP_Y; y < ROAD_BOTTOM_Y; y += sq) {
        const idx = Math.floor((y - ROAD_TOP_Y) / sq);
        this.finishLineGraphics.fillStyle(idx % 2 === 0 ? 0xfffbeb : 0x1f2937, 0.95);
        this.finishLineGraphics.fillRect(finishX, y, sq, sq);
        this.finishLineGraphics.fillStyle(idx % 2 === 0 ? 0x1f2937 : 0xfffbeb, 0.95);
        this.finishLineGraphics.fillRect(finishX + sq, y, sq, sq);
      }
      this.finishArchSprite
        .setPosition(Math.round(finishX + 6), ROAD_TOP_Y - 12)
        .setVisible(true);
    } else {
      this.finishArchSprite.setVisible(false);
    }
  }

  private syncRunnerAndEffects(time: number): void {
    const pace = this.state.effectivePace;
    const bounceRate =
      pace === 'sprint' ? 0.032 : pace === 'exhausted' ? 0.008 : pace === 'recover' ? 0.011 : 0.018;
    const bounceAmp = pace === 'sprint' ? 4 : pace === 'exhausted' ? 1.5 : 2.5;
    const bobY = Math.sin(time * bounceRate) * bounceAmp;

    this.xiaoLiSprite.setPosition(PLAYER_SCREEN_X, PLAYER_BASE_Y - Math.abs(bobY));
    this.xiaoLiTag.setPosition(PLAYER_SCREEN_X, PLAYER_BASE_Y - 26 - Math.abs(bobY) * 0.4);

    if (pace === 'exhausted') {
      this.xiaoLiSprite.setAlpha(Math.floor(time / 100) % 2 === 0 ? 0.55 : 0.95);
      this.xiaoLiSprite.setScale(1.22, 1.22);
      this.xiaoLiSprite.anims.timeScale = 0.4;
    } else if (pace === 'sprint') {
      this.xiaoLiSprite.setAlpha(1);
      this.xiaoLiSprite.setScale(1.25, 1.2);
      this.xiaoLiSprite.anims.timeScale = 1.65;
    } else if (pace === 'recover') {
      this.xiaoLiSprite.setAlpha(1);
      this.xiaoLiSprite.setScale(1.22, 1.22);
      this.xiaoLiSprite.anims.timeScale = 0.65;
    } else {
      this.xiaoLiSprite.setAlpha(1);
      this.xiaoLiSprite.setScale(1.22, 1.22);
      this.xiaoLiSprite.anims.timeScale = 1.0;
    }

    this.fxGraphics.clear();
    if (pace === 'sprint') {
      // Crisp horizontal wind streaks behind Xiao Li
      this.fxGraphics.lineStyle(2, 0xfef08a, 0.65);
      for (let i = 0; i < 4; i += 1) {
        const ly = ROAD_TOP_Y + 8 + i * 11;
        const offset = ((time * 0.7 + i * 37) % 86);
        this.fxGraphics.lineBetween(
          PLAYER_SCREEN_X - 18 - offset,
          ly,
          PLAYER_SCREEN_X - 42 - offset,
          ly,
        );
      }
    } else if (pace === 'recover') {
      // Calm jade breathing ring pulsing around Xiao Li's bubble
      const ringRadius = 19 + Math.sin(time * 0.01) * 3;
      this.fxGraphics.lineStyle(2, 0x5eead4, 0.65);
      this.fxGraphics.strokeCircle(PLAYER_SCREEN_X, this.xiaoLiSprite.y, ringRadius);
    } else if (pace === 'exhausted') {
      // Red fatigue pulse indicator
      this.fxGraphics.lineStyle(2, 0xf87171, 0.72);
      this.fxGraphics.strokeCircle(PLAYER_SCREEN_X, this.xiaoLiSprite.y, 20);
    }
  }

  private syncMilestones(): void {
    for (let i = 1; i < JOURNEY_STATE_MILESTONES.length; i += 1) {
      const m = JOURNEY_STATE_MILESTONES[i];
      const sprite = this.milestoneSprites[i - 1];
      const label = this.milestoneLabels[i - 1];
      const relMeters = m.startDistance - this.state.distance;
      const sx = PLAYER_SCREEN_X + relMeters * PIXELS_PER_METER;
      const visible = sx >= -36 && sx <= GAME_WIDTH + 40;
      sprite.setPosition(sx, ROAD_TOP_Y - 12).setVisible(visible);
      label.setPosition(sx, ROAD_TOP_Y - 36).setVisible(visible);
    }
  }

  private updateHudDisplays(): void {
    const roundedDist = Math.round(this.state.distance);
    const previewScore = calculateJourneyScore(this.state);
    const milestone =
      JOURNEY_STATE_MILESTONES[this.state.currentStateIndex] ??
      JOURNEY_STATE_MILESTONES[0];
    const stateText = ID_TEXT.kongziJourney.states[milestone.id];

    this.distanceText.setText(
      ID_TEXT.kongziJourney.distanceLabel(
        roundedDist,
        KONGZI_JOURNEY_CONFIG.targetDistance,
      ),
    );
    this.timerText
      .setText(ID_TEXT.kongziJourney.timerLabel(this.state.remainingSeconds.toFixed(1)))
      .setColor(this.state.remainingSeconds <= 8 ? NAGA_PALETTE.dangerText : '#5eead4');
    this.scoreText.setText(ID_TEXT.kongziJourney.scoreLabel(previewScore));
    this.stateNameText.setText(stateText.name);

    const progressRatio = calculateJourneyProgressRatio(this.state.distance);
    this.progressFillRect.setScale(progressRatio, 1);
    this.progressRunnerDot.setX(PROGRESS_BAR_LEFT + progressRatio * PROGRESS_BAR_WIDTH);

    // Terrain badge
    const isUphill = this.state.terrain === 'uphill';
    this.terrainBadgeBg
      .setFillStyle(isUphill ? 0x451a03 : 0x182b27, 0.92)
      .setStrokeStyle(1, isUphill ? 0xf59e0b : 0x35b89a);
    this.terrainBadgeText
      .setText(
        isUphill
          ? ID_TEXT.kongziJourney.terrainUphill
          : ID_TEXT.kongziJourney.terrainFlat,
      )
      .setColor(isUphill ? '#fde68a' : '#5eead4');

    // Stamina meter & color state
    const staminaRatio = Phaser.Math.Clamp(
      this.state.stamina / KONGZI_JOURNEY_CONFIG.maxStamina,
      0,
      1,
    );
    const staminaPercent = Math.round(staminaRatio * 100);
    this.staminaBarFill.setScale(staminaRatio, 1);
    const staminaColor =
      this.state.effectivePace === 'exhausted' || staminaPercent <= 20
        ? 0xef4444
        : staminaPercent <= 45
          ? 0xfacc15
          : 0x34d399;
    this.staminaBarFill.setFillStyle(staminaColor, 1);
    this.staminaPercentText
      .setText(ID_TEXT.kongziJourney.staminaPercent(staminaPercent))
      .setColor(staminaPercent <= 20 ? '#fca5a5' : '#f8fafc');

    // Pace status badge
    const pace = this.state.effectivePace;
    const paceLabel = ID_TEXT.kongziJourney.paceLabels[pace];
    const paceBgColor =
      pace === 'exhausted'
        ? 0x450a0a
        : pace === 'sprint'
          ? 0x713f12
          : pace === 'recover'
            ? 0x134e4a
            : 0x1e293b;
    const paceBorder =
      pace === 'exhausted'
        ? 0xf87171
        : pace === 'sprint'
          ? 0xfacc15
          : pace === 'recover'
            ? 0x5eead4
            : 0x64748b;
    const paceTextColor =
      pace === 'exhausted'
        ? '#fca5a5'
        : pace === 'sprint'
          ? '#fef08a'
          : pace === 'recover'
            ? '#99f6e4'
            : '#e2e8f0';

    this.paceStatusBg.setFillStyle(paceBgColor, 0.95).setStrokeStyle(1, paceBorder);
    this.paceStatusText.setText(paceLabel).setColor(paceTextColor);

    // Highlight active control button
    this.sprintBtnBg.setFillStyle(pace === 'sprint' ? 0xa16207 : 0x6b4610);
    this.recoverBtnBg.setFillStyle(pace === 'recover' ? 0x1f6b70 : 0x163c42);
  }

  private finishMatch(): void {
    const matchResult = evaluateKongziJourneyMatch(
      this.state,
      this.config.virtueReward,
    );
    this.finalResult = matchResult;
    this.resultAcceptInputAfterTime = this.time.now + 380;
    this.sprintPointerHeld = false;
    this.recoverPointerHeld = false;
    this.fxGraphics.clear();

    // Persist immediately so progress survives even if user refreshes on result screen
    const store = getProgressStore(this);
    store.recordMiniGameResult(matchResult);
    this.game.events.emit(GAME_EVENTS.PROGRESS_UPDATED);
    getAudioManager(this).playSfx(matchResult.won ? 'win' : 'lose');

    const milestone =
      JOURNEY_STATE_MILESTONES[this.state.currentStateIndex] ??
      JOURNEY_STATE_MILESTONES[0];
    const stateName = ID_TEXT.kongziJourney.states[milestone.id].name;

    this.resultHeadingText
      .setText(
        matchResult.won
          ? ID_TEXT.kongziJourney.resultHeadingWin
          : ID_TEXT.kongziJourney.resultHeadingLose,
      )
      .setColor(matchResult.won ? '#fde68a' : NAGA_PALETTE.dangerText);

    this.resultSummaryText.setText(
      matchResult.won
        ? ID_TEXT.kongziJourney.resultWinSummary(
            this.state.elapsedSeconds.toFixed(1),
            this.state.remainingSeconds.toFixed(1),
          )
        : ID_TEXT.kongziJourney.resultLoseSummary(
            Math.round(this.state.distance),
            KONGZI_JOURNEY_CONFIG.targetDistance,
          ),
    );

    this.resultStatsText.setText(
      ID_TEXT.kongziJourney.resultStatsLine(this.state.exhaustionCount, stateName),
    );

    this.resultScoreText.setText(
      ID_TEXT.kongziJourney.resultScoreLine(matchResult.score, matchResult.maxScore),
    );

    if (matchResult.won && matchResult.virtueEarned) {
      const virtueLabel = ID_TEXT.virtues[matchResult.virtueEarned].fullName;
      this.resultDetailText.setText(
        ID_TEXT.kongziJourney.resultWinDetail(virtueLabel),
      );
    } else {
      this.resultDetailText.setText(ID_TEXT.kongziJourney.resultLoseDetail);
    }

    this.resultOverlay.setVisible(true);
  }

  private completeAndExit(): void {
    if (!this.finalResult) {
      return;
    }
    this.config.onComplete(this.finalResult);
  }
}
