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
import { MOUNT_TAI_VIRTUE_REWARD } from '../game/virtues.js';
import { ID_TEXT } from '../i18n/id.js';
import {
  MOUNT_TAI_CONFIG,
  calculateClimbProgressRatio,
  calculateClimbSpeed,
  calculateMountTaiScore,
  createInitialMountTaiState,
  evaluateMountTaiMatch,
  moveLane,
  stepMountTaiState,
  type ClimbLane,
  type MountTaiState,
} from '../minigames/mountTai/mountTaiLogic.js';
import type {
  MiniGame,
  MiniGameConfig,
  MiniGameId,
  MiniGameResult,
} from '../minigames/types.js';

interface MountTaiSceneData {
  readonly config?: MiniGameConfig;
}

const STAIRS_CENTER_X = 278;
const LANE_WIDTH = 76;
const STAIRS_WIDTH = LANE_WIDTH * 3;
const STAIRS_TOP_Y = 58;
const STAIRS_BOTTOM_Y = 334;
const PLAYER_Y = 286;
const LANE_CENTERS: readonly number[] = [
  STAIRS_CENTER_X - LANE_WIDTH,
  STAIRS_CENTER_X,
  STAIRS_CENTER_X + LANE_WIDTH,
];

const METER_X = 562;
const METER_TOP_Y = 92;
const METER_HEIGHT = 182;

export class MountTaiScene extends Phaser.Scene implements MiniGame {
  public readonly id: MiniGameId = 'mount_tai_climb';

  private config!: MiniGameConfig;
  private state: MountTaiState = createInitialMountTaiState();
  private finalResult: MiniGameResult | null = null;
  private canAcceptInputAfterTime = 0;
  private stepScrollOffset = 0;
  private feedbackUntilTime = 0;

  private skyGraphics!: Phaser.GameObjects.Graphics;
  private stairsGraphics!: Phaser.GameObjects.Graphics;
  private leftCliffTile!: Phaser.GameObjects.TileSprite;
  private rightCliffTile!: Phaser.GameObjects.TileSprite;
  private stairsTile!: Phaser.GameObjects.TileSprite;
  private summitGateContainer!: Phaser.GameObjects.Container;
  private playerSprite!: Phaser.GameObjects.Sprite;
  private obstacleSprites = new Map<number, Phaser.GameObjects.Sprite | Phaser.GameObjects.Image>();

  private scoreText!: Phaser.GameObjects.Text;
  private lifeHearts: Phaser.GameObjects.Text[] = [];
  private feedbackText!: Phaser.GameObjects.Text;

  // Vertical altitude progress gauge on right side
  private meterFillRect!: Phaser.GameObjects.Rectangle;
  private meterPlayerDot!: Phaser.GameObjects.Rectangle;
  private altitudeValueText!: Phaser.GameObjects.Text;
  private altitudePercentText!: Phaser.GameObjects.Text;

  private resultOverlay!: Phaser.GameObjects.Container;
  private resultHeadingText!: Phaser.GameObjects.Text;
  private resultAltitudeLineText!: Phaser.GameObjects.Text;
  private resultScoreLineText!: Phaser.GameObjects.Text;
  private resultDetailText!: Phaser.GameObjects.Text;

  private leftKey?: Phaser.Input.Keyboard.Key;
  private rightKey?: Phaser.Input.Keyboard.Key;
  private aKey?: Phaser.Input.Keyboard.Key;
  private dKey?: Phaser.Input.Keyboard.Key;
  private spaceKey?: Phaser.Input.Keyboard.Key;
  private enterKey?: Phaser.Input.Keyboard.Key;
  private retryKey?: Phaser.Input.Keyboard.Key;

  constructor() {
    super(SCENE_KEYS.MOUNT_TAI);
  }

  public init(data?: MountTaiSceneData): void {
    const store = getProgressStore(this);
    this.config = data?.config ?? {
      miniGameId: 'mount_tai_climb',
      virtueReward: MOUNT_TAI_VIRTUE_REWARD,
      onComplete: (res: MiniGameResult) => {
        store.recordMiniGameResult(res);
        this.scene.start(SCENE_KEYS.ISLAND);
      },
    };
  }

  public create(): void {
    this.cameras.main.roundPixels = true;
    this.skyGraphics = this.add.graphics().setDepth(0);

    const stairsLeft = STAIRS_CENTER_X - STAIRS_WIDTH / 2;
    const stairsRight = STAIRS_CENTER_X + STAIRS_WIDTH / 2;
    this.leftCliffTile = this.add
      .tileSprite(0, 54, stairsLeft - 14, GAME_HEIGHT - 82, TEXTURE_KEYS.MG_TAI_CLIFF_TILE)
      .setOrigin(0, 0)
      .setDepth(1);
    this.rightCliffTile = this.add
      .tileSprite(
        stairsRight + 14,
        54,
        GAME_WIDTH - (stairsRight + 14),
        GAME_HEIGHT - 82,
        TEXTURE_KEYS.MG_TAI_CLIFF_TILE,
      )
      .setOrigin(0, 0)
      .setDepth(1);
    this.stairsTile = this.add
      .tileSprite(
        stairsLeft,
        STAIRS_TOP_Y,
        STAIRS_WIDTH,
        STAIRS_BOTTOM_Y - STAIRS_TOP_Y,
        TEXTURE_KEYS.MG_TAI_STAIR_TILE,
      )
      .setOrigin(0, 0)
      .setDepth(2);

    this.stairsGraphics = this.add.graphics().setDepth(3);

    this.createSummitGateVisual();
    this.createPlayer();
    this.createHud();
    this.createAltitudeGauge();
    this.createResultOverlay();
    this.setupInput();
    bindMiniGameAudio(this, true);

    this.start(this.config);
  }

  public start(config: MiniGameConfig): void {
    this.config = config;
    this.clearObstacleSprites();
    this.state = createInitialMountTaiState();
    this.finalResult = null;
    this.stepScrollOffset = 0;
    this.feedbackUntilTime = 0;
    this.canAcceptInputAfterTime = this.time.now + 240;

    this.resultOverlay.setVisible(false);
    this.summitGateContainer.setVisible(false);
    this.playerSprite
      .setPosition(this.getLaneX(this.state.lane), PLAYER_Y)
      .setAlpha(1)
      .setScale(1.18);
    this.feedbackText
      .setText(ID_TEXT.mountTai.steadyFeedback)
      .setColor('#d8b4fe');

    this.drawBackdropAndStairs(0);
    this.updateHudDisplays();
  }

  public update(time: number, delta: number): void {
    const dtSeconds = Math.min(delta, 50) / 1000;

    if (this.state.status === 'playing') {
      if (this.time.now >= this.canAcceptInputAfterTime) {
        const leftPressed =
          (this.leftKey && Phaser.Input.Keyboard.JustDown(this.leftKey)) ||
          (this.aKey && Phaser.Input.Keyboard.JustDown(this.aKey));
        const rightPressed =
          (this.rightKey && Phaser.Input.Keyboard.JustDown(this.rightKey)) ||
          (this.dKey && Phaser.Input.Keyboard.JustDown(this.dKey));

        if (leftPressed) {
          this.shiftPlayerLane(-1);
        } else if (rightPressed) {
          this.shiftPlayerLane(1);
        }
      }

      const stepResult = stepMountTaiState(this.state, dtSeconds);
      this.state = stepResult.state;

      const climbSpeed = calculateClimbSpeed(this.state.altitude);
      this.stepScrollOffset = (this.stepScrollOffset + climbSpeed * dtSeconds * 3.1) % 24;

      if (stepResult.hitThisStep) {
        this.feedbackUntilTime = time + 1200;
        this.feedbackText
          .setText(ID_TEXT.mountTai.obstacleHitFeedback)
          .setColor(NAGA_PALETTE.dangerText);
        this.cameras.main.shake(140, 0.008);
      } else if (
        this.state.altitude >= MOUNT_TAI_CONFIG.targetAltitude * 0.85 &&
        time >= this.feedbackUntilTime
      ) {
        this.feedbackText
          .setText(ID_TEXT.mountTai.summitApproaching)
          .setColor('#fde68a');
      } else if (time >= this.feedbackUntilTime) {
        this.feedbackText
          .setText(ID_TEXT.mountTai.steadyFeedback)
          .setColor('#d8b4fe');
      }

      this.syncVisuals(time);
      this.updateHudDisplays();

      if (this.state.status === 'won' || this.state.status === 'lost') {
        this.finishMatch();
      }
      return;
    }

    if (this.finalResult) {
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

  private getLaneX(lane: ClimbLane): number {
    return LANE_CENTERS[lane] ?? STAIRS_CENTER_X;
  }

  private shiftPlayerLane(direction: -1 | 1): void {
    if (this.state.status !== 'playing') {
      return;
    }
    const nextLane = moveLane(this.state.lane, direction);
    if (nextLane !== this.state.lane) {
      this.state = { ...this.state, lane: nextLane };
    }
  }

  private createSummitGateVisual(): void {
    const archImg = this.add.image(0, 12, TEXTURE_KEYS.MG_TAI_SUMMIT_ARCH);
    const banner = this.add
      .text(0, 1, ID_TEXT.mountTai.summitLabel, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(0.5);

    this.summitGateContainer = this.add
      .container(STAIRS_CENTER_X, STAIRS_TOP_Y - 24, [archImg, banner])
      .setDepth(8)
      .setVisible(false);
  }

  private createPlayer(): void {
    this.playerSprite = this.add
      .sprite(this.getLaneX(1), PLAYER_Y, SHEET_KEYS.XIAO_LI_KOI, 12)
      .setScale(1.18)
      .setDepth(14);
    this.playerSprite.play(ANIM_KEYS.XIAO_LI_KOI_WALK_UP);
  }

  private createHud(): void {
    // Top bar matching Wilayah Gui obsidian-purple & gold theme
    this.add
      .rectangle(0, 0, GAME_WIDTH, 54, 0x1a1326, 0.96)
      .setOrigin(0, 0)
      .setStrokeStyle(1.5, 0x9359d6)
      .setDepth(20);

    // Left: Title & subtitle
    this.add
      .text(14, 8, ID_TEXT.mountTai.title, {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#d8b4fe',
      })
      .setDepth(21);

    this.add
      .text(14, 28, ID_TEXT.mountTai.subtitle, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#b8a5cf',
      })
      .setDepth(21);

    // Center-right: Lives / steadfastness hearts
    this.add
      .rectangle(392, 27, 134, 40, 0x261a38, 1)
      .setStrokeStyle(1.5, 0xa855f7)
      .setDepth(21);

    this.add
      .text(392, 13, ID_TEXT.mountTai.livesLabel, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#d8b4fe',
      })
      .setOrigin(0.5)
      .setDepth(22);

    this.lifeHearts = [];
    for (let i = 0; i < MOUNT_TAI_CONFIG.maxLives; i += 1) {
      const heart = this.add
        .text(366 + i * 26, 33, '♥', {
          fontFamily: 'monospace',
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#f472b6',
        })
        .setOrigin(0.5)
        .setDepth(22);
      this.lifeHearts.push(heart);
    }

    // Far right: Score
    this.scoreText = this.add
      .text(GAME_WIDTH - 14, 16, '', {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setOrigin(1, 0)
      .setDepth(21);

    // Bottom status & controls strip
    this.add
      .rectangle(0, GAME_HEIGHT - 28, GAME_WIDTH, 28, 0x151020, 0.94)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0x6d3fa0)
      .setDepth(20);

    this.feedbackText = this.add
      .text(14, GAME_HEIGHT - 14, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#d8b4fe',
      })
      .setOrigin(0, 0.5)
      .setDepth(21);

    this.add
      .text(GAME_WIDTH - 14, GAME_HEIGHT - 14, ID_TEXT.mountTai.controlsHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#e5d5b0',
      })
      .setOrigin(1, 0.5)
      .setDepth(21);
  }

  private createAltitudeGauge(): void {
    // Dedicated right-side vertical altitude progress panel
    this.add
      .rectangle(METER_X, 192, 118, 254, 0x1a1326, 0.92)
      .setStrokeStyle(1.5, 0x9359d6)
      .setDepth(18);

    this.add
      .image(METER_X, 78, TEXTURE_KEYS.TAI_GATE_ICON)
      .setScale(0.72)
      .setDepth(19);

    this.add
      .text(METER_X, 95, ID_TEXT.mountTai.summitLabel, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setOrigin(0.5)
      .setDepth(19);

    // Track background
    const trackTop = METER_TOP_Y + 14;
    const trackHeight = METER_HEIGHT - 14;
    this.add
      .rectangle(METER_X, trackTop + trackHeight / 2, 18, trackHeight, 0x2c2040, 1)
      .setStrokeStyle(1.5, 0x6d479c)
      .setDepth(19);

    // Dynamic fill growing upward from bottom of gauge
    this.meterFillRect = this.add
      .rectangle(METER_X, trackTop + trackHeight, 14, trackHeight, 0xc084fc, 0.95)
      .setOrigin(0.5, 1)
      .setScale(1, 0)
      .setDepth(20);

    // Marker representing Xiao Li climbing along gauge
    this.meterPlayerDot = this.add
      .rectangle(METER_X, trackTop + trackHeight, 24, 6, 0xf97316, 1)
      .setStrokeStyle(1, 0xfffbeb)
      .setDepth(21);

    this.altitudeValueText = this.add
      .text(METER_X, 286, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#f8fafc',
      })
      .setOrigin(0.5)
      .setDepth(19);

    this.altitudePercentText = this.add
      .text(METER_X, 303, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setOrigin(0.5)
      .setDepth(19);
  }

  private createResultOverlay(): void {
    const dim = this.add.rectangle(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      GAME_WIDTH,
      GAME_HEIGHT,
      0x0c0814,
      0.8,
    );

    const card = createPixelPanelGraphics(
      this,
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      456,
      244,
      'plum',
      { alpha: 0.98, withRollers: true },
    );

    this.resultHeadingText = this.add
      .text(GAME_WIDTH / 2, 92, '', {
        fontFamily: 'monospace',
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setOrigin(0.5);

    this.resultAltitudeLineText = this.add
      .text(GAME_WIDTH / 2, 126, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#d8b4fe',
      })
      .setOrigin(0.5);

    this.resultScoreLineText = this.add
      .text(GAME_WIDTH / 2, 152, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: NAGA_PALETTE.creamText,
      })
      .setOrigin(0.5);

    this.resultDetailText = this.add
      .text(GAME_WIDTH / 2, 188, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: NAGA_PALETTE.creamText,
        align: 'center',
        wordWrap: { width: 404 },
      })
      .setOrigin(0.5);

    const returnBtn = this.add
      .rectangle(GAME_WIDTH / 2 - 86, 238, 166, 32, 0x26896d)
      .setStrokeStyle(2, NAGA_PALETTE.goldAccent)
      .setInteractive({ useHandCursor: true });
    const returnText = this.add
      .text(GAME_WIDTH / 2 - 86, 238, ID_TEXT.mountTai.returnToIslandButton, {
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
      .rectangle(GAME_WIDTH / 2 + 100, 238, 126, 32, 0x33224a)
      .setStrokeStyle(1.5, 0x9359d6)
      .setInteractive({ useHandCursor: true });
    const retryText = this.add
      .text(GAME_WIDTH / 2 + 100, 238, ID_TEXT.mountTai.playAgainButton, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: NAGA_PALETTE.creamText,
      })
      .setOrigin(0.5);

    retryBtn.on('pointerover', () => retryBtn.setFillStyle(0x4a316b));
    retryBtn.on('pointerout', () => retryBtn.setFillStyle(0x33224a));
    retryBtn.on('pointerdown', () => this.start(this.config));

    const hint = this.add
      .text(GAME_WIDTH / 2, 274, ID_TEXT.mountTai.resultControlsHint, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#b8a5cf',
      })
      .setOrigin(0.5);

    this.resultOverlay = this.add
      .container(0, 0, [
        dim,
        card,
        this.resultHeadingText,
        this.resultAltitudeLineText,
        this.resultScoreLineText,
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
    if (keyboard) {
      this.leftKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
      this.rightKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
      this.aKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      this.dKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
      this.spaceKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.enterKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
      this.retryKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);
    }

    // Two-zone tap/click support: left of stairs center moves left, right moves right
    this.input.on(
      'pointerdown',
      (
        pointer: Phaser.Input.Pointer,
        currentlyOver: Phaser.GameObjects.GameObject[],
      ) => {
        if (
          this.state.status === 'playing' &&
          this.time.now >= this.canAcceptInputAfterTime &&
          currentlyOver.length === 0
        ) {
          this.shiftPlayerLane(pointer.x < STAIRS_CENTER_X ? -1 : 1);
        }
      },
    );
  }

  private drawBackdropAndStairs(progressRatio: number): void {
    // Stepped 16-bit Gui dusk purple transitioning to golden summit dawn
    const skyBands =
      progressRatio > 0.65
        ? [0x261d40, 0x3b2a54, 0x5c3e5e]
        : [0x140e22, 0x201634, 0x2a1d42];

    this.skyGraphics.clear();
    const bandH = Math.ceil((GAME_HEIGHT - 82) / skyBands.length);
    skyBands.forEach((col, i) => {
      this.skyGraphics.fillStyle(col, 1);
      this.skyGraphics.fillRect(0, 54 + i * bandH, GAME_WIDTH, bandH + 1);
    });

    // Scroll 16-bit granite cliff flanks & carved stone stair tiles smoothly downward
    this.leftCliffTile.tilePositionY = -Math.round(this.stepScrollOffset * 0.5);
    this.rightCliffTile.tilePositionY = -Math.round(this.stepScrollOffset * 0.5);
    this.stairsTile.tilePositionY = -Math.round(this.stepScrollOffset);

    const stairsLeft = STAIRS_CENTER_X - STAIRS_WIDTH / 2;
    const stairsRight = STAIRS_CENTER_X + STAIRS_WIDTH / 2;

    // Stone balustrades, lane dividers & active lane glow above stair tiles
    this.stairsGraphics.clear();
    this.stairsGraphics.fillStyle(0x3a2e4d, 1);
    this.stairsGraphics.fillRect(stairsLeft - 14, STAIRS_TOP_Y, 14, STAIRS_BOTTOM_Y - STAIRS_TOP_Y);
    this.stairsGraphics.fillRect(stairsRight, STAIRS_TOP_Y, 14, STAIRS_BOTTOM_Y - STAIRS_TOP_Y);
    this.stairsGraphics.fillStyle(0x9f85c4, 0.85);
    this.stairsGraphics.fillRect(stairsLeft - 12, STAIRS_TOP_Y, 3, STAIRS_BOTTOM_Y - STAIRS_TOP_Y);
    this.stairsGraphics.fillRect(stairsRight + 9, STAIRS_TOP_Y, 3, STAIRS_BOTTOM_Y - STAIRS_TOP_Y);
    this.stairsGraphics.fillStyle(0x211830, 1);
    this.stairsGraphics.fillRect(stairsLeft - 2, STAIRS_TOP_Y, 2, STAIRS_BOTTOM_Y - STAIRS_TOP_Y);
    this.stairsGraphics.fillRect(stairsRight, STAIRS_TOP_Y, 2, STAIRS_BOTTOM_Y - STAIRS_TOP_Y);

    // Subtle drifting cloud bands as Xiao Li ascends higher
    const cloudAlpha = 0.14 + progressRatio * 0.28;
    this.stairsGraphics.fillStyle(0xfef3c7, cloudAlpha);
    const cloudY1 = 92 + ((this.stepScrollOffset * 4) % 210);
    const cloudY2 = 160 + ((this.stepScrollOffset * 3) % 160);
    this.stairsGraphics.fillRect(14, cloudY1, 108, 10);
    this.stairsGraphics.fillRect(420, cloudY2, 74, 8);

    // Subtle 3-lane guide dividers
    this.stairsGraphics.lineStyle(1, 0x3b334a, 0.75);
    this.stairsGraphics.lineBetween(
      stairsLeft + LANE_WIDTH,
      STAIRS_TOP_Y,
      stairsLeft + LANE_WIDTH,
      STAIRS_BOTTOM_Y,
    );
    this.stairsGraphics.lineBetween(
      stairsLeft + LANE_WIDTH * 2,
      STAIRS_TOP_Y,
      stairsLeft + LANE_WIDTH * 2,
      STAIRS_BOTTOM_Y,
    );

    // Subtle glowing highlight under Xiao Li's active lane
    const activeLaneLeft = stairsLeft + this.state.lane * LANE_WIDTH;
    this.stairsGraphics.fillStyle(0xc084fc, 0.16);
    this.stairsGraphics.fillRect(
      activeLaneLeft + 2,
      PLAYER_Y - 26,
      LANE_WIDTH - 4,
      52,
    );
  }

  private syncVisuals(time: number): void {
    const progressRatio = calculateClimbProgressRatio(this.state.altitude);
    this.drawBackdropAndStairs(progressRatio);

    // Smooth horizontal lane glide + energetic stair-hopping bob
    const targetX = this.getLaneX(this.state.lane);
    this.playerSprite.x = Phaser.Math.Linear(this.playerSprite.x, targetX, 0.34);
    this.playerSprite.y = PLAYER_Y + Math.abs(Math.sin(time * 0.015)) * -5;

    if (this.state.invulnerableMs > 0) {
      this.playerSprite.setAlpha(Math.floor(time / 90) % 2 === 0 ? 0.38 : 0.95);
    } else {
      this.playerSprite.setAlpha(1);
    }

    // Summit gate descends into view during final 14% of the climb
    if (progressRatio >= 0.86) {
      const gateT = Phaser.Math.Clamp((progressRatio - 0.86) / 0.14, 0, 1);
      const gateY = Phaser.Math.Linear(STAIRS_TOP_Y - 12, PLAYER_Y - 46, gateT);
      this.summitGateContainer.setPosition(STAIRS_CENTER_X, gateY).setVisible(true);
    } else {
      this.summitGateContainer.setVisible(false);
    }

    // Sync obstacle sprites with pure state list
    const activeIds = new Set<number>();
    for (const obs of this.state.obstacles) {
      activeIds.add(obs.id);
      let sprite = this.obstacleSprites.get(obs.id);
      if (!sprite) {
        if (obs.kind === 'boulder') {
          const boulder = this.add
            .sprite(this.getLaneX(obs.lane), STAIRS_TOP_Y, SHEET_KEYS.TAI_BOULDER, 0)
            .setDepth(12);
          boulder.play(ANIM_KEYS.TAI_BOULDER_ROLL);
          sprite = boulder;
        } else {
          sprite = this.add
            .image(this.getLaneX(obs.lane), STAIRS_TOP_Y, TEXTURE_KEYS.TAI_BARRIER)
            .setDepth(12);
        }
        this.obstacleSprites.set(obs.id, sprite);
      }

      const worldY = Phaser.Math.Linear(
        STAIRS_TOP_Y - 10,
        STAIRS_BOTTOM_Y + 12,
        obs.progressY,
      );
      sprite.setPosition(this.getLaneX(obs.lane), worldY);
      sprite.setAlpha(obs.hit ? 0.3 : 1);
    }

    for (const [id, sprite] of this.obstacleSprites.entries()) {
      if (!activeIds.has(id)) {
        sprite.destroy();
        this.obstacleSprites.delete(id);
      }
    }
  }

  private updateHudDisplays(): void {
    const ratio = calculateClimbProgressRatio(this.state.altitude);
    const roundedAlt = Math.round(this.state.altitude);
    const percent = Math.round(ratio * 100);
    const previewScore = calculateMountTaiScore(
      this.state.altitude,
      this.state.lives,
      this.state.status === 'won',
    );

    this.scoreText.setText(ID_TEXT.mountTai.scoreLabel(previewScore));
    this.altitudeValueText.setText(
      ID_TEXT.mountTai.altitudeLabel(roundedAlt, MOUNT_TAI_CONFIG.targetAltitude),
    );
    this.altitudePercentText.setText(ID_TEXT.mountTai.progressPercent(percent));

    const trackTop = METER_TOP_Y + 14;
    const trackHeight = METER_HEIGHT - 14;
    const fillH = Math.round(trackHeight * ratio);
    this.meterFillRect.setScale(1, ratio);
    this.meterFillRect.setFillStyle(ratio >= 0.85 ? 0xfacc15 : 0xc084fc, 0.95);
    this.meterPlayerDot.setY(trackTop + trackHeight - fillH);

    this.lifeHearts.forEach((heart, idx) => {
      const intact = idx < this.state.lives;
      heart.setColor(intact ? '#f472b6' : '#403154');
      heart.setAlpha(intact ? 1 : 0.45);
    });
  }

  private finishMatch(): void {
    const matchResult = evaluateMountTaiMatch(
      this.state,
      this.config.virtueReward,
    );
    this.finalResult = matchResult;

    // Persist immediately so progress survives even if user refreshes on results screen
    const store = getProgressStore(this);
    store.recordMiniGameResult(matchResult);
    this.game.events.emit(GAME_EVENTS.PROGRESS_UPDATED);
    getAudioManager(this).playSfx(matchResult.won ? 'win' : 'lose');

    const roundedAlt = Math.round(this.state.altitude);
    const percent = Math.round(
      calculateClimbProgressRatio(this.state.altitude) * 100,
    );

    this.resultHeadingText
      .setText(
        matchResult.won
          ? ID_TEXT.mountTai.resultHeadingWin
          : ID_TEXT.mountTai.resultHeadingLose,
      )
      .setColor(matchResult.won ? '#fde68a' : NAGA_PALETTE.dangerText);

    this.resultAltitudeLineText.setText(
      ID_TEXT.mountTai.resultAltitudeLine(
        roundedAlt,
        MOUNT_TAI_CONFIG.targetAltitude,
        percent,
      ),
    );

    this.resultScoreLineText.setText(
      ID_TEXT.mountTai.resultScoreLine(matchResult.score, matchResult.maxScore),
    );

    if (matchResult.won && matchResult.virtueEarned) {
      const virtueLabel = ID_TEXT.virtues[matchResult.virtueEarned].fullName;
      this.resultDetailText.setText(ID_TEXT.mountTai.resultWinDetail(virtueLabel));
    } else {
      this.resultDetailText.setText(ID_TEXT.mountTai.resultLoseDetail);
    }

    this.resultOverlay.setVisible(true);
  }

  private completeAndExit(): void {
    if (!this.finalResult) {
      return;
    }
    this.config.onComplete(this.finalResult);
  }

  private clearObstacleSprites(): void {
    for (const sprite of this.obstacleSprites.values()) {
      sprite.destroy();
    }
    this.obstacleSprites.clear();
  }
}
