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
import { YUE_VIRTUE_REWARD } from '../game/virtues.js';
import { ID_TEXT } from '../i18n/id.js';
import { YuePentatonicSynth } from '../minigames/yue/yueAudio.js';
import {
  YUE_MUSIC_CONFIG,
  calculateLiveYueAccuracyPercent,
  calculateSongProgressRatio,
  calculateYueAccuracyPercent,
  createInitialYueState,
  evaluateYueInput,
  evaluateYueMusicMatch,
  stepYueMusicState,
  type YueHitGrade,
  type YueInstrument,
  type YueMusicState,
} from '../minigames/yue/yueMusicLogic.js';
import type {
  MiniGame,
  MiniGameConfig,
  MiniGameId,
  MiniGameResult,
} from '../minigames/types.js';

interface YueMusicSceneData {
  readonly config?: MiniGameConfig;
}

const GUQIN_TRACK_Y = 148;
const BELL_TRACK_Y = 216;
const HIT_LINE_X = 146;
const SPAWN_X = GAME_WIDTH - 24;
const SCROLL_DISTANCE_PX = SPAWN_X - HIT_LINE_X;

const PROGRESS_BAR_X = 94;
const PROGRESS_BAR_WIDTH = 452;
const PROGRESS_BAR_Y = 72;

export class YueMusicScene extends Phaser.Scene implements MiniGame {
  public readonly id: MiniGameId = 'yue_music';

  private config!: MiniGameConfig;
  private state: YueMusicState = createInitialYueState();
  private finalResult: MiniGameResult | null = null;
  private canAcceptInputAfterTime = 0;
  private resultAcceptInputAfterTime = 0;
  private feedbackUntilTime = 0;
  private synth = new YuePentatonicSynth();

  private guqinInstrumentSprite!: Phaser.GameObjects.Image;
  private bellInstrumentSprite!: Phaser.GameObjects.Image;
  private guqinHitRing!: Phaser.GameObjects.Arc;
  private bellHitRing!: Phaser.GameObjects.Arc;
  private xiaoLiSprite!: Phaser.GameObjects.Sprite;

  private noteContainers = new Map<number, Phaser.GameObjects.Container>();

  private accuracyText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private notesCountText!: Phaser.GameObjects.Text;
  private progressFillRect!: Phaser.GameObjects.Rectangle;
  private feedbackText!: Phaser.GameObjects.Text;

  private guqinBtnBg!: Phaser.GameObjects.Rectangle;
  private bellBtnBg!: Phaser.GameObjects.Rectangle;

  private resultOverlay!: Phaser.GameObjects.Container;
  private resultHeadingText!: Phaser.GameObjects.Text;
  private resultAccuracyLineText!: Phaser.GameObjects.Text;
  private resultScoreLineText!: Phaser.GameObjects.Text;
  private resultBreakdownText!: Phaser.GameObjects.Text;
  private resultDetailText!: Phaser.GameObjects.Text;

  private leftKey?: Phaser.Input.Keyboard.Key;
  private rightKey?: Phaser.Input.Keyboard.Key;
  private aKey?: Phaser.Input.Keyboard.Key;
  private dKey?: Phaser.Input.Keyboard.Key;
  private jKey?: Phaser.Input.Keyboard.Key;
  private kKey?: Phaser.Input.Keyboard.Key;
  private spaceKey?: Phaser.Input.Keyboard.Key;
  private enterKey?: Phaser.Input.Keyboard.Key;
  private retryKey?: Phaser.Input.Keyboard.Key;

  constructor() {
    super(SCENE_KEYS.YUE_MUSIC);
  }

  public init(data?: YueMusicSceneData): void {
    const store = getProgressStore(this);
    this.config = data?.config ?? {
      miniGameId: 'yue_music',
      virtueReward: YUE_VIRTUE_REWARD,
      onComplete: (res: MiniGameResult) => {
        store.recordMiniGameResult(res);
        this.scene.start(SCENE_KEYS.ISLAND);
      },
    };
  }

  public create(): void {
    this.cameras.main.roundPixels = true;
    this.drawPavilionStage();
    this.createHud();
    this.createSongProgressBar();
    this.createInstrumentButtons();
    this.createResultOverlay();
    this.setupInput();
    // Silence island BGM during Yue rhythm gameplay so Guqin & Bronze Bell notes shine clearly
    bindMiniGameAudio(this, false);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.synth.dispose();
    });

    this.start(this.config);
  }

  public start(config: MiniGameConfig): void {
    this.config = config;
    this.clearNoteSprites();
    this.state = createInitialYueState();
    this.finalResult = null;
    this.feedbackUntilTime = 0;
    this.canAcceptInputAfterTime = this.time.now + 240;
    this.resultAcceptInputAfterTime = 0;

    this.resultOverlay.setVisible(false);
    this.feedbackText
      .setText(ID_TEXT.yueMusic.readyPrompt)
      .setColor('#fde68a');

    this.updateHudDisplays();
    this.syncNoteVisuals(this.time.now);
  }

  public update(time: number, delta: number): void {
    const clampedDelta = Math.min(delta, 50);

    // Gentle rhythmic sway for Xiao Li listening at the flower pavilion
    this.xiaoLiSprite.y = 182 + Math.sin(time * 0.0055) * 3;

    if (this.state.status === 'playing') {
      if (this.time.now >= this.canAcceptInputAfterTime) {
        const guqinPressed =
          (this.leftKey && Phaser.Input.Keyboard.JustDown(this.leftKey)) ||
          (this.aKey && Phaser.Input.Keyboard.JustDown(this.aKey)) ||
          (this.jKey && Phaser.Input.Keyboard.JustDown(this.jKey));

        const bellPressed =
          (this.rightKey && Phaser.Input.Keyboard.JustDown(this.rightKey)) ||
          (this.dKey && Phaser.Input.Keyboard.JustDown(this.dKey)) ||
          (this.kKey && Phaser.Input.Keyboard.JustDown(this.kKey));

        if (guqinPressed) {
          this.handleInstrumentPress('guqin', time);
        }
        if (bellPressed) {
          this.handleInstrumentPress('bell', time);
        }
      }

      const stepOutcome = stepYueMusicState(this.state, clampedDelta);
      this.state = stepOutcome.state;

      if (stepOutcome.missedThisStep > 0) {
        this.showGradeFeedback('miss', time);
      } else if (time >= this.feedbackUntilTime && this.state.elapsedMs > 2200) {
        this.feedbackText
          .setText(ID_TEXT.yueMusic.harmonyNote)
          .setColor('#e6c2a8');
      }

      this.syncNoteVisuals(time);
      this.updateHudDisplays();

      if (this.state.status === 'finished') {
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

  private handleInstrumentPress(instrument: YueInstrument, time: number): void {
    if (this.state.status !== 'playing') {
      return;
    }

    const outcome = evaluateYueInput(this.state, instrument);
    this.state = outcome.state;

    const damped =
      outcome.grade === 'wrong_instrument' ||
      outcome.grade === 'early' ||
      outcome.grade === 'none';
    this.synth.playInstrument(instrument, outcome.pitchIndex, damped);

    // Visual pulse on instrument icon, hit ring, and action button
    const icon =
      instrument === 'guqin' ? this.guqinInstrumentSprite : this.bellInstrumentSprite;
    const ring = instrument === 'guqin' ? this.guqinHitRing : this.bellHitRing;
    const btn = instrument === 'guqin' ? this.guqinBtnBg : this.bellBtnBg;

    this.tweens.add({
      targets: icon,
      scaleX: 1.45,
      scaleY: 1.45,
      duration: 95,
      yoyo: true,
    });
    this.tweens.add({
      targets: ring,
      scaleX: 1.35,
      scaleY: 1.35,
      duration: 110,
      yoyo: true,
    });
    this.tweens.add({
      targets: btn,
      scaleX: 0.96,
      scaleY: 0.94,
      duration: 85,
      yoyo: true,
    });

    if (outcome.grade !== 'none') {
      this.showGradeFeedback(outcome.grade, time);
    }

    this.updateHudDisplays();
  }

  private showGradeFeedback(grade: YueHitGrade, time: number): void {
    if (grade === 'none') {
      return;
    }
    this.feedbackUntilTime = time + 780;
    const text = ID_TEXT.yueMusic.grades[grade];
    const color =
      grade === 'perfect'
        ? '#fde047'
        : grade === 'good'
          ? '#5eead4'
          : NAGA_PALETTE.dangerText;
    this.feedbackText.setText(text).setColor(color);
  }

  private drawPavilionStage(): void {
    const g = this.add.graphics();

    // Stepped 16-bit Fenghuang crimson-gold garden pavilion backdrop
    g.fillStyle(0x280f14, 1);
    g.fillRect(0, 0, GAME_WIDTH, 132);
    g.fillStyle(0x3a161b, 1);
    g.fillRect(0, 132, GAME_WIDTH, 72);
    g.fillStyle(0x4d1d20, 1);
    g.fillRect(0, 204, GAME_WIDTH, GAME_HEIGHT - 204);
    // Subtle wooden lattice lines across pavilion wall
    g.fillStyle(0x692528, 0.4);
    for (let x = 24; x < GAME_WIDTH - 24; x += 48) {
      g.fillRect(x, 88, 2, 178);
    }

    // Subtle decorative blossom pillars framing the pavilion
    g.fillStyle(0x7c2222, 0.85);
    g.fillRect(0, 88, 18, 174);
    g.fillRect(GAME_WIDTH - 18, 88, 18, 174);
    g.fillStyle(0xf4c95d, 0.75);
    g.fillRect(16, 88, 3, 174);
    g.fillRect(GAME_WIDTH - 19, 88, 3, 174);

    // Two rhythm tracks (Upper: Guqin silk strings, Lower: Bronze Bell resonant beam)
    const trackLeft = 98;
    const trackRight = GAME_WIDTH - 22;
    const trackW = trackRight - trackLeft;

    // Upper Guqin track panel
    g.fillStyle(0x3b181c, 0.95);
    g.fillRect(trackLeft, GUQIN_TRACK_Y - 26, trackW, 52);
    g.lineStyle(1.5, 0xf4c95d, 0.9);
    g.strokeRect(trackLeft, GUQIN_TRACK_Y - 26, trackW, 52);
    // Horizontal silk string motif lines
    g.lineStyle(1, 0xfef08a, 0.3);
    for (let offset = -12; offset <= 12; offset += 8) {
      g.lineBetween(trackLeft + 4, GUQIN_TRACK_Y + offset, trackRight - 4, GUQIN_TRACK_Y + offset);
    }

    // Lower Bronze Bell (Bianzhong) track panel
    g.fillStyle(0x182b2e, 0.95);
    g.fillRect(trackLeft, BELL_TRACK_Y - 26, trackW, 52);
    g.lineStyle(1.5, 0x5eead4, 0.9);
    g.strokeRect(trackLeft, BELL_TRACK_Y - 26, trackW, 52);
    // Horizontal bronze rack beam motif
    g.lineStyle(1, 0x99f6e4, 0.3);
    g.lineBetween(trackLeft + 4, BELL_TRACK_Y - 8, trackRight - 4, BELL_TRACK_Y - 8);
    g.lineBetween(trackLeft + 4, BELL_TRACK_Y + 8, trackRight - 4, BELL_TRACK_Y + 8);

    // Vertical golden beat-judgment line
    g.fillStyle(0xfacc15, 0.2);
    g.fillRect(HIT_LINE_X - 18, GUQIN_TRACK_Y - 28, 36, BELL_TRACK_Y - GUQIN_TRACK_Y + 56);
    g.lineStyle(2.5, 0xfef08a, 0.95);
    g.lineBetween(HIT_LINE_X, GUQIN_TRACK_Y - 28, HIT_LINE_X, BELL_TRACK_Y + 28);

    // Hit target rings on each track
    this.guqinHitRing = this.add
      .circle(HIT_LINE_X, GUQIN_TRACK_Y, 17, 0xfacc15, 0.16)
      .setStrokeStyle(2.5, 0xfde047)
      .setDepth(6);
    this.bellHitRing = this.add
      .circle(HIT_LINE_X, BELL_TRACK_Y, 17, 0x2dd4bf, 0.16)
      .setStrokeStyle(2.5, 0x5eead4)
      .setDepth(6);

    // Xiao Li listening on the left & detailed 16-bit stage instruments beside each track
    this.xiaoLiSprite = this.add
      .sprite(52, 182, SHEET_KEYS.XIAO_LI_KOI, 0)
      .setScale(1.25)
      .setDepth(10);
    this.xiaoLiSprite.play(ANIM_KEYS.XIAO_LI_KOI_IDLE_SIDE);

    this.guqinInstrumentSprite = this.add
      .image(116, GUQIN_TRACK_Y, TEXTURE_KEYS.MG_YUE_GUQIN_STAGE)
      .setDepth(10);

    this.bellInstrumentSprite = this.add
      .image(116, BELL_TRACK_Y, TEXTURE_KEYS.MG_YUE_BELL_STAGE)
      .setDepth(10);

    // Hit line label
    this.add
      .text(HIT_LINE_X, BELL_TRACK_Y + 34, ID_TEXT.yueMusic.hitLineHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setOrigin(0.5)
      .setDepth(10);
  }

  private createHud(): void {
    // Top Fenghuang crimson-gold header bar
    this.add
      .rectangle(0, 0, GAME_WIDTH, 54, 0x261114, 0.96)
      .setOrigin(0, 0)
      .setStrokeStyle(1.5, 0xe05252)
      .setDepth(20);

    this.add
      .text(14, 8, ID_TEXT.yueMusic.title, {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setDepth(21);

    this.notesCountText = this.add
      .text(14, 29, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#fca5a5',
      })
      .setDepth(21);

    // Center: Live Accuracy & Target panel
    this.add
      .rectangle(GAME_WIDTH / 2, 27, 178, 40, 0x3b181d, 1)
      .setStrokeStyle(1.5, 0xf4c95d)
      .setDepth(21);

    this.accuracyText = this.add
      .text(GAME_WIDTH / 2, 18, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(0.5)
      .setDepth(22);

    this.add
      .text(
        GAME_WIDTH / 2,
        36,
        ID_TEXT.yueMusic.targetAccuracyLabel(YUE_MUSIC_CONFIG.passingAccuracyPercent),
        {
          fontFamily: 'monospace',
          fontSize: '9px',
          color: '#e6c2a8',
        },
      )
      .setOrigin(0.5)
      .setDepth(22);

    // Right: Score & Combo
    this.scoreText = this.add
      .text(GAME_WIDTH - 14, 8, '', {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: NAGA_PALETTE.creamText,
      })
      .setOrigin(1, 0)
      .setDepth(21);

    this.comboText = this.add
      .text(GAME_WIDTH - 14, 29, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#5eead4',
      })
      .setOrigin(1, 0)
      .setDepth(21);
  }

  private createSongProgressBar(): void {
    this.add
      .rectangle(0, 54, GAME_WIDTH, 34, 0x1c0d10, 0.94)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0x7c2d2d)
      .setDepth(18);

    this.add
      .text(14, PROGRESS_BAR_Y, ID_TEXT.yueMusic.songProgressLabel, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fca5a5',
      })
      .setOrigin(0, 0.5)
      .setDepth(19);

    this.add
      .rectangle(PROGRESS_BAR_X, PROGRESS_BAR_Y, PROGRESS_BAR_WIDTH, 8, 0x3b1b20, 1)
      .setOrigin(0, 0.5)
      .setStrokeStyle(1, 0xa64444)
      .setDepth(19);

    this.progressFillRect = this.add
      .rectangle(PROGRESS_BAR_X + 1, PROGRESS_BAR_Y, PROGRESS_BAR_WIDTH - 2, 6, 0xf4c95d, 1)
      .setOrigin(0, 0.5)
      .setScale(0, 1)
      .setDepth(20);

    // Live judgment feedback banner above tracks
    this.feedbackText = this.add
      .text(GAME_WIDTH / 2, 102, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fde68a',
        backgroundColor: '#220e12dd',
        padding: { x: 10, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(19);
  }

  private createInstrumentButtons(): void {
    // Bottom panel housing the 2 instrument buttons (Guqin & Bronze Bell)
    this.add
      .rectangle(0, 266, GAME_WIDTH, GAME_HEIGHT - 266, 0x1d0e11, 0.96)
      .setOrigin(0, 0)
      .setStrokeStyle(1.5, 0xa83838)
      .setDepth(18);

    const btnY = 304;

    // Button 1 (Left / A / J): Guqin pluck
    this.guqinBtnBg = this.add
      .rectangle(GAME_WIDTH / 2 - 128, btnY, 224, 40, 0x7c2222)
      .setStrokeStyle(2, 0xf4c95d)
      .setInteractive({ useHandCursor: true })
      .setDepth(19);

    this.add
      .text(GAME_WIDTH / 2 - 128, btnY - 8, ID_TEXT.yueMusic.instruments.guqin.buttonLabel, {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fffbeb',
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.add
      .text(GAME_WIDTH / 2 - 128, btnY + 10, ID_TEXT.yueMusic.instruments.guqin.keyHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#fde68a',
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.guqinBtnBg.on('pointerdown', () => {
      if (this.state.status === 'playing' && this.time.now >= this.canAcceptInputAfterTime) {
        this.handleInstrumentPress('guqin', this.time.now);
      }
    });

    // Button 2 (Right / D / K): Bronze Bell strike
    this.bellBtnBg = this.add
      .rectangle(GAME_WIDTH / 2 + 128, btnY, 224, 40, 0x155459)
      .setStrokeStyle(2, 0x5eead4)
      .setInteractive({ useHandCursor: true })
      .setDepth(19);

    this.add
      .text(GAME_WIDTH / 2 + 128, btnY - 8, ID_TEXT.yueMusic.instruments.bell.buttonLabel, {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f0fdfa',
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.add
      .text(GAME_WIDTH / 2 + 128, btnY + 10, ID_TEXT.yueMusic.instruments.bell.keyHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#99f6e4',
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.bellBtnBg.on('pointerdown', () => {
      if (this.state.status === 'playing' && this.time.now >= this.canAcceptInputAfterTime) {
        this.handleInstrumentPress('bell', this.time.now);
      }
    });

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 12, ID_TEXT.yueMusic.controlsHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#e6c2a8',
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
      0x14080a,
      0.82,
    );

    const card = createPixelPanelGraphics(
      this,
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      466,
      252,
      'crimson',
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

    this.resultAccuracyLineText = this.add
      .text(GAME_WIDTH / 2, 118, '', {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#5eead4',
      })
      .setOrigin(0.5);

    this.resultScoreLineText = this.add
      .text(GAME_WIDTH / 2, 141, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: NAGA_PALETTE.creamText,
      })
      .setOrigin(0.5);

    this.resultBreakdownText = this.add
      .text(GAME_WIDTH / 2, 163, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#fca5a5',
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
      .text(GAME_WIDTH / 2 - 86, 244, ID_TEXT.yueMusic.returnToIslandButton, {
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
      .rectangle(GAME_WIDTH / 2 + 100, 244, 126, 32, 0x521d22)
      .setStrokeStyle(1.5, 0xe05252)
      .setInteractive({ useHandCursor: true });
    const retryText = this.add
      .text(GAME_WIDTH / 2 + 100, 244, ID_TEXT.yueMusic.playAgainButton, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: NAGA_PALETTE.creamText,
      })
      .setOrigin(0.5);

    retryBtn.on('pointerover', () => retryBtn.setFillStyle(0x73282f));
    retryBtn.on('pointerout', () => retryBtn.setFillStyle(0x521d22));
    retryBtn.on('pointerdown', () => this.start(this.config));

    const hint = this.add
      .text(GAME_WIDTH / 2, 279, ID_TEXT.yueMusic.resultControlsHint, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#e6c2a8',
      })
      .setOrigin(0.5);

    this.resultOverlay = this.add
      .container(0, 0, [
        dim,
        card,
        this.resultHeadingText,
        this.resultAccuracyLineText,
        this.resultScoreLineText,
        this.resultBreakdownText,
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
    this.jKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.J);
    this.kKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.K);
    this.spaceKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.enterKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    this.retryKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);
  }

  private syncNoteVisuals(time: number): void {
    const activeIds = new Set<number>();

    for (const note of this.state.notes) {
      const timeUntilHit = note.timeMs - this.state.elapsedMs;
      const ratio = timeUntilHit / YUE_MUSIC_CONFIG.approachDurationMs;
      const noteX = HIT_LINE_X + ratio * SCROLL_DISTANCE_PX;
      const noteY = note.instrument === 'guqin' ? GUQIN_TRACK_Y : BELL_TRACK_Y;

      // Show upcoming notes entering from right edge and briefly fade out resolved notes
      const isVisible =
        note.status === 'pending'
          ? noteX >= HIT_LINE_X - 42 && noteX <= SPAWN_X + 24
          : timeUntilHit >= -260 && noteX >= HIT_LINE_X - 54;

      if (!isVisible) {
        continue;
      }

      activeIds.add(note.id);
      let container = this.noteContainers.get(note.id);
      if (!container) {
        const texKey =
          note.instrument === 'guqin'
            ? TEXTURE_KEYS.YUE_NOTE_GUQIN
            : TEXTURE_KEYS.YUE_NOTE_BELL;
        const orb = this.add.image(0, 0, texKey).setScale(1.2);
        const tag = this.add
          .text(
            0,
            0,
            note.instrument === 'guqin'
              ? ID_TEXT.yueMusic.instruments.guqin.noteTag
              : ID_TEXT.yueMusic.instruments.bell.noteTag,
            {
              fontFamily: 'monospace',
              fontSize: '10px',
              fontStyle: 'bold',
              color: '#1f120d',
            },
          )
          .setOrigin(0.5);

        container = this.add.container(noteX, noteY, [orb, tag]).setDepth(14);
        this.noteContainers.set(note.id, container);
      }

      const pulse =
        note.status === 'pending' &&
        Math.abs(timeUntilHit) <= YUE_MUSIC_CONFIG.goodWindowMs
          ? 1.14 + Math.sin(time * 0.03) * 0.06
          : 1;
      container.setPosition(noteX, noteY);
      container.setScale(note.status === 'perfect' ? 1.25 : pulse);

      if (note.status === 'pending') {
        container.setAlpha(1);
      } else if (note.status === 'miss') {
        container.setAlpha(0.28);
      } else {
        container.setAlpha(0.55);
      }
    }

    for (const [id, container] of this.noteContainers.entries()) {
      if (!activeIds.has(id)) {
        container.destroy();
        this.noteContainers.delete(id);
      }
    }
  }

  private updateHudDisplays(): void {
    const judged =
      this.state.perfectCount + this.state.goodCount + this.state.missCount;
    const liveAcc = calculateLiveYueAccuracyPercent(this.state);
    const progress = calculateSongProgressRatio(this.state);

    this.notesCountText.setText(
      ID_TEXT.yueMusic.noteCounter(judged, this.state.notes.length),
    );
    this.accuracyText.setText(ID_TEXT.yueMusic.accuracyLabel(liveAcc));
    this.scoreText.setText(ID_TEXT.yueMusic.scoreLabel(this.state.score));
    this.comboText.setText(
      this.state.streak >= 2 ? ID_TEXT.yueMusic.comboLabel(this.state.streak) : '',
    );
    this.progressFillRect.setScale(progress, 1);
  }

  private finishMatch(): void {
    const matchResult = evaluateYueMusicMatch(this.state, this.config.virtueReward);
    this.finalResult = matchResult;
    this.resultAcceptInputAfterTime = this.time.now + 400;

    // Persist immediately so progress survives even if user refreshes on results screen
    const store = getProgressStore(this);
    store.recordMiniGameResult(matchResult);
    this.game.events.emit(GAME_EVENTS.PROGRESS_UPDATED);
    getAudioManager(this).playSfx(matchResult.won ? 'win' : 'lose');

    const finalAccuracy = calculateYueAccuracyPercent(this.state);

    this.resultHeadingText
      .setText(
        matchResult.won
          ? ID_TEXT.yueMusic.resultHeadingWin
          : ID_TEXT.yueMusic.resultHeadingLose,
      )
      .setColor(matchResult.won ? '#fde68a' : NAGA_PALETTE.dangerText);

    this.resultAccuracyLineText.setText(
      ID_TEXT.yueMusic.resultAccuracyLine(
        finalAccuracy,
        YUE_MUSIC_CONFIG.passingAccuracyPercent,
      ),
    );

    this.resultScoreLineText.setText(
      ID_TEXT.yueMusic.resultScoreLine(matchResult.score, matchResult.maxScore),
    );

    this.resultBreakdownText.setText(
      ID_TEXT.yueMusic.resultBreakdown(
        this.state.perfectCount,
        this.state.goodCount,
        this.state.missCount,
        this.state.maxStreak,
      ),
    );

    if (matchResult.won && matchResult.virtueEarned) {
      const virtueLabel = ID_TEXT.virtues[matchResult.virtueEarned].fullName;
      this.resultDetailText.setText(ID_TEXT.yueMusic.resultWinDetail(virtueLabel));
    } else {
      this.resultDetailText.setText(ID_TEXT.yueMusic.resultLoseDetail);
    }

    this.resultOverlay.setVisible(true);
  }

  private completeAndExit(): void {
    if (!this.finalResult) {
      return;
    }
    this.config.onComplete(this.finalResult);
  }

  private clearNoteSprites(): void {
    for (const container of this.noteContainers.values()) {
      container.destroy();
    }
    this.noteContainers.clear();
  }
}
