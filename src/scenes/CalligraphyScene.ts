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
import { ID_TEXT } from '../i18n/id.js';
import {
  CALLIGRAPHY_CHARACTERS,
  CALLIGRAPHY_CONFIG,
  STROKE_DIRECTION_ORDER,
  attemptCalligraphyStroke,
  calculateCalligraphyAccuracyPercent,
  createInitialCalligraphyState,
  evaluateCalligraphyMatch,
  getCurrentCalligraphyCharacter,
  getCurrentRhythmPosition,
  getExpectedCalligraphyStroke,
  selectStrokeDirection,
  stepCalligraphyState,
  type CalligraphyState,
  type CalligraphyStrokeDef,
  type StrokeDirection,
  type StrokeGrade,
} from '../minigames/calligraphy/calligraphyLogic.js';
import type {
  BonusMiniGameConfig,
  BonusMiniGameId,
  MiniGame,
  MiniGameResult,
} from '../minigames/types.js';

interface CalligraphySceneData {
  readonly config?: BonusMiniGameConfig;
}

interface DirectionButtonVisual {
  readonly direction: StrokeDirection;
  readonly bg: Phaser.GameObjects.Rectangle;
  readonly titleText: Phaser.GameObjects.Text;
  readonly hintText: Phaser.GameObjects.Text;
}

interface StrokeGuidePill {
  readonly bg: Phaser.GameObjects.Rectangle;
  readonly label: Phaser.GameObjects.Text;
}

const PAPER_X = 204;
const PAPER_Y = 58;
const PAPER_W = 196;
const PAPER_H = 180;
const PAPER_PAD = 20;

const RHYTHM_TRACK_X = 432;
const RHYTHM_TRACK_Y = 98;
const RHYTHM_TRACK_W = 178;
const RHYTHM_TRACK_H = 18;

export class CalligraphyScene
  extends Phaser.Scene
  implements MiniGame<BonusMiniGameId, null>
{
  public readonly id: BonusMiniGameId = 'shu_calligraphy';

  private config!: BonusMiniGameConfig;
  private state: CalligraphyState = createInitialCalligraphyState();
  private finalResult: MiniGameResult | null = null;
  private canAcceptInputAfterTime = 0;
  private resultAcceptInputAfterTime = 0;
  private sealFlashUntilTime = 0;
  private strokeAnimProgress = 1;
  private lastAnimatedStroke: CalligraphyStrokeDef | null = null;

  // Dynamic Graphics layers
  private paperStrokesGraphics!: Phaser.GameObjects.Graphics;
  private activeGuideGraphics!: Phaser.GameObjects.Graphics;
  private startDotCircle!: Phaser.GameObjects.Arc;
  private startDotNumber!: Phaser.GameObjects.Text;
  private brushBead!: Phaser.GameObjects.Image;
  private sealStampContainer!: Phaser.GameObjects.Container;
  private xiaoLiSprite!: Phaser.GameObjects.Sprite;

  // Rhythm indicator
  private rhythmIndicator!: Phaser.GameObjects.Rectangle;
  private rhythmGlow!: Phaser.GameObjects.Rectangle;

  // HUD & Info Texts
  private charHeaderText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private accuracyText!: Phaser.GameObjects.Text;
  private strokeCounterText!: Phaser.GameObjects.Text;
  private mistakesText!: Phaser.GameObjects.Text;
  private streakText!: Phaser.GameObjects.Text;
  private refHanziText!: Phaser.GameObjects.Text;
  private refPinyinText!: Phaser.GameObjects.Text;
  private refNoteText!: Phaser.GameObjects.Text;
  private feedbackText!: Phaser.GameObjects.Text;

  // Stroke order pills (max 5 strokes per character)
  private guidePills: StrokeGuidePill[] = [];

  // Interactive controls
  private directionButtons: DirectionButtonVisual[] = [];
  private commitBtnBg!: Phaser.GameObjects.Rectangle;

  // Result overlay
  private resultOverlay!: Phaser.GameObjects.Container;
  private resultHeadingText!: Phaser.GameObjects.Text;
  private resultScoreLineText!: Phaser.GameObjects.Text;
  private resultAccuracyLineText!: Phaser.GameObjects.Text;
  private resultBreakdownText!: Phaser.GameObjects.Text;
  private resultDetailText!: Phaser.GameObjects.Text;

  // Keyboard keys
  private leftKey?: Phaser.Input.Keyboard.Key;
  private downKey?: Phaser.Input.Keyboard.Key;
  private rightKey?: Phaser.Input.Keyboard.Key;
  private aKey?: Phaser.Input.Keyboard.Key;
  private sKey?: Phaser.Input.Keyboard.Key;
  private dKey?: Phaser.Input.Keyboard.Key;
  private spaceKey?: Phaser.Input.Keyboard.Key;
  private enterKey?: Phaser.Input.Keyboard.Key;
  private retryKey?: Phaser.Input.Keyboard.Key;

  constructor() {
    super(SCENE_KEYS.CALLIGRAPHY);
  }

  public init(data?: CalligraphySceneData): void {
    const store = getProgressStore(this);
    this.config = data?.config ?? {
      miniGameId: 'shu_calligraphy',
      virtueReward: null,
      onComplete: (res: MiniGameResult) => {
        store.recordMiniGameResult(res);
        this.scene.start(SCENE_KEYS.ISLAND);
      },
    };
  }

  public create(): void {
    this.cameras.main.roundPixels = true;
    this.drawStudioBackdrop();
    this.createTopHud();
    this.createCharacterInfoAndGuide();
    this.createPaperCanvas();
    this.createRhythmPanel();
    this.createControlBar();
    this.createResultOverlay();
    this.setupInputs();
    bindMiniGameAudio(this, true);

    this.start(this.config);
  }

  public start(config: BonusMiniGameConfig): void {
    this.config = config;
    this.state = createInitialCalligraphyState();
    this.finalResult = null;
    this.canAcceptInputAfterTime = this.time.now + 240;
    this.resultAcceptInputAfterTime = 0;
    this.sealFlashUntilTime = 0;
    this.strokeAnimProgress = 1;
    this.lastAnimatedStroke = null;

    this.resultOverlay.setVisible(false);
    this.sealStampContainer.setAlpha(0);
    this.feedbackText
      .setText(ID_TEXT.calligraphy.readyPrompt)
      .setColor('#fde68a');

    this.refreshAllVisuals(this.time.now);
  }

  public update(time: number, delta: number): void {
    const clampedDelta = Math.min(delta, 50);

    // Gentle breathing sway for Xiao Li at the scholar desk
    this.xiaoLiSprite.y = 228 + Math.sin(time * 0.005) * 2.5;

    if (this.state.status === 'playing') {
      this.state = stepCalligraphyState(this.state, clampedDelta);

      if (this.strokeAnimProgress < 1) {
        this.strokeAnimProgress = Math.min(1, this.strokeAnimProgress + clampedDelta / 190);
      }

      if (this.time.now >= this.canAcceptInputAfterTime) {
        const pickLeft =
          (this.leftKey && Phaser.Input.Keyboard.JustDown(this.leftKey)) ||
          (this.aKey && Phaser.Input.Keyboard.JustDown(this.aKey));
        const pickDown =
          (this.downKey && Phaser.Input.Keyboard.JustDown(this.downKey)) ||
          (this.sKey && Phaser.Input.Keyboard.JustDown(this.sKey));
        const pickRight =
          (this.rightKey && Phaser.Input.Keyboard.JustDown(this.rightKey)) ||
          (this.dKey && Phaser.Input.Keyboard.JustDown(this.dKey));
        const commitStroke =
          (this.spaceKey && Phaser.Input.Keyboard.JustDown(this.spaceKey)) ||
          (this.enterKey && Phaser.Input.Keyboard.JustDown(this.enterKey));

        if (pickLeft) {
          this.handleDirectionSelect('left_sweep');
        } else if (pickDown) {
          this.handleDirectionSelect('vertical');
        } else if (pickRight) {
          this.handleDirectionSelect('horizontal');
        }

        if (commitStroke) {
          this.handleStrokeCommit(time);
        }
      }

      this.updateRhythmVisuals(time);
      this.redrawActiveStrokeGuide(time);

      if (time > this.sealFlashUntilTime && this.sealStampContainer.alpha > 0) {
        this.sealStampContainer.setAlpha(
          Math.max(0, this.sealStampContainer.alpha - clampedDelta / 450),
        );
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

  // =========================================================================
  // Scene Construction (100% Procedural Phaser Graphics)
  // =========================================================================

  private drawStudioBackdrop(): void {
    const bg = this.add.graphics();
    // Warm Kuil-Akademi study room gradient
    bg.fillGradientStyle(0x22190e, 0x22190e, 0x382714, 0x382714, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Subtle wooden desk surface plank lines
    bg.fillStyle(0x473119, 0.55);
    bg.fillRect(0, 48, GAME_WIDTH, 206);
    bg.lineStyle(1, 0x5c4022, 0.6);
    for (let y = 76; y < 252; y += 28) {
      bg.lineBetween(0, y, GAME_WIDTH, y);
    }

    // Bottom dark lacquered control tray
    bg.fillStyle(0x16120c, 0.96);
    bg.fillRect(0, 254, GAME_WIDTH, GAME_HEIGHT - 254);
    bg.lineStyle(2, 0xc99c38, 0.85);
    bg.lineBetween(0, 254, GAME_WIDTH, 254);

    // Carved 16-bit slate inkstone (Yan) near paper lower-left
    this.add
      .image(161, 226, TEXTURE_KEYS.MG_CALLIGRAPHY_INKSTONE)
      .setDepth(6);

    // Animated Xiao Li standing warmly by the scholar study desk
    this.xiaoLiSprite = this.add
      .sprite(42, 228, SHEET_KEYS.XIAO_LI_KOI, 0)
      .setScale(1.15)
      .setDepth(8);
    this.xiaoLiSprite.play(ANIM_KEYS.XIAO_LI_KOI_IDLE_SIDE);
  }

  private createTopHud(): void {
    this.add
      .rectangle(GAME_WIDTH / 2, 24, GAME_WIDTH, 48, 0x1a140c, 0.96)
      .setStrokeStyle(1.5, 0xe6b84c)
      .setDepth(10);

    this.add
      .text(12, 7, ID_TEXT.calligraphy.title, {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setDepth(11);

    this.charHeaderText = this.add
      .text(12, 26, '', {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#e5d5b0',
      })
      .setDepth(11);

    this.scoreText = this.add
      .text(GAME_WIDTH - 12, 7, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(1, 0)
      .setDepth(11);

    this.accuracyText = this.add
      .text(GAME_WIDTH - 116, 7, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#7dd3fc',
      })
      .setOrigin(1, 0)
      .setDepth(11);

    this.mistakesText = this.add
      .text(GAME_WIDTH - 12, 25, '', {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#fca5a5',
      })
      .setOrigin(1, 0)
      .setDepth(11);

    this.strokeCounterText = this.add
      .text(GAME_WIDTH - 126, 25, '', {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#cbd5e1',
      })
      .setOrigin(1, 0)
      .setDepth(11);

    this.streakText = this.add
      .text(GAME_WIDTH - 228, 25, '', {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#6ee7b7',
      })
      .setOrigin(1, 0)
      .setDepth(11);
  }

  private createCharacterInfoAndGuide(): void {
    // Left scholar reference panel
    this.add
      .rectangle(102, 128, 174, 144, 0x1e160d, 0.92)
      .setStrokeStyle(1.5, 0x9c7b38)
      .setDepth(5);

    this.refHanziText = this.add
      .text(36, 76, '工', {
        fontFamily: 'serif',
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setOrigin(0.5)
      .setDepth(6);

    this.refPinyinText = this.add
      .text(62, 62, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#7dd3fc',
      })
      .setDepth(6);

    this.refNoteText = this.add
      .text(62, 76, '', {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: '#d6c9aa',
        wordWrap: { width: 120 },
        lineSpacing: 1,
      })
      .setDepth(6);

    this.add
      .text(22, 114, ID_TEXT.calligraphy.guideHeading, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#f4c95d',
      })
      .setDepth(6);

    // 5 stroke-order pills (fits 工 3, 仁 4, 正 5)
    this.guidePills = [];
    for (let i = 0; i < 5; i += 1) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const px = 60 + col * 82;
      const py = 136 + row * 22;

      const bg = this.add
        .rectangle(px, py, 76, 18, 0x2c2214)
        .setStrokeStyle(1, 0x5c4928)
        .setDepth(6);
      const label = this.add
        .text(px, py, '', {
          fontFamily: 'monospace',
          fontSize: '8px',
          color: '#cbd5e1',
        })
        .setOrigin(0.5)
        .setDepth(7);

      this.guidePills.push({ bg, label });
    }
  }

  private createPaperCanvas(): void {
    const centerX = PAPER_X + PAPER_W / 2;
    const centerY = PAPER_Y + PAPER_H / 2;

    // Top & bottom scroll wooden dowels with gold caps
    this.add
      .rectangle(centerX, PAPER_Y - 3, PAPER_W + 16, 7, 0x78350f)
      .setStrokeStyle(1, 0xf4c95d)
      .setDepth(6);
    this.add
      .rectangle(centerX, PAPER_Y + PAPER_H + 3, PAPER_W + 16, 7, 0x78350f)
      .setStrokeStyle(1, 0xf4c95d)
      .setDepth(6);

    // Xuan rice paper sheet
    this.add
      .rectangle(centerX, centerY, PAPER_W, PAPER_H, 0xfbf5e6)
      .setStrokeStyle(2, 0xb45309)
      .setDepth(5);

    // Traditional Mi-Zi-Ge practice grid lines
    const grid = this.add.graphics().setDepth(6);
    const gx = PAPER_X + PAPER_PAD;
    const gy = PAPER_Y + PAPER_PAD;
    const gw = PAPER_W - PAPER_PAD * 2;
    const gh = PAPER_H - PAPER_PAD * 2;

    grid.lineStyle(1, 0xdca5a5, 0.55);
    grid.strokeRect(gx, gy, gw, gh);
    grid.lineStyle(1, 0xe5bcbc, 0.45);
    grid.lineBetween(gx + gw / 2, gy, gx + gw / 2, gy + gh);
    grid.lineBetween(gx, gy + gh / 2, gx + gw, gy + gh / 2);
    grid.lineStyle(1, 0xedd2d2, 0.35);
    grid.lineBetween(gx, gy, gx + gw, gy + gh);
    grid.lineBetween(gx + gw, gy, gx, gy + gh);

    this.paperStrokesGraphics = this.add.graphics().setDepth(7);
    this.activeGuideGraphics = this.add.graphics().setDepth(8);

    // Numbered start point marker & moving brush tip preview on active stroke
    this.startDotCircle = this.add
      .circle(centerX, centerY, 9, 0xdc2626, 0.95)
      .setStrokeStyle(1.5, 0xfef08a)
      .setDepth(9);
    this.startDotNumber = this.add
      .text(centerX, centerY, '1', {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(10);

    this.brushBead = this.add
      .image(centerX, centerY, TEXTURE_KEYS.MG_CALLIGRAPHY_BRUSH)
      .setOrigin(0.14, 0.86)
      .setDepth(11);

    // Traditional 16-bit carved crimson red seal stamp (shown on completing each character)
    const sealBg = this.add.image(0, 0, TEXTURE_KEYS.MG_CALLIGRAPHY_SEAL);
    const sealChar = this.add
      .text(0, 0, '印', {
        fontFamily: 'serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fef2f2',
      })
      .setOrigin(0.5);
    this.sealStampContainer = this.add
      .container(PAPER_X + PAPER_W - 22, PAPER_Y + PAPER_H - 22, [sealBg, sealChar])
      .setDepth(11)
      .setAlpha(0);
  }

  private createRhythmPanel(): void {
    // Right-hand rhythm & feedback panel
    this.add
      .rectangle(521, 148, 204, 184, 0x1e160d, 0.92)
      .setStrokeStyle(1.5, 0x9c7b38)
      .setDepth(5);

    this.add
      .text(521, 68, ID_TEXT.calligraphy.rhythmHeading, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setOrigin(0.5)
      .setDepth(6);

    // Rhythm track background
    this.add
      .rectangle(
        RHYTHM_TRACK_X + RHYTHM_TRACK_W / 2,
        RHYTHM_TRACK_Y,
        RHYTHM_TRACK_W,
        RHYTHM_TRACK_H,
        0x0f172a,
      )
      .setStrokeStyle(1.5, 0x64748b)
      .setDepth(6);

    // Good rhythm band (emerald)
    const goodWidth = RHYTHM_TRACK_W * CALLIGRAPHY_CONFIG.goodHalfWindow * 2;
    this.add
      .rectangle(
        RHYTHM_TRACK_X + RHYTHM_TRACK_W / 2,
        RHYTHM_TRACK_Y,
        goodWidth,
        RHYTHM_TRACK_H - 4,
        0x059669,
        0.55,
      )
      .setDepth(7);

    // Perfect rhythm sweet-spot band (gold)
    const perfectWidth = RHYTHM_TRACK_W * CALLIGRAPHY_CONFIG.perfectHalfWindow * 2;
    this.rhythmGlow = this.add
      .rectangle(
        RHYTHM_TRACK_X + RHYTHM_TRACK_W / 2,
        RHYTHM_TRACK_Y,
        perfectWidth,
        RHYTHM_TRACK_H - 2,
        0xfacc15,
        0.78,
      )
      .setStrokeStyle(1, 0xfef9c3)
      .setDepth(8);

    this.add
      .text(
        RHYTHM_TRACK_X + RHYTHM_TRACK_W / 2,
        RHYTHM_TRACK_Y + 18,
        ID_TEXT.calligraphy.rhythmZoneLabel,
        {
          fontFamily: 'monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#fde047',
        },
      )
      .setOrigin(0.5)
      .setDepth(8);

    // Moving brush-drop rhythm cursor
    this.rhythmIndicator = this.add
      .rectangle(RHYTHM_TRACK_X, RHYTHM_TRACK_Y, 8, RHYTHM_TRACK_H + 8, 0x38bdf8)
      .setStrokeStyle(1.5, 0xffffff)
      .setDepth(9);

    // Feedback display area
    this.add
      .rectangle(521, 184, 184, 86, 0x130f0a, 0.9)
      .setStrokeStyle(1, 0x4b3b24)
      .setDepth(6);

    this.feedbackText = this.add
      .text(521, 184, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fde68a',
        align: 'center',
        wordWrap: { width: 170 },
        lineSpacing: 3,
      })
      .setOrigin(0.5)
      .setDepth(7);
  }

  private createControlBar(): void {
    this.directionButtons = [];
    const btnY = 290;
    const btnW = 136;
    const btnH = 42;
    const startX = 86;
    const spacing = 144;

    STROKE_DIRECTION_ORDER.forEach((direction, idx) => {
      const bx = startX + idx * spacing;
      const dirText = ID_TEXT.calligraphy.directions[direction];

      const bg = this.add
        .rectangle(bx, btnY, btnW, btnH, 0x262018)
        .setStrokeStyle(1.5, 0x6b5b42)
        .setInteractive({ useHandCursor: true })
        .setDepth(10);

      const titleText = this.add
        .text(bx, btnY - 7, `${dirText.arrow} ${dirText.name}`, {
          fontFamily: 'monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#f8fafc',
        })
        .setOrigin(0.5)
        .setDepth(11);

      const hintText = this.add
        .text(bx, btnY + 9, `${dirText.keyHint} ${dirText.classicalName}`, {
          fontFamily: 'monospace',
          fontSize: '8px',
          color: '#cbd5e1',
        })
        .setOrigin(0.5)
        .setDepth(11);

      bg.on('pointerdown', () => {
        if (this.state.status === 'playing' && this.time.now >= this.canAcceptInputAfterTime) {
          this.handleDirectionSelect(direction);
        }
      });

      this.directionButtons.push({ direction, bg, titleText, hintText });
    });

    // Primary stroke commit action button
    const commitX = 544;
    this.commitBtnBg = this.add
      .rectangle(commitX, btnY, 162, 44, 0x991b1b)
      .setStrokeStyle(2, 0xfacc15)
      .setInteractive({ useHandCursor: true })
      .setDepth(10);

    this.add
      .text(commitX, btnY - 7, ID_TEXT.calligraphy.strokeButtonLabel, {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fffbeb',
      })
      .setOrigin(0.5)
      .setDepth(11);

    this.add
      .text(commitX, btnY + 9, ID_TEXT.calligraphy.strokeButtonKeyHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#fde68a',
      })
      .setOrigin(0.5)
      .setDepth(11);

    this.commitBtnBg.on('pointerover', () => {
      this.commitBtnBg.setFillStyle(0xb91c1c);
    });
    this.commitBtnBg.on('pointerout', () => {
      this.commitBtnBg.setFillStyle(0x991b1b);
    });
    this.commitBtnBg.on('pointerdown', () => {
      if (this.state.status === 'playing' && this.time.now >= this.canAcceptInputAfterTime) {
        this.handleStrokeCommit(this.time.now);
      }
    });

    // Bottom keyboard controls legend
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 14, ID_TEXT.calligraphy.controlsHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#cbd5e1',
      })
      .setOrigin(0.5)
      .setDepth(11);
  }

  private createResultOverlay(): void {
    const dim = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x090b10, 0.78)
      .setInteractive();

    const card = createPixelPanelGraphics(
      this,
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      492,
      242,
      'wood',
      { alpha: 0.98, withRollers: true },
    );

    this.resultHeadingText = this.add
      .text(GAME_WIDTH / 2, 86, '', {
        fontFamily: 'monospace',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setOrigin(0.5);

    this.resultScoreLineText = this.add
      .text(GAME_WIDTH / 2, 116, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    this.resultAccuracyLineText = this.add
      .text(GAME_WIDTH / 2, 136, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#7dd3fc',
      })
      .setOrigin(0.5);

    this.resultBreakdownText = this.add
      .text(GAME_WIDTH / 2, 158, '', {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#cbd5e1',
      })
      .setOrigin(0.5);

    this.resultDetailText = this.add
      .text(GAME_WIDTH / 2, 192, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#fef08a',
        align: 'center',
        wordWrap: { width: 446 },
        lineSpacing: 3,
      })
      .setOrigin(0.5);

    const returnBtn = this.add
      .rectangle(GAME_WIDTH / 2 - 96, 244, 174, 30, 0x0f766e)
      .setStrokeStyle(2, 0xfacc15)
      .setInteractive({ useHandCursor: true });
    const returnLabel = this.add
      .text(GAME_WIDTH / 2 - 96, 244, ID_TEXT.calligraphy.returnToIslandButton, {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    const retryBtn = this.add
      .rectangle(GAME_WIDTH / 2 + 104, 244, 136, 30, 0x3f2e17)
      .setStrokeStyle(1.5, 0x9c7b38)
      .setInteractive({ useHandCursor: true });
    const retryLabel = this.add
      .text(GAME_WIDTH / 2 + 104, 244, ID_TEXT.calligraphy.playAgainButton, {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setOrigin(0.5);

    returnBtn.on('pointerdown', () => this.completeAndExit());
    retryBtn.on('pointerdown', () => this.start(this.config));

    const controlsHint = this.add
      .text(GAME_WIDTH / 2, 278, ID_TEXT.calligraphy.resultControlsHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#94a3b8',
      })
      .setOrigin(0.5);

    this.resultOverlay = this.add
      .container(0, 0, [
        dim,
        card,
        this.resultHeadingText,
        this.resultScoreLineText,
        this.resultAccuracyLineText,
        this.resultBreakdownText,
        this.resultDetailText,
        returnBtn,
        returnLabel,
        retryBtn,
        retryLabel,
        controlsHint,
      ])
      .setDepth(40)
      .setVisible(false);
  }

  private setupInputs(): void {
    const kb = this.input.keyboard;
    if (!kb) {
      return;
    }
    this.leftKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
    this.downKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN);
    this.rightKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
    this.aKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.sKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    this.dKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.spaceKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.enterKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    this.retryKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.R);
  }

  // =========================================================================
  // Gameplay Interaction Handlers
  // =========================================================================

  private handleDirectionSelect(direction: StrokeDirection): void {
    this.state = selectStrokeDirection(this.state, direction);
    this.refreshDirectionButtons();
  }

  private handleStrokeCommit(time: number): void {
    const strokeBefore = getExpectedCalligraphyStroke(this.state);
    const outcome = attemptCalligraphyStroke(this.state);
    this.state = outcome.state;

    // Tactile press pulse on commit button
    this.tweens.add({
      targets: this.commitBtnBg,
      scaleX: 0.94,
      scaleY: 0.94,
      duration: 80,
      yoyo: true,
    });

    if (outcome.strokeCompleted && strokeBefore) {
      this.lastAnimatedStroke = strokeBefore;
      this.strokeAnimProgress = 0;
    }

    if (outcome.characterCompleted && outcome.completedCharacterId) {
      const doneChar = CALLIGRAPHY_CHARACTERS.find(
        (c) => c.id === outcome.completedCharacterId,
      );
      this.sealStampContainer.setAlpha(1).setScale(1.3);
      this.tweens.add({
        targets: this.sealStampContainer,
        scaleX: 1,
        scaleY: 1,
        duration: 200,
        ease: 'Back.easeOut',
      });
      this.sealFlashUntilTime = time + 950;
      if (doneChar) {
        this.feedbackText
          .setText(
            ID_TEXT.calligraphy.characterCompletedFeedback(doneChar.hanzi, doneChar.pinyin),
          )
          .setColor('#6ee7b7');
      }
    } else {
      this.showGradeFeedback(outcome.grade);
    }

    this.refreshAllVisuals(time);

    if (this.state.status === 'finished') {
      this.finishMatch();
    }
  }

  private showGradeFeedback(grade: StrokeGrade): void {
    const colorMap: Record<StrokeGrade, string> = {
      perfect: '#fde047',
      good: '#6ee7b7',
      off_rhythm: '#fdba74',
      wrong_direction: '#f87171',
    };
    this.feedbackText.setText(ID_TEXT.calligraphy.grades[grade]).setColor(colorMap[grade]);
  }

  // =========================================================================
  // Visual Rendering Helpers
  // =========================================================================

  private toPaperCoords(nx: number, ny: number): { x: number; y: number } {
    const innerW = PAPER_W - PAPER_PAD * 2;
    const innerH = PAPER_H - PAPER_PAD * 2;
    return {
      x: PAPER_X + PAPER_PAD + nx * innerW,
      y: PAPER_Y + PAPER_PAD + ny * innerH,
    };
  }

  private drawStrokePath(
    g: Phaser.GameObjects.Graphics,
    stroke: CalligraphyStrokeDef,
    lineWidth: number,
    color: number,
    alpha: number,
    progress = 1,
  ): void {
    const p1 = this.toPaperCoords(stroke.x1, stroke.y1);
    const p2 = this.toPaperCoords(stroke.x2, stroke.y2);
    const steps = 16;
    const maxStep = Math.max(1, Math.round(steps * Phaser.Math.Clamp(progress, 0, 1)));

    g.lineStyle(lineWidth, color, alpha);
    g.beginPath();
    g.moveTo(p1.x, p1.y);

    if (stroke.cx !== undefined && stroke.cy !== undefined) {
      const pc = this.toPaperCoords(stroke.cx, stroke.cy);
      for (let i = 1; i <= maxStep; i += 1) {
        const t = i / steps;
        const inv = 1 - t;
        const px = inv * inv * p1.x + 2 * inv * t * pc.x + t * t * p2.x;
        const py = inv * inv * p1.y + 2 * inv * t * pc.y + t * t * p2.y;
        g.lineTo(px, py);
      }
    } else {
      const endX = Phaser.Math.Linear(p1.x, p2.x, maxStep / steps);
      const endY = Phaser.Math.Linear(p1.y, p2.y, maxStep / steps);
      g.lineTo(endX, endY);
    }
    g.strokePath();

    // Soft rounded brush cap at stroke ends
    g.fillStyle(color, alpha);
    g.fillCircle(p1.x, p1.y, lineWidth * 0.48);
  }

  private sampleStrokePoint(
    stroke: CalligraphyStrokeDef,
    t: number,
  ): { x: number; y: number } {
    const clamped = Phaser.Math.Clamp(t, 0, 1);
    const p1 = this.toPaperCoords(stroke.x1, stroke.y1);
    const p2 = this.toPaperCoords(stroke.x2, stroke.y2);
    if (stroke.cx !== undefined && stroke.cy !== undefined) {
      const pc = this.toPaperCoords(stroke.cx, stroke.cy);
      const inv = 1 - clamped;
      return {
        x: inv * inv * p1.x + 2 * inv * clamped * pc.x + clamped * clamped * p2.x,
        y: inv * inv * p1.y + 2 * inv * clamped * pc.y + clamped * clamped * p2.y,
      };
    }
    return {
      x: Phaser.Math.Linear(p1.x, p2.x, clamped),
      y: Phaser.Math.Linear(p1.y, p2.y, clamped),
    };
  }

  private refreshAllVisuals(time: number): void {
    const currentChar = getCurrentCalligraphyCharacter(this.state);
    const charText = ID_TEXT.calligraphy.characters[currentChar.id];
    const accuracy = calculateCalligraphyAccuracyPercent(this.state);
    const shownCharNum = Math.min(
      this.state.characterIndex + 1,
      CALLIGRAPHY_CONFIG.totalCharacters,
    );
    const shownStrokeNum = Math.min(
      this.state.completedStrokesCount + (this.state.status === 'playing' ? 1 : 0),
      CALLIGRAPHY_CONFIG.totalStrokes,
    );

    this.charHeaderText.setText(
      `${ID_TEXT.calligraphy.characterCounter(shownCharNum, CALLIGRAPHY_CONFIG.totalCharacters)} • ${currentChar.hanzi} (${currentChar.pinyin}) — ${charText.meaning}`,
    );
    this.scoreText.setText(ID_TEXT.calligraphy.scoreLabel(this.state.score));
    this.accuracyText.setText(ID_TEXT.calligraphy.accuracyLabel(accuracy));
    this.strokeCounterText.setText(
      ID_TEXT.calligraphy.strokeCounter(shownStrokeNum, CALLIGRAPHY_CONFIG.totalStrokes),
    );
    this.mistakesText.setText(
      ID_TEXT.calligraphy.mistakesLabel(
        this.state.wrongDirectionCount,
        CALLIGRAPHY_CONFIG.maxWrongDirections,
      ),
    );
    this.streakText.setText(
      this.state.streak >= 2 ? ID_TEXT.calligraphy.streakLabel(this.state.streak) : '',
    );

    // Reference scholar card
    this.refHanziText.setText(currentChar.hanzi);
    this.refPinyinText.setText(`${currentChar.pinyin} (${charText.meaning.split(' ')[0]})`);
    this.refNoteText.setText(charText.note);

    // Stroke order guide pills
    this.guidePills.forEach((pill, idx) => {
      const stroke = currentChar.strokes[idx];
      if (!stroke) {
        pill.bg.setVisible(false);
        pill.label.setVisible(false);
        return;
      }
      pill.bg.setVisible(true);
      pill.label.setVisible(true);

      const dirInfo = ID_TEXT.calligraphy.directions[stroke.direction];
      const completed =
        this.state.status === 'finished'
          ? idx < this.state.strokeIndex
          : idx < this.state.strokeIndex;
      const isCurrent = this.state.status === 'playing' && idx === this.state.strokeIndex;

      if (completed) {
        pill.bg.setFillStyle(0x134e4a).setStrokeStyle(1, 0x34d399);
        pill.label.setText(`✓ ${stroke.order}. ${dirInfo.shortName}`).setColor('#a7f3d0');
      } else if (isCurrent) {
        pill.bg.setFillStyle(0x78350f).setStrokeStyle(2, 0xfacc15);
        pill.label.setText(`► ${stroke.order}. ${dirInfo.shortName}`).setColor('#fef08a');
      } else {
        pill.bg.setFillStyle(0x261d12).setStrokeStyle(1, 0x57452a);
        pill.label.setText(`${stroke.order}. ${dirInfo.shortName}`).setColor('#94a3b8');
      }
    });

    this.redrawPaperBaseStrokes();
    this.redrawActiveStrokeGuide(time);
    this.refreshDirectionButtons();
    this.updateRhythmVisuals(time);
  }

  private redrawPaperBaseStrokes(): void {
    const g = this.paperStrokesGraphics;
    g.clear();

    const currentChar = getCurrentCalligraphyCharacter(this.state);

    // 1. Faint watermark outline for every stroke of the current character
    for (const stroke of currentChar.strokes) {
      this.drawStrokePath(g, stroke, 11, 0xd4c8b0, 0.55);
    }

    // 2. Completed strokes of the current character rendered in ink
    const completedForChar = this.state.completedRecords.filter(
      (rec) => rec.characterId === currentChar.id,
    );
    for (const rec of completedForChar) {
      const strokeDef = currentChar.strokes[rec.strokeIndex];
      if (!strokeDef) {
        continue;
      }
      const inkColor =
        rec.grade === 'perfect'
          ? 0x0f172a
          : rec.grade === 'good'
            ? 0x1e293b
            : 0x475569;
      const width = rec.grade === 'off_rhythm' ? 9 : 12;
      this.drawStrokePath(g, strokeDef, width, inkColor, 0.96);
    }

    if (this.lastAnimatedStroke && this.strokeAnimProgress < 1) {
      this.drawStrokePath(
        g,
        this.lastAnimatedStroke,
        14,
        0x111827,
        0.55,
        this.strokeAnimProgress,
      );
    }
  }

  private redrawActiveStrokeGuide(time: number): void {
    const g = this.activeGuideGraphics;
    g.clear();

    const expected = getExpectedCalligraphyStroke(this.state);
    if (!expected || this.state.status !== 'playing') {
      this.startDotCircle.setVisible(false);
      this.startDotNumber.setVisible(false);
      this.brushBead.setVisible(false);
      return;
    }

    const matchesSelection = this.state.selectedDirection === expected.direction;
    const guideColor = matchesSelection ? 0xd97706 : 0x0284c7;

    // Guide stroke trajectory
    this.drawStrokePath(g, expected, 5, guideColor, 0.65);

    // Directional arrowhead at end of active stroke
    const endPt = this.sampleStrokePoint(expected, 1);
    const prevPt = this.sampleStrokePoint(expected, 0.84);
    const angle = Math.atan2(endPt.y - prevPt.y, endPt.x - prevPt.x);
    const headLen = 9;
    g.lineStyle(2.5, guideColor, 0.95);
    g.lineBetween(
      endPt.x,
      endPt.y,
      endPt.x - Math.cos(angle - 0.5) * headLen,
      endPt.y - Math.sin(angle - 0.5) * headLen,
    );
    g.lineBetween(
      endPt.x,
      endPt.y,
      endPt.x - Math.cos(angle + 0.5) * headLen,
      endPt.y - Math.sin(angle + 0.5) * headLen,
    );

    // Numbered glowing start dot
    const startPt = this.sampleStrokePoint(expected, 0);
    const pulse = 1 + Math.sin(time * 0.01) * 0.12;
    this.startDotCircle
      .setPosition(startPt.x, startPt.y)
      .setScale(pulse)
      .setFillStyle(matchesSelection ? 0xd97706 : 0xdc2626, 0.95)
      .setVisible(true);
    this.startDotNumber
      .setPosition(startPt.x, startPt.y)
      .setText(String(expected.order))
      .setVisible(true);

    // Smooth traveling 16-bit bamboo brush gliding along active stroke trajectory
    const travelT = (time % 1150) / 1150;
    const beadPt = this.sampleStrokePoint(expected, travelT);
    this.brushBead
      .setPosition(Math.round(beadPt.x), Math.round(beadPt.y))
      .setAlpha(matchesSelection ? 1 : 0.78)
      .setVisible(true);
  }

  private refreshDirectionButtons(): void {
    const expected = getExpectedCalligraphyStroke(this.state);
    for (const btn of this.directionButtons) {
      const selected = btn.direction === this.state.selectedDirection;
      const isExpected = expected?.direction === btn.direction;
      if (selected) {
        btn.bg.setFillStyle(0x0c4a6e).setStrokeStyle(2.5, 0xfacc15);
        btn.titleText.setColor('#fef08a');
        btn.hintText.setColor('#e0f2fe');
      } else if (isExpected) {
        btn.bg.setFillStyle(0x362815).setStrokeStyle(1.5, 0x38bdf8);
        btn.titleText.setColor('#f8fafc');
        btn.hintText.setColor('#7dd3fc');
      } else {
        btn.bg.setFillStyle(0x211b13).setStrokeStyle(1, 0x574834);
        btn.titleText.setColor('#cbd5e1');
        btn.hintText.setColor('#94a3b8');
      }
    }
  }

  private updateRhythmVisuals(time: number): void {
    const pos = getCurrentRhythmPosition(this.state);
    const cursorX = RHYTHM_TRACK_X + pos * RHYTHM_TRACK_W;
    this.rhythmIndicator.setPosition(cursorX, RHYTHM_TRACK_Y);

    const dist = Math.abs(pos - CALLIGRAPHY_CONFIG.rhythmCenter);
    const inPerfect = dist <= CALLIGRAPHY_CONFIG.perfectHalfWindow;
    const inGood = dist <= CALLIGRAPHY_CONFIG.goodHalfWindow;

    this.rhythmIndicator.setFillStyle(
      inPerfect ? 0xfef08a : inGood ? 0x34d399 : 0x38bdf8,
    );
    this.rhythmGlow.setAlpha(inPerfect ? 0.96 : 0.62 + Math.sin(time * 0.008) * 0.12);
  }

  // =========================================================================
  // Match Completion & Result Screen
  // =========================================================================

  private finishMatch(): void {
    const matchResult = evaluateCalligraphyMatch(this.state);
    this.finalResult = matchResult;
    this.resultAcceptInputAfterTime = this.time.now + 400;

    // Persist immediately so bonus badge survives refresh even on result screen
    const store = getProgressStore(this);
    store.recordMiniGameResult(matchResult);
    this.game.events.emit(GAME_EVENTS.PROGRESS_UPDATED);
    getAudioManager(this).playSfx(matchResult.won ? 'win' : 'lose');

    const finalAccuracy = calculateCalligraphyAccuracyPercent(this.state);
    const tooManyWrong =
      this.state.wrongDirectionCount >= CALLIGRAPHY_CONFIG.maxWrongDirections;

    this.resultHeadingText
      .setText(
        matchResult.won
          ? ID_TEXT.calligraphy.resultHeadingWin
          : ID_TEXT.calligraphy.resultHeadingLose,
      )
      .setColor(matchResult.won ? '#fde68a' : NAGA_PALETTE.dangerText);

    this.resultScoreLineText.setText(
      ID_TEXT.calligraphy.resultScoreLine(
        matchResult.score,
        matchResult.maxScore,
        CALLIGRAPHY_CONFIG.passingScore,
      ),
    );
    this.resultAccuracyLineText.setText(
      ID_TEXT.calligraphy.resultAccuracyLine(
        finalAccuracy,
        CALLIGRAPHY_CONFIG.passingAccuracyPercent,
      ),
    );
    this.resultBreakdownText.setText(
      ID_TEXT.calligraphy.resultBreakdown(
        this.state.perfectCount,
        this.state.goodCount,
        this.state.offRhythmCount,
        this.state.wrongDirectionCount,
      ),
    );
    this.resultDetailText.setText(
      matchResult.won
        ? ID_TEXT.calligraphy.resultWinDetail
        : tooManyWrong
          ? ID_TEXT.calligraphy.resultLoseTooManyMistakes
          : ID_TEXT.calligraphy.resultLoseScoreDetail,
    );

    this.resultOverlay.setVisible(true);
  }

  private completeAndExit(): void {
    if (!this.finalResult) {
      return;
    }
    this.config.onComplete(this.finalResult);
  }
}
