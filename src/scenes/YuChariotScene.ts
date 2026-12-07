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
import { YU_VIRTUE_REWARD } from '../game/virtues.js';
import { ID_TEXT } from '../i18n/id.js';
import {
  YU_CHARIOT_CONFIG,
  activateBoost,
  calculatePlayerSpeed,
  calculateRaceProgressRatio,
  calculateYuChariotScore,
  canActivateBoost,
  createInitialYuState,
  evaluateYuChariotMatch,
  stepYuChariotState,
  toggleChariotLane,
  type ChariotLane,
  type YuChariotState,
} from '../minigames/yu/yuChariotLogic.js';
import type {
  MiniGame,
  MiniGameConfig,
  MiniGameId,
  MiniGameResult,
} from '../minigames/types.js';

interface YuChariotSceneData {
  readonly config?: MiniGameConfig;
}

const TRACK_TOP_Y = 104;
const RIVAL_LANE_Y = 132;
const PLAYER_LANE_Y: readonly number[] = [194, 246];
const TRACK_BOTTOM_Y = 274;
const PLAYER_SCREEN_X = 148;
const PIXELS_PER_METER = 3.1;

const BAR_LEFT_X = 96;
const BAR_WIDTH = 448;
const BAR_Y = 76;

export class YuChariotScene extends Phaser.Scene implements MiniGame {
  public readonly id: MiniGameId = 'yu_chariot';

  private config!: MiniGameConfig;
  private state: YuChariotState = createInitialYuState();
  private finalResult: MiniGameResult | null = null;
  private canAcceptInputAfterTime = 0;
  private resultAcceptInputAfterTime = 0;
  private trackScrollOffset = 0;
  private feedbackUntilTime = 0;

  private trackGraphics!: Phaser.GameObjects.Graphics;
  private finishLineGraphics!: Phaser.GameObjects.Graphics;
  private speedLinesGraphics!: Phaser.GameObjects.Graphics;

  private playerSprite!: Phaser.GameObjects.Sprite;
  private rivalSprite!: Phaser.GameObjects.Sprite;
  private rivalTagText!: Phaser.GameObjects.Text;
  private obstacleSprites = new Map<number, Phaser.GameObjects.Image>();

  private distanceText!: Phaser.GameObjects.Text;
  private rankText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private boostBarFill!: Phaser.GameObjects.Rectangle;
  private boostStateText!: Phaser.GameObjects.Text;
  private progressPlayerDot!: Phaser.GameObjects.Rectangle;
  private progressRivalDot!: Phaser.GameObjects.Rectangle;
  private feedbackText!: Phaser.GameObjects.Text;

  private laneBtnBg!: Phaser.GameObjects.Rectangle;
  private boostBtnBg!: Phaser.GameObjects.Rectangle;
  private boostBtnText!: Phaser.GameObjects.Text;

  private resultOverlay!: Phaser.GameObjects.Container;
  private resultHeadingText!: Phaser.GameObjects.Text;
  private resultPositionLineText!: Phaser.GameObjects.Text;
  private resultStatsLineText!: Phaser.GameObjects.Text;
  private resultScoreLineText!: Phaser.GameObjects.Text;
  private resultDetailText!: Phaser.GameObjects.Text;

  private upKey?: Phaser.Input.Keyboard.Key;
  private downKey?: Phaser.Input.Keyboard.Key;
  private leftKey?: Phaser.Input.Keyboard.Key;
  private rightKey?: Phaser.Input.Keyboard.Key;
  private wKey?: Phaser.Input.Keyboard.Key;
  private sKey?: Phaser.Input.Keyboard.Key;
  private aKey?: Phaser.Input.Keyboard.Key;
  private dKey?: Phaser.Input.Keyboard.Key;
  private spaceKey?: Phaser.Input.Keyboard.Key;
  private enterKey?: Phaser.Input.Keyboard.Key;
  private retryKey?: Phaser.Input.Keyboard.Key;

  constructor() {
    super(SCENE_KEYS.YU_CHARIOT);
  }

  public init(data?: YuChariotSceneData): void {
    const store = getProgressStore(this);
    this.config = data?.config ?? {
      miniGameId: 'yu_chariot',
      virtueReward: YU_VIRTUE_REWARD,
      onComplete: (res: MiniGameResult) => {
        store.recordMiniGameResult(res);
        this.scene.start(SCENE_KEYS.ISLAND);
      },
    };
  }

  public create(): void {
    this.cameras.main.roundPixels = true;
    this.trackGraphics = this.add.graphics().setDepth(1);
    this.finishLineGraphics = this.add.graphics().setDepth(4);
    this.speedLinesGraphics = this.add.graphics().setDepth(15);

    this.createHud();
    this.createRaceProgressBar();
    this.createRacers();
    this.createActionButtons();
    this.createResultOverlay();
    this.setupInput();
    bindMiniGameAudio(this, true);

    this.start(this.config);
  }

  public start(config: MiniGameConfig): void {
    this.config = config;
    this.clearObstacleSprites();
    this.state = createInitialYuState();
    this.finalResult = null;
    this.trackScrollOffset = 0;
    this.feedbackUntilTime = 0;
    this.canAcceptInputAfterTime = this.time.now + 240;
    this.resultAcceptInputAfterTime = 0;

    this.resultOverlay.setVisible(false);
    this.playerSprite
      .setPosition(PLAYER_SCREEN_X, this.getLaneY(this.state.lane))
      .setAlpha(1)
      .setScale(1.25);
    this.rivalSprite
      .setPosition(PLAYER_SCREEN_X, RIVAL_LANE_Y)
      .setScale(1.15)
      .setVisible(true);
    this.rivalTagText.setPosition(PLAYER_SCREEN_X, RIVAL_LANE_Y - 22).setVisible(true);
    this.feedbackText
      .setText(ID_TEXT.yuChariot.steadyFeedback)
      .setColor('#fde68a');

    this.drawTrack();
    this.updateHudDisplays();
  }

  public update(time: number, delta: number): void {
    const dtSeconds = Math.min(delta, 50) / 1000;

    if (this.state.status === 'playing') {
      if (this.time.now >= this.canAcceptInputAfterTime) {
        const lanePressed =
          (this.upKey && Phaser.Input.Keyboard.JustDown(this.upKey)) ||
          (this.downKey && Phaser.Input.Keyboard.JustDown(this.downKey)) ||
          (this.leftKey && Phaser.Input.Keyboard.JustDown(this.leftKey)) ||
          (this.wKey && Phaser.Input.Keyboard.JustDown(this.wKey)) ||
          (this.sKey && Phaser.Input.Keyboard.JustDown(this.sKey)) ||
          (this.aKey && Phaser.Input.Keyboard.JustDown(this.aKey));

        const boostPressed =
          (this.spaceKey && Phaser.Input.Keyboard.JustDown(this.spaceKey)) ||
          (this.rightKey && Phaser.Input.Keyboard.JustDown(this.rightKey)) ||
          (this.dKey && Phaser.Input.Keyboard.JustDown(this.dKey));

        if (lanePressed) {
          this.handleLaneSwitch();
        }
        if (boostPressed) {
          this.handleBoostInput(time);
        }
      }

      const stepResult = stepYuChariotState(this.state, dtSeconds);
      this.state = stepResult.state;

      const currentSpeed = calculatePlayerSpeed(this.state);
      this.trackScrollOffset =
        (this.trackScrollOffset + currentSpeed * dtSeconds * PIXELS_PER_METER) % 48;

      if (stepResult.hitThisStep) {
        this.feedbackUntilTime = time + 1150;
        this.feedbackText
          .setText(ID_TEXT.yuChariot.hitFeedback)
          .setColor(NAGA_PALETTE.dangerText);
        this.cameras.main.shake(130, 0.007);
      } else if (this.state.boostRemainingMs > 0) {
        this.feedbackText
          .setText(ID_TEXT.yuChariot.boostActiveFeedback)
          .setColor('#5eead4');
      } else if (
        this.state.playerDistance >= YU_CHARIOT_CONFIG.targetDistance * 0.85 &&
        time >= this.feedbackUntilTime
      ) {
        this.feedbackText
          .setText(ID_TEXT.yuChariot.finishApproachingFeedback)
          .setColor('#fde68a');
      } else if (time >= this.feedbackUntilTime) {
        this.feedbackText
          .setText(ID_TEXT.yuChariot.steadyFeedback)
          .setColor('#d8b4fe');
      }

      this.syncVisuals(time);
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

  private getLaneY(lane: ChariotLane): number {
    return PLAYER_LANE_Y[lane] ?? PLAYER_LANE_Y[0];
  }

  private handleLaneSwitch(): void {
    if (this.state.status !== 'playing') {
      return;
    }
    this.state = {
      ...this.state,
      lane: toggleChariotLane(this.state.lane),
    };
    this.tweens.add({
      targets: this.laneBtnBg,
      scaleX: 0.96,
      scaleY: 0.94,
      duration: 80,
      yoyo: true,
    });
  }

  private handleBoostInput(time: number): void {
    if (this.state.status !== 'playing') {
      return;
    }
    const { state: nextState, activated } = activateBoost(this.state);
    if (activated) {
      this.state = nextState;
      this.feedbackUntilTime = time + YU_CHARIOT_CONFIG.boostDurationMs;
      this.feedbackText
        .setText(ID_TEXT.yuChariot.boostActiveFeedback)
        .setColor('#5eead4');
      this.tweens.add({
        targets: this.boostBtnBg,
        scaleX: 0.96,
        scaleY: 0.94,
        duration: 80,
        yoyo: true,
      });
    } else if (this.state.stumbleRemainingMs <= 0 && this.state.boostRemainingMs <= 0) {
      this.feedbackUntilTime = time + 650;
      this.feedbackText
        .setText(ID_TEXT.yuChariot.boostNotReadyFeedback)
        .setColor('#fca5a5');
    }
  }

  private createHud(): void {
    // Top bar matching Wilayah Gui dusk-purple & gold chariot palette
    this.add
      .rectangle(0, 0, GAME_WIDTH, 54, 0x181326, 0.96)
      .setOrigin(0, 0)
      .setStrokeStyle(1.5, 0x9359d6)
      .setDepth(20);

    this.add
      .text(14, 8, ID_TEXT.yuChariot.title, {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setDepth(21);

    this.distanceText = this.add
      .text(14, 28, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: NAGA_PALETTE.creamText,
      })
      .setDepth(21);

    // Center: Boost Energy Gauge
    this.add
      .rectangle(GAME_WIDTH / 2 + 12, 27, 174, 40, 0x261d3a, 1)
      .setStrokeStyle(1.5, 0x5eead4)
      .setDepth(21);

    this.add
      .text(GAME_WIDTH / 2 - 66, 12, ID_TEXT.yuChariot.boostEnergyLabel, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#a7f3d0',
      })
      .setDepth(22);

    this.boostStateText = this.add
      .text(GAME_WIDTH / 2 + 90, 12, '', {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setOrigin(1, 0)
      .setDepth(22);

    this.add
      .rectangle(GAME_WIDTH / 2 - 66, 33, 156, 10, 0x130e1f, 1)
      .setOrigin(0, 0.5)
      .setStrokeStyle(1, 0x4b3d69)
      .setDepth(22);

    this.boostBarFill = this.add
      .rectangle(GAME_WIDTH / 2 - 64, 33, 152, 6, 0x2dd4bf, 1)
      .setOrigin(0, 0.5)
      .setDepth(23);

    // Right: Position rank & live score
    this.rankText = this.add
      .text(GAME_WIDTH - 14, 8, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#5eead4',
      })
      .setOrigin(1, 0)
      .setDepth(21);

    this.scoreText = this.add
      .text(GAME_WIDTH - 14, 28, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setOrigin(1, 0)
      .setDepth(21);
  }

  private createRaceProgressBar(): void {
    // Dedicated horizontal race progress strip below top HUD
    this.add
      .rectangle(0, 54, GAME_WIDTH, 42, 0x120e1d, 0.94)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0x4a366b)
      .setDepth(18);

    this.add
      .text(14, BAR_Y, ID_TEXT.yuChariot.progressHeading, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#d8b4fe',
      })
      .setOrigin(0, 0.5)
      .setDepth(19);

    this.add
      .rectangle(BAR_LEFT_X, BAR_Y, BAR_WIDTH, 10, 0x261d3a, 1)
      .setOrigin(0, 0.5)
      .setStrokeStyle(1, 0x7a57ad)
      .setDepth(19);

    // Quarter markers along race progress bar
    for (let q = 1; q <= 3; q += 1) {
      this.add
        .rectangle(BAR_LEFT_X + (BAR_WIDTH * q) / 4, BAR_Y, 1, 10, 0x5c4682, 0.9)
        .setDepth(19);
    }

    // Finish flag tag at right end of bar
    this.add
      .text(BAR_LEFT_X + BAR_WIDTH + 10, BAR_Y, ID_TEXT.yuChariot.finishLabel, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setOrigin(0, 0.5)
      .setDepth(19);

    // Rival marker (top edge of progress bar) & Player marker (bottom edge)
    this.progressRivalDot = this.add
      .rectangle(BAR_LEFT_X, BAR_Y - 6, 10, 6, 0xc084fc, 1)
      .setStrokeStyle(1, 0xfffbeb)
      .setDepth(20);

    this.progressPlayerDot = this.add
      .rectangle(BAR_LEFT_X, BAR_Y + 6, 10, 6, 0x2dd4bf, 1)
      .setStrokeStyle(1, 0xfde047)
      .setDepth(21);

    // Feedback text line tucked neatly right beneath the progress strip
    this.feedbackText = this.add
      .text(GAME_WIDTH / 2, 104, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fde68a',
        backgroundColor: '#120e1ddd',
        padding: { x: 8, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(19);
  }

  private createRacers(): void {
    this.rivalSprite = this.add
      .sprite(PLAYER_SCREEN_X, RIVAL_LANE_Y, SHEET_KEYS.YU_CHARIOT_RIVAL, 0)
      .setScale(1.15)
      .setDepth(10);
    this.rivalSprite.play(ANIM_KEYS.YU_CHARIOT_RIVAL_GALLOP);

    this.rivalTagText = this.add
      .text(PLAYER_SCREEN_X, RIVAL_LANE_Y - 22, ID_TEXT.yuChariot.rivalLabel, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#e9d5ff',
        backgroundColor: '#1a1226cc',
        padding: { x: 4, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(11);

    this.playerSprite = this.add
      .sprite(PLAYER_SCREEN_X, this.getLaneY(0), SHEET_KEYS.YU_CHARIOT_PLAYER, 0)
      .setScale(1.25)
      .setDepth(13);
    this.playerSprite.play(ANIM_KEYS.YU_CHARIOT_PLAYER_GALLOP);
  }

  private createActionButtons(): void {
    // Bottom control panel housing 2 clean buttons (Lane Switch + Acceleration)
    this.add
      .rectangle(0, TRACK_BOTTOM_Y, GAME_WIDTH, GAME_HEIGHT - TRACK_BOTTOM_Y, 0x151020, 0.96)
      .setOrigin(0, 0)
      .setStrokeStyle(1.5, 0x6d3fa0)
      .setDepth(18);

    const btnY = 308;

    // Button 1: Switch Lane
    this.laneBtnBg = this.add
      .rectangle(GAME_WIDTH / 2 - 128, btnY, 224, 38, 0x3b2459)
      .setStrokeStyle(2, 0xc084fc)
      .setInteractive({ useHandCursor: true })
      .setDepth(19);

    this.add
      .text(GAME_WIDTH / 2 - 128, btnY - 8, ID_TEXT.yuChariot.switchLaneButton, {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f5f3ff',
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.add
      .text(GAME_WIDTH / 2 - 128, btnY + 10, ID_TEXT.yuChariot.switchLaneKeyHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#d8b4fe',
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.laneBtnBg.on('pointerdown', () => {
      if (this.state.status === 'playing' && this.time.now >= this.canAcceptInputAfterTime) {
        this.handleLaneSwitch();
      }
    });

    // Button 2: Boost / Accelerate
    this.boostBtnBg = this.add
      .rectangle(GAME_WIDTH / 2 + 128, btnY, 224, 38, 0x155e63)
      .setStrokeStyle(2, 0x5eead4)
      .setInteractive({ useHandCursor: true })
      .setDepth(19);

    this.boostBtnText = this.add
      .text(GAME_WIDTH / 2 + 128, btnY - 8, ID_TEXT.yuChariot.boostButton, {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f0fdfa',
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.add
      .text(GAME_WIDTH / 2 + 128, btnY + 10, ID_TEXT.yuChariot.boostKeyHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#99f6e4',
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.boostBtnBg.on('pointerdown', () => {
      if (this.state.status === 'playing' && this.time.now >= this.canAcceptInputAfterTime) {
        this.handleBoostInput(this.time.now);
      }
    });

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 12, ID_TEXT.yuChariot.controlsHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#b8a5cf',
      })
      .setOrigin(0.5)
      .setDepth(20);
  }

  private createResultOverlay(): void {
    const dim = this.add.rectangle(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      GAME_WIDTH,
      GAME_HEIGHT,
      0x0b0814,
      0.82,
    );

    const card = createPixelPanelGraphics(
      this,
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      466,
      252,
      'plum',
      { alpha: 0.98, withRollers: true },
    );

    this.resultHeadingText = this.add
      .text(GAME_WIDTH / 2, 86, '', {
        fontFamily: 'monospace',
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setOrigin(0.5);

    this.resultPositionLineText = this.add
      .text(GAME_WIDTH / 2, 118, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#5eead4',
      })
      .setOrigin(0.5);

    this.resultStatsLineText = this.add
      .text(GAME_WIDTH / 2, 140, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#d8b4fe',
      })
      .setOrigin(0.5);

    this.resultScoreLineText = this.add
      .text(GAME_WIDTH / 2, 162, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: NAGA_PALETTE.creamText,
      })
      .setOrigin(0.5);

    this.resultDetailText = this.add
      .text(GAME_WIDTH / 2, 196, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: NAGA_PALETTE.creamText,
        align: 'center',
        wordWrap: { width: 414 },
      })
      .setOrigin(0.5);

    const returnBtn = this.add
      .rectangle(GAME_WIDTH / 2 - 86, 244, 166, 32, 0x26896d)
      .setStrokeStyle(2, NAGA_PALETTE.goldAccent)
      .setInteractive({ useHandCursor: true });
    const returnText = this.add
      .text(GAME_WIDTH / 2 - 86, 244, ID_TEXT.yuChariot.returnToIslandButton, {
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
      .rectangle(GAME_WIDTH / 2 + 100, 244, 126, 32, 0x33224a)
      .setStrokeStyle(1.5, 0x9359d6)
      .setInteractive({ useHandCursor: true });
    const retryText = this.add
      .text(GAME_WIDTH / 2 + 100, 244, ID_TEXT.yuChariot.playAgainButton, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: NAGA_PALETTE.creamText,
      })
      .setOrigin(0.5);

    retryBtn.on('pointerover', () => retryBtn.setFillStyle(0x4a316b));
    retryBtn.on('pointerout', () => retryBtn.setFillStyle(0x33224a));
    retryBtn.on('pointerdown', () => this.start(this.config));

    const hint = this.add
      .text(GAME_WIDTH / 2, 279, ID_TEXT.yuChariot.resultControlsHint, {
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
        this.resultPositionLineText,
        this.resultStatsLineText,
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
    if (!keyboard) {
      return;
    }

    this.upKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
    this.downKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN);
    this.leftKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
    this.rightKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
    this.wKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.sKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    this.aKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.dKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.spaceKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.enterKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    this.retryKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);
  }

  private drawTrack(): void {
    this.trackGraphics.clear();

    // Rival upper exhibition lane (obsidian-violet track)
    this.trackGraphics.fillStyle(0x231a36, 1);
    this.trackGraphics.fillRect(0, TRACK_TOP_Y, GAME_WIDTH, 56);

    // Golden balustrade separating rival lane and Xiao Li's 2-lane main track
    this.trackGraphics.fillStyle(0xd49a2a, 1);
    this.trackGraphics.fillRect(0, 160, GAME_WIDTH, 6);
    this.trackGraphics.fillStyle(0xfef08a, 0.75);
    this.trackGraphics.fillRect(0, 160, GAME_WIDTH, 2);

    // Player 2-lane coastal stone chariot track
    this.trackGraphics.fillStyle(0x3a324a, 1);
    this.trackGraphics.fillRect(0, 166, GAME_WIDTH, TRACK_BOTTOM_Y - 166);

    // Subtle highlight on Xiao Li's active lane
    const activeLaneTop = this.state.lane === 0 ? 168 : 221;
    this.trackGraphics.fillStyle(0x2dd4bf, 0.14);
    this.trackGraphics.fillRect(0, activeLaneTop, GAME_WIDTH, 50);

    // Scrolling dashed dividers & distance markers
    this.trackGraphics.fillStyle(0x8e7aa8, 0.75);
    for (let x = -this.trackScrollOffset; x < GAME_WIDTH + 48; x += 48) {
      // Rival track guide dashes
      this.trackGraphics.fillRect(x, RIVAL_LANE_Y + 14, 22, 2);
      // Divider between player Lane 0 and Lane 1
      this.trackGraphics.fillStyle(0xf4c95d, 0.65);
      this.trackGraphics.fillRect(x, 219, 26, 3);
      // Wooden balustrade posts along middle rail
      this.trackGraphics.fillStyle(0x854d0e, 1);
      this.trackGraphics.fillRect(x + 10, 158, 5, 10);
      this.trackGraphics.fillStyle(0x8e7aa8, 0.75);
    }

    // Checkered finish line approaching when within visible horizon
    this.finishLineGraphics.clear();
    const finishRelativeMeters =
      YU_CHARIOT_CONFIG.targetDistance - this.state.playerDistance;
    const finishX = PLAYER_SCREEN_X + finishRelativeMeters * PIXELS_PER_METER;
    if (finishX >= -24 && finishX <= GAME_WIDTH + 32) {
      const squareSize = 10;
      for (let y = TRACK_TOP_Y; y < TRACK_BOTTOM_Y; y += squareSize) {
        const rowIndex = Math.floor((y - TRACK_TOP_Y) / squareSize);
        this.finishLineGraphics.fillStyle(rowIndex % 2 === 0 ? 0xfffbeb : 0x1f2937, 0.95);
        this.finishLineGraphics.fillRect(finishX, y, squareSize, squareSize);
        this.finishLineGraphics.fillStyle(rowIndex % 2 === 0 ? 0x1f2937 : 0xfffbeb, 0.95);
        this.finishLineGraphics.fillRect(
          finishX + squareSize,
          y,
          squareSize,
          squareSize,
        );
      }
      this.finishLineGraphics.lineStyle(2, 0xfacc15, 1);
      this.finishLineGraphics.lineBetween(finishX, TRACK_TOP_Y, finishX, TRACK_BOTTOM_Y);
    }
  }

  private syncVisuals(time: number): void {
    this.drawTrack();

    // Smooth lane glide & lively gallop speed for Xiao Li's chariot
    const targetY = this.getLaneY(this.state.lane);
    this.playerSprite.y = Phaser.Math.Linear(this.playerSprite.y, targetY, 0.34);
    const gallopBob = Math.sin(time * (this.state.boostRemainingMs > 0 ? 0.032 : 0.018)) * 2;
    this.playerSprite.setPosition(PLAYER_SCREEN_X, this.playerSprite.y + gallopBob * 0.25);
    this.playerSprite.anims.timeScale =
      this.state.boostRemainingMs > 0 ? 1.7 : this.state.stumbleRemainingMs > 0 ? 0.55 : 1.0;

    if (this.state.invulnerableMs > 0) {
      this.playerSprite.setAlpha(Math.floor(time / 85) % 2 === 0 ? 0.4 : 0.95);
    } else {
      this.playerSprite.setAlpha(1);
    }

    // Wind speed lines when boost is active
    this.speedLinesGraphics.clear();
    if (this.state.boostRemainingMs > 0) {
      this.speedLinesGraphics.lineStyle(2, 0x99f6e4, 0.7);
      for (let i = 0; i < 6; i += 1) {
        const ly = 174 + i * 16;
        const lx = ((time * 0.9 + i * 113) % (GAME_WIDTH + 80)) - 40;
        this.speedLinesGraphics.lineBetween(GAME_WIDTH - lx, ly, GAME_WIDTH - lx - 38, ly);
      }
    }

    // Rival chariot world position relative to Xiao Li
    const rivalRelativeMeters = this.state.rivalDistance - this.state.playerDistance;
    const rivalX = PLAYER_SCREEN_X + rivalRelativeMeters * PIXELS_PER_METER;
    const rivalVisible = rivalX >= -36 && rivalX <= GAME_WIDTH + 36;
    this.rivalSprite
      .setPosition(rivalX, RIVAL_LANE_Y + Math.sin(time * 0.017) * 1.5)
      .setVisible(rivalVisible);
    this.rivalTagText
      .setPosition(Phaser.Math.Clamp(rivalX, 44, GAME_WIDTH - 44), RIVAL_LANE_Y - 22)
      .setVisible(true);

    // Sync track obstacle sprites
    const activeIds = new Set<number>();
    for (const obs of this.state.obstacles) {
      const relativeMeters = obs.distance - this.state.playerDistance;
      const obsX = PLAYER_SCREEN_X + relativeMeters * PIXELS_PER_METER;
      if (obsX < -40 || obsX > GAME_WIDTH + 60) {
        continue;
      }

      activeIds.add(obs.id);
      let sprite = this.obstacleSprites.get(obs.id);
      if (!sprite) {
        const key =
          obs.kind === 'hurdle'
            ? TEXTURE_KEYS.YU_OBSTACLE_HURDLE
            : TEXTURE_KEYS.YU_OBSTACLE_ROCK;
        sprite = this.add.image(obsX, this.getLaneY(obs.lane), key).setDepth(12);
        this.obstacleSprites.set(obs.id, sprite);
      }

      sprite.setPosition(obsX, this.getLaneY(obs.lane));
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
    const roundedDist = Math.round(this.state.playerDistance);
    const previewScore = calculateYuChariotScore(this.state);
    const playerAhead = this.state.playerDistance >= this.state.rivalDistance;
    const gapMeters = Math.round(
      Math.abs(this.state.playerDistance - this.state.rivalDistance),
    );

    this.distanceText.setText(
      ID_TEXT.yuChariot.distanceLabel(roundedDist, YU_CHARIOT_CONFIG.targetDistance),
    );
    this.rankText
      .setText(
        playerAhead
          ? ID_TEXT.yuChariot.rankLeading(gapMeters)
          : ID_TEXT.yuChariot.rankTrailing(gapMeters),
      )
      .setColor(playerAhead ? '#5eead4' : '#fca5a5');
    this.scoreText.setText(ID_TEXT.yuChariot.scoreLabel(previewScore));

    // Boost bar visual & button readiness state
    const energyRatio = Phaser.Math.Clamp(
      this.state.boostEnergy / YU_CHARIOT_CONFIG.boostMaxEnergy,
      0,
      1,
    );
    const boostReady = canActivateBoost(this.state);
    this.boostBarFill.setScale(energyRatio, 1);
    this.boostBarFill.setFillStyle(
      this.state.boostRemainingMs > 0
        ? 0xfacc15
        : boostReady
          ? 0x2dd4bf
          : 0x64748b,
      1,
    );

    if (this.state.boostRemainingMs > 0) {
      this.boostStateText.setText(ID_TEXT.yuChariot.boostStatusActive).setColor('#fde68a');
    } else if (boostReady) {
      this.boostStateText.setText(ID_TEXT.yuChariot.boostStatusReady).setColor('#5eead4');
    } else {
      this.boostStateText.setText(ID_TEXT.yuChariot.boostStatusCharging).setColor('#94a3b8');
    }

    this.boostBtnBg.setFillStyle(
      this.state.boostRemainingMs > 0
        ? 0x854d0e
        : boostReady
          ? 0x155e63
          : 0x252d3a,
    );
    this.boostBtnBg.setStrokeStyle(
      2,
      this.state.boostRemainingMs > 0
        ? 0xfacc15
        : boostReady
          ? 0x5eead4
          : 0x475569,
    );
    this.boostBtnText.setColor(boostReady || this.state.boostRemainingMs > 0 ? '#f0fdfa' : '#94a3b8');

    // Race progress bar markers
    const playerRatio = calculateRaceProgressRatio(this.state.playerDistance);
    const rivalRatio = calculateRaceProgressRatio(this.state.rivalDistance);
    this.progressPlayerDot.setX(BAR_LEFT_X + playerRatio * BAR_WIDTH);
    this.progressRivalDot.setX(BAR_LEFT_X + rivalRatio * BAR_WIDTH);
  }

  private finishMatch(): void {
    const matchResult = evaluateYuChariotMatch(this.state, this.config.virtueReward);
    this.finalResult = matchResult;
    this.resultAcceptInputAfterTime = this.time.now + 400;
    this.speedLinesGraphics.clear();

    // Persist immediately so progress survives even if user refreshes on results screen
    const store = getProgressStore(this);
    store.recordMiniGameResult(matchResult);
    this.game.events.emit(GAME_EVENTS.PROGRESS_UPDATED);
    getAudioManager(this).playSfx(matchResult.won ? 'win' : 'lose');

    const timeText = this.state.elapsedSeconds.toFixed(1);
    const roundedDist = Math.round(this.state.playerDistance);
    const gapMeters = Math.round(
      Math.abs(this.state.playerDistance - this.state.rivalDistance),
    );

    this.resultHeadingText
      .setText(
        matchResult.won
          ? ID_TEXT.yuChariot.resultHeadingWin
          : ID_TEXT.yuChariot.resultHeadingLose,
      )
      .setColor(matchResult.won ? '#fde68a' : NAGA_PALETTE.dangerText);

    this.resultPositionLineText.setText(
      matchResult.won
        ? ID_TEXT.yuChariot.resultWinSummary(timeText, gapMeters)
        : ID_TEXT.yuChariot.resultLoseSummary(
            roundedDist,
            YU_CHARIOT_CONFIG.targetDistance,
          ),
    );

    this.resultStatsLineText.setText(
      ID_TEXT.yuChariot.resultStatsLine(
        this.state.dodgedCount,
        this.state.obstacleHits,
        this.state.boostUsedCount,
      ),
    );

    this.resultScoreLineText.setText(
      ID_TEXT.yuChariot.resultScoreLine(matchResult.score, matchResult.maxScore),
    );

    if (matchResult.won && matchResult.virtueEarned) {
      const virtueLabel = ID_TEXT.virtues[matchResult.virtueEarned].fullName;
      this.resultDetailText.setText(ID_TEXT.yuChariot.resultWinDetail(virtueLabel));
    } else {
      this.resultDetailText.setText(ID_TEXT.yuChariot.resultLoseDetail);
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
