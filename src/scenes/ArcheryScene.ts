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
import { SHE_VIRTUE_REWARD } from '../game/virtues.js';
import { ID_TEXT } from '../i18n/id.js';
import {
  ARCHERY_CONFIG,
  evaluateArcheryMatch,
  evaluateArrowShot,
  generateNextWind,
  type ArrowShotOutcome,
} from '../minigames/archery/archeryLogic.js';
import type { MiniGame, MiniGameConfig, MiniGameId, MiniGameResult } from '../minigames/types.js';

type ArcheryPhase = 'aiming' | 'flying' | 'feedback' | 'finished';

interface ArcherySceneData {
  readonly config?: MiniGameConfig;
}

interface LeafParticle {
  readonly sprite: Phaser.GameObjects.Image;
  speedFactor: number;
  vy: number;
}

const TARGET_CENTER_X = GAME_WIDTH / 2;
const TARGET_CENTER_Y = 184;
const VISUAL_SCALE = 0.86;
const RETICLE_SWEEP_SPEED = 148; // target units per second

export class ArcheryScene extends Phaser.Scene implements MiniGame {
  public readonly id: MiniGameId = 'she_archery';

  private config!: MiniGameConfig;
  private phase: ArcheryPhase = 'aiming';
  private shots: ArrowShotOutcome[] = [];
  private currentArrowIndex = 0;
  private currentWind = 1;
  private aimX = 0;
  private aimY = 0;
  private aimDirection = 1;
  private canShootAfterTime = 0;
  private finalResult: MiniGameResult | null = null;

  private arrowCounterText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private windValueText!: Phaser.GameObjects.Text;
  private windArrowText!: Phaser.GameObjects.Text;
  private windBars: Phaser.GameObjects.Rectangle[] = [];
  private windFlagGraphics!: Phaser.GameObjects.Graphics;
  private promptText!: Phaser.GameObjects.Text;
  private feedbackText!: Phaser.GameObjects.Text;
  private reflectionText!: Phaser.GameObjects.Text;
  private pipTexts: Phaser.GameObjects.Text[] = [];
  private pipBoxes: Phaser.GameObjects.Rectangle[] = [];

  private reticleContainer!: Phaser.GameObjects.Container;
  private bowSprite!: Phaser.GameObjects.Image;
  private flyingArrow!: Phaser.GameObjects.Image;
  private landedMarkers: Phaser.GameObjects.GameObject[] = [];
  private leaves: LeafParticle[] = [];
  private resultOverlay!: Phaser.GameObjects.Container;
  private resultHeadingText!: Phaser.GameObjects.Text;
  private resultScoreLineText!: Phaser.GameObjects.Text;
  private resultBreakdownText!: Phaser.GameObjects.Text;
  private resultDetailText!: Phaser.GameObjects.Text;

  private spaceKey?: Phaser.Input.Keyboard.Key;
  private enterKey?: Phaser.Input.Keyboard.Key;
  private retryKey?: Phaser.Input.Keyboard.Key;

  constructor() {
    super(SCENE_KEYS.ARCHERY);
  }

  public init(data?: ArcherySceneData): void {
    const store = getProgressStore(this);
    this.config = data?.config ?? {
      miniGameId: 'she_archery',
      virtueReward: SHE_VIRTUE_REWARD,
      onComplete: (res: MiniGameResult) => {
        store.recordMiniGameResult(res);
        this.scene.start(SCENE_KEYS.ISLAND);
      },
    };
  }

  public create(): void {
    this.cameras.main.roundPixels = true;
    this.drawBackground();
    this.drawTarget();
    this.createHud();
    this.createWindVisuals();
    this.createReticleAndArrow();
    this.createResultOverlay();
    this.setupInput();
    bindMiniGameAudio(this, true);

    this.start(this.config);
  }

  public start(config: MiniGameConfig): void {
    this.config = config;
    this.shots = [];
    this.currentArrowIndex = 0;
    this.finalResult = null;
    this.phase = 'aiming';
    this.aimX = -ARCHERY_CONFIG.reticleLimit * 0.5;
    this.aimY = 0;
    this.aimDirection = 1;
    this.canShootAfterTime = this.time.now + 240;
    this.currentWind = generateNextWind(null);

    this.clearLandedMarkers();
    this.resultOverlay.setVisible(false);
    this.flyingArrow.setVisible(false);
    this.reticleContainer.setVisible(true);
    this.bowSprite
      .setTexture(TEXTURE_KEYS.MG_SHE_BOW_READY)
      .setPosition(TARGET_CENTER_X, 254)
      .setVisible(true);
    this.feedbackText.setText('');
    this.reflectionText.setText('');
    this.promptText.setText(ID_TEXT.archery.shootPrompt).setVisible(true);

    this.updateHudDisplays();
    this.updateWindDisplays();
    this.resetArrowPips();
  }

  public update(time: number, delta: number): void {
    const dtSeconds = Math.min(delta, 50) / 1000;

    this.updateWindLeaves(dtSeconds, time);
    this.drawWindFlag(time);

    if (this.phase === 'aiming') {
      this.aimX += this.aimDirection * RETICLE_SWEEP_SPEED * dtSeconds;
      if (this.aimX >= ARCHERY_CONFIG.reticleLimit) {
        this.aimX = ARCHERY_CONFIG.reticleLimit;
        this.aimDirection = -1;
      } else if (this.aimX <= -ARCHERY_CONFIG.reticleLimit) {
        this.aimX = -ARCHERY_CONFIG.reticleLimit;
        this.aimDirection = 1;
      }

      // Gentle vertical breathing sway for calm focus
      this.aimY = Math.sin(time * 0.0028) * 4;

      this.reticleContainer.setPosition(
        TARGET_CENTER_X + this.aimX * VISUAL_SCALE,
        TARGET_CENTER_Y + this.aimY * VISUAL_SCALE,
      );
      this.bowSprite.setPosition(
        Math.round(TARGET_CENTER_X + this.aimX * VISUAL_SCALE * 0.25),
        254,
      );

      if (
        this.time.now >= this.canShootAfterTime &&
        this.spaceKey &&
        Phaser.Input.Keyboard.JustDown(this.spaceKey)
      ) {
        this.fireArrow();
      }
      return;
    }

    if (this.phase === 'finished') {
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

  private drawBackground(): void {
    const g = this.add.graphics();
    // Stepped 16-bit tranquil Naga jade sky bands
    const skyBands = [
      { y: 0, h: 68, color: 0x103540 },
      { y: 68, h: 52, color: 0x164752 },
      { y: 120, h: 52, color: 0x1c595c },
      { y: 172, h: 52, color: 0x246b60 },
      { y: 224, h: 26, color: 0x194d47 },
    ];
    for (const band of skyBands) {
      g.fillStyle(band.color, 1);
      g.fillRect(0, band.y, GAME_WIDTH, band.h);
    }

    // Crisp pixel clouds
    this.add.image(156, 86, TEXTURE_KEYS.TITLE_CLOUD).setAlpha(0.75);
    this.add.image(502, 102, TEXTURE_KEYS.TITLE_CLOUD).setAlpha(0.65);

    // Grassy range foreground with pixel mowing strips
    g.fillStyle(0x286f54, 1);
    g.fillRect(0, 250, GAME_WIDTH, GAME_HEIGHT - 250);
    g.fillStyle(0x318464, 1);
    g.fillRect(0, 250, GAME_WIDTH, 8);
    g.fillStyle(0x1f5943, 1);
    g.fillRect(0, 286, GAME_WIDTH, 18);
    g.fillRect(0, 322, GAME_WIDTH, 38);

    // Framing 16-bit bamboo columns on both sides
    for (let y = 56; y < 260; y += 32) {
      this.add.image(20, y, TEXTURE_KEYS.BAMBOO).setAlpha(0.88);
      this.add.image(52, y + 8, TEXTURE_KEYS.BAMBOO).setAlpha(0.56);
      this.add.image(GAME_WIDTH - 20, y, TEXTURE_KEYS.BAMBOO).setAlpha(0.88);
      this.add.image(GAME_WIDTH - 52, y + 8, TEXTURE_KEYS.BAMBOO).setAlpha(0.56);
    }

    // Animated Xiao Li spectator/archer badge near bottom-left
    const xiaoLi = this.add.sprite(88, 304, SHEET_KEYS.XIAO_LI_KOI, 0);
    xiaoLi.play(ANIM_KEYS.XIAO_LI_KOI_IDLE_SIDE);
  }

  private drawTarget(): void {
    // 16-bit woven straw archery target board on wooden tripod stand
    // Ring center in texture is (75, 75) on a 150x186 sprite -> +18px offset aligns exact center
    this.add
      .image(TARGET_CENTER_X, TARGET_CENTER_Y + 18, TEXTURE_KEYS.MG_SHE_TARGET_BOARD)
      .setDepth(5);
  }

  private createHud(): void {
    // Top bar background
    this.add
      .rectangle(0, 0, GAME_WIDTH, 54, NAGA_PALETTE.panelBg, 0.94)
      .setOrigin(0, 0)
      .setStrokeStyle(1.5, NAGA_PALETTE.panelBorder);

    // Left: Title & arrow counter
    this.add.text(14, 8, ID_TEXT.archery.title, {
      fontFamily: 'monospace',
      fontSize: '13px',
      fontStyle: 'bold',
      color: NAGA_PALETTE.goldText,
    });
    this.arrowCounterText = this.add.text(14, 28, '', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: NAGA_PALETTE.creamText,
    });

    // Center: Wind panel
    this.add
      .rectangle(GAME_WIDTH / 2, 27, 194, 42, 0x163840, 1)
      .setStrokeStyle(1.5, 0x3ba89a);

    this.add
      .text(GAME_WIDTH / 2 - 84, 11, ID_TEXT.archery.windHeading, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: NAGA_PALETTE.mutedText,
      });

    this.windValueText = this.add
      .text(GAME_WIDTH / 2 + 84, 11, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: NAGA_PALETTE.jadeText,
      })
      .setOrigin(1, 0);

    this.windArrowText = this.add
      .text(GAME_WIDTH / 2 - 84, 27, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: NAGA_PALETTE.goldText,
      });

    this.windBars = [];
    for (let i = 0; i < 4; i += 1) {
      const bar = this.add
        .rectangle(GAME_WIDTH / 2 + 12 + i * 18, 35, 12, 10, 0x264e56)
        .setStrokeStyle(1, 0x457b84);
      this.windBars.push(bar);
    }

    // Right: Score & target threshold
    this.scoreText = this.add
      .text(GAME_WIDTH - 14, 8, '', {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: NAGA_PALETTE.creamText,
      })
      .setOrigin(1, 0);

    this.add
      .text(
        GAME_WIDTH - 14,
        29,
        ID_TEXT.archery.targetScoreLabel(ARCHERY_CONFIG.passingScore),
        {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: NAGA_PALETTE.jadeText,
        },
      )
      .setOrigin(1, 0);

    // Bottom feedback & 5-arrow score pips
    this.feedbackText = this.add
      .text(GAME_WIDTH / 2, 276, '', {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: NAGA_PALETTE.goldText,
      })
      .setOrigin(0.5);

    this.reflectionText = this.add
      .text(GAME_WIDTH / 2, 294, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#fde68a',
      })
      .setOrigin(0.5);

    this.promptText = this.add
      .text(GAME_WIDTH / 2, 314, ID_TEXT.archery.shootPrompt, {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#102930cc',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5);

    // 5-arrow score history bar along very bottom
    this.pipBoxes = [];
    this.pipTexts = [];
    const pipStartX = GAME_WIDTH / 2 - 116;
    for (let i = 0; i < ARCHERY_CONFIG.totalArrows; i += 1) {
      const px = pipStartX + i * 58;
      const py = 342;
      const box = this.add
        .rectangle(px, py, 48, 18, 0x102930, 0.9)
        .setStrokeStyle(1, 0x3c6b73);
      const txt = this.add
        .text(px, py, '-', {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: NAGA_PALETTE.mutedText,
        })
        .setOrigin(0.5);
      this.pipBoxes.push(box);
      this.pipTexts.push(txt);
    }
  }

  private createWindVisuals(): void {
    // Wind flag pole beside the target
    const pole = this.add.graphics();
    pole.fillStyle(0x8f5b38, 1);
    pole.fillRect(468, 134, 4, 126);
    pole.fillStyle(0xf4c95d, 1);
    pole.fillCircle(470, 132, 4);

    this.windFlagGraphics = this.add.graphics();

    // Floating bamboo leaves showing wind movement across range
    this.leaves = [];
    for (let i = 0; i < 12; i += 1) {
      const sprite = this.add
        .image(
          Phaser.Math.Between(40, GAME_WIDTH - 40),
          Phaser.Math.Between(66, 250),
          TEXTURE_KEYS.LEAF,
        )
        .setAlpha(0.75);
      this.leaves.push({
        sprite,
        speedFactor: 0.75 + (i % 4) * 0.22,
        vy: 12 + (i % 3) * 8,
      });
    }
  }

  private createReticleAndArrow(): void {
    const reticleImg = this.add.image(0, 0, TEXTURE_KEYS.MG_SHE_RETICLE);

    this.reticleContainer = this.add
      .container(TARGET_CENTER_X, TARGET_CENTER_Y, [reticleImg])
      .setDepth(15);

    this.bowSprite = this.add
      .image(TARGET_CENTER_X, 254, TEXTURE_KEYS.MG_SHE_BOW_READY)
      .setDepth(16);

    this.flyingArrow = this.add
      .image(TARGET_CENTER_X, 336, TEXTURE_KEYS.ARROW)
      .setRotation(-Math.PI / 2)
      .setDepth(18)
      .setVisible(false);
  }

  private createResultOverlay(): void {
    const dim = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x07191d, 0.78);

    const card = createPixelPanelGraphics(
      this,
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      444,
      242,
      'jade',
      { alpha: 0.98, withRollers: true },
    );

    this.resultHeadingText = this.add
      .text(GAME_WIDTH / 2, 92, '', {
        fontFamily: 'monospace',
        fontSize: '20px',
        fontStyle: 'bold',
        color: NAGA_PALETTE.goldText,
      })
      .setOrigin(0.5);

    this.resultScoreLineText = this.add
      .text(GAME_WIDTH / 2, 128, '', {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: NAGA_PALETTE.creamText,
      })
      .setOrigin(0.5);

    this.resultBreakdownText = this.add
      .text(GAME_WIDTH / 2, 154, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: NAGA_PALETTE.jadeText,
      })
      .setOrigin(0.5);

    this.resultDetailText = this.add
      .text(GAME_WIDTH / 2, 186, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: NAGA_PALETTE.creamText,
        align: 'center',
        wordWrap: { width: 390 },
      })
      .setOrigin(0.5);

    // Return to Island button
    const returnBtn = this.add
      .rectangle(GAME_WIDTH / 2 - 86, 238, 166, 32, 0x26896d)
      .setStrokeStyle(2, NAGA_PALETTE.goldAccent)
      .setInteractive({ useHandCursor: true });
    const returnText = this.add
      .text(GAME_WIDTH / 2 - 86, 238, ID_TEXT.archery.returnToIslandButton, {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    returnBtn.on('pointerover', () => returnBtn.setFillStyle(0x31a887));
    returnBtn.on('pointerout', () => returnBtn.setFillStyle(0x26896d));
    returnBtn.on('pointerdown', () => this.completeAndExit());

    // Play Again button
    const retryBtn = this.add
      .rectangle(GAME_WIDTH / 2 + 100, 238, 126, 32, 0x1d3f48)
      .setStrokeStyle(1.5, 0x4f838d)
      .setInteractive({ useHandCursor: true });
    const retryText = this.add
      .text(GAME_WIDTH / 2 + 100, 238, ID_TEXT.archery.playAgainButton, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: NAGA_PALETTE.creamText,
      })
      .setOrigin(0.5);

    retryBtn.on('pointerover', () => retryBtn.setFillStyle(0x2c5c68));
    retryBtn.on('pointerout', () => retryBtn.setFillStyle(0x1d3f48));
    retryBtn.on('pointerdown', () => this.start(this.config));

    const hint = this.add
      .text(GAME_WIDTH / 2, 274, ID_TEXT.archery.resultControlsHint, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: NAGA_PALETTE.mutedText,
      })
      .setOrigin(0.5);

    this.resultOverlay = this.add
      .container(0, 0, [
        dim,
        card,
        this.resultHeadingText,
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
    if (keyboard) {
      this.spaceKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.enterKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
      this.retryKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);
    }

    // Single-button click/tap support during aiming
    this.input.on(
      'pointerdown',
      (_pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
        if (
          this.phase === 'aiming' &&
          this.time.now >= this.canShootAfterTime &&
          currentlyOver.length === 0
        ) {
          this.fireArrow();
        }
      },
    );
  }

  private fireArrow(): void {
    if (this.phase !== 'aiming') {
      return;
    }

    this.phase = 'flying';
    this.reticleContainer.setVisible(false);
    this.bowSprite.setTexture(TEXTURE_KEYS.MG_SHE_BOW_DRAWN);
    this.promptText.setText(ID_TEXT.archery.flyingLabel);
    this.feedbackText.setText('');
    this.reflectionText.setText('');

    const outcome = evaluateArrowShot({
      aimX: this.aimX,
      aimY: this.aimY,
      windX: this.currentWind,
      windY: 0,
    });

    const startX = TARGET_CENTER_X + this.aimX * VISUAL_SCALE * 0.45;
    const startY = 338;
    const endX = TARGET_CENTER_X + outcome.landingX * VISUAL_SCALE;
    const endY = TARGET_CENTER_Y + outcome.landingY * VISUAL_SCALE;

    this.flyingArrow
      .setPosition(startX, startY)
      .setScale(1.4)
      .setRotation(-Math.PI / 2 + this.currentWind * 0.04)
      .setVisible(true);

    const progress = { t: 0 };
    this.tweens.add({
      targets: progress,
      t: 1,
      duration: 380,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        const t = progress.t;
        // Curved deflection path representing wind push during flight
        const aimMidX = TARGET_CENTER_X + this.aimX * VISUAL_SCALE;
        const linearX = Phaser.Math.Linear(startX, aimMidX, t);
        const windShift = (endX - aimMidX) * t * t;
        const arcLift = Math.sin(t * Math.PI) * 28;
        const y = Phaser.Math.Linear(startY, endY, t) - arcLift;

        this.flyingArrow.setPosition(linearX + windShift, y);
        this.flyingArrow.setScale(Phaser.Math.Linear(1.4, 0.55, t));
      },
      onComplete: () => {
        this.flyingArrow.setVisible(false);
        this.handleArrowImpact(outcome);
      },
    });
  }

  private handleArrowImpact(outcome: ArrowShotOutcome): void {
    this.phase = 'feedback';
    this.shots.push(outcome);

    // Pin arrow marker onto the target board
    const pinX = Phaser.Math.Clamp(
      TARGET_CENTER_X + outcome.landingX * VISUAL_SCALE,
      70,
      GAME_WIDTH - 70,
    );
    const pinY = Phaser.Math.Clamp(
      TARGET_CENTER_Y + outcome.landingY * VISUAL_SCALE,
      70,
      258,
    );

    const pinOuter = this.add
      .circle(pinX, pinY, 5, outcome.missed ? 0x64748b : 0x102930)
      .setDepth(14);
    const pinInner = this.add
      .circle(pinX, pinY, 2.5, outcome.missed ? 0xf87171 : 0xfef08a)
      .setDepth(15);
    this.landedMarkers.push(pinOuter, pinInner);

    // Update pip for this shot
    const pipBox = this.pipBoxes[this.currentArrowIndex];
    const pipText = this.pipTexts[this.currentArrowIndex];
    if (pipBox && pipText) {
      pipBox.setFillStyle(outcome.missed ? 0x452024 : 0x1b4d44, 0.95);
      pipBox.setStrokeStyle(1.5, outcome.missed ? 0xf87171 : NAGA_PALETTE.goldAccent);
      pipText.setText(`${outcome.score}`);
      pipText.setColor(outcome.missed ? '#fca5a5' : '#fef08a');
    }

    // Show hit tier rating + Confucian self-reflection on miss
    this.feedbackText.setText(ID_TEXT.archery.hitRatings[outcome.tier]);
    this.feedbackText.setColor(
      outcome.missed
        ? NAGA_PALETTE.dangerText
        : outcome.tier === 'bullseye'
          ? NAGA_PALETTE.goldText
          : NAGA_PALETTE.jadeText,
    );

    if (outcome.missed) {
      this.reflectionText.setText(ID_TEXT.archery.missReflection);
    } else {
      this.reflectionText.setText('');
    }

    this.updateHudDisplays();

    this.time.delayedCall(820, () => {
      if (this.currentArrowIndex + 1 < ARCHERY_CONFIG.totalArrows) {
        this.currentArrowIndex += 1;
        this.currentWind = generateNextWind(this.currentWind);
        this.phase = 'aiming';
        this.reticleContainer.setVisible(true);
        this.bowSprite.setTexture(TEXTURE_KEYS.MG_SHE_BOW_READY);
        this.promptText.setText(ID_TEXT.archery.shootPrompt);
        this.updateHudDisplays();
        this.updateWindDisplays();
      } else {
        this.finishMatch();
      }
    });
  }

  private finishMatch(): void {
    this.phase = 'finished';
    this.promptText.setVisible(false);
    this.reticleContainer.setVisible(false);

    const matchResult = evaluateArcheryMatch(this.shots, this.config.virtueReward);
    this.finalResult = matchResult;

    // Persist immediately so progress survives even if user refreshes on results screen
    const store = getProgressStore(this);
    store.recordMiniGameResult(matchResult);
    this.game.events.emit(GAME_EVENTS.PROGRESS_UPDATED);
    getAudioManager(this).playSfx(matchResult.won ? 'win' : 'lose');

    this.resultHeadingText.setText(
      matchResult.won
        ? ID_TEXT.archery.resultHeadingWin
        : ID_TEXT.archery.resultHeadingLose,
    );
    this.resultHeadingText.setColor(
      matchResult.won ? NAGA_PALETTE.goldText : NAGA_PALETTE.dangerText,
    );

    this.resultScoreLineText.setText(
      ID_TEXT.archery.resultScoreLine(
        matchResult.score,
        matchResult.maxScore,
        ARCHERY_CONFIG.passingScore,
      ),
    );

    this.resultBreakdownText.setText(this.shots.map((s) => `+${s.score}`).join('  •  '));

    if (matchResult.won && matchResult.virtueEarned) {
      const virtueLabel = ID_TEXT.virtues[matchResult.virtueEarned].fullName;
      this.resultDetailText.setText(ID_TEXT.archery.resultWinDetail(virtueLabel));
    } else {
      this.resultDetailText.setText(ID_TEXT.archery.resultLoseDetail);
    }

    this.resultOverlay.setVisible(true);
  }

  private completeAndExit(): void {
    if (!this.finalResult) {
      return;
    }
    this.config.onComplete(this.finalResult);
  }

  private updateHudDisplays(): void {
    const shownArrow = Math.min(
      this.currentArrowIndex + 1,
      ARCHERY_CONFIG.totalArrows,
    );
    const totalScore = this.shots.reduce((sum, s) => sum + s.score, 0);

    this.arrowCounterText.setText(
      ID_TEXT.archery.arrowCounter(shownArrow, ARCHERY_CONFIG.totalArrows),
    );
    this.scoreText.setText(ID_TEXT.archery.scoreLabel(totalScore));
  }

  private updateWindDisplays(): void {
    const absWind = Math.abs(this.currentWind);
    if (this.currentWind === 0) {
      this.windValueText.setText(ID_TEXT.archery.windCalm);
      this.windArrowText.setText('•');
    } else if (this.currentWind < 0) {
      this.windValueText.setText(ID_TEXT.archery.windLeft(absWind));
      this.windArrowText.setText('◄'.repeat(absWind));
    } else {
      this.windValueText.setText(ID_TEXT.archery.windRight(absWind));
      this.windArrowText.setText('►'.repeat(absWind));
    }

    this.windBars.forEach((bar, index) => {
      const active = index < absWind;
      bar.setFillStyle(
        active ? (absWind >= 3 ? 0xf59e0b : 0x38bdf8) : 0x20424a,
      );
    });
  }

  private drawWindFlag(time: number): void {
    this.windFlagGraphics.clear();
    const strength = Math.abs(this.currentWind);
    const dir = this.currentWind >= 0 ? 1 : -1;
    const poleX = 470;
    const flagTopY = 138;
    const length = 12 + strength * 8;
    const flutter = Math.sin(time * (0.008 + strength * 0.003)) * (2 + strength);

    this.windFlagGraphics.fillStyle(0xef4444, 1);
    this.windFlagGraphics.beginPath();
    this.windFlagGraphics.moveTo(poleX, flagTopY);
    this.windFlagGraphics.lineTo(poleX + dir * length, flagTopY + 5 + flutter);
    this.windFlagGraphics.lineTo(poleX, flagTopY + 14);
    this.windFlagGraphics.closePath();
    this.windFlagGraphics.fillPath();

    // Gold trim accent
    this.windFlagGraphics.lineStyle(1.5, 0xfacc15, 1);
    this.windFlagGraphics.lineBetween(
      poleX,
      flagTopY + 7,
      poleX + dir * (length * 0.72),
      flagTopY + 7 + flutter * 0.7,
    );
  }

  private updateWindLeaves(dtSeconds: number, time: number): void {
    const baseVx = this.currentWind * 36;
    for (const leaf of this.leaves) {
      leaf.sprite.x += baseVx * leaf.speedFactor * dtSeconds;
      leaf.sprite.y += (leaf.vy + Math.sin(time * 0.004 + leaf.sprite.x * 0.02) * 8) * dtSeconds;
      leaf.sprite.rotation += (this.currentWind >= 0 ? 1 : -1) * dtSeconds * 1.4;

      if (leaf.sprite.x > GAME_WIDTH + 12) {
        leaf.sprite.x = -10;
      } else if (leaf.sprite.x < -12) {
        leaf.sprite.x = GAME_WIDTH + 10;
      }

      if (leaf.sprite.y > 258) {
        leaf.sprite.y = 62;
      }
    }
  }

  private resetArrowPips(): void {
    for (let i = 0; i < this.pipBoxes.length; i += 1) {
      this.pipBoxes[i].setFillStyle(0x102930, 0.9);
      this.pipBoxes[i].setStrokeStyle(1, 0x3c6b73);
      this.pipTexts[i].setText('-').setColor(NAGA_PALETTE.mutedText);
    }
  }

  private clearLandedMarkers(): void {
    for (const marker of this.landedMarkers) {
      marker.destroy();
    }
    this.landedMarkers = [];
  }
}
