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
  MATH_ABACUS_CONFIG,
  adjustAbacusDigit,
  createInitialMathState,
  decomposeDigitToCountingRods,
  decomposeDigitToSuanpan,
  decomposeNumberToSuanpan,
  evaluateMathAbacusMatch,
  getCurrentAbacusValue,
  getCurrentMathRound,
  selectAbacusColumn,
  setEarthBeads,
  stepMathState,
  submitAbacusAnswer,
  toggleAbacusColumn,
  toggleHeavenBead,
  type AbacusColumn,
  type MathAbacusState,
  type MathRoundQuestion,
} from '../minigames/math/mathAbacusLogic.js';
import type {
  BonusMiniGameConfig,
  BonusMiniGameId,
  MiniGame,
  MiniGameResult,
} from '../minigames/types.js';

interface MathAbacusSceneData {
  readonly config?: BonusMiniGameConfig;
}

interface SuanpanColumnVisual {
  readonly column: AbacusColumn;
  readonly centerX: number;
  readonly highlightBox: Phaser.GameObjects.Rectangle;
  readonly heavenBeads: Phaser.GameObjects.Image[];
  readonly earthBeads: Phaser.GameObjects.Image[];
  readonly digitText: Phaser.GameObjects.Text;
  readonly headerText: Phaser.GameObjects.Text;
}

const FRAME_X = 128;
const FRAME_Y = 132;
const FRAME_W = 304;
const FRAME_H = 166;
const BEAM_Y = 192;
const TENS_COL_X = 212;
const ONES_COL_X = 348;

export class MathAbacusScene
  extends Phaser.Scene
  implements MiniGame<BonusMiniGameId, null>
{
  public readonly id: BonusMiniGameId = 'shu_math';

  private config!: BonusMiniGameConfig;
  private state: MathAbacusState = createInitialMathState();
  private finalResult: MiniGameResult | null = null;
  private canAcceptInputAfterTime = 0;
  private roundPauseUntilTime = 0;
  private revealExpectedAnswer: number | null = null;
  private revealQuestion: MathRoundQuestion | null = null;
  private resultAcceptInputAfterTime = 0;

  // HUD & Timer elements
  private roundCounterText!: Phaser.GameObjects.Text;
  private correctText!: Phaser.GameObjects.Text;
  private streakText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private timerFillRect!: Phaser.GameObjects.Rectangle;
  private roundPips: Phaser.GameObjects.Rectangle[] = [];

  // Counting Rods & Question Panel
  private rodsGraphics!: Phaser.GameObjects.Graphics;
  private leftNumText!: Phaser.GameObjects.Text;
  private operatorText!: Phaser.GameObjects.Text;
  private rightNumText!: Phaser.GameObjects.Text;
  private equalsText!: Phaser.GameObjects.Text;
  private answerSlotText!: Phaser.GameObjects.Text;

  // Interactive Suanpan Visuals
  private columns: Partial<Record<AbacusColumn, SuanpanColumnVisual>> = {};
  private valueReadoutDigits!: Phaser.GameObjects.Text;
  private submitBtnBg!: Phaser.GameObjects.Rectangle;
  private submitBtnText!: Phaser.GameObjects.Text;
  private feedbackText!: Phaser.GameObjects.Text;
  private xiaoLiSprite!: Phaser.GameObjects.Sprite;

  // Result overlay
  private resultOverlay!: Phaser.GameObjects.Container;
  private resultHeadingText!: Phaser.GameObjects.Text;
  private resultCorrectLineText!: Phaser.GameObjects.Text;
  private resultScoreLineText!: Phaser.GameObjects.Text;
  private resultBreakdownText!: Phaser.GameObjects.Text;
  private resultDetailText!: Phaser.GameObjects.Text;

  // Keyboard inputs
  private leftKey?: Phaser.Input.Keyboard.Key;
  private rightKey?: Phaser.Input.Keyboard.Key;
  private upKey?: Phaser.Input.Keyboard.Key;
  private downKey?: Phaser.Input.Keyboard.Key;
  private aKey?: Phaser.Input.Keyboard.Key;
  private dKey?: Phaser.Input.Keyboard.Key;
  private wKey?: Phaser.Input.Keyboard.Key;
  private sKey?: Phaser.Input.Keyboard.Key;
  private spaceKey?: Phaser.Input.Keyboard.Key;
  private enterKey?: Phaser.Input.Keyboard.Key;
  private retryKey?: Phaser.Input.Keyboard.Key;

  constructor() {
    super(SCENE_KEYS.MATH_ABACUS);
  }

  public init(data?: MathAbacusSceneData): void {
    const store = getProgressStore(this);
    this.config = data?.config ?? {
      miniGameId: 'shu_math',
      virtueReward: null,
      onComplete: (res: MiniGameResult) => {
        store.recordMiniGameResult(res);
        this.scene.start(SCENE_KEYS.ISLAND);
      },
    };
  }

  public create(): void {
    this.cameras.main.roundPixels = true;
    this.drawStudyBackdrop();
    this.createTopHud();
    this.createCountingRodsPanel();
    this.createSuanpanFrame();
    this.createSideControlPanel();
    this.createFeedbackAndFooter();
    this.createResultOverlay();
    this.setupInputs();
    bindMiniGameAudio(this, true);

    this.start(this.config);
  }

  public start(config: BonusMiniGameConfig): void {
    this.config = config;
    this.state = createInitialMathState();
    this.finalResult = null;
    this.canAcceptInputAfterTime = this.time.now + 240;
    this.roundPauseUntilTime = 0;
    this.revealExpectedAnswer = null;
    this.revealQuestion = null;
    this.resultAcceptInputAfterTime = 0;

    this.resultOverlay.setVisible(false);
    this.feedbackText
      .setText(ID_TEXT.mathAbacus.readyPrompt)
      .setColor('#fde68a');

    this.refreshAllVisuals();
  }

  public update(time: number, delta: number): void {
    const clampedDelta = Math.min(delta, 50);

    // Subtle idle float for Xiao Li by the calculation desk
    this.xiaoLiSprite.y = 264 + Math.sin(time * 0.005) * 2.5;

    // Brief inter-round feedback / answer reveal pause
    if (this.roundPauseUntilTime > 0) {
      if (time >= this.roundPauseUntilTime) {
        this.roundPauseUntilTime = 0;
        this.revealExpectedAnswer = null;
        this.revealQuestion = null;
        if (this.state.status === 'finished') {
          this.finishMatch();
          return;
        }
        this.canAcceptInputAfterTime = time + 140;
        this.refreshAllVisuals();
      }
      return;
    }

    if (this.state.status === 'playing') {
      const stepOutcome = stepMathState(this.state, clampedDelta);
      this.state = stepOutcome.state;

      if (stepOutcome.timedOut && stepOutcome.timedOutRecord) {
        const expected = stepOutcome.timedOutRecord.question.answer;
        this.revealQuestion = stepOutcome.timedOutRecord.question;
        this.revealExpectedAnswer = expected;
        this.feedbackText
          .setText(ID_TEXT.mathAbacus.feedbackTimeout(expected))
          .setColor('#f87171');
        this.roundPauseUntilTime = time + 1050;
        this.refreshAllVisuals();
        return;
      }

      if (time >= this.canAcceptInputAfterTime) {
        const goLeft =
          (this.leftKey && Phaser.Input.Keyboard.JustDown(this.leftKey)) ||
          (this.aKey && Phaser.Input.Keyboard.JustDown(this.aKey));
        const goRight =
          (this.rightKey && Phaser.Input.Keyboard.JustDown(this.rightKey)) ||
          (this.dKey && Phaser.Input.Keyboard.JustDown(this.dKey));
        const goUp =
          (this.upKey && Phaser.Input.Keyboard.JustDown(this.upKey)) ||
          (this.wKey && Phaser.Input.Keyboard.JustDown(this.wKey));
        const goDown =
          (this.downKey && Phaser.Input.Keyboard.JustDown(this.downKey)) ||
          (this.sKey && Phaser.Input.Keyboard.JustDown(this.sKey));
        const submit =
          (this.spaceKey && Phaser.Input.Keyboard.JustDown(this.spaceKey)) ||
          (this.enterKey && Phaser.Input.Keyboard.JustDown(this.enterKey));

        if (goLeft) {
          this.state = selectAbacusColumn(this.state, 'tens');
          this.refreshSuanpanVisuals();
        } else if (goRight) {
          this.state = selectAbacusColumn(this.state, 'ones');
          this.refreshSuanpanVisuals();
        }

        if (goUp) {
          this.state = adjustAbacusDigit(this.state, 1);
          this.refreshSuanpanVisuals();
        } else if (goDown) {
          this.state = adjustAbacusDigit(this.state, -1);
          this.refreshSuanpanVisuals();
        }

        if (submit) {
          this.handleSubmitAnswer(time);
          return;
        }
      }

      this.updateTimerHud();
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
  // Scene Construction (Procedural Suanpan & Counting Rods)
  // =========================================================================

  private drawStudyBackdrop(): void {
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x132026, 0x132026, 0x223029, 0x223029, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Subtle academy scholar table border accents
    bg.fillStyle(0x2a1d11, 0.72);
    bg.fillRect(0, 126, GAME_WIDTH, 180);
    bg.lineStyle(1.5, 0x7c5828, 0.65);
    bg.lineBetween(0, 126, GAME_WIDTH, 126);
    bg.lineBetween(0, 306, GAME_WIDTH, 306);

    // Left decorative academy badge & Xiao Li companion
    this.add
      .rectangle(64, 198, 96, 126, 0x162229, 0.9)
      .setStrokeStyle(1.5, 0x4b7780)
      .setDepth(4);
    this.add
      .text(64, 148, ID_TEXT.mathAbacus.suanpanHeading, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fde68a',
        align: 'center',
        wordWrap: { width: 84 },
      })
      .setOrigin(0.5)
      .setDepth(5);
    this.add
      .text(64, 176, ID_TEXT.mathAbacus.heavenLabel, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fca5a5',
      })
      .setOrigin(0.5)
      .setDepth(5);
    this.add
      .text(64, 214, ID_TEXT.mathAbacus.earthLabel, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fcd34d',
      })
      .setOrigin(0.5)
      .setDepth(5);

    this.xiaoLiSprite = this.add
      .sprite(64, 264, SHEET_KEYS.XIAO_LI_KOI, 0)
      .setScale(1.15)
      .setDepth(6);
    this.xiaoLiSprite.play(ANIM_KEYS.XIAO_LI_KOI_IDLE_SIDE);
  }

  private createTopHud(): void {
    this.add
      .rectangle(GAME_WIDTH / 2, 23, GAME_WIDTH, 46, 0x111d24, 0.96)
      .setStrokeStyle(1.5, 0x7dd3fc)
      .setDepth(10);

    this.add
      .text(12, 6, ID_TEXT.mathAbacus.title, {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setDepth(11);

    this.roundCounterText = this.add
      .text(12, 23, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#7dd3fc',
      })
      .setDepth(11);

    this.correctText = this.add
      .text(106, 23, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#a7f3d0',
      })
      .setDepth(11);

    this.streakText = this.add
      .text(204, 23, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fde047',
      })
      .setDepth(11);

    this.scoreText = this.add
      .text(GAME_WIDTH - 12, 6, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(1, 0)
      .setDepth(11);

    this.timerText = this.add
      .text(GAME_WIDTH - 12, 22, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#6ee7b7',
      })
      .setOrigin(1, 0)
      .setDepth(11);

    // Full-width slim round timer bar at bottom of HUD
    this.add
      .rectangle(GAME_WIDTH / 2, 42, GAME_WIDTH - 24, 4, 0x1e293b)
      .setDepth(11);
    this.timerFillRect = this.add
      .rectangle(12, 42, GAME_WIDTH - 24, 4, 0x34d399)
      .setOrigin(0, 0.5)
      .setDepth(12);
  }

  private createCountingRodsPanel(): void {
    this.add
      .rectangle(GAME_WIDTH / 2, 86, 608, 70, 0x251d13, 0.94)
      .setStrokeStyle(1.5, 0xc99c38)
      .setDepth(5);

    this.add
      .text(28, 56, ID_TEXT.mathAbacus.rodsHeading, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setDepth(6);

    // 6 compact round progress pips top-right of question panel
    this.roundPips = [];
    for (let i = 0; i < MATH_ABACUS_CONFIG.totalRounds; i += 1) {
      const pip = this.add
        .rectangle(520 + i * 16, 61, 11, 8, 0x334155)
        .setStrokeStyle(1, 0x64748b)
        .setDepth(6);
      this.roundPips.push(pip);
    }

    this.rodsGraphics = this.add.graphics().setDepth(7);

    // Numeric equation readouts right under the traditional Counting Rod glyphs
    this.leftNumText = this.add
      .text(196, 108, '12', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(0.5)
      .setDepth(7);

    this.operatorText = this.add
      .text(282, 88, '+', {
        fontFamily: 'monospace',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#7dd3fc',
      })
      .setOrigin(0.5)
      .setDepth(7);

    this.rightNumText = this.add
      .text(368, 108, '15', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(0.5)
      .setDepth(7);

    this.equalsText = this.add
      .text(448, 88, '=', {
        fontFamily: 'monospace',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#e5d5b0',
      })
      .setOrigin(0.5)
      .setDepth(7);

    this.answerSlotText = this.add
      .text(516, 88, '?', {
        fontFamily: 'monospace',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#fde047',
      })
      .setOrigin(0.5)
      .setDepth(7);
  }

  private createSuanpanFrame(): void {
    const centerX = FRAME_X + FRAME_W / 2;
    const centerY = FRAME_Y + FRAME_H / 2;

    // Outer 16-bit carved wooden Suanpan frame & recessed parchment interior
    createPixelPanelGraphics(this, centerX, centerY, FRAME_W, FRAME_H, 'wood', {
      withShadow: false,
    }).setDepth(5);
    this.add
      .rectangle(centerX, centerY, FRAME_W - 18, FRAME_H - 18, 0xfef3c7)
      .setStrokeStyle(1.5, 0x78350f)
      .setDepth(6);

    // Central horizontal divider beam (Liang)
    this.add
      .rectangle(centerX, BEAM_Y, FRAME_W - 14, 10, 0x78350f)
      .setStrokeStyle(1, 0xf4c95d)
      .setDepth(9);

    this.columns = {};
    const specs: readonly { col: AbacusColumn; x: number }[] = [
      { col: 'tens', x: TENS_COL_X },
      { col: 'ones', x: ONES_COL_X },
    ];

    for (const spec of specs) {
      // Active column highlight box
      const highlightBox = this.add
        .rectangle(spec.x, centerY, 108, FRAME_H - 22, 0x38bdf8, 0.12)
        .setStrokeStyle(2, 0x0284c7)
        .setDepth(7);

      // Vertical wooden rod
      this.add
        .rectangle(spec.x, centerY, 6, FRAME_H - 22, 0x92400e)
        .setDepth(8);

      // Upper Deck (Heaven Beads — 2 classic 16-bit faceted beads, lower one toggles +5)
      const heavenBeads: Phaser.GameObjects.Image[] = [];
      for (let h = 0; h < 2; h += 1) {
        const beadY = h === 0 ? FRAME_Y + 20 : FRAME_Y + 34;
        const bead = this.add
          .image(spec.x, beadY, TEXTURE_KEYS.MG_MATH_BEAD_HEAVEN_IDLE)
          .setDepth(10);
        if (h === 1) {
          bead.setInteractive({ useHandCursor: true });
          bead.on('pointerdown', () => {
            if (this.canInteractNow()) {
              this.state = toggleHeavenBead(this.state, spec.col);
              this.refreshSuanpanVisuals();
            }
          });
        }
        heavenBeads.push(bead);
      }

      // Clickable heaven deck zone for effortless +5 toggle
      const heavenZone = this.add
        .rectangle(spec.x, FRAME_Y + 32, 84, 44, 0xffffff, 0)
        .setInteractive({ useHandCursor: true })
        .setDepth(9);
      heavenZone.on('pointerdown', () => {
        if (this.canInteractNow()) {
          this.state = toggleHeavenBead(this.state, spec.col);
          this.refreshSuanpanVisuals();
        }
      });

      // Lower Deck (Earth Beads — 4 interactive 16-bit faceted amber beads each worth 1)
      const earthBeads: Phaser.GameObjects.Image[] = [];
      for (let e = 0; e < 4; e += 1) {
        const bead = this.add
          .image(spec.x, BEAM_Y + 24 + e * 16, TEXTURE_KEYS.MG_MATH_BEAD_EARTH_IDLE)
          .setInteractive({ useHandCursor: true })
          .setDepth(10);

        const targetCount = (e + 1) as 1 | 2 | 3 | 4;
        bead.on('pointerdown', () => {
          if (!this.canInteractNow()) {
            return;
          }
          const currentDigit =
            spec.col === 'tens' ? this.state.tensDigit : this.state.onesDigit;
          const currentEarth = currentDigit % 5;
          // Clicking the topmost raised bead lowers it by 1; clicking any lower bead raises up to it
          const nextEarth = (
            currentEarth === targetCount ? targetCount - 1 : targetCount
          ) as 0 | 1 | 2 | 3 | 4;
          this.state = setEarthBeads(this.state, nextEarth, spec.col);
          this.refreshSuanpanVisuals();
        });
        earthBeads.push(bead);
      }

      // Column label & live digit on the central beam / lower rim
      const colText = ID_TEXT.mathAbacus.columns[spec.col];
      const headerText = this.add
        .text(spec.x, FRAME_Y + FRAME_H - 9, `${colText.name} (${colText.shortName})`, {
          fontFamily: 'monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#fef08a',
          backgroundColor: '#451a03ee',
          padding: { x: 4, y: 1 },
        })
        .setOrigin(0.5)
        .setDepth(12);

      const digitText = this.add
        .text(spec.x, BEAM_Y, '0', {
          fontFamily: 'monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#fef08a',
        })
        .setOrigin(0.5)
        .setDepth(12);

      this.columns[spec.col] = {
        column: spec.col,
        centerX: spec.x,
        highlightBox,
        heavenBeads,
        earthBeads,
        digitText,
        headerText,
      };
    }
  }

  private createSideControlPanel(): void {
    const panelX = 536;
    this.add
      .rectangle(panelX, 215, 176, 166, 0x162229, 0.94)
      .setStrokeStyle(1.5, 0x4b7780)
      .setDepth(5);

    this.add
      .text(panelX, 145, ID_TEXT.mathAbacus.valueReadout(0).split(':')[0], {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#9bc4b8',
      })
      .setOrigin(0.5)
      .setDepth(6);

    this.valueReadoutDigits = this.add
      .text(panelX, 168, '00', {
        fontFamily: 'monospace',
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#fde047',
      })
      .setOrigin(0.5)
      .setDepth(6);

    // Quick bead adjustment buttons (-1, +1, ±5)
    const makeMicroBtn = (
      x: number,
      y: number,
      w: number,
      h: number,
      label: string,
      fill: number,
      onClick: () => void,
    ): void => {
      const btn = this.add
        .rectangle(x, y, w, h, fill)
        .setStrokeStyle(1.5, 0x7dd3fc)
        .setInteractive({ useHandCursor: true })
        .setDepth(7);
      this.add
        .text(x, y, label, {
          fontFamily: 'monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#ffffff',
        })
        .setOrigin(0.5)
        .setDepth(8);
      btn.on('pointerdown', () => {
        if (this.canInteractNow()) {
          onClick();
        }
      });
    };

    makeMicroBtn(482, 202, 48, 24, ID_TEXT.mathAbacus.minusOneButton, 0x334155, () => {
      this.state = adjustAbacusDigit(this.state, -1);
      this.refreshSuanpanVisuals();
    });
    makeMicroBtn(536, 202, 48, 24, ID_TEXT.mathAbacus.plusOneButton, 0x0f766e, () => {
      this.state = adjustAbacusDigit(this.state, 1);
      this.refreshSuanpanVisuals();
    });
    makeMicroBtn(590, 202, 48, 24, ID_TEXT.mathAbacus.toggleFiveButton, 0x9a3412, () => {
      this.state = toggleHeavenBead(this.state);
      this.refreshSuanpanVisuals();
    });

    // Switch column button
    const switchBtn = this.add
      .rectangle(panelX, 234, 156, 24, 0x1e3a5f)
      .setStrokeStyle(1, 0x38bdf8)
      .setInteractive({ useHandCursor: true })
      .setDepth(7);
    this.add
      .text(panelX, 234, `${ID_TEXT.mathAbacus.switchColumnButton} [←/→]`, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#e0f2fe',
      })
      .setOrigin(0.5)
      .setDepth(8);
    switchBtn.on('pointerdown', () => {
      if (this.canInteractNow()) {
        this.state = toggleAbacusColumn(this.state);
        this.refreshSuanpanVisuals();
      }
    });

    // Submit answer button
    this.submitBtnBg = this.add
      .rectangle(panelX, 272, 156, 34, 0x15803d)
      .setStrokeStyle(2, 0xfacc15)
      .setInteractive({ useHandCursor: true })
      .setDepth(7);
    this.submitBtnText = this.add
      .text(panelX, 272, ID_TEXT.mathAbacus.submitButton(0), {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(8);

    this.submitBtnBg.on('pointerover', () => this.submitBtnBg.setFillStyle(0x16a34a));
    this.submitBtnBg.on('pointerout', () => this.submitBtnBg.setFillStyle(0x15803d));
    this.submitBtnBg.on('pointerdown', () => {
      if (this.canInteractNow()) {
        this.handleSubmitAnswer(this.time.now);
      }
    });
  }

  private createFeedbackAndFooter(): void {
    this.add
      .rectangle(GAME_WIDTH / 2, 321, 608, 22, 0x0f1a20, 0.94)
      .setStrokeStyle(1, 0x3b636e)
      .setDepth(8);

    this.feedbackText = this.add
      .text(GAME_WIDTH / 2, 321, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setOrigin(0.5)
      .setDepth(9);

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 12, ID_TEXT.mathAbacus.controlsHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#cbd5e1',
      })
      .setOrigin(0.5)
      .setDepth(9);
  }

  private createResultOverlay(): void {
    const dim = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x080c12, 0.78)
      .setInteractive();

    const card = createPixelPanelGraphics(
      this,
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      492,
      242,
      'slate',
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

    this.resultCorrectLineText = this.add
      .text(GAME_WIDTH / 2, 116, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#7dd3fc',
      })
      .setOrigin(0.5);

    this.resultScoreLineText = this.add
      .text(GAME_WIDTH / 2, 138, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    this.resultBreakdownText = this.add
      .text(GAME_WIDTH / 2, 160, '', {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#cbd5e1',
      })
      .setOrigin(0.5);

    this.resultDetailText = this.add
      .text(GAME_WIDTH / 2, 194, '', {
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
      .text(GAME_WIDTH / 2 - 96, 244, ID_TEXT.mathAbacus.returnToIslandButton, {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    const retryBtn = this.add
      .rectangle(GAME_WIDTH / 2 + 104, 244, 136, 30, 0x1e3a5f)
      .setStrokeStyle(1.5, 0x7dd3fc)
      .setInteractive({ useHandCursor: true });
    const retryLabel = this.add
      .text(GAME_WIDTH / 2 + 104, 244, ID_TEXT.mathAbacus.playAgainButton, {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#e0f2fe',
      })
      .setOrigin(0.5);

    returnBtn.on('pointerdown', () => this.completeAndExit());
    retryBtn.on('pointerdown', () => this.start(this.config));

    const controlsHint = this.add
      .text(GAME_WIDTH / 2, 278, ID_TEXT.mathAbacus.resultControlsHint, {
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
        this.resultCorrectLineText,
        this.resultScoreLineText,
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
    this.rightKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
    this.upKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
    this.downKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN);
    this.aKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.dKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.wKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.sKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    this.spaceKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.enterKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    this.retryKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.R);
  }

  private canInteractNow(): boolean {
    return (
      this.state.status === 'playing' &&
      this.roundPauseUntilTime === 0 &&
      this.time.now >= this.canAcceptInputAfterTime
    );
  }

  // =========================================================================
  // Submission & Visual Updates
  // =========================================================================

  private handleSubmitAnswer(time: number): void {
    const currentQuestion = getCurrentMathRound(this.state);
    const outcome = submitAbacusAnswer(this.state);
    this.state = outcome.state;

    this.tweens.add({
      targets: this.submitBtnBg,
      scaleX: 0.94,
      scaleY: 0.94,
      duration: 80,
      yoyo: true,
    });

    this.revealQuestion = currentQuestion;
    this.revealExpectedAnswer = outcome.expectedAnswer;

    if (outcome.outcome === 'correct') {
      this.feedbackText
        .setText(ID_TEXT.mathAbacus.feedbackCorrect(outcome.points, outcome.speedBonus))
        .setColor('#6ee7b7');
      this.roundPauseUntilTime = time + 820;
    } else {
      this.feedbackText
        .setText(
          ID_TEXT.mathAbacus.feedbackWrong(
            outcome.submittedValue,
            outcome.expectedAnswer,
          ),
        )
        .setColor('#f87171');
      this.roundPauseUntilTime = time + 1100;
    }

    this.refreshAllVisuals();
  }

  private drawCountingRodDigit(
    g: Phaser.GameObjects.Graphics,
    digit: number,
    centerX: number,
    topY: number,
  ): void {
    const visual = decomposeDigitToCountingRods(digit);
    const rodColor = 0xf4c95d;
    const rodOutline = 0x78350f;

    // Subtle dark tray backing per digit
    g.fillStyle(0x14100b, 0.8);
    g.fillRoundedRect(centerX - 16, topY - 2, 32, 30, 3);

    if (visual.digit === 0) {
      // Traditional Chou Suan empty space indicator (hollow circle)
      g.lineStyle(1.5, 0x94a3b8, 0.85);
      g.strokeCircle(centerX, topY + 13, 6);
      return;
    }

    // Horizontal five-bar on top if digit >= 5
    if (visual.hasFiveBar) {
      g.fillStyle(rodOutline, 1);
      g.fillRect(centerX - 12, topY + 2, 24, 5);
      g.fillStyle(0xf97316, 1);
      g.fillRect(centerX - 11, topY + 3, 22, 3);
    }

    // Vertical unit rods (1..4) underneath
    const unitTop = visual.hasFiveBar ? topY + 10 : topY + 4;
    const unitHeight = visual.hasFiveBar ? 15 : 21;
    const spacing = 6;
    const startX = centerX - ((visual.unitRods - 1) * spacing) / 2;

    for (let r = 0; r < visual.unitRods; r += 1) {
      const rx = Math.round(startX + r * spacing);
      g.fillStyle(rodOutline, 1);
      g.fillRect(rx - 2, unitTop, 4, unitHeight);
      g.fillStyle(rodColor, 1);
      g.fillRect(rx - 1, unitTop + 1, 2, unitHeight - 2);
    }
  }

  private drawCountingRodNumber(
    g: Phaser.GameObjects.Graphics,
    value: number,
    centerX: number,
    topY: number,
  ): void {
    if (value >= 10) {
      const tens = Math.floor(value / 10);
      const ones = value % 10;
      this.drawCountingRodDigit(g, tens, centerX - 20, topY);
      this.drawCountingRodDigit(g, ones, centerX + 20, topY);
    } else {
      this.drawCountingRodDigit(g, value, centerX, topY);
    }
  }

  private refreshQuestionAndRods(): void {
    const question = this.revealQuestion ?? getCurrentMathRound(this.state);
    this.rodsGraphics.clear();

    if (!question) {
      return;
    }

    this.drawCountingRodNumber(this.rodsGraphics, question.leftOperand, 196, 68);
    this.drawCountingRodNumber(this.rodsGraphics, question.rightOperand, 368, 68);

    this.leftNumText.setText(String(question.leftOperand));
    this.operatorText.setText(question.operator);
    this.rightNumText.setText(String(question.rightOperand));
    this.equalsText.setText('=');

    if (this.revealExpectedAnswer !== null) {
      this.answerSlotText
        .setText(String(this.revealExpectedAnswer))
        .setColor('#6ee7b7');
    } else {
      this.answerSlotText.setText('?').setColor('#fde047');
    }
  }

  private refreshSuanpanVisuals(): void {
    // During post-answer reveal, briefly show the expected Suanpan bead configuration
    const previewBreakdown =
      this.revealExpectedAnswer !== null
        ? decomposeNumberToSuanpan(this.revealExpectedAnswer)
        : null;

    const tensDigit = previewBreakdown ? previewBreakdown.tens.digit : this.state.tensDigit;
    const onesDigit = previewBreakdown ? previewBreakdown.ones.digit : this.state.onesDigit;
    const totalValue = previewBreakdown
      ? previewBreakdown.value
      : getCurrentAbacusValue(this.state);

    const colSpecs: readonly { col: AbacusColumn; digit: number }[] = [
      { col: 'tens', digit: tensDigit },
      { col: 'ones', digit: onesDigit },
    ];

    for (const spec of colSpecs) {
      const visual = this.columns[spec.col];
      if (!visual) {
        continue;
      }
      const beads = decomposeDigitToSuanpan(spec.digit);
      const isActive =
        this.revealExpectedAnswer === null && this.state.activeColumn === spec.col;

      visual.highlightBox
        .setFillStyle(isActive ? 0x38bdf8 : 0x78350f, isActive ? 0.16 : 0.04)
        .setStrokeStyle(isActive ? 2.5 : 1, isActive ? 0x0284c7 : 0xd6b888);

      visual.headerText.setColor(isActive ? '#7dd3fc' : '#e5d5b0');
      visual.digitText.setText(String(beads.digit));

      // Heaven beads: bead[0] stays resting at top; bead[1] slides down toward beam when active (worth 5)
      const upperRest = visual.heavenBeads[0];
      const upperActive = visual.heavenBeads[1];
      if (upperRest) {
        upperRest
          .setPosition(visual.centerX, FRAME_Y + 18)
          .setTexture(TEXTURE_KEYS.MG_MATH_BEAD_HEAVEN_IDLE);
      }
      if (upperActive) {
        const activeY = beads.heavenBeads === 1 ? BEAM_Y - 14 : FRAME_Y + 34;
        upperActive
          .setPosition(visual.centerX, activeY)
          .setTexture(
            beads.heavenBeads === 1
              ? TEXTURE_KEYS.MG_MATH_BEAD_HEAVEN_ACTIVE
              : TEXTURE_KEYS.MG_MATH_BEAD_HEAVEN_IDLE,
          );
      }

      // Earth beads (4 interactive beads): first `beads.earthBeads` push up tightly against the beam
      for (let i = 0; i < visual.earthBeads.length; i += 1) {
        const bead = visual.earthBeads[i];
        const raised = i < beads.earthBeads;
        const targetY = raised
          ? BEAM_Y + 14 + i * 14
          : FRAME_Y + FRAME_H - 28 - (3 - i) * 14;
        bead
          .setPosition(visual.centerX, targetY)
          .setTexture(
            raised
              ? TEXTURE_KEYS.MG_MATH_BEAD_EARTH_ACTIVE
              : TEXTURE_KEYS.MG_MATH_BEAD_EARTH_IDLE,
          );
      }
    }

    const padded = String(totalValue).padStart(2, '0');
    this.valueReadoutDigits
      .setText(padded)
      .setColor(this.revealExpectedAnswer !== null ? '#6ee7b7' : '#fde047');
    this.submitBtnText.setText(ID_TEXT.mathAbacus.submitButton(totalValue));
  }

  private updateTimerHud(): void {
    const secText = (Math.max(0, this.state.roundRemainingMs) / 1000).toFixed(1);
    const ratio = Phaser.Math.Clamp(
      this.state.roundRemainingMs / MATH_ABACUS_CONFIG.roundTimeLimitMs,
      0,
      1,
    );
    const timerColor =
      ratio > 0.45 ? 0x34d399 : ratio > 0.22 ? 0xfacc15 : 0xf87171;
    const timerHex =
      ratio > 0.45 ? '#6ee7b7' : ratio > 0.22 ? '#fde047' : '#f87171';

    this.timerText.setText(ID_TEXT.mathAbacus.timerLabel(secText)).setColor(timerHex);
    this.timerFillRect.setScale(ratio, 1).setFillStyle(timerColor);
  }

  private refreshAllVisuals(): void {
    const shownRound = Math.min(this.state.roundIndex + 1, this.state.rounds.length);
    this.roundCounterText.setText(
      ID_TEXT.mathAbacus.roundCounter(shownRound, this.state.rounds.length),
    );
    this.correctText.setText(
      ID_TEXT.mathAbacus.correctLabel(this.state.correctCount, this.state.rounds.length),
    );
    this.streakText.setText(
      this.state.streak >= 2 ? ID_TEXT.mathAbacus.streakLabel(this.state.streak) : '',
    );
    this.scoreText.setText(ID_TEXT.mathAbacus.scoreLabel(this.state.score));

    // Update 6 round pips
    this.roundPips.forEach((pip, idx) => {
      const rec = this.state.records[idx];
      if (rec) {
        if (rec.outcome === 'correct') {
          pip.setFillStyle(0x10b981).setStrokeStyle(1, 0xa7f3d0);
        } else {
          pip.setFillStyle(0xef4444).setStrokeStyle(1, 0xfecaca);
        }
      } else if (idx === this.state.roundIndex && this.state.status === 'playing') {
        pip.setFillStyle(0xfacc15).setStrokeStyle(1.5, 0xffffff);
      } else {
        pip.setFillStyle(0x334155).setStrokeStyle(1, 0x64748b);
      }
    });

    this.updateTimerHud();
    this.refreshQuestionAndRods();
    this.refreshSuanpanVisuals();
  }

  // =========================================================================
  // Match Completion & Result Screen
  // =========================================================================

  private finishMatch(): void {
    const matchResult = evaluateMathAbacusMatch(this.state);
    this.finalResult = matchResult;
    this.resultAcceptInputAfterTime = this.time.now + 400;

    // Persist immediately so bonus badge survives refresh on results screen
    const store = getProgressStore(this);
    store.recordMiniGameResult(matchResult);
    this.game.events.emit(GAME_EVENTS.PROGRESS_UPDATED);
    getAudioManager(this).playSfx(matchResult.won ? 'win' : 'lose');

    this.resultHeadingText
      .setText(
        matchResult.won
          ? ID_TEXT.mathAbacus.resultHeadingWin
          : ID_TEXT.mathAbacus.resultHeadingLose,
      )
      .setColor(matchResult.won ? '#fde68a' : NAGA_PALETTE.dangerText);

    this.resultCorrectLineText.setText(
      ID_TEXT.mathAbacus.resultCorrectLine(
        this.state.correctCount,
        this.state.rounds.length,
        MATH_ABACUS_CONFIG.passingCorrectCount,
      ),
    );
    this.resultScoreLineText.setText(
      ID_TEXT.mathAbacus.resultScoreLine(
        matchResult.score,
        matchResult.maxScore,
        MATH_ABACUS_CONFIG.passingScore,
      ),
    );
    this.resultBreakdownText.setText(
      ID_TEXT.mathAbacus.resultBreakdown(
        this.state.correctCount,
        this.state.wrongCount,
        this.state.timeoutCount,
        this.state.totalSpeedBonus,
      ),
    );
    this.resultDetailText.setText(
      matchResult.won
        ? ID_TEXT.mathAbacus.resultWinDetail
        : ID_TEXT.mathAbacus.resultLoseDetail,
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
