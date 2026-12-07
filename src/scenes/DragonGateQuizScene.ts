import Phaser from 'phaser';
import {
  GAME_WIDTH,
  NAGA_PALETTE,
  SCENE_KEYS,
  TILE_SIZE,
} from '../game/config.js';
import { DRAGON_GATE_RETURN_TILE } from '../game/dragonGate.js';
import {
  DRAGON_GATE_QUIZ_SPECS,
  DRAGON_GATE_QUIZ_TOTAL,
  advanceDragonGateQuiz,
  createDragonGateQuizState,
  isDragonGateQuizPassed,
  submitDragonGateQuizAnswer,
  type DragonGateQuizState,
} from '../game/dragonGateQuiz.js';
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
import { ID_TEXT } from '../i18n/id.js';
import type { IslandSceneData } from './IslandScene.js';

interface QuizOptionButton {
  readonly bg: Phaser.GameObjects.Rectangle;
  readonly label: Phaser.GameObjects.Text;
}

export class DragonGateQuizScene extends Phaser.Scene {
  private quizState: DragonGateQuizState = createDragonGateQuizState();
  private focusedOptionIndex: 0 | 1 | 2 | 3 = 0;
  private resultSelectedBtn: 0 | 1 = 0;
  private inputReadyAfter = 0;

  // Stage actors
  private xiaoLiSprite!: Phaser.GameObjects.Sprite;
  private rivalNatanSprite!: Phaser.GameObjects.Sprite;
  private progressPillText!: Phaser.GameObjects.Text;

  // Question & Options UI
  private questionGroup!: Phaser.GameObjects.Container;
  private promptText!: Phaser.GameObjects.Text;
  private optionButtons: QuizOptionButton[] = [];
  private hintBarText!: Phaser.GameObjects.Text;
  private feedbackContainer!: Phaser.GameObjects.Container;
  private feedbackBg!: Phaser.GameObjects.Rectangle;
  private feedbackTitleText!: Phaser.GameObjects.Text;
  private feedbackBodyText!: Phaser.GameObjects.Text;
  private nextBtnBg!: Phaser.GameObjects.Rectangle;
  private nextBtnText!: Phaser.GameObjects.Text;

  // Result UI (Pass / Fail)
  private resultContainer!: Phaser.GameObjects.Container;
  private resultHeadingText!: Phaser.GameObjects.Text;
  private resultScoreText!: Phaser.GameObjects.Text;
  private resultDialogueText!: Phaser.GameObjects.Text;
  private resultPrimaryBg!: Phaser.GameObjects.Rectangle;
  private resultPrimaryText!: Phaser.GameObjects.Text;
  private resultSecondaryBg!: Phaser.GameObjects.Rectangle;
  private resultSecondaryText!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENE_KEYS.DRAGON_GATE_QUIZ);
  }

  public init(): void {
    this.quizState = createDragonGateQuizState();
    this.focusedOptionIndex = 0;
    this.resultSelectedBtn = 0;
    this.inputReadyAfter = 0;
    this.optionButtons = [];
  }

  public create(): void {
    this.cameras.main.roundPixels = true;

    if (this.scene.isActive(SCENE_KEYS.HUD)) {
      this.scene.stop(SCENE_KEYS.HUD);
    }
    this.scene.bringToTop(SCENE_KEYS.DRAGON_GATE_QUIZ);

    getAudioManager(this).playBgm('minigame');

    this.drawCeremonialArena();
    this.createQuizPanelUi();
    this.createResultUi();
    this.setupInputs();
    this.renderCurrentQuestion();
  }

  // =========================================================================
  // 16-bit Dragon Gate Confrontation Backdrop (Xiao Li vs Rival Natan)
  // =========================================================================

  private drawCeremonialArena(): void {
    const cx = GAME_WIDTH / 2;

    // Stepped 16-bit dawn-dusk sky above the Kuil-Akademi terrace
    const sky = this.add.graphics().setDepth(0);
    const bands: readonly { readonly y: number; readonly h: number; readonly col: number }[] = [
      { y: 0, h: 26, col: 0x162238 },
      { y: 26, h: 24, col: 0x243b5c },
      { y: 50, h: 24, col: 0x4b5c7a },
      { y: 74, h: 26, col: 0x8a6d4f },
      { y: 100, h: 260, col: 0x0e1d26 },
    ];
    for (const band of bands) {
      sky.fillStyle(band.col, 1);
      sky.fillRect(0, band.y, GAME_WIDTH, band.h);
    }

    // Glowing Dragon Gate centerpiece between Xiao Li and Rival Natan
    const gate = this.add
      .sprite(cx, 54, SHEET_KEYS.DRAGON_GATE_OPEN, 0)
      .setScale(1.15)
      .setDepth(2);
    if (this.anims.exists(ANIM_KEYS.DRAGON_GATE_OPEN_FLOW)) {
      gate.play(ANIM_KEYS.DRAGON_GATE_OPEN_FLOW);
    }

    // Xiao Li (left) with clear floating nametag
    const store = getProgressStore(this);
    const isDragon = store.getActiveForm() === 'dragon';
    const xiaoSheet = isDragon ? SHEET_KEYS.XIAO_LI_DRAGON : SHEET_KEYS.XIAO_LI_KOI;
    const xiaoAnim = isDragon
      ? ANIM_KEYS.XIAO_LI_DRAGON_IDLE_SIDE
      : ANIM_KEYS.XIAO_LI_KOI_IDLE_SIDE;

    this.xiaoLiSprite = this.add
      .sprite(126, 74, xiaoSheet, 0)
      .setScale(1.45)
      .setDepth(5);
    if (this.anims.exists(xiaoAnim)) {
      this.xiaoLiSprite.play(xiaoAnim);
    }
    this.add
      .text(126, 44, ID_TEXT.dragonGateQuiz.xiaoLiTag, {
        fontFamily: 'monospace',
        fontSize: '9.5px',
        fontStyle: 'bold',
        color: '#a7f3d0',
        backgroundColor: '#064e3bf0',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(8);

    // Rival Natan (right) with clear floating nametag
    this.rivalNatanSprite = this.add
      .sprite(514, 74, SHEET_KEYS.RIVAL_NATAN, 0)
      .setScale(1.45)
      .setFlipX(true)
      .setDepth(5);
    if (this.anims.exists(ANIM_KEYS.RIVAL_NATAN_IDLE)) {
      this.rivalNatanSprite.play(ANIM_KEYS.RIVAL_NATAN_IDLE);
    }
    this.add
      .text(514, 44, ID_TEXT.dragonGateQuiz.natanTag, {
        fontFamily: 'monospace',
        fontSize: '9.5px',
        fontStyle: 'bold',
        color: '#fca5a5',
        backgroundColor: '#450a0af0',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(8);

    // Top-left title badge
    createPixelPanelGraphics(this, 166, 17, 312, 24, 'wood', {
      alpha: 0.94,
      withShadow: false,
    }).setDepth(10);
    this.add
      .text(18, 17, `✦ ${ID_TEXT.dragonGateQuiz.sceneTitle}`, {
        fontFamily: 'monospace',
        fontSize: '9.5px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(0, 0.5)
      .setDepth(11);

    // Top-right question counter & live score pill
    createPixelPanelGraphics(this, 514, 17, 234, 24, 'scroll', {
      alpha: 0.94,
      withShadow: false,
    }).setDepth(10);
    this.progressPillText = this.add
      .text(514, 17, '', {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#5eead4',
      })
      .setOrigin(0.5)
      .setDepth(11);
  }

  // =========================================================================
  // Interactive 5-Question Multiple-Choice Quiz Panel (Mouse + Keys 1..4)
  // =========================================================================

  private createQuizPanelUi(): void {
    const cx = GAME_WIDTH / 2;
    const panelY = 228;
    const panelW = 596;
    const panelH = 248;
    const leftEdge = cx - panelW / 2;
    const topEdge = panelY - panelH / 2;

    // Backdrop gelap semi-transparan di belakang modal kuis agar seluruh teks kontras & tidak terpotong
    this.add
      .rectangle(cx, panelY, GAME_WIDTH, 260, 0x050b10, 0.56)
      .setDepth(9010);

    // Shared scroll frame behind both Question UI and Result UI
    createPixelPanelGraphics(this, cx, panelY, panelW, panelH, 'scroll', {
      alpha: 0.99,
      withRollers: true,
      withShadow: true,
    }).setDepth(9015);

    const elements: Phaser.GameObjects.GameObject[] = [];

    // Question prompt box
    const promptBox = this.add
      .rectangle(cx, topEdge + 31, panelW - 28, 44, 0x10222b, 0.96)
      .setStrokeStyle(1.5, 0xe6b84c);
    this.promptText = this.add
      .text(leftEdge + 22, topEdge + 31, '', {
        fontFamily: 'monospace',
        fontSize: '9.5px',
        fontStyle: 'bold',
        color: '#fef08a',
        wordWrap: { width: panelW - 44 },
        lineSpacing: 2,
      })
      .setOrigin(0, 0.5);
    elements.push(promptBox, this.promptText);

    // 4 clickable multiple-choice buttons (keys 1..4 or mouse)
    this.optionButtons = [];
    for (let idx = 0; idx < 4; idx += 1) {
      const optY = topEdge + 74 + idx * 33;
      const bg = this.add
        .rectangle(cx, optY, panelW - 28, 29, 0x162f3a, 0.96)
        .setStrokeStyle(1.5, 0x4b7780)
        .setInteractive({ useHandCursor: true });
      const label = this.add
        .text(leftEdge + 24, optY, '', {
          fontFamily: 'monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#f8fafc',
          wordWrap: { width: panelW - 48 },
          lineSpacing: 1.5,
        })
        .setOrigin(0, 0.5);

      const choiceIdx = idx as 0 | 1 | 2 | 3;
      bg.on('pointerover', () => {
        if (this.quizState.phase !== 'question') {
          return;
        }
        this.focusedOptionIndex = choiceIdx;
        this.renderOptionHighlight();
      });
      bg.on('pointerdown', () => {
        if (this.quizState.phase !== 'question') {
          return;
        }
        this.handleSubmitChoice(choiceIdx);
      });

      this.optionButtons.push({ bg, label });
      elements.push(bg, label);
    }

    // Bottom hint bar (visible during question phase)
    this.hintBarText = this.add
      .text(cx, topEdge + panelH - 22, ID_TEXT.dragonGateQuiz.controlsHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#9bc4b8',
      })
      .setOrigin(0.5);
    elements.push(this.hintBarText);

    // Short feedback box + Next Question button (visible during feedback phase)
    const fbY = topEdge + panelH - 27;
    this.feedbackBg = this.add
      .rectangle(leftEdge + 216, fbY, 404, 42, 0x10332b, 0.98)
      .setStrokeStyle(1.5, 0x5eead4);
    this.feedbackTitleText = this.add.text(leftEdge + 22, fbY - 17, '', {
      fontFamily: 'monospace',
      fontSize: '9.5px',
      fontStyle: 'bold',
      color: '#a7f3d0',
    });
    this.feedbackBodyText = this.add.text(leftEdge + 22, fbY - 4, '', {
      fontFamily: 'monospace',
      fontSize: '8.5px',
      color: '#f8fafc',
      wordWrap: { width: 388 },
      lineSpacing: 1.5,
    });

    this.nextBtnBg = this.add
      .rectangle(leftEdge + panelW - 92, fbY, 156, 32, 0x26896d)
      .setStrokeStyle(2, 0xfef08a)
      .setInteractive({ useHandCursor: true });
    this.nextBtnText = this.add
      .text(leftEdge + panelW - 92, fbY, ID_TEXT.dragonGateQuiz.nextQuestionButton, {
        fontFamily: 'monospace',
        fontSize: '9.5px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    this.nextBtnBg.on('pointerover', () => this.nextBtnBg.setFillStyle(0x2ca07e));
    this.nextBtnBg.on('pointerout', () => this.nextBtnBg.setFillStyle(0x26896d));
    this.nextBtnBg.on('pointerdown', () => {
      if (this.quizState.phase === 'feedback') {
        this.handleAdvanceFromFeedback();
      }
    });

    this.feedbackContainer = this.add
      .container(0, 0, [
        this.feedbackBg,
        this.feedbackTitleText,
        this.feedbackBodyText,
        this.nextBtnBg,
        this.nextBtnText,
      ])
      .setVisible(false);
    elements.push(this.feedbackContainer);

    this.questionGroup = this.add.container(0, 0, elements).setDepth(9020);
  }

  // =========================================================================
  // Quiz Result Panel (Pass >= 3 vs Fail < 3 + Retry Button + BossDuel Hook)
  // =========================================================================

  private createResultUi(): void {
    const cx = GAME_WIDTH / 2;
    const panelY = 228;
    const panelW = 596;
    const panelH = 248;
    const leftEdge = cx - panelW / 2;
    const topEdge = panelY - panelH / 2;

    this.resultHeadingText = this.add
      .text(cx, topEdge + 26, '', {
        fontFamily: 'monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fef08a',
        stroke: '#291506',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    this.resultScoreText = this.add
      .text(cx, topEdge + 49, '', {
        fontFamily: 'monospace',
        fontSize: '10.5px',
        fontStyle: 'bold',
        color: '#5eead4',
      })
      .setOrigin(0.5);

    // Dialogue box showing Rival Natan's reaction (mocking on fail, shocked defeat on pass)
    const dialogueBox = this.add
      .rectangle(cx, topEdge + 124, panelW - 36, 112, 0x161724, 0.96)
      .setStrokeStyle(1.5, 0xef4444);
    const natanPortraitBg = this.add
      .rectangle(leftEdge + 54, topEdge + 124, 52, 52, 0x2d1115)
      .setStrokeStyle(1.5, 0xef4444);
    const natanPortrait = this.add
      .image(leftEdge + 54, topEdge + 124, TEXTURE_KEYS.RIVAL_NATAN)
      .setScale(1.3);
    const natanSpeaker = this.add.text(
      leftEdge + 92,
      topEdge + 79,
      ID_TEXT.story.rivalNatanGate.speakerHeader,
      {
        fontFamily: 'monospace',
        fontSize: '10.5px',
        fontStyle: 'bold',
        color: '#fca5a5',
      },
    );
    this.resultDialogueText = this.add.text(leftEdge + 92, topEdge + 98, '', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#fffbeb',
      wordWrap: { width: panelW - 122 },
      lineSpacing: 3,
    });

    // Bottom buttons
    const btnY = topEdge + panelH - 32;
    this.resultPrimaryBg = this.add
      .rectangle(cx - 104, btnY, 204, 30, 0x26896d)
      .setStrokeStyle(2, 0xfef08a)
      .setInteractive({ useHandCursor: true });
    this.resultPrimaryText = this.add
      .text(cx - 104, btnY, '', {
        fontFamily: 'monospace',
        fontSize: '10.5px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    this.resultSecondaryBg = this.add
      .rectangle(cx + 114, btnY, 174, 30, 0x5c3114)
      .setStrokeStyle(1.5, 0xdca454)
      .setInteractive({ useHandCursor: true });
    this.resultSecondaryText = this.add
      .text(cx + 114, btnY, ID_TEXT.dragonGateQuiz.backToIslandButton, {
        fontFamily: 'monospace',
        fontSize: '10.5px',
        fontStyle: 'bold',
        color: '#f5e6ca',
      })
      .setOrigin(0.5);

    this.resultPrimaryBg.on('pointerover', () => {
      this.resultSelectedBtn = 0;
      this.renderResultButtons();
    });
    this.resultPrimaryBg.on('pointerdown', () => this.activateResultPrimary());

    this.resultSecondaryBg.on('pointerover', () => {
      this.resultSelectedBtn = 1;
      this.renderResultButtons();
    });
    this.resultSecondaryBg.on('pointerdown', () => this.returnToIsland());

    this.resultContainer = this.add
      .container(0, 0, [
        this.resultHeadingText,
        this.resultScoreText,
        dialogueBox,
        natanPortraitBg,
        natanPortrait,
        natanSpeaker,
        this.resultDialogueText,
        this.resultPrimaryBg,
        this.resultPrimaryText,
        this.resultSecondaryBg,
        this.resultSecondaryText,
      ])
      .setDepth(9022)
      .setVisible(false);
  }

  // =========================================================================
  // Rendering & State Transitions
  // =========================================================================

  private renderCurrentQuestion(): void {
    const spec = DRAGON_GATE_QUIZ_SPECS[this.quizState.currentIndex];
    if (!spec) {
      return;
    }
    const qText = ID_TEXT.dragonGateQuiz.questions[spec.id];

    this.progressPillText.setText(
      `${ID_TEXT.dragonGateQuiz.questionCounter(
        this.quizState.currentIndex + 1,
        DRAGON_GATE_QUIZ_TOTAL,
      )} • ${ID_TEXT.dragonGateQuiz.scoreBadge(
        this.quizState.score,
        DRAGON_GATE_QUIZ_TOTAL,
      )}`,
    );

    this.questionGroup.setVisible(true);
    this.resultContainer.setVisible(false);
    this.feedbackContainer.setVisible(false);
    this.hintBarText.setVisible(true);

    this.promptText.setText(qText.prompt);
    this.optionButtons.forEach((btn, idx) => {
      btn.label.setText(qText.options[idx] ?? '');
    });

    this.focusedOptionIndex = 0;
    this.inputReadyAfter = this.time.now + 140;
    this.renderOptionHighlight();
  }

  private renderOptionHighlight(): void {
    const spec = DRAGON_GATE_QUIZ_SPECS[this.quizState.currentIndex];
    this.optionButtons.forEach((btn, idx) => {
      if (this.quizState.phase === 'feedback' && spec) {
        const isCorrect = idx === spec.correctIndex;
        const isChosen = idx === this.quizState.lastChosenIndex;
        if (isCorrect) {
          btn.bg.setFillStyle(0x14533f, 0.98).setStrokeStyle(2, 0x5eead4);
          btn.label.setColor('#ffffff');
        } else if (isChosen) {
          btn.bg.setFillStyle(0x52191c, 0.98).setStrokeStyle(2, 0xf87171);
          btn.label.setColor('#fecaca');
        } else {
          btn.bg.setFillStyle(0x132028, 0.9).setStrokeStyle(1, 0x2d434e);
          btn.label.setColor('#64748b');
        }
        return;
      }

      const focused = idx === this.focusedOptionIndex;
      btn.bg
        .setFillStyle(focused ? 0x204d5c : 0x162f3a, 0.96)
        .setStrokeStyle(focused ? 2 : 1, focused ? NAGA_PALETTE.goldAccent : 0x4b7780);
      btn.label.setColor(focused ? '#fffbeb' : '#cbd5e1');
    });
  }

  private handleSubmitChoice(choiceIndex: 0 | 1 | 2 | 3): void {
    if (this.quizState.phase !== 'question' || this.time.now < this.inputReadyAfter) {
      return;
    }

    const spec = DRAGON_GATE_QUIZ_SPECS[this.quizState.currentIndex];
    if (!spec) {
      return;
    }
    const qText = ID_TEXT.dragonGateQuiz.questions[spec.id];
    this.focusedOptionIndex = choiceIndex;
    this.quizState = submitDragonGateQuizAnswer(this.quizState, choiceIndex);

    const correct = this.quizState.lastAnswerCorrect === true;
    const audio = getAudioManager(this);
    audio.unlock();
    audio.playSfx(correct ? 'collect' : 'lose');

    // Subtle visual jolt on Xiao Li (answer right) or Rival Natan (answer wrong)
    const targetActor = correct ? this.xiaoLiSprite : this.rivalNatanSprite;
    this.tweens.add({
      targets: targetActor,
      y: 66,
      duration: 140,
      yoyo: true,
      ease: 'Quad.easeOut',
    });

    this.progressPillText.setText(
      `${ID_TEXT.dragonGateQuiz.questionCounter(
        this.quizState.currentIndex + 1,
        DRAGON_GATE_QUIZ_TOTAL,
      )} • ${ID_TEXT.dragonGateQuiz.scoreBadge(
        this.quizState.score,
        DRAGON_GATE_QUIZ_TOTAL,
      )}`,
    );

    this.hintBarText.setVisible(false);
    this.feedbackContainer.setVisible(true);
    this.feedbackBg
      .setFillStyle(correct ? 0x10382e : 0x3b1a1c, 0.98)
      .setStrokeStyle(2, correct ? 0x5eead4 : 0xf87171);
    this.feedbackTitleText
      .setText(
        correct
          ? ID_TEXT.dragonGateQuiz.feedbackCorrectTitle
          : ID_TEXT.dragonGateQuiz.feedbackWrongTitle,
      )
      .setColor(correct ? '#a7f3d0' : '#fca5a5');
    this.feedbackBodyText.setText(
      correct ? qText.correctFeedback : qText.wrongFeedback,
    );

    const isLastQuestion =
      this.quizState.currentIndex >= DRAGON_GATE_QUIZ_SPECS.length - 1;
    this.nextBtnText.setText(
      isLastQuestion
        ? ID_TEXT.dragonGateQuiz.seeResultButton
        : ID_TEXT.dragonGateQuiz.nextQuestionButton,
    );

    this.inputReadyAfter = this.time.now + 180;
    this.renderOptionHighlight();
  }

  private handleAdvanceFromFeedback(): void {
    if (this.quizState.phase !== 'feedback' || this.time.now < this.inputReadyAfter) {
      return;
    }
    getAudioManager(this).playSfx('menu_click');
    this.quizState = advanceDragonGateQuiz(this.quizState);

    if (this.quizState.phase === 'result') {
      this.showResultPhase();
    } else {
      this.renderCurrentQuestion();
    }
  }

  private showResultPhase(): void {
    const score = this.quizState.score;
    const passed = isDragonGateQuizPassed(score);
    const store = getProgressStore(this);
    const audio = getAudioManager(this);

    // WAJIB: Simpan skor jawaban benar ke Phaser Registry ('quizScore')
    this.registry.set(REGISTRY_KEYS.QUIZ_SCORE, score);
    store.recordQuizScore(score);

    this.questionGroup.setVisible(false);
    this.resultContainer.setVisible(true);
    this.resultSelectedBtn = 0;
    this.inputReadyAfter = this.time.now + 200;

    if (passed) {
      store.markStoryStepCompleted('dragon_gate_quiz');
      this.game.events.emit(GAME_EVENTS.PROGRESS_UPDATED);
      audio.playSfx('win');

      this.resultHeadingText
        .setText(`✦ ${ID_TEXT.dragonGateQuiz.passHeading} ✦`)
        .setColor('#fef08a');
      this.resultScoreText
        .setText(
          ID_TEXT.dragonGateQuiz.passScoreLine(score, DRAGON_GATE_QUIZ_TOTAL),
        )
        .setColor('#5eead4');
      this.resultDialogueText.setText(
        ID_TEXT.dragonGateQuiz.passNatanShockLines.join('\n\n'),
      );
      this.resultPrimaryText.setText(ID_TEXT.dragonGateQuiz.continueToGateButton);
      this.resultSecondaryBg.setVisible(false);
      this.resultSecondaryText.setVisible(false);
      this.resultPrimaryBg.setSize(288, 30).setX(GAME_WIDTH / 2);
      if (this.resultPrimaryBg.input?.hitArea instanceof Phaser.Geom.Rectangle) {
        this.resultPrimaryBg.input.hitArea.setSize(288, 30);
      }
      this.resultPrimaryText.setX(GAME_WIDTH / 2);
    } else {
      audio.playSfx('lose');

      this.resultHeadingText
        .setText(ID_TEXT.dragonGateQuiz.failHeading)
        .setColor('#fca5a5');
      this.resultScoreText
        .setText(
          ID_TEXT.dragonGateQuiz.failScoreLine(score, DRAGON_GATE_QUIZ_TOTAL),
        )
        .setColor('#fde68a');
      this.resultDialogueText.setText(ID_TEXT.dragonGateQuiz.failNatanMock);
      this.resultPrimaryText.setText(ID_TEXT.dragonGateQuiz.retryQuizButton);
      this.resultSecondaryBg.setVisible(true);
      this.resultSecondaryText.setVisible(true);
      this.resultPrimaryBg.setSize(204, 30).setX(GAME_WIDTH / 2 - 104);
      if (this.resultPrimaryBg.input?.hitArea instanceof Phaser.Geom.Rectangle) {
        this.resultPrimaryBg.input.hitArea.setSize(204, 30);
      }
      this.resultPrimaryText.setX(GAME_WIDTH / 2 - 104);
    }

    this.renderResultButtons();
  }

  private renderResultButtons(): void {
    const primarySelected = this.resultSelectedBtn === 0;
    const passed = isDragonGateQuizPassed(this.quizState.score);

    this.resultPrimaryBg
      .setFillStyle(
        passed
          ? primarySelected
            ? 0x2ca07e
            : 0x1d5c4c
          : primarySelected
            ? 0xb45309
            : 0x78350f,
      )
      .setStrokeStyle(primarySelected ? 2 : 1, primarySelected ? 0xfef08a : 0x9c6a3c);
    this.resultPrimaryText.setColor(primarySelected ? '#ffffff' : '#e2e8f0');

    this.resultSecondaryBg
      .setFillStyle(!primarySelected ? 0x7c4620 : 0x512b12)
      .setStrokeStyle(!primarySelected ? 2 : 1, !primarySelected ? 0xfef08a : 0x9c6a3c);
    this.resultSecondaryText.setColor(!primarySelected ? '#ffffff' : '#e6d3b3');
  }

  private activateResultPrimary(): void {
    if (this.quizState.phase !== 'result' || this.time.now < this.inputReadyAfter) {
      return;
    }
    getAudioManager(this).playSfx('menu_click');

    const score = this.quizState.score;
    if (isDragonGateQuizPassed(score)) {
      this.proceedAfterQuizVictory(score);
    } else {
      // Ulangi Ujian Kuis dari soal ke-1
      this.quizState = createDragonGateQuizState();
      this.renderCurrentQuestion();
    }
  }

  private proceedAfterQuizVictory(quizScore: number): void {
    // Pastikan skor kuis tetap tersimpan di Phaser Registry sebelum berpindah scene
    this.registry.set(REGISTRY_KEYS.QUIZ_SCORE, quizScore);

    // Transisi langsung setelah Xiao Li lulus Kuis Gerbang Naga & Rival Natan menantang
    // Uji Tanding Kehormatan -> masuk ke BossDuelScene, lalu tamat ke DragonGateEndingScene.
    this.scene.start(SCENE_KEYS.BOSS_DUEL, {
      quizScore,
      rivalId: 'rival_natan',
      nextSceneKey: SCENE_KEYS.DRAGON_GATE_ENDING,
    });
  }

  private returnToIsland(): void {
    getAudioManager(this).playSfx('menu_click');
    const returnX = DRAGON_GATE_RETURN_TILE.col * TILE_SIZE + TILE_SIZE / 2;
    const returnY = DRAGON_GATE_RETURN_TILE.row * TILE_SIZE + TILE_SIZE / 2;
    this.scene.start(SCENE_KEYS.ISLAND, {
      playerX: returnX,
      playerY: returnY,
      returnedFromEnding: true,
    } satisfies IslandSceneData);
  }

  // =========================================================================
  // Keyboard Controls (Angka 1–4, Panah, WASD, Spasi/Enter, Esc, M)
  // =========================================================================

  private setupInputs(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) {
      return;
    }
    const audio = getAudioManager(this);

    const pickDigit = (idx: 0 | 1 | 2 | 3): void => {
      if (this.quizState.phase === 'question') {
        this.handleSubmitChoice(idx);
      }
    };

    keyboard.on('keydown-ONE', () => pickDigit(0));
    keyboard.on('keydown-TWO', () => pickDigit(1));
    keyboard.on('keydown-THREE', () => pickDigit(2));
    keyboard.on('keydown-FOUR', () => pickDigit(3));
    keyboard.on('keydown-NUMPAD_ONE', () => pickDigit(0));
    keyboard.on('keydown-NUMPAD_TWO', () => pickDigit(1));
    keyboard.on('keydown-NUMPAD_THREE', () => pickDigit(2));
    keyboard.on('keydown-NUMPAD_FOUR', () => pickDigit(3));

    const moveVertical = (delta: number): void => {
      if (this.quizState.phase !== 'question') {
        return;
      }
      this.focusedOptionIndex = ((this.focusedOptionIndex + delta + 4) % 4) as
        | 0
        | 1
        | 2
        | 3;
      audio.playSfx('menu_hover');
      this.renderOptionHighlight();
    };

    const moveHorizontal = (): void => {
      if (
        this.quizState.phase === 'result' &&
        !isDragonGateQuizPassed(this.quizState.score)
      ) {
        this.resultSelectedBtn = this.resultSelectedBtn === 0 ? 1 : 0;
        audio.playSfx('menu_hover');
        this.renderResultButtons();
      }
    };

    const confirm = (): void => {
      if (this.quizState.phase === 'question') {
        this.handleSubmitChoice(this.focusedOptionIndex);
      } else if (this.quizState.phase === 'feedback') {
        this.handleAdvanceFromFeedback();
      } else if (this.quizState.phase === 'result') {
        if (this.resultSelectedBtn === 0 || isDragonGateQuizPassed(this.quizState.score)) {
          this.activateResultPrimary();
        } else {
          this.returnToIsland();
        }
      }
    };

    keyboard.on('keydown-UP', () => moveVertical(-1));
    keyboard.on('keydown-W', () => moveVertical(-1));
    keyboard.on('keydown-DOWN', () => moveVertical(1));
    keyboard.on('keydown-S', () => moveVertical(1));
    keyboard.on('keydown-LEFT', moveHorizontal);
    keyboard.on('keydown-A', moveHorizontal);
    keyboard.on('keydown-RIGHT', moveHorizontal);
    keyboard.on('keydown-D', moveHorizontal);
    keyboard.on('keydown-SPACE', confirm);
    keyboard.on('keydown-ENTER', confirm);
    keyboard.on('keydown-ESC', () => {
      if (this.quizState.phase !== 'result' || !isDragonGateQuizPassed(this.quizState.score)) {
        this.returnToIsland();
      }
    });
    keyboard.on('keydown-M', () => {
      audio.toggleMuted();
      if (!audio.isMuted()) {
        audio.playSfx('menu_click');
      }
    });
  }
}
