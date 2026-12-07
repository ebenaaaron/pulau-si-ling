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
import { LI_VIRTUE_REWARD } from '../game/virtues.js';
import { ID_TEXT } from '../i18n/id.js';
import {
  LI_RITUAL_CONFIG,
  LI_TWO_PLAYER_CONFIG,
  countMistakes,
  evaluateEtiquetteResponse,
  evaluateLiRitualMatch,
  evaluateLiTwoPlayerMatch,
  generateEtiquetteSequence,
  getExchangeTravelDurationMs,
  getLiTwoPlayerReceiver,
  getLiTwoPlayerTravelDurationMs,
  hasExceededMistakeLimit,
  summarizeLiOutcomes,
  type EtiquetteMove,
  type ExchangeOutcome,
  type LiPlayerSlot,
} from '../minigames/li/liRitualLogic.js';
import type {
  MiniGame,
  MiniGameConfig,
  MiniGameId,
  MiniGamePlayMode,
  MiniGameResult,
} from '../minigames/types.js';

type LiPhase =
  | 'mode_select'
  | 'serving'
  | 'incoming'
  | 'returning'
  | 'feedback'
  | 'finished';

interface LiRitualSceneData {
  readonly config?: MiniGameConfig;
}

const COURT_Y = 178;
const PLAYER_X = 112;
const OPPONENT_X = 528;
const TRAVEL_START_X = OPPONENT_X - 30;
const TRAVEL_END_X = PLAYER_X + 26;

export class LiRitualScene extends Phaser.Scene implements MiniGame {
  public readonly id: MiniGameId = 'li_ritual';

  private config!: MiniGameConfig;
  private playMode: MiniGamePlayMode = '1p';
  private selectedModeIndex: 0 | 1 = 0;
  private phase: LiPhase = 'mode_select';
  private sequence: readonly EtiquetteMove[] = [];
  private outcomes: ExchangeOutcome[] = [];
  private p1Outcomes: ExchangeOutcome[] = [];
  private p2Outcomes: ExchangeOutcome[] = [];
  private currentReceiver: LiPlayerSlot = 'p1';
  private exchangeIndex = 0;
  private streak = 0;
  private progress = 0;
  private currentTravelDurationMs = LI_RITUAL_CONFIG.baseTravelDurationMs;
  private canAcceptInputAfterTime = 0;
  private finalResult: MiniGameResult | null = null;

  private pendingTimer: Phaser.Time.TimerEvent | null = null;
  private activeTween: Phaser.Tweens.Tween | null = null;

  private playerSprite!: Phaser.GameObjects.Sprite;
  private opponentSprite!: Phaser.GameObjects.Image;
  private leftPlayerPlate!: Phaser.GameObjects.Text;
  private rightPlayerPlate!: Phaser.GameObjects.Text;
  private tokenContainer!: Phaser.GameObjects.Container;
  private tokenImage!: Phaser.GameObjects.Image;
  private tokenSymbolText!: Phaser.GameObjects.Text;
  private tokenArrowText!: Phaser.GameObjects.Text;
  private zoneHighlight!: Phaser.GameObjects.Rectangle;
  private leftZoneHintText!: Phaser.GameObjects.Text;
  private p2ZoneGroup!: Phaser.GameObjects.Container;
  private p2ZoneHighlight!: Phaser.GameObjects.Rectangle;

  private hudTitleText!: Phaser.GameObjects.Text;
  private exchangeCounterText!: Phaser.GameObjects.Text;
  private onePlayerHudGroup!: Phaser.GameObjects.Container;
  private twoPlayerHudGroup!: Phaser.GameObjects.Container;
  private scoreText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private calmHearts: Phaser.GameObjects.Text[] = [];
  private p1ScoreText!: Phaser.GameObjects.Text;
  private p2ScoreText!: Phaser.GameObjects.Text;
  private p2ModeBadgeText!: Phaser.GameObjects.Text;
  private calloutText!: Phaser.GameObjects.Text;
  private feedbackText!: Phaser.GameObjects.Text;
  private etiquetteNoteText!: Phaser.GameObjects.Text;

  private onePlayerControlsGroup!: Phaser.GameObjects.Container;
  private twoPlayerControlsGroup!: Phaser.GameObjects.Container;
  private saluteBtnBg!: Phaser.GameObjects.Rectangle;
  private bowBtnBg!: Phaser.GameObjects.Rectangle;
  private p1PanelBg!: Phaser.GameObjects.Rectangle;
  private p2PanelBg!: Phaser.GameObjects.Rectangle;
  private pipBoxes: Phaser.GameObjects.Rectangle[] = [];
  private pipTexts: Phaser.GameObjects.Text[] = [];

  private modeSelectOverlay!: Phaser.GameObjects.Container;
  private mode1pCard!: Phaser.GameObjects.Rectangle;
  private mode2pCard!: Phaser.GameObjects.Rectangle;
  private mode1pTitle!: Phaser.GameObjects.Text;
  private mode2pTitle!: Phaser.GameObjects.Text;

  private resultOverlay!: Phaser.GameObjects.Container;
  private resultHeadingText!: Phaser.GameObjects.Text;
  private resultScoreLineText!: Phaser.GameObjects.Text;
  private resultBreakdownText!: Phaser.GameObjects.Text;
  private resultDetailText!: Phaser.GameObjects.Text;
  private resultReturnBtn!: Phaser.GameObjects.Rectangle;
  private resultReturnText!: Phaser.GameObjects.Text;
  private resultRetryBtn!: Phaser.GameObjects.Rectangle;
  private resultRetryText!: Phaser.GameObjects.Text;
  private resultModeBtn!: Phaser.GameObjects.Rectangle;
  private resultModeText!: Phaser.GameObjects.Text;
  private resultHintText!: Phaser.GameObjects.Text;

  private leftKey?: Phaser.Input.Keyboard.Key;
  private rightKey?: Phaser.Input.Keyboard.Key;
  private aKey?: Phaser.Input.Keyboard.Key;
  private dKey?: Phaser.Input.Keyboard.Key;
  private fKey?: Phaser.Input.Keyboard.Key;
  private gKey?: Phaser.Input.Keyboard.Key;
  private kKey?: Phaser.Input.Keyboard.Key;
  private lKey?: Phaser.Input.Keyboard.Key;
  private oneKey?: Phaser.Input.Keyboard.Key;
  private twoKey?: Phaser.Input.Keyboard.Key;
  private mKey?: Phaser.Input.Keyboard.Key;
  private escKey?: Phaser.Input.Keyboard.Key;
  private spaceKey?: Phaser.Input.Keyboard.Key;
  private enterKey?: Phaser.Input.Keyboard.Key;
  private retryKey?: Phaser.Input.Keyboard.Key;

  constructor() {
    super(SCENE_KEYS.LI_RITUAL);
  }

  public init(data?: LiRitualSceneData): void {
    const store = getProgressStore(this);
    this.config = data?.config ?? {
      miniGameId: 'li_ritual',
      virtueReward: LI_VIRTUE_REWARD,
      onComplete: (res: MiniGameResult) => {
        if (res.mode !== '2p') {
          store.recordMiniGameResult(res);
        }
        this.scene.start(SCENE_KEYS.ISLAND);
      },
    };
  }

  public create(): void {
    this.cameras.main.roundPixels = true;
    this.drawCourtyard();
    this.createActorsAndToken();
    this.createHud();
    this.createActionButtons();
    this.createModeSelectOverlay();
    this.createResultOverlay();
    this.setupInput();
    bindMiniGameAudio(this, true);

    this.start(this.config);
  }

  public start(config: MiniGameConfig): void {
    this.clearPendingTimersAndTweens();
    this.config = config;
    this.finalResult = null;
    this.openModeSelect();
  }

  private openModeSelect(): void {
    this.clearPendingTimersAndTweens();
    this.phase = 'mode_select';
    this.canAcceptInputAfterTime = this.time.now + 180;
    this.resultOverlay.setVisible(false);
    this.tokenContainer.setVisible(false);
    this.calloutText.setText('');
    this.feedbackText.setText('');
    this.applyModeVisualLayout('1p');
    this.modeSelectOverlay.setVisible(true);
    this.renderModeSelectCards();
  }

  private startMatchWithMode(mode: MiniGamePlayMode): void {
    this.clearPendingTimersAndTweens();
    this.playMode = mode;
    this.selectedModeIndex = mode === '1p' ? 0 : 1;
    this.modeSelectOverlay.setVisible(false);
    this.resultOverlay.setVisible(false);

    const totalExchanges =
      mode === '2p'
        ? LI_TWO_PLAYER_CONFIG.totalExchanges
        : LI_RITUAL_CONFIG.totalExchanges;
    this.sequence = generateEtiquetteSequence(totalExchanges);
    this.outcomes = [];
    this.p1Outcomes = [];
    this.p2Outcomes = [];
    this.exchangeIndex = 0;
    this.currentReceiver = 'p1';
    this.streak = 0;
    this.progress = 0;
    this.finalResult = null;
    this.canAcceptInputAfterTime = this.time.now + 240;

    this.applyModeVisualLayout(mode);
    this.tokenContainer.setVisible(false);
    this.feedbackText.setText('');
    this.etiquetteNoteText.setText(
      mode === '2p'
        ? `${ID_TEXT.liRitual.twoPlayer.p1ControlsLine}   |   ${ID_TEXT.liRitual.twoPlayer.p2ControlsLine}`
        : ID_TEXT.liRitual.etiquetteNote,
    );
    this.playerSprite.setPosition(PLAYER_X, COURT_Y).setScale(1.35);
    this.opponentSprite.setPosition(OPPONENT_X, COURT_Y).setScale(1.35);

    this.resetPips();
    this.updateHudDisplays();
    this.beginExchange();
  }

  private applyModeVisualLayout(mode: MiniGamePlayMode): void {
    const is2P = mode === '2p';
    this.hudTitleText.setText(
      is2P ? ID_TEXT.liRitual.twoPlayer.title : ID_TEXT.liRitual.title,
    );
    this.onePlayerHudGroup.setVisible(!is2P);
    this.twoPlayerHudGroup.setVisible(is2P);
    this.onePlayerControlsGroup.setVisible(!is2P);
    this.twoPlayerControlsGroup.setVisible(is2P);
    this.p2ZoneGroup.setVisible(is2P);
    this.leftZoneHintText.setText(
      is2P ? ID_TEXT.liRitual.twoPlayer.zoneHintP1 : ID_TEXT.liRitual.zoneHint,
    );
    this.leftPlayerPlate.setText(
      is2P ? ID_TEXT.liRitual.twoPlayer.p1Name : ID_TEXT.liRitual.playerName,
    );
    this.rightPlayerPlate.setText(
      is2P ? ID_TEXT.liRitual.twoPlayer.p2Name : ID_TEXT.liRitual.opponentName,
    );
  }

  public update(time: number, delta: number): void {
    const clampedDelta = Math.min(delta, 50);

    // Subtle idle poise bobbing for both participants
    const idleWave = Math.sin(time * 0.004) * 2;
    if (this.phase !== 'returning') {
      this.playerSprite.y = COURT_Y + idleWave;
      this.opponentSprite.y = COURT_Y - idleWave;
    }

    if (this.phase === 'mode_select') {
      this.handleModeSelectInput();
      return;
    }

    if (this.phase === 'incoming') {
      this.progress += clampedDelta / this.currentTravelDurationMs;
      const visualProgress = Phaser.Math.Clamp(this.progress, 0, 1.06);

      const isP2Receiving = this.playMode === '2p' && this.currentReceiver === 'p2';
      const fromX = isP2Receiving ? TRAVEL_END_X : TRAVEL_START_X;
      const toX = isP2Receiving ? TRAVEL_START_X : TRAVEL_END_X;
      const tokenX = Phaser.Math.Linear(fromX, toX, visualProgress);
      const arcLift = Math.sin(Math.min(visualProgress, 1) * Math.PI) * 18;
      this.tokenContainer.setPosition(tokenX, COURT_Y - 12 - arcLift);

      const inSweetSpot =
        this.progress >= LI_RITUAL_CONFIG.goodWindowMin &&
        this.progress <= LI_RITUAL_CONFIG.goodWindowMax;

      if (isP2Receiving) {
        this.zoneHighlight.setAlpha(0.14);
        this.p2ZoneHighlight.setAlpha(inSweetSpot ? 0.58 : 0.24);
      } else {
        this.zoneHighlight.setAlpha(inSweetSpot ? 0.58 : 0.24);
        this.p2ZoneHighlight.setAlpha(0.14);
      }

      if (this.time.now >= this.canAcceptInputAfterTime) {
        if (this.playMode === '1p') {
          const salutePressed =
            (this.leftKey && Phaser.Input.Keyboard.JustDown(this.leftKey)) ||
            (this.aKey && Phaser.Input.Keyboard.JustDown(this.aKey));
          const bowPressed =
            (this.rightKey && Phaser.Input.Keyboard.JustDown(this.rightKey)) ||
            (this.dKey && Phaser.Input.Keyboard.JustDown(this.dKey));

          if (salutePressed) {
            this.handlePlayerEtiquetteInput('salute', 'p1');
            return;
          }
          if (bowPressed) {
            this.handlePlayerEtiquetteInput('bow', 'p1');
            return;
          }
        } else {
          // Strict separated 2P keyboard bindings:
          // P1 (Left): A / F = Salute, D / G = Bow
          // P2 (Right): Left Arrow / K = Salute, Right Arrow / L = Bow
          const p1Salute =
            (this.aKey && Phaser.Input.Keyboard.JustDown(this.aKey)) ||
            (this.fKey && Phaser.Input.Keyboard.JustDown(this.fKey));
          const p1Bow =
            (this.dKey && Phaser.Input.Keyboard.JustDown(this.dKey)) ||
            (this.gKey && Phaser.Input.Keyboard.JustDown(this.gKey));

          const p2Salute =
            (this.leftKey && Phaser.Input.Keyboard.JustDown(this.leftKey)) ||
            (this.kKey && Phaser.Input.Keyboard.JustDown(this.kKey));
          const p2Bow =
            (this.rightKey && Phaser.Input.Keyboard.JustDown(this.rightKey)) ||
            (this.lKey && Phaser.Input.Keyboard.JustDown(this.lKey));

          if (this.currentReceiver === 'p1') {
            if (p1Salute) {
              this.handlePlayerEtiquetteInput('salute', 'p1');
              return;
            }
            if (p1Bow) {
              this.handlePlayerEtiquetteInput('bow', 'p1');
              return;
            }
          } else {
            if (p2Salute) {
              this.handlePlayerEtiquetteInput('salute', 'p2');
              return;
            }
            if (p2Bow) {
              this.handlePlayerEtiquetteInput('bow', 'p2');
              return;
            }
          }
        }
      }

      if (this.progress > LI_RITUAL_CONFIG.goodWindowMax) {
        this.handleLateMiss();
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
        this.startMatchWithMode(this.playMode);
      } else if (this.mKey && Phaser.Input.Keyboard.JustDown(this.mKey)) {
        this.openModeSelect();
      }
    }
  }

  public result(): MiniGameResult | null {
    return this.finalResult;
  }

  private handleModeSelectInput(): void {
    if (this.escKey && Phaser.Input.Keyboard.JustDown(this.escKey)) {
      this.exitWithoutSaving();
      return;
    }

    if (
      (this.leftKey && Phaser.Input.Keyboard.JustDown(this.leftKey)) ||
      (this.aKey && Phaser.Input.Keyboard.JustDown(this.aKey)) ||
      (this.oneKey && Phaser.Input.Keyboard.JustDown(this.oneKey))
    ) {
      this.selectedModeIndex = 0;
      this.renderModeSelectCards();
    } else if (
      (this.rightKey && Phaser.Input.Keyboard.JustDown(this.rightKey)) ||
      (this.dKey && Phaser.Input.Keyboard.JustDown(this.dKey)) ||
      (this.twoKey && Phaser.Input.Keyboard.JustDown(this.twoKey))
    ) {
      this.selectedModeIndex = 1;
      this.renderModeSelectCards();
    } else if (
      this.time.now >= this.canAcceptInputAfterTime &&
      ((this.spaceKey && Phaser.Input.Keyboard.JustDown(this.spaceKey)) ||
        (this.enterKey && Phaser.Input.Keyboard.JustDown(this.enterKey)))
    ) {
      this.startMatchWithMode(this.selectedModeIndex === 0 ? '1p' : '2p');
    }
  }

  private exitWithoutSaving(): void {
    const cancelResult: MiniGameResult = {
      miniGameId: 'li_ritual',
      won: false,
      score: 0,
      maxScore: LI_RITUAL_CONFIG.maxTotalScore,
      virtueEarned: null,
      mode: '2p',
    };
    this.config.onComplete(cancelResult);
  }

  private drawCourtyard(): void {
    const g = this.add.graphics();

    // Warm stepped 16-bit Qilin Temple-Academy sky & ceremonial pavilion background
    g.fillStyle(0x241c0f, 1);
    g.fillRect(0, 0, GAME_WIDTH, 82);
    g.fillStyle(0x362914, 1);
    g.fillRect(0, 82, GAME_WIDTH, 28);
    g.fillStyle(0x4b391a, 1);
    g.fillRect(0, 110, GAME_WIDTH, 24);

    // Golden-ivory courtyard floor with crisp 16-bit stone tile banding
    g.fillStyle(0x3a2f1c, 1);
    g.fillRect(0, 134, GAME_WIDTH, GAME_HEIGHT - 134);
    g.fillStyle(0x2e2414, 1);
    for (let y = 148; y < GAME_HEIGHT; y += 24) {
      g.fillRect(0, y, GAME_WIDTH, 2);
    }

    // Ceremonial Qilin Arch Podium centerpiece crowning the court
    this.add
      .image(GAME_WIDTH / 2, 118, TEXTURE_KEYS.MG_LI_PODIUM_ARCH)
      .setDepth(1);

    // Ceremonial marble table / rally lane across the center
    const laneLeft = 72;
    const laneWidth = GAME_WIDTH - 144;
    g.fillStyle(0x574323, 1);
    g.fillRect(laneLeft - 6, COURT_Y - 46, laneWidth + 12, 92);
    g.fillStyle(0xf5eedb, 1);
    g.fillRect(laneLeft, COURT_Y - 40, laneWidth, 80);
    g.lineStyle(2, 0xd49a2a, 1);
    g.strokeRect(laneLeft, COURT_Y - 40, laneWidth, 80);

    // Center etiquette divider ("ping-pong net" motif)
    g.fillStyle(0xd49a2a, 0.85);
    g.fillRect(GAME_WIDTH / 2 - 2, COURT_Y - 40, 4, 80);
    g.lineStyle(1, 0xfffbeb, 0.7);
    g.lineBetween(laneLeft + 4, COURT_Y, laneLeft + laneWidth - 4, COURT_Y);

    // Left Timing Zone (Xiao Li / Player 1)
    const goodStartX = Phaser.Math.Linear(
      TRAVEL_START_X,
      TRAVEL_END_X,
      LI_RITUAL_CONFIG.goodWindowMin,
    );
    const goodEndX = Phaser.Math.Linear(
      TRAVEL_START_X,
      TRAVEL_END_X,
      LI_RITUAL_CONFIG.goodWindowMax,
    );
    const perfectStartX = Phaser.Math.Linear(
      TRAVEL_START_X,
      TRAVEL_END_X,
      LI_RITUAL_CONFIG.perfectWindowMin,
    );
    const perfectEndX = Phaser.Math.Linear(
      TRAVEL_START_X,
      TRAVEL_END_X,
      LI_RITUAL_CONFIG.perfectWindowMax,
    );

    const goodLeft = Math.min(goodStartX, goodEndX);
    const goodWidth = Math.abs(goodStartX - goodEndX);
    const perfectLeft = Math.min(perfectStartX, perfectEndX);
    const perfectWidth = Math.abs(perfectStartX - perfectEndX);

    g.fillStyle(0x2dd4bf, 0.25);
    g.fillRect(goodLeft, COURT_Y - 38, goodWidth, 76);
    g.lineStyle(1.5, 0x0f766e, 0.75);
    g.strokeRect(goodLeft, COURT_Y - 38, goodWidth, 76);

    g.fillStyle(0xfacc15, 0.34);
    g.fillRect(perfectLeft, COURT_Y - 38, perfectWidth, 76);
    g.lineStyle(2, 0xd97706, 0.9);
    g.strokeRect(perfectLeft, COURT_Y - 38, perfectWidth, 76);

    this.zoneHighlight = this.add
      .rectangle(
        goodLeft + goodWidth / 2,
        COURT_Y,
        goodWidth,
        74,
        0xfef08a,
        0.24,
      )
      .setDepth(2);

    this.leftZoneHintText = this.add
      .text(goodLeft + goodWidth / 2, COURT_Y + 46, ID_TEXT.liRitual.zoneHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setOrigin(0.5);

    // Right Timing Zone (Player 2 — visible only in Local 2P mode)
    const p2GoodStartX = Phaser.Math.Linear(
      TRAVEL_END_X,
      TRAVEL_START_X,
      LI_RITUAL_CONFIG.goodWindowMin,
    );
    const p2GoodEndX = Phaser.Math.Linear(
      TRAVEL_END_X,
      TRAVEL_START_X,
      LI_RITUAL_CONFIG.goodWindowMax,
    );
    const p2PerfectStartX = Phaser.Math.Linear(
      TRAVEL_END_X,
      TRAVEL_START_X,
      LI_RITUAL_CONFIG.perfectWindowMin,
    );
    const p2PerfectEndX = Phaser.Math.Linear(
      TRAVEL_END_X,
      TRAVEL_START_X,
      LI_RITUAL_CONFIG.perfectWindowMax,
    );

    const p2GoodLeft = Math.min(p2GoodStartX, p2GoodEndX);
    const p2GoodWidth = Math.abs(p2GoodStartX - p2GoodEndX);
    const p2PerfectLeft = Math.min(p2PerfectStartX, p2PerfectEndX);
    const p2PerfectWidth = Math.abs(p2PerfectStartX - p2PerfectEndX);

    const p2GoodRect = this.add
      .rectangle(
        p2GoodLeft + p2GoodWidth / 2,
        COURT_Y,
        p2GoodWidth,
        76,
        0xfb923c,
        0.24,
      )
      .setStrokeStyle(1.5, 0xc2410c, 0.75);
    const p2PerfectRect = this.add
      .rectangle(
        p2PerfectLeft + p2PerfectWidth / 2,
        COURT_Y,
        p2PerfectWidth,
        76,
        0xfacc15,
        0.34,
      )
      .setStrokeStyle(2, 0xd97706, 0.9);
    this.p2ZoneHighlight = this.add.rectangle(
      p2GoodLeft + p2GoodWidth / 2,
      COURT_Y,
      p2GoodWidth,
      74,
      0xfef08a,
      0.16,
    );
    const p2ZoneHint = this.add
      .text(
        p2GoodLeft + p2GoodWidth / 2,
        COURT_Y + 46,
        ID_TEXT.liRitual.twoPlayer.zoneHintP2,
        {
          fontFamily: 'monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#fdba74',
        },
      )
      .setOrigin(0.5);

    this.p2ZoneGroup = this.add
      .container(0, 0, [p2GoodRect, p2PerfectRect, this.p2ZoneHighlight, p2ZoneHint])
      .setDepth(2)
      .setVisible(false);

    // Decorative Temple Pillars framing both sides
    this.add.image(28, 128, TEXTURE_KEYS.QILIN_GATE_PILLAR).setScale(1.1);
    this.add.image(28, 206, TEXTURE_KEYS.QILIN_GATE_PILLAR).setScale(1.1);
    this.add.image(GAME_WIDTH - 28, 128, TEXTURE_KEYS.QILIN_GATE_PILLAR).setScale(1.1);
    this.add.image(GAME_WIDTH - 28, 206, TEXTURE_KEYS.QILIN_GATE_PILLAR).setScale(1.1);

    // Participant plates
    this.leftPlayerPlate = this.add
      .text(PLAYER_X, COURT_Y + 48, ID_TEXT.liRitual.playerName, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#5eead4',
        backgroundColor: '#1f180dcc',
        padding: { x: 5, y: 1 },
      })
      .setOrigin(0.5);

    this.rightPlayerPlate = this.add
      .text(OPPONENT_X, COURT_Y + 48, ID_TEXT.liRitual.opponentName, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fde68a',
        backgroundColor: '#1f180dcc',
        padding: { x: 5, y: 1 },
      })
      .setOrigin(0.5);
  }

  private createActorsAndToken(): void {
    this.playerSprite = this.add
      .sprite(PLAYER_X, COURT_Y, SHEET_KEYS.XIAO_LI_KOI, 0)
      .setScale(1.35)
      .setDepth(10);
    this.playerSprite.play(ANIM_KEYS.XIAO_LI_KOI_IDLE_SIDE);

    this.opponentSprite = this.add
      .image(OPPONENT_X, COURT_Y, TEXTURE_KEYS.LI_OPPONENT)
      .setScale(1.35)
      .setDepth(10);

    this.tokenImage = this.add.image(0, 0, TEXTURE_KEYS.LI_TOKEN_SALUTE).setScale(1.45);
    this.tokenSymbolText = this.add
      .text(0, -1, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#1f180d',
      })
      .setOrigin(0.5);
    this.tokenArrowText = this.add
      .text(0, 22, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fffbeb',
        backgroundColor: '#1f180ddd',
        padding: { x: 4, y: 1 },
      })
      .setOrigin(0.5);

    this.tokenContainer = this.add
      .container(TRAVEL_START_X, COURT_Y - 12, [
        this.tokenImage,
        this.tokenSymbolText,
        this.tokenArrowText,
      ])
      .setDepth(16)
      .setVisible(false);
  }

  private createHud(): void {
    // Top bar matching Qilin gold-amber ceremonial theme
    this.add
      .rectangle(0, 0, GAME_WIDTH, 56, 0x241c0f, 0.96)
      .setOrigin(0, 0)
      .setStrokeStyle(1.5, 0xe6b84c);

    // Left: Title & exchange counter
    this.hudTitleText = this.add.text(14, 8, ID_TEXT.liRitual.title, {
      fontFamily: 'monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#fde68a',
    });
    this.exchangeCounterText = this.add.text(14, 29, '', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: NAGA_PALETTE.creamText,
    });

    // --- 1P HUD elements ---
    const calmBg = this.add
      .rectangle(GAME_WIDTH / 2, 28, 174, 42, 0x352915, 1)
      .setStrokeStyle(1.5, 0xd49a2a);
    const calmLabel = this.add
      .text(GAME_WIDTH / 2, 14, ID_TEXT.liRitual.calmLabel, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#e5d5b0',
      })
      .setOrigin(0.5);

    this.calmHearts = [];
    for (let i = 0; i < LI_RITUAL_CONFIG.maxMistakes; i += 1) {
      const heart = this.add
        .text(GAME_WIDTH / 2 - 26 + i * 26, 34, '♥', {
          fontFamily: 'monospace',
          fontSize: '16px',
          fontStyle: 'bold',
          color: '#fb7185',
        })
        .setOrigin(0.5);
      this.calmHearts.push(heart);
    }

    this.scoreText = this.add
      .text(GAME_WIDTH - 14, 8, '', {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: NAGA_PALETTE.creamText,
      })
      .setOrigin(1, 0);

    const targetScoreText = this.add
      .text(
        GAME_WIDTH - 14,
        28,
        ID_TEXT.liRitual.targetScoreLabel(LI_RITUAL_CONFIG.passingScore),
        {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#fde68a',
        },
      )
      .setOrigin(1, 0);

    this.comboText = this.add
      .text(GAME_WIDTH - 14, 42, '', {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#5eead4',
      })
      .setOrigin(1, 0);

    this.onePlayerHudGroup = this.add.container(0, 0, [
      calmBg,
      calmLabel,
      ...this.calmHearts,
      this.scoreText,
      targetScoreText,
      this.comboText,
    ]);

    // --- 2P HUD elements ---
    const versusBg = this.add
      .rectangle(GAME_WIDTH - 156, 28, 284, 38, 0x352915, 1)
      .setStrokeStyle(1.5, 0xfacc15);
    this.p1ScoreText = this.add
      .text(GAME_WIDTH - 284, 28, ID_TEXT.liRitual.twoPlayer.p1ScoreLabel(0), {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#5eead4',
      })
      .setOrigin(0, 0.5);
    const vsDivider = this.add
      .text(GAME_WIDTH - 156, 28, 'VS', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setOrigin(0.5);
    this.p2ScoreText = this.add
      .text(GAME_WIDTH - 28, 28, ID_TEXT.liRitual.twoPlayer.p2ScoreLabel(0), {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fdba74',
      })
      .setOrigin(1, 0.5);
    this.p2ModeBadgeText = this.add
      .text(GAME_WIDTH - 156, 12, '2P LOKAL', {
        fontFamily: 'monospace',
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(0.5);

    this.twoPlayerHudGroup = this.add
      .container(0, 0, [
        versusBg,
        this.p1ScoreText,
        vsDivider,
        this.p2ScoreText,
        this.p2ModeBadgeText,
      ])
      .setVisible(false);

    // Callout above court & feedback below court
    this.calloutText = this.add
      .text(GAME_WIDTH / 2, 74, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fffbeb',
        backgroundColor: '#2a2010dd',
        padding: { x: 10, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(12);

    this.feedbackText = this.add
      .text(GAME_WIDTH / 2, 96, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setOrigin(0.5)
      .setDepth(12);

    this.etiquetteNoteText = this.add
      .text(GAME_WIDTH / 2, 242, ID_TEXT.liRitual.etiquetteNote, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#e5d5b0',
      })
      .setOrigin(0.5);

    // 8-exchange score pip bar at very bottom
    this.pipBoxes = [];
    this.pipTexts = [];
    const pipSpacing = 54;
    const pipStartX =
      GAME_WIDTH / 2 - ((LI_RITUAL_CONFIG.totalExchanges - 1) * pipSpacing) / 2;
    for (let i = 0; i < LI_RITUAL_CONFIG.totalExchanges; i += 1) {
      const px = pipStartX + i * pipSpacing;
      const py = 342;
      const box = this.add
        .rectangle(px, py, 46, 18, 0x241c0f, 0.92)
        .setStrokeStyle(1, 0x7a6539);
      const txt = this.add
        .text(px, py, '-', {
          fontFamily: 'monospace',
          fontSize: '9px',
          color: '#bfa97e',
        })
        .setOrigin(0.5);
      this.pipBoxes.push(box);
      this.pipTexts.push(txt);
    }
  }

  private createActionButtons(): void {
    const btnY = 286;

    // --- 1P Action Buttons ---
    this.saluteBtnBg = this.add
      .rectangle(GAME_WIDTH / 2 - 126, btnY, 218, 40, 0x855210)
      .setStrokeStyle(2, 0xfacc15)
      .setInteractive({ useHandCursor: true });

    const saluteTitle = this.add
      .text(
        GAME_WIDTH / 2 - 126,
        btnY - 8,
        `${ID_TEXT.liRitual.moves.salute.symbol}  ${ID_TEXT.liRitual.moves.salute.name}`,
        {
          fontFamily: 'monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#fffbeb',
        },
      )
      .setOrigin(0.5);

    const saluteHint = this.add
      .text(
        GAME_WIDTH / 2 - 126,
        btnY + 10,
        ID_TEXT.liRitual.moves.salute.buttonHint,
        {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#fde68a',
        },
      )
      .setOrigin(0.5);

    this.saluteBtnBg.on('pointerdown', () => {
      if (
        this.playMode === '1p' &&
        this.phase === 'incoming' &&
        this.time.now >= this.canAcceptInputAfterTime
      ) {
        this.handlePlayerEtiquetteInput('salute', 'p1');
      }
    });

    this.bowBtnBg = this.add
      .rectangle(GAME_WIDTH / 2 + 126, btnY, 218, 40, 0x165363)
      .setStrokeStyle(2, 0x5eead4)
      .setInteractive({ useHandCursor: true });

    const bowTitle = this.add
      .text(
        GAME_WIDTH / 2 + 126,
        btnY - 8,
        `${ID_TEXT.liRitual.moves.bow.symbol}  ${ID_TEXT.liRitual.moves.bow.name}`,
        {
          fontFamily: 'monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#f0fdfa',
        },
      )
      .setOrigin(0.5);

    const bowHint = this.add
      .text(
        GAME_WIDTH / 2 + 126,
        btnY + 10,
        ID_TEXT.liRitual.moves.bow.buttonHint,
        {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#99f6e4',
        },
      )
      .setOrigin(0.5);

    this.bowBtnBg.on('pointerdown', () => {
      if (
        this.playMode === '1p' &&
        this.phase === 'incoming' &&
        this.time.now >= this.canAcceptInputAfterTime
      ) {
        this.handlePlayerEtiquetteInput('bow', 'p1');
      }
    });

    const controlsSummary = this.add
      .text(GAME_WIDTH / 2, 318, ID_TEXT.liRitual.controlsHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#e5d5b0',
      })
      .setOrigin(0.5);

    this.onePlayerControlsGroup = this.add.container(0, 0, [
      this.saluteBtnBg,
      saluteTitle,
      saluteHint,
      this.bowBtnBg,
      bowTitle,
      bowHint,
      controlsSummary,
    ]);

    // --- 2P Dual Keyboard Control Guide Cards ---
    this.p1PanelBg = this.add
      .rectangle(168, 290, 286, 48, 0x12383a, 0.94)
      .setStrokeStyle(2, 0x5eead4);
    const p1Title = this.add
      .text(168, 275, ID_TEXT.liRitual.twoPlayer.p1Name, {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#5eead4',
      })
      .setOrigin(0.5);
    const p1SaluteBtn = this.add
      .rectangle(100, 298, 128, 20, 0x6b420c)
      .setStrokeStyle(1, 0xfacc15)
      .setInteractive({ useHandCursor: true });
    const p1SaluteLabel = this.add
      .text(100, 298, '[A/F] 敬 Hormat', {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(0.5);
    const p1BowBtn = this.add
      .rectangle(236, 298, 128, 20, 0x165363)
      .setStrokeStyle(1, 0x5eead4)
      .setInteractive({ useHandCursor: true });
    const p1BowLabel = this.add
      .text(236, 298, '[D/G] 禮 Bungkuk', {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#ccfbf1',
      })
      .setOrigin(0.5);

    p1SaluteBtn.on('pointerdown', () => {
      if (this.playMode === '2p' && this.phase === 'incoming' && this.currentReceiver === 'p1') {
        this.handlePlayerEtiquetteInput('salute', 'p1');
      }
    });
    p1BowBtn.on('pointerdown', () => {
      if (this.playMode === '2p' && this.phase === 'incoming' && this.currentReceiver === 'p1') {
        this.handlePlayerEtiquetteInput('bow', 'p1');
      }
    });

    this.p2PanelBg = this.add
      .rectangle(472, 290, 286, 48, 0x3b2212, 0.94)
      .setStrokeStyle(2, 0xfdba74);
    const p2Title = this.add
      .text(472, 275, ID_TEXT.liRitual.twoPlayer.p2Name, {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fdba74',
      })
      .setOrigin(0.5);
    const p2SaluteBtn = this.add
      .rectangle(404, 298, 128, 20, 0x6b420c)
      .setStrokeStyle(1, 0xfacc15)
      .setInteractive({ useHandCursor: true });
    const p2SaluteLabel = this.add
      .text(404, 298, '[←/K] 敬 Hormat', {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(0.5);
    const p2BowBtn = this.add
      .rectangle(540, 298, 128, 20, 0x165363)
      .setStrokeStyle(1, 0x5eead4)
      .setInteractive({ useHandCursor: true });
    const p2BowLabel = this.add
      .text(540, 298, '[→/L] 禮 Bungkuk', {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#ccfbf1',
      })
      .setOrigin(0.5);

    p2SaluteBtn.on('pointerdown', () => {
      if (this.playMode === '2p' && this.phase === 'incoming' && this.currentReceiver === 'p2') {
        this.handlePlayerEtiquetteInput('salute', 'p2');
      }
    });
    p2BowBtn.on('pointerdown', () => {
      if (this.playMode === '2p' && this.phase === 'incoming' && this.currentReceiver === 'p2') {
        this.handlePlayerEtiquetteInput('bow', 'p2');
      }
    });

    this.twoPlayerControlsGroup = this.add
      .container(0, 0, [
        this.p1PanelBg,
        p1Title,
        p1SaluteBtn,
        p1SaluteLabel,
        p1BowBtn,
        p1BowLabel,
        this.p2PanelBg,
        p2Title,
        p2SaluteBtn,
        p2SaluteLabel,
        p2BowBtn,
        p2BowLabel,
      ])
      .setVisible(false);
  }

  private createModeSelectOverlay(): void {
    const ms = ID_TEXT.liRitual.modeSelect;
    const dim = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x140f08, 0.84)
      .setInteractive();

    const card = createPixelPanelGraphics(
      this,
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      536,
      264,
      'gold',
      { alpha: 0.98, withRollers: true },
    );

    const heading = this.add
      .text(GAME_WIDTH / 2, 74, ms.heading, {
        fontFamily: 'monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setOrigin(0.5);

    const subtitle = this.add
      .text(GAME_WIDTH / 2, 96, ms.subtitle, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#e5d5b0',
      })
      .setOrigin(0.5);

    // 1P Card
    this.mode1pCard = this.add
      .rectangle(GAME_WIDTH / 2 - 126, 166, 234, 96, 0x163d36)
      .setStrokeStyle(2, 0xfacc15)
      .setInteractive({ useHandCursor: true });
    this.mode1pTitle = this.add
      .text(GAME_WIDTH / 2 - 126, 136, ms.onePlayerTitle, {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(0.5);
    const mode1pDesc = this.add
      .text(GAME_WIDTH / 2 - 126, 172, ms.onePlayerDesc, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#f4f7ec',
        align: 'center',
        wordWrap: { width: 210 },
      })
      .setOrigin(0.5);

    this.mode1pCard.on('pointerover', () => {
      this.selectedModeIndex = 0;
      this.renderModeSelectCards();
    });
    this.mode1pCard.on('pointerdown', () => {
      this.startMatchWithMode('1p');
    });

    // 2P Card
    this.mode2pCard = this.add
      .rectangle(GAME_WIDTH / 2 + 126, 166, 234, 96, 0x3b2514)
      .setStrokeStyle(1.5, 0x9c7c3d)
      .setInteractive({ useHandCursor: true });
    this.mode2pTitle = this.add
      .text(GAME_WIDTH / 2 + 126, 136, ms.twoPlayerTitle, {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fdba74',
      })
      .setOrigin(0.5);
    const mode2pDesc = this.add
      .text(GAME_WIDTH / 2 + 126, 172, ms.twoPlayerDesc, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#f4f7ec',
        align: 'center',
        wordWrap: { width: 210 },
      })
      .setOrigin(0.5);

    this.mode2pCard.on('pointerover', () => {
      this.selectedModeIndex = 1;
      this.renderModeSelectCards();
    });
    this.mode2pCard.on('pointerdown', () => {
      this.startMatchWithMode('2p');
    });

    // Clear 2P key guide box
    const guideBg = this.add
      .rectangle(GAME_WIDTH / 2, 242, 490, 40, 0x1b140a, 0.96)
      .setStrokeStyle(1, 0x7a6539);
    const p1Guide = this.add
      .text(GAME_WIDTH / 2, 233, ms.p1KeysSummary, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#5eead4',
      })
      .setOrigin(0.5);
    const p2Guide = this.add
      .text(GAME_WIDTH / 2, 250, ms.p2KeysSummary, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fdba74',
      })
      .setOrigin(0.5);

    const footerHint = this.add
      .text(GAME_WIDTH / 2, 282, ms.controlsHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#e5d5b0',
      })
      .setOrigin(0.5);

    this.modeSelectOverlay = this.add
      .container(0, 0, [
        dim,
        card,
        heading,
        subtitle,
        this.mode1pCard,
        this.mode1pTitle,
        mode1pDesc,
        this.mode2pCard,
        this.mode2pTitle,
        mode2pDesc,
        guideBg,
        p1Guide,
        p2Guide,
        footerHint,
      ])
      .setDepth(60)
      .setVisible(false);
  }

  private renderModeSelectCards(): void {
    const is1P = this.selectedModeIndex === 0;
    this.mode1pCard
      .setFillStyle(is1P ? 0x1d5e50 : 0x17322d)
      .setStrokeStyle(is1P ? 2.5 : 1, is1P ? 0xfacc15 : 0x4b7780);
    this.mode1pTitle.setColor(is1P ? '#fef08a' : '#9bc4b8');

    this.mode2pCard
      .setFillStyle(!is1P ? 0x6b3a16 : 0x332012)
      .setStrokeStyle(!is1P ? 2.5 : 1, !is1P ? 0xfacc15 : 0x7a6539);
    this.mode2pTitle.setColor(!is1P ? '#fef08a' : '#d6b698');
  }

  private createResultOverlay(): void {
    const dim = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x140f08, 0.8)
      .setInteractive();

    const card = createPixelPanelGraphics(
      this,
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      488,
      250,
      'gold',
      { alpha: 0.98, withRollers: true },
    );

    this.resultHeadingText = this.add
      .text(GAME_WIDTH / 2, 90, '', {
        fontFamily: 'monospace',
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setOrigin(0.5);

    this.resultScoreLineText = this.add
      .text(GAME_WIDTH / 2, 124, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: NAGA_PALETTE.creamText,
      })
      .setOrigin(0.5);

    this.resultBreakdownText = this.add
      .text(GAME_WIDTH / 2, 150, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#5eead4',
      })
      .setOrigin(0.5);

    this.resultDetailText = this.add
      .text(GAME_WIDTH / 2, 186, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: NAGA_PALETTE.creamText,
        align: 'center',
        wordWrap: { width: 432 },
      })
      .setOrigin(0.5);

    this.resultReturnBtn = this.add
      .rectangle(GAME_WIDTH / 2 - 144, 238, 140, 32, 0x26896d)
      .setStrokeStyle(2, NAGA_PALETTE.goldAccent)
      .setInteractive({ useHandCursor: true });
    this.resultReturnText = this.add
      .text(GAME_WIDTH / 2 - 144, 238, ID_TEXT.liRitual.returnToIslandButton, {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    this.resultReturnBtn.on('pointerover', () => this.resultReturnBtn.setFillStyle(0x31a887));
    this.resultReturnBtn.on('pointerout', () => this.resultReturnBtn.setFillStyle(0x26896d));
    this.resultReturnBtn.on('pointerdown', () => this.completeAndExit());

    this.resultRetryBtn = this.add
      .rectangle(GAME_WIDTH / 2, 238, 128, 32, 0x574323)
      .setStrokeStyle(1.5, 0xfacc15)
      .setInteractive({ useHandCursor: true });
    this.resultRetryText = this.add
      .text(GAME_WIDTH / 2, 238, ID_TEXT.liRitual.playAgainButton, {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: NAGA_PALETTE.creamText,
      })
      .setOrigin(0.5);

    this.resultRetryBtn.on('pointerover', () => this.resultRetryBtn.setFillStyle(0x75592e));
    this.resultRetryBtn.on('pointerout', () => this.resultRetryBtn.setFillStyle(0x574323));
    this.resultRetryBtn.on('pointerdown', () => this.startMatchWithMode(this.playMode));

    this.resultModeBtn = this.add
      .rectangle(GAME_WIDTH / 2 + 144, 238, 128, 32, 0x3b2e18)
      .setStrokeStyle(1.5, 0x9c7c3d)
      .setInteractive({ useHandCursor: true });
    this.resultModeText = this.add
      .text(GAME_WIDTH / 2 + 144, 238, ID_TEXT.liRitual.twoPlayer.changeModeButton, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#fde68a',
      })
      .setOrigin(0.5);

    this.resultModeBtn.on('pointerover', () => this.resultModeBtn.setFillStyle(0x574323));
    this.resultModeBtn.on('pointerout', () => this.resultModeBtn.setFillStyle(0x3b2e18));
    this.resultModeBtn.on('pointerdown', () => this.openModeSelect());

    this.resultHintText = this.add
      .text(GAME_WIDTH / 2, 276, ID_TEXT.liRitual.resultControlsHint, {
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
        this.resultScoreLineText,
        this.resultBreakdownText,
        this.resultDetailText,
        this.resultReturnBtn,
        this.resultReturnText,
        this.resultRetryBtn,
        this.resultRetryText,
        this.resultModeBtn,
        this.resultModeText,
        this.resultHintText,
      ])
      .setDepth(55)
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
    this.fKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F);
    this.gKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.G);
    this.kKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.K);
    this.lKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.L);
    this.oneKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ONE);
    this.twoKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TWO);
    this.mKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.M);
    this.escKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    this.spaceKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.enterKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    this.retryKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);
  }

  private beginExchange(): void {
    const move = this.sequence[this.exchangeIndex] ?? 'salute';
    const moveText = ID_TEXT.liRitual.moves[move];

    this.phase = 'serving';
    this.progress = 0;

    if (this.playMode === '2p') {
      this.currentReceiver = getLiTwoPlayerReceiver(this.exchangeIndex);
      this.currentTravelDurationMs = getLiTwoPlayerTravelDurationMs(this.exchangeIndex);
    } else {
      this.currentReceiver = 'p1';
      this.currentTravelDurationMs = getExchangeTravelDurationMs(this.exchangeIndex);
    }

    const isP2Receiving = this.playMode === '2p' && this.currentReceiver === 'p2';
    this.tokenContainer.setVisible(false);
    this.zoneHighlight.setAlpha(isP2Receiving ? 0.14 : 0.24);
    this.p2ZoneHighlight.setAlpha(isP2Receiving ? 0.24 : 0.14);

    if (this.playMode === '2p') {
      this.p1PanelBg.setStrokeStyle(isP2Receiving ? 1 : 2.5, isP2Receiving ? 0x2c6963 : 0x5eead4);
      this.p2PanelBg.setStrokeStyle(isP2Receiving ? 2.5 : 1, isP2Receiving ? 0xfacc15 : 0x7a6539);
      this.calloutText
        .setText(
          isP2Receiving
            ? ID_TEXT.liRitual.twoPlayer.p2TurnCallout(moveText.name)
            : ID_TEXT.liRitual.twoPlayer.p1TurnCallout(moveText.name),
        )
        .setColor(isP2Receiving ? '#fdba74' : '#5eead4');
    } else {
      this.calloutText
        .setText(ID_TEXT.liRitual.incomingCallout(moveText.name))
        .setColor(move === 'salute' ? '#fde68a' : '#99f6e4');
    }
    this.updateHudDisplays();

    // Server brief bow/serve pose
    const serverSprite = isP2Receiving ? this.playerSprite : this.opponentSprite;
    const serverBaseX = isP2Receiving ? PLAYER_X : OPPONENT_X;
    this.tweens.add({
      targets: serverSprite,
      x: isP2Receiving ? serverBaseX + 10 : serverBaseX - 10,
      duration: 180,
      yoyo: true,
      ease: 'Sine.easeInOut',
    });

    const startX = isP2Receiving ? TRAVEL_END_X : TRAVEL_START_X;
    const keyHint =
      this.playMode === '2p'
        ? isP2Receiving
          ? move === 'salute'
            ? '[←/K]'
            : '[→/L]'
          : move === 'salute'
            ? '[A/F]'
            : '[D/G]'
        : moveText.buttonHint;

    this.pendingTimer = this.time.delayedCall(420, () => {
      this.phase = 'incoming';
      this.progress = 0;
      this.tokenImage.setTexture(
        move === 'salute'
          ? TEXTURE_KEYS.LI_TOKEN_SALUTE
          : TEXTURE_KEYS.LI_TOKEN_BOW,
      );
      this.tokenSymbolText.setText(moveText.symbol);
      this.tokenArrowText
        .setText(`${keyHint} ${moveText.shortName}`)
        .setColor(move === 'salute' ? '#fde68a' : '#99f6e4');
      this.tokenContainer
        .setPosition(startX, COURT_Y - 12)
        .setScale(1)
        .setAlpha(1)
        .setVisible(true);
    });
  }

  private handlePlayerEtiquetteInput(
    playerMove: EtiquetteMove,
    playerSlot: LiPlayerSlot,
  ): void {
    if (this.phase !== 'incoming') {
      return;
    }

    const expectedMove = this.sequence[this.exchangeIndex] ?? 'salute';
    const outcome = evaluateEtiquetteResponse({
      expectedMove,
      playerMove,
      progress: this.progress,
    });

    if (this.playMode === '1p') {
      const pressedBtn = playerMove === 'salute' ? this.saluteBtnBg : this.bowBtnBg;
      this.tweens.add({
        targets: pressedBtn,
        scaleX: 0.96,
        scaleY: 0.94,
        duration: 90,
        yoyo: true,
      });
    } else {
      const panel = playerSlot === 'p1' ? this.p1PanelBg : this.p2PanelBg;
      this.tweens.add({
        targets: panel,
        scaleX: 0.97,
        scaleY: 0.95,
        duration: 90,
        yoyo: true,
      });
    }

    this.recordOutcomeAndTransition(outcome, playerSlot);
  }

  private handleLateMiss(): void {
    const expectedMove = this.sequence[this.exchangeIndex] ?? 'salute';
    const outcome = evaluateEtiquetteResponse({
      expectedMove,
      playerMove: null,
      progress: this.progress,
    });
    this.recordOutcomeAndTransition(outcome, this.currentReceiver);
  }

  private recordOutcomeAndTransition(
    outcome: ExchangeOutcome,
    receiverSlot: LiPlayerSlot,
  ): void {
    if (this.playMode === '1p') {
      this.outcomes.push(outcome);
    } else if (receiverSlot === 'p1') {
      this.p1Outcomes.push(outcome);
    } else {
      this.p2Outcomes.push(outcome);
    }

    this.updatePip(this.exchangeIndex, outcome, receiverSlot);

    if (outcome.matched) {
      this.streak += 1;
      this.phase = 'returning';
      this.zoneHighlight.setAlpha(0.18);
      this.p2ZoneHighlight.setAlpha(0.18);

      if (this.playMode === '2p') {
        const prefix =
          receiverSlot === 'p1'
            ? ID_TEXT.liRitual.twoPlayer.p1Short
            : ID_TEXT.liRitual.twoPlayer.p2Short;
        this.calloutText
          .setText(
            receiverSlot === 'p1'
              ? ID_TEXT.liRitual.twoPlayer.p1ReturnCallout
              : ID_TEXT.liRitual.twoPlayer.p2ReturnCallout,
          )
          .setColor(receiverSlot === 'p1' ? '#5eead4' : '#fdba74');
        this.feedbackText
          .setText(`${prefix}: ${ID_TEXT.liRitual.grades[outcome.grade]}`)
          .setColor(outcome.grade === 'perfect' ? '#fde68a' : '#5eead4');
      } else {
        this.calloutText.setText(ID_TEXT.liRitual.returnCallout).setColor('#5eead4');
        this.feedbackText
          .setText(ID_TEXT.liRitual.grades[outcome.grade])
          .setColor(outcome.grade === 'perfect' ? '#fde68a' : '#5eead4');
      }
      this.updateHudDisplays();

      const receiverSprite =
        receiverSlot === 'p2' && this.playMode === '2p'
          ? this.opponentSprite
          : this.playerSprite;
      const receiverBaseX =
        receiverSlot === 'p2' && this.playMode === '2p' ? OPPONENT_X : PLAYER_X;
      this.tweens.add({
        targets: receiverSprite,
        x:
          receiverSlot === 'p2' && this.playMode === '2p'
            ? receiverBaseX - 14
            : receiverBaseX + 14,
        scaleX: 1.5,
        scaleY: 1.5,
        duration: 140,
        yoyo: true,
        ease: 'Quad.easeOut',
      });

      const startX = this.tokenContainer.x;
      const startY = this.tokenContainer.y;
      const returnDestX =
        receiverSlot === 'p2' && this.playMode === '2p'
          ? TRAVEL_END_X
          : TRAVEL_START_X;
      const progressObj = { t: 0 };
      this.activeTween = this.tweens.add({
        targets: progressObj,
        t: 1,
        duration: 340,
        ease: 'Cubic.easeOut',
        onUpdate: () => {
          const t = progressObj.t;
          const x = Phaser.Math.Linear(startX, returnDestX, t);
          const y = Phaser.Math.Linear(startY, COURT_Y - 14, t) - Math.sin(t * Math.PI) * 26;
          this.tokenContainer.setPosition(x, y);
        },
        onComplete: () => {
          this.tokenContainer.setVisible(false);
          this.advanceAfterExchange();
        },
      });
      return;
    }

    // Mistake path (early / late / wrong move)
    this.streak = 0;
    this.phase = 'feedback';
    this.zoneHighlight.setAlpha(0.16);
    this.p2ZoneHighlight.setAlpha(0.16);

    const feedbackMsg =
      this.playMode === '2p'
        ? `${receiverSlot === 'p1' ? ID_TEXT.liRitual.twoPlayer.p1Short : ID_TEXT.liRitual.twoPlayer.p2Short}: ${ID_TEXT.liRitual.grades[outcome.grade]}`
        : ID_TEXT.liRitual.grades[outcome.grade];

    this.feedbackText.setText(feedbackMsg).setColor(NAGA_PALETTE.dangerText);
    this.updateHudDisplays();

    this.activeTween = this.tweens.add({
      targets: this.tokenContainer,
      alpha: 0,
      scaleX: 0.7,
      scaleY: 0.7,
      duration: 240,
      onComplete: () => {
        this.tokenContainer.setVisible(false);
      },
    });

    this.pendingTimer = this.time.delayedCall(680, () => {
      this.advanceAfterExchange();
    });
  }

  private advanceAfterExchange(): void {
    if (this.playMode === '2p') {
      if (this.exchangeIndex + 1 >= LI_TWO_PLAYER_CONFIG.totalExchanges) {
        this.finishTwoPlayerMatch();
        return;
      }
      this.exchangeIndex += 1;
      this.beginExchange();
      return;
    }

    if (
      hasExceededMistakeLimit(this.outcomes) ||
      this.exchangeIndex + 1 >= LI_RITUAL_CONFIG.totalExchanges
    ) {
      this.finishOnePlayerMatch();
      return;
    }

    this.exchangeIndex += 1;
    this.beginExchange();
  }

  private finishOnePlayerMatch(): void {
    this.clearPendingTimersAndTweens();
    this.phase = 'finished';
    this.tokenContainer.setVisible(false);

    const matchResult = evaluateLiRitualMatch(
      this.outcomes,
      this.config.virtueReward,
    );
    this.finalResult = { ...matchResult, mode: '1p' };

    // Persist immediately so progress survives even if user refreshes on results screen
    const store = getProgressStore(this);
    store.recordMiniGameResult(this.finalResult);
    this.game.events.emit(GAME_EVENTS.PROGRESS_UPDATED);
    getAudioManager(this).playSfx(matchResult.won ? 'win' : 'lose');

    const summary = summarizeLiOutcomes(this.outcomes);

    this.resultHeadingText
      .setText(
        matchResult.won
          ? ID_TEXT.liRitual.resultHeadingWin
          : ID_TEXT.liRitual.resultHeadingLose,
      )
      .setColor(matchResult.won ? '#fde68a' : NAGA_PALETTE.dangerText);

    this.resultScoreLineText.setText(
      ID_TEXT.liRitual.resultScoreLine(
        matchResult.score,
        matchResult.maxScore,
        LI_RITUAL_CONFIG.passingScore,
      ),
    );

    this.resultBreakdownText.setText(
      ID_TEXT.liRitual.resultBreakdown(
        summary.perfectCount,
        summary.goodCount,
        summary.mistakeCount,
      ),
    );

    if (matchResult.won && matchResult.virtueEarned) {
      const virtueLabel = ID_TEXT.virtues[matchResult.virtueEarned].fullName;
      this.resultDetailText.setText(ID_TEXT.liRitual.resultWinDetail(virtueLabel));
    } else if (hasExceededMistakeLimit(this.outcomes)) {
      this.resultDetailText.setText(ID_TEXT.liRitual.resultLoseMistakesDetail);
    } else {
      this.resultDetailText.setText(ID_TEXT.liRitual.resultLoseScoreDetail);
    }

    this.resultRetryText.setText(ID_TEXT.liRitual.playAgainButton);
    this.resultHintText.setText(ID_TEXT.liRitual.resultControlsHint);
    this.resultOverlay.setVisible(true);
  }

  private finishTwoPlayerMatch(): void {
    this.clearPendingTimersAndTweens();
    this.phase = 'finished';
    this.tokenContainer.setVisible(false);

    const duel = evaluateLiTwoPlayerMatch(this.p1Outcomes, this.p2Outcomes);

    // Local 2P NEVER saves to ProgressStore or alters tournament virtues/scores
    this.finalResult = {
      miniGameId: 'li_ritual',
      won: false,
      score: 0,
      maxScore: LI_RITUAL_CONFIG.maxTotalScore,
      virtueEarned: null,
      mode: '2p',
    };

    const tp = ID_TEXT.liRitual.twoPlayer;
    if (duel.winner === 'p1') {
      this.resultHeadingText.setText(tp.resultHeadingP1Win).setColor('#5eead4');
    } else if (duel.winner === 'p2') {
      this.resultHeadingText.setText(tp.resultHeadingP2Win).setColor('#fdba74');
    } else {
      this.resultHeadingText.setText(tp.resultHeadingDraw).setColor('#fde68a');
    }

    this.resultScoreLineText.setText(
      tp.resultScoreLine(duel.p1.totalScore, duel.p2.totalScore),
    );
    this.resultBreakdownText.setText(
      tp.resultBreakdown(
        duel.p1.perfectCount,
        duel.p1.mistakeCount,
        duel.p2.perfectCount,
        duel.p2.mistakeCount,
      ),
    );
    this.resultDetailText.setText(tp.resultNoteNoProgress);
    this.resultRetryText.setText(tp.rematchButton);
    this.resultHintText.setText(tp.resultControlsHint);
    this.resultOverlay.setVisible(true);
    getAudioManager(this).playSfx('win');
  }

  private completeAndExit(): void {
    if (!this.finalResult) {
      return;
    }
    this.config.onComplete(this.finalResult);
  }

  private updateHudDisplays(): void {
    const total =
      this.playMode === '2p'
        ? LI_TWO_PLAYER_CONFIG.totalExchanges
        : LI_RITUAL_CONFIG.totalExchanges;
    const shownExchange = Math.min(this.exchangeIndex + 1, total);

    this.exchangeCounterText.setText(
      ID_TEXT.liRitual.exchangeCounter(shownExchange, total),
    );

    if (this.playMode === '2p') {
      const p1Summary = summarizeLiOutcomes(this.p1Outcomes);
      const p2Summary = summarizeLiOutcomes(this.p2Outcomes);
      this.p1ScoreText.setText(ID_TEXT.liRitual.twoPlayer.p1ScoreLabel(p1Summary.totalScore));
      this.p2ScoreText.setText(ID_TEXT.liRitual.twoPlayer.p2ScoreLabel(p2Summary.totalScore));
      return;
    }

    const summary = summarizeLiOutcomes(this.outcomes);
    const mistakes = countMistakes(this.outcomes);
    const remainingCalm = Math.max(0, LI_RITUAL_CONFIG.maxMistakes - mistakes);

    this.scoreText.setText(ID_TEXT.liRitual.scoreLabel(summary.totalScore));
    this.comboText.setText(
      this.streak >= 2 ? ID_TEXT.liRitual.comboLabel(this.streak) : '',
    );

    this.calmHearts.forEach((heart, idx) => {
      const intact = idx < remainingCalm;
      heart.setColor(intact ? '#fb7185' : '#4a3d28');
      heart.setAlpha(intact ? 1 : 0.45);
    });
  }

  private updatePip(
    index: number,
    outcome: ExchangeOutcome,
    receiverSlot: LiPlayerSlot,
  ): void {
    const box = this.pipBoxes[index];
    const txt = this.pipTexts[index];
    if (!box || !txt) {
      return;
    }

    const prefix =
      this.playMode === '2p'
        ? receiverSlot === 'p1'
          ? '1:'
          : '2:'
        : '';

    if (outcome.grade === 'perfect') {
      box.setFillStyle(0x523f11, 0.96).setStrokeStyle(1.5, 0xfacc15);
      txt.setText(`${prefix}+${outcome.score}`).setColor('#fef08a');
    } else if (outcome.grade === 'good') {
      box.setFillStyle(0x164e4a, 0.96).setStrokeStyle(1.5, 0x5eead4);
      txt.setText(`${prefix}+${outcome.score}`).setColor('#99f6e4');
    } else {
      box.setFillStyle(0x4a1d24, 0.96).setStrokeStyle(1.5, 0xf87171);
      txt.setText(`${prefix}0`).setColor('#fca5a5');
    }
  }

  private resetPips(): void {
    for (let i = 0; i < this.pipBoxes.length; i += 1) {
      this.pipBoxes[i].setFillStyle(0x241c0f, 0.92).setStrokeStyle(1, 0x7a6539);
      this.pipTexts[i].setText('-').setColor('#bfa97e');
    }
  }

  private clearPendingTimersAndTweens(): void {
    if (this.pendingTimer) {
      this.pendingTimer.remove(false);
      this.pendingTimer = null;
    }
    if (this.activeTween) {
      this.activeTween.stop();
      this.activeTween = null;
    }
  }
}
