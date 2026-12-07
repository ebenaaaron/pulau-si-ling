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
import { CUJU_VIRTUE_REWARD } from '../game/virtues.js';
import { ID_TEXT } from '../i18n/id.js';
import {
  CUJU_CONFIG,
  CUJU_TWO_PLAYER_CONFIG,
  calculateCujuScore,
  createInitialCujuState,
  createInitialCujuTwoPlayerState,
  evaluateCujuMatch,
  evaluateCujuTwoPlayerMatch,
  getContextualCujuAction,
  getContextualCujuTwoPlayerAction,
  performCujuAction,
  performCujuTwoPlayerAction,
  stepCujuState,
  stepCujuTwoPlayerState,
  switchCujuTwoPlayerLane,
  switchXiaoLiLane,
  type CujuActorId,
  type CujuPlayerSlot,
  type CujuState,
  type CujuTwoPlayerState,
} from '../minigames/cuju/cujuLogic.js';
import type {
  MiniGame,
  MiniGameConfig,
  MiniGameId,
  MiniGamePlayMode,
  MiniGameResult,
} from '../minigames/types.js';

interface CujuSceneData {
  readonly config?: MiniGameConfig;
}

const FIELD_LEFT_X = 48;
const FIELD_RIGHT_X = 592;
const FIELD_WIDTH = FIELD_RIGHT_X - FIELD_LEFT_X;
const FIELD_TOP_Y = 58;
const FIELD_BOTTOM_Y = 258;
const LANE_Y: readonly number[] = [94, 158, 222];

function fieldXToScreenX(fieldX: number): number {
  return FIELD_LEFT_X + (fieldX / CUJU_CONFIG.fieldLength) * FIELD_WIDTH;
}

function lanePosToScreenY(lanePos: number): number {
  const clamped = Math.min(2, Math.max(0, lanePos));
  const lower = Math.floor(clamped);
  const upper = Math.min(2, lower + 1);
  const t = clamped - lower;
  return LANE_Y[lower] + (LANE_Y[upper] - LANE_Y[lower]) * t;
}

function formatClock(seconds: number): string {
  const totalSec = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export class CujuScene extends Phaser.Scene implements MiniGame {
  public readonly id: MiniGameId = 'cuju_ball';

  private config!: MiniGameConfig;
  private playMode: MiniGamePlayMode = '1p';
  private inModeSelect = true;
  private selectedModeIndex: 0 | 1 = 0;

  private state: CujuState = createInitialCujuState();
  private twoPlayerState: CujuTwoPlayerState = createInitialCujuTwoPlayerState();
  private finalResult: MiniGameResult | null = null;
  private canAcceptInputAfterTime = 0;
  private resultAcceptInputAfterTime = 0;
  private feedbackUntilTime = 0;

  // Pitch & dynamic indicators
  private pitchGraphics!: Phaser.GameObjects.Graphics;
  private dynamicOverlayGraphics!: Phaser.GameObjects.Graphics;

  // Actor & ball visuals
  private actorSprites!: Record<CujuActorId, Phaser.GameObjects.Sprite | Phaser.GameObjects.Image>;
  private xiaoLiHalo!: Phaser.GameObjects.Ellipse;
  private p2Halo!: Phaser.GameObjects.Ellipse;
  private xiaoLiTag!: Phaser.GameObjects.Text;
  private mateTopTag!: Phaser.GameObjects.Text;
  private mateBotTag!: Phaser.GameObjects.Text;
  private p2CaptainTag!: Phaser.GameObjects.Text;
  private keeperTag!: Phaser.GameObjects.Text;
  private ballShadow!: Phaser.GameObjects.Ellipse;
  private ballSprite!: Phaser.GameObjects.Sprite;
  private goalBannerContainer!: Phaser.GameObjects.Container;
  private goalBannerText!: Phaser.GameObjects.Text;

  // HUD elements
  private hudTitleText!: Phaser.GameObjects.Text;
  private scoreBoardText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private pointsText!: Phaser.GameObjects.Text;
  private feedbackText!: Phaser.GameObjects.Text;

  // On-screen 1P & 2P control groups
  private onePlayerControlsGroup!: Phaser.GameObjects.Container;
  private twoPlayerControlsGroup!: Phaser.GameObjects.Container;
  private moveBtnBg!: Phaser.GameObjects.Rectangle;
  private actionBtnBg!: Phaser.GameObjects.Rectangle;
  private actionBtnLabel!: Phaser.GameObjects.Text;
  private p1PanelBg!: Phaser.GameObjects.Rectangle;
  private p1ActionLabel!: Phaser.GameObjects.Text;
  private p2PanelBg!: Phaser.GameObjects.Rectangle;
  private p2ActionLabel!: Phaser.GameObjects.Text;

  // Mode selection overlay
  private modeSelectOverlay!: Phaser.GameObjects.Container;
  private mode1pCard!: Phaser.GameObjects.Rectangle;
  private mode2pCard!: Phaser.GameObjects.Rectangle;
  private mode1pTitle!: Phaser.GameObjects.Text;
  private mode2pTitle!: Phaser.GameObjects.Text;

  // Result overlay
  private resultOverlay!: Phaser.GameObjects.Container;
  private resultHeadingText!: Phaser.GameObjects.Text;
  private resultGoalSummaryText!: Phaser.GameObjects.Text;
  private resultStatsText!: Phaser.GameObjects.Text;
  private resultScoreText!: Phaser.GameObjects.Text;
  private resultDetailText!: Phaser.GameObjects.Text;
  private resultRetryText!: Phaser.GameObjects.Text;
  private resultHintText!: Phaser.GameObjects.Text;

  // Keyboard bindings
  private upKey?: Phaser.Input.Keyboard.Key;
  private downKey?: Phaser.Input.Keyboard.Key;
  private leftKey?: Phaser.Input.Keyboard.Key;
  private rightKey?: Phaser.Input.Keyboard.Key;
  private wKey?: Phaser.Input.Keyboard.Key;
  private sKey?: Phaser.Input.Keyboard.Key;
  private aKey?: Phaser.Input.Keyboard.Key;
  private dKey?: Phaser.Input.Keyboard.Key;
  private fKey?: Phaser.Input.Keyboard.Key;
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
    super(SCENE_KEYS.CUJU);
  }

  public init(data?: CujuSceneData): void {
    const store = getProgressStore(this);
    this.config = data?.config ?? {
      miniGameId: 'cuju_ball',
      virtueReward: CUJU_VIRTUE_REWARD,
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
    this.pitchGraphics = this.add.graphics().setDepth(1);
    this.dynamicOverlayGraphics = this.add.graphics().setDepth(5);

    this.drawPitchBackdrop(false);
    // 16-bit woven silk & bamboo Cuju goals on left and right ends
    const goalCenterY = (FIELD_TOP_Y + FIELD_BOTTOM_Y) / 2;
    this.add.image(FIELD_LEFT_X - 17, goalCenterY, TEXTURE_KEYS.MG_CUJU_GOAL_LEFT).setDepth(3);
    this.add.image(FIELD_RIGHT_X + 17, goalCenterY, TEXTURE_KEYS.MG_CUJU_GOAL_RIGHT).setDepth(3);
    this.createHud();
    this.createActorsAndBall();
    this.createActionButtons();
    this.createModeSelectOverlay();
    this.createResultOverlay();
    this.setupInput();
    bindMiniGameAudio(this, true);

    this.start(this.config);
  }

  public start(config: MiniGameConfig): void {
    this.config = config;
    this.finalResult = null;
    this.openModeSelect();
  }

  private openModeSelect(): void {
    this.inModeSelect = true;
    this.finalResult = null;
    this.canAcceptInputAfterTime = this.time.now + 180;
    this.resultOverlay.setVisible(false);
    this.goalBannerContainer.setVisible(false);
    this.state = createInitialCujuState();
    this.twoPlayerState = createInitialCujuTwoPlayerState();
    this.drawPitchBackdrop(false);
    this.applyModeVisualLayout('1p');
    this.syncVisuals(this.time.now);
    this.updateHudDisplays();
    this.modeSelectOverlay.setVisible(true);
    this.renderModeSelectCards();
  }

  private startMatchWithMode(mode: MiniGamePlayMode): void {
    this.playMode = mode;
    this.selectedModeIndex = mode === '1p' ? 0 : 1;
    this.inModeSelect = false;
    this.finalResult = null;
    this.feedbackUntilTime = 0;
    this.canAcceptInputAfterTime = this.time.now + 220;
    this.resultAcceptInputAfterTime = 0;

    this.modeSelectOverlay.setVisible(false);
    this.resultOverlay.setVisible(false);
    this.goalBannerContainer.setVisible(false);

    if (mode === '2p') {
      this.twoPlayerState = createInitialCujuTwoPlayerState('p1');
      this.drawPitchBackdrop(true);
      this.applyModeVisualLayout('2p');
      this.feedbackText
        .setText(ID_TEXT.cuju.twoPlayer.readyPrompt)
        .setColor('#fde68a');
    } else {
      this.state = createInitialCujuState();
      this.drawPitchBackdrop(false);
      this.applyModeVisualLayout('1p');
      this.feedbackText
        .setText(ID_TEXT.cuju.readyPrompt)
        .setColor('#fde68a');
    }

    this.syncVisuals(this.time.now);
    this.updateHudDisplays();
  }

  private applyModeVisualLayout(mode: MiniGamePlayMode): void {
    const is2P = mode === '2p';
    this.hudTitleText.setText(is2P ? ID_TEXT.cuju.twoPlayer.title : ID_TEXT.cuju.title);
    this.onePlayerControlsGroup.setVisible(!is2P);
    this.twoPlayerControlsGroup.setVisible(is2P);
    this.p2Halo.setVisible(is2P);
    this.p2CaptainTag.setVisible(is2P);

    if (is2P) {
      this.xiaoLiTag.setText(ID_TEXT.cuju.twoPlayer.p1CaptainTag);
      this.mateTopTag.setText(ID_TEXT.cuju.teammateTag);
      this.mateBotTag.setText(ID_TEXT.cuju.twoPlayer.p1KeeperTag).setColor('#5eead4');
      this.keeperTag.setText(ID_TEXT.cuju.twoPlayer.p2KeeperTag).setColor('#fca5a5');
    } else {
      this.xiaoLiTag.setText(ID_TEXT.cuju.captainTag);
      this.mateTopTag.setText(ID_TEXT.cuju.teammateTag);
      this.mateBotTag.setText(ID_TEXT.cuju.teammateTag).setColor('#99f6e4');
      this.keeperTag.setText(ID_TEXT.cuju.keeperTag).setColor('#fca5a5');
    }
  }

  public update(time: number, delta: number): void {
    if (this.inModeSelect) {
      this.handleModeSelectInput();
      return;
    }

    const dtSeconds = Math.min(delta, 50) / 1000;

    if (this.playMode === '2p') {
      this.updateTwoPlayerMatch(time, dtSeconds);
      return;
    }

    this.updateOnePlayerMatch(time, dtSeconds);
  }

  private updateOnePlayerMatch(time: number, dtSeconds: number): void {
    if (this.state.status === 'playing' || this.state.status === 'goal_pause') {
      if (this.state.status === 'playing' && this.time.now >= this.canAcceptInputAfterTime) {
        const upPressed =
          (this.upKey && Phaser.Input.Keyboard.JustDown(this.upKey)) ||
          (this.wKey && Phaser.Input.Keyboard.JustDown(this.wKey));
        const downPressed =
          (this.downKey && Phaser.Input.Keyboard.JustDown(this.downKey)) ||
          (this.sKey && Phaser.Input.Keyboard.JustDown(this.sKey));
        const cyclePressed =
          (this.leftKey && Phaser.Input.Keyboard.JustDown(this.leftKey)) ||
          (this.aKey && Phaser.Input.Keyboard.JustDown(this.aKey));
        const actionPressed =
          (this.spaceKey && Phaser.Input.Keyboard.JustDown(this.spaceKey)) ||
          (this.rightKey && Phaser.Input.Keyboard.JustDown(this.rightKey)) ||
          (this.dKey && Phaser.Input.Keyboard.JustDown(this.dKey));

        if (upPressed) {
          this.handleOnePlayerLaneChange('up');
        } else if (downPressed) {
          this.handleOnePlayerLaneChange('down');
        } else if (cyclePressed) {
          this.handleOnePlayerLaneChange('cycle');
        }

        if (actionPressed) {
          this.handleOnePlayerActionInput(time);
        }
      }

      const stepOutcome = stepCujuState(this.state, dtSeconds);
      this.state = stepOutcome.state;

      if (stepOutcome.scoredBy === 'player') {
        this.showFeedback(ID_TEXT.cuju.feedbackGoalPlayer, '#fde047', time, 1800);
        this.showGoalBanner(ID_TEXT.cuju.playerTeamName, '#fde047');
        this.cameras.main.flash(180, 250, 204, 21, false);
      } else if (stepOutcome.scoredBy === 'opponent') {
        this.showFeedback(ID_TEXT.cuju.feedbackGoalOpponent, NAGA_PALETTE.dangerText, time, 1800);
        this.showGoalBanner(ID_TEXT.cuju.opponentTeamName, '#fca5a5');
        this.cameras.main.shake(140, 0.006);
      } else if (stepOutcome.savedByKeeper) {
        this.showFeedback(ID_TEXT.cuju.feedbackSavedByKeeper, '#fca5a5', time, 1400);
      } else if (stepOutcome.blockedByPlayerTeam) {
        this.showFeedback(ID_TEXT.cuju.feedbackBlockedByTeam, '#5eead4', time, 1200);
      } else if (stepOutcome.stolenByOpponent) {
        this.showFeedback(ID_TEXT.cuju.feedbackStolenByOpponent, '#fb923c', time, 1200);
      } else if (stepOutcome.passCompletedThisStep) {
        this.showFeedback(ID_TEXT.cuju.feedbackPassReceived, '#5eead4', time, 1000);
      } else if (time >= this.feedbackUntilTime) {
        this.feedbackText
          .setText(ID_TEXT.cuju.targetGoalNote(CUJU_CONFIG.targetGoalsForMercyWin))
          .setColor('#e6c2a8');
      }

      if (this.state.status === 'playing') {
        this.goalBannerContainer.setVisible(false);
      }

      this.syncVisuals(time);
      this.updateHudDisplays();

      if (this.state.status === 'won' || this.state.status === 'lost') {
        this.finishOnePlayerMatch();
      }
      return;
    }

    this.handleResultOverlayInput();
  }

  private updateTwoPlayerMatch(time: number, dtSeconds: number): void {
    if (
      this.twoPlayerState.status === 'playing' ||
      this.twoPlayerState.status === 'goal_pause'
    ) {
      if (
        this.twoPlayerState.status === 'playing' &&
        this.time.now >= this.canAcceptInputAfterTime
      ) {
        // Player 1 (Left): W / S (A cycle) + D / F action
        if (this.wKey && Phaser.Input.Keyboard.JustDown(this.wKey)) {
          this.handleTwoPlayerLaneChange('p1', 'up');
        } else if (this.sKey && Phaser.Input.Keyboard.JustDown(this.sKey)) {
          this.handleTwoPlayerLaneChange('p1', 'down');
        } else if (this.aKey && Phaser.Input.Keyboard.JustDown(this.aKey)) {
          this.handleTwoPlayerLaneChange('p1', 'cycle');
        }
        if (
          (this.dKey && Phaser.Input.Keyboard.JustDown(this.dKey)) ||
          (this.fKey && Phaser.Input.Keyboard.JustDown(this.fKey))
        ) {
          this.handleTwoPlayerActionInput('p1', time);
        }

        // Player 2 (Right): Up / Down (Right cycle) + Left / L / K action
        if (this.upKey && Phaser.Input.Keyboard.JustDown(this.upKey)) {
          this.handleTwoPlayerLaneChange('p2', 'up');
        } else if (this.downKey && Phaser.Input.Keyboard.JustDown(this.downKey)) {
          this.handleTwoPlayerLaneChange('p2', 'down');
        } else if (this.rightKey && Phaser.Input.Keyboard.JustDown(this.rightKey)) {
          this.handleTwoPlayerLaneChange('p2', 'cycle');
        }
        if (
          (this.leftKey && Phaser.Input.Keyboard.JustDown(this.leftKey)) ||
          (this.lKey && Phaser.Input.Keyboard.JustDown(this.lKey)) ||
          (this.kKey && Phaser.Input.Keyboard.JustDown(this.kKey))
        ) {
          this.handleTwoPlayerActionInput('p2', time);
        }
      }

      const stepOutcome = stepCujuTwoPlayerState(this.twoPlayerState, dtSeconds);
      this.twoPlayerState = stepOutcome.state;
      const tp = ID_TEXT.cuju.twoPlayer;

      if (stepOutcome.scoredBy === 'p1') {
        this.showFeedback(tp.feedbackGoalP1, '#5eead4', time, 1800);
        this.showGoalBanner(tp.p1TeamName, '#5eead4');
        this.cameras.main.flash(180, 94, 234, 212, false);
      } else if (stepOutcome.scoredBy === 'p2') {
        this.showFeedback(tp.feedbackGoalP2, '#fdba74', time, 1800);
        this.showGoalBanner(tp.p2TeamName, '#fdba74');
        this.cameras.main.flash(180, 253, 186, 116, false);
      } else if (stepOutcome.savedByP1Keeper) {
        this.showFeedback(tp.feedbackSavedByKeeperP1, '#5eead4', time, 1200);
      } else if (stepOutcome.savedByP2Keeper) {
        this.showFeedback(tp.feedbackSavedByKeeperP2, '#fdba74', time, 1200);
      } else if (stepOutcome.passCompletedBy === 'p1') {
        this.showFeedback(tp.feedbackPassP1, '#5eead4', time, 950);
      } else if (stepOutcome.passCompletedBy === 'p2') {
        this.showFeedback(tp.feedbackPassP2, '#fdba74', time, 950);
      } else if (time >= this.feedbackUntilTime) {
        this.feedbackText.setText(tp.controlsHint).setColor('#e6c2a8');
      }

      if (this.twoPlayerState.status === 'playing') {
        this.goalBannerContainer.setVisible(false);
      }

      this.syncVisuals(time);
      this.updateHudDisplays();

      if (this.twoPlayerState.status === 'finished') {
        this.finishTwoPlayerMatch();
      }
      return;
    }

    this.handleResultOverlayInput();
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

  private handleResultOverlayInput(): void {
    if (this.finalResult && this.time.now >= this.resultAcceptInputAfterTime) {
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

  private exitWithoutSaving(): void {
    const cancelResult: MiniGameResult = {
      miniGameId: 'cuju_ball',
      won: false,
      score: 0,
      maxScore: CUJU_CONFIG.maxTotalScore,
      virtueEarned: null,
      mode: '2p',
    };
    this.config.onComplete(cancelResult);
  }

  public result(): MiniGameResult | null {
    return this.finalResult;
  }

  private handleOnePlayerLaneChange(direction: 'up' | 'down' | 'cycle'): void {
    if (this.state.status !== 'playing') {
      return;
    }
    this.state = switchXiaoLiLane(this.state, direction);
    this.tweens.add({
      targets: this.moveBtnBg,
      scaleX: 0.96,
      scaleY: 0.94,
      duration: 75,
      yoyo: true,
    });
  }

  private handleOnePlayerActionInput(time: number): void {
    if (this.state.status !== 'playing') {
      return;
    }
    const outcome = performCujuAction(this.state);
    this.state = outcome.state;

    this.tweens.add({
      targets: this.actionBtnBg,
      scaleX: 0.96,
      scaleY: 0.94,
      duration: 75,
      yoyo: true,
    });

    switch (outcome.action) {
      case 'pass':
      case 'teammate_pass':
        this.showFeedback(ID_TEXT.cuju.feedbackPassSent, '#5eead4', time, 950);
        break;
      case 'shoot':
      case 'teammate_shoot':
        this.showFeedback(ID_TEXT.cuju.feedbackShotPlayer, '#fde047', time, 950);
        break;
      case 'tackle_success':
        this.showFeedback(ID_TEXT.cuju.feedbackTackleSuccess, '#5eead4', time, 1100);
        break;
      case 'tackle_miss':
        this.showFeedback(ID_TEXT.cuju.feedbackTackleMiss, '#fbbf24', time, 950);
        break;
      case 'none':
        break;
    }
  }

  private handleTwoPlayerLaneChange(
    player: CujuPlayerSlot,
    direction: 'up' | 'down' | 'cycle',
  ): void {
    if (this.twoPlayerState.status !== 'playing') {
      return;
    }
    this.twoPlayerState = switchCujuTwoPlayerLane(this.twoPlayerState, player, direction);
  }

  private handleTwoPlayerActionInput(player: CujuPlayerSlot, time: number): void {
    if (this.twoPlayerState.status !== 'playing') {
      return;
    }
    const outcome = performCujuTwoPlayerAction(this.twoPlayerState, player);
    this.twoPlayerState = outcome.state;

    const panelTarget = player === 'p1' ? this.p1PanelBg : this.p2PanelBg;
    this.tweens.add({
      targets: panelTarget,
      scaleX: 0.97,
      scaleY: 0.94,
      duration: 75,
      yoyo: true,
    });

    const tp = ID_TEXT.cuju.twoPlayer;
    switch (outcome.action) {
      case 'pass':
      case 'teammate_pass':
        this.showFeedback(
          player === 'p1' ? tp.feedbackPassP1 : tp.feedbackPassP2,
          player === 'p1' ? '#5eead4' : '#fdba74',
          time,
          900,
        );
        break;
      case 'shoot':
      case 'teammate_shoot':
        this.showFeedback(
          player === 'p1' ? tp.feedbackShotP1 : tp.feedbackShotP2,
          '#fde047',
          time,
          900,
        );
        break;
      case 'tackle_success':
        this.showFeedback(
          player === 'p1' ? tp.feedbackTackleP1 : tp.feedbackTackleP2,
          player === 'p1' ? '#5eead4' : '#fdba74',
          time,
          1050,
        );
        break;
      case 'tackle_miss':
        this.showFeedback(ID_TEXT.cuju.feedbackTackleMiss, '#fbbf24', time, 850);
        break;
      case 'none':
        break;
    }
  }

  private showFeedback(
    message: string,
    color: string,
    time: number,
    durationMs: number,
  ): void {
    this.feedbackUntilTime = time + durationMs;
    this.feedbackText.setText(message).setColor(color);
  }

  private showGoalBanner(scoringTeamName: string, color: string): void {
    this.goalBannerText.setText(`GOL! ${scoringTeamName}`).setColor(color);
    this.goalBannerContainer.setVisible(true).setScale(0.85);
    this.tweens.add({
      targets: this.goalBannerContainer,
      scaleX: 1.04,
      scaleY: 1.04,
      duration: 180,
      yoyo: true,
      ease: 'Back.easeOut',
    });
  }

  // =========================================================================
  // Pitch, Actors, HUD & Overlays Construction
  // =========================================================================

  private drawPitchBackdrop(isTwoPlayer: boolean): void {
    this.pitchGraphics.clear();

    // Outer crimson-gold festival stadium border
    this.pitchGraphics.fillStyle(0x2e1316, 1);
    this.pitchGraphics.fillRect(0, 48, GAME_WIDTH, 222);

    // Striped traditional Cuju grass field
    const stripeCount = 8;
    const stripeW = FIELD_WIDTH / stripeCount;
    for (let i = 0; i < stripeCount; i += 1) {
      this.pitchGraphics.fillStyle(i % 2 === 0 ? 0x265c42 : 0x2d6b4d, 1);
      this.pitchGraphics.fillRect(
        FIELD_LEFT_X + i * stripeW,
        FIELD_TOP_Y,
        stripeW + 1,
        FIELD_BOTTOM_Y - FIELD_TOP_Y,
      );
    }

    // Subtle horizontal lane guide dividers
    this.pitchGraphics.lineStyle(1, 0x86efac, 0.22);
    this.pitchGraphics.lineBetween(FIELD_LEFT_X, 126, FIELD_RIGHT_X, 126);
    this.pitchGraphics.lineBetween(FIELD_LEFT_X, 190, FIELD_RIGHT_X, 190);

    // Pitch chalk boundary lines & center circle
    this.pitchGraphics.lineStyle(2, 0xfef3c7, 0.85);
    this.pitchGraphics.strokeRect(
      FIELD_LEFT_X,
      FIELD_TOP_Y,
      FIELD_WIDTH,
      FIELD_BOTTOM_Y - FIELD_TOP_Y,
    );
    const centerX = FIELD_LEFT_X + FIELD_WIDTH / 2;
    const centerY = (FIELD_TOP_Y + FIELD_BOTTOM_Y) / 2;
    this.pitchGraphics.lineBetween(centerX, FIELD_TOP_Y, centerX, FIELD_BOTTOM_Y);
    this.pitchGraphics.strokeCircle(centerX, centerY, 34);
    this.pitchGraphics.fillStyle(0xfef3c7, 0.9);
    this.pitchGraphics.fillCircle(centerX, centerY, 3);

    // Right attacking shoot zone line (P1 / 1P)
    const shootZoneX = fieldXToScreenX(CUJU_CONFIG.shootZoneMinX);
    this.pitchGraphics.lineStyle(1.5, 0xfacc15, 0.45);
    for (let y = FIELD_TOP_Y + 4; y < FIELD_BOTTOM_Y - 4; y += 12) {
      this.pitchGraphics.lineBetween(shootZoneX, y, shootZoneX, y + 6);
    }

    // Symmetrical left attacking shoot zone line for Player 2 in 2P mode
    if (isTwoPlayer) {
      const p2ShootZoneX = fieldXToScreenX(CUJU_TWO_PLAYER_CONFIG.p2ShootZoneMaxX);
      this.pitchGraphics.lineStyle(1.5, 0xfdba74, 0.45);
      for (let y = FIELD_TOP_Y + 4; y < FIELD_BOTTOM_Y - 4; y += 12) {
        this.pitchGraphics.lineBetween(p2ShootZoneX, y, p2ShootZoneX, y + 6);
      }
    }
  }

  private createHud(): void {
    this.add
      .rectangle(0, 0, GAME_WIDTH, 48, 0x240f13, 0.96)
      .setOrigin(0, 0)
      .setDepth(20);
    this.add
      .rectangle(0, 47, GAME_WIDTH, 2, 0xf4c95d, 0.9)
      .setOrigin(0, 0)
      .setDepth(20);

    this.hudTitleText = this.add
      .text(14, 7, ID_TEXT.cuju.title, {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setDepth(21);

    this.pointsText = this.add
      .text(14, 25, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#5eead4',
      })
      .setDepth(21);

    // Center live scoreboard badge
    this.add
      .rectangle(350, 24, 252, 30, 0x160a0d, 0.95)
      .setStrokeStyle(1.5, 0xf4c95d)
      .setDepth(20);

    this.scoreBoardText = this.add
      .text(350, 24, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fffbeb',
      })
      .setOrigin(0.5)
      .setDepth(21);

    this.timerText = this.add
      .text(GAME_WIDTH - 14, 24, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(1, 0.5)
      .setDepth(21);

    // Feedback strip below pitch
    this.add
      .rectangle(0, 266, GAME_WIDTH, 94, 0x1c0c10, 0.97)
      .setOrigin(0, 0)
      .setDepth(18);
    this.add
      .rectangle(0, 266, GAME_WIDTH, 2, 0x991b1b, 0.95)
      .setOrigin(0, 0)
      .setDepth(19);

    this.feedbackText = this.add
      .text(GAME_WIDTH / 2, 279, ID_TEXT.cuju.readyPrompt, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setOrigin(0.5)
      .setDepth(20);
  }

  private createActorsAndBall(): void {
    this.xiaoLiHalo = this.add
      .ellipse(0, 0, 34, 14, 0x5eead4, 0.28)
      .setStrokeStyle(1.5, 0xfef08a, 0.9)
      .setDepth(7);

    this.p2Halo = this.add
      .ellipse(0, 0, 34, 14, 0xfb923c, 0.28)
      .setStrokeStyle(1.5, 0xfdba74, 0.95)
      .setDepth(7)
      .setVisible(false);

    const xiaoLiSprite = this.add
      .sprite(0, 0, SHEET_KEYS.XIAO_LI_KOI, 4)
      .setScale(1.12)
      .setDepth(11);
    xiaoLiSprite.play(ANIM_KEYS.XIAO_LI_KOI_WALK_SIDE);

    this.actorSprites = {
      xiao_li: xiaoLiSprite,
      teammate_top: this.add.image(0, 0, TEXTURE_KEYS.CUJU_TEAMMATE).setScale(1.05).setDepth(10),
      teammate_bot: this.add.image(0, 0, TEXTURE_KEYS.CUJU_TEAMMATE).setScale(1.05).setDepth(10),
      opp_striker: this.add.image(0, 0, TEXTURE_KEYS.CUJU_OPPONENT).setScale(1.05).setDepth(10),
      opp_mid: this.add.image(0, 0, TEXTURE_KEYS.CUJU_OPPONENT).setScale(1.05).setDepth(10),
      opp_keeper: this.add.image(0, 0, TEXTURE_KEYS.CUJU_KEEPER).setScale(1.08).setDepth(10),
    };

    const tagStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'monospace',
      fontSize: '8px',
      fontStyle: 'bold',
      color: '#ffffff',
      backgroundColor: '#0f172acc',
      padding: { x: 3, y: 1 },
    };

    this.xiaoLiTag = this.add
      .text(0, 0, ID_TEXT.cuju.captainTag, { ...tagStyle, color: '#fef08a' })
      .setOrigin(0.5)
      .setDepth(13);
    this.mateTopTag = this.add
      .text(0, 0, ID_TEXT.cuju.teammateTag, { ...tagStyle, color: '#99f6e4' })
      .setOrigin(0.5)
      .setDepth(12);
    this.mateBotTag = this.add
      .text(0, 0, ID_TEXT.cuju.teammateTag, { ...tagStyle, color: '#99f6e4' })
      .setOrigin(0.5)
      .setDepth(12);
    this.p2CaptainTag = this.add
      .text(0, 0, ID_TEXT.cuju.twoPlayer.p2CaptainTag, { ...tagStyle, color: '#fdba74' })
      .setOrigin(0.5)
      .setDepth(13)
      .setVisible(false);
    this.keeperTag = this.add
      .text(0, 0, ID_TEXT.cuju.keeperTag, { ...tagStyle, color: '#fca5a5' })
      .setOrigin(0.5)
      .setDepth(12);

    this.ballShadow = this.add
      .ellipse(0, 0, 14, 6, 0x0a0a0a, 0.4)
      .setDepth(11);
    this.ballSprite = this.add
      .sprite(0, 0, SHEET_KEYS.CUJU_BALL, 0)
      .setDepth(14);
    this.ballSprite.play(ANIM_KEYS.CUJU_BALL_SPIN);

    // Goal celebration popup banner
    const goalBg = this.add
      .rectangle(0, 0, 316, 44, 0x240f13, 0.94)
      .setStrokeStyle(2, 0xfacc15);
    this.goalBannerText = this.add
      .text(0, 0, '', {
        fontFamily: 'monospace',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#fde047',
      })
      .setOrigin(0.5);
    this.goalBannerContainer = this.add
      .container(GAME_WIDTH / 2, 158, [goalBg, this.goalBannerText])
      .setDepth(30)
      .setVisible(false);
  }

  private createActionButtons(): void {
    // --- 1P On-screen Buttons ---
    this.moveBtnBg = this.add
      .rectangle(180, 315, 248, 36, 0x164e63)
      .setStrokeStyle(2, 0x5eead4)
      .setInteractive({ useHandCursor: true });

    const moveLabel = this.add
      .text(180, 308, ID_TEXT.cuju.moveButton, {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f0fdfa',
      })
      .setOrigin(0.5);

    const moveKeyHint = this.add
      .text(180, 324, ID_TEXT.cuju.moveKeyHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#99f6e4',
      })
      .setOrigin(0.5);

    this.moveBtnBg.on('pointerdown', () => {
      if (this.playMode === '1p') {
        this.handleOnePlayerLaneChange('cycle');
      }
    });

    this.actionBtnBg = this.add
      .rectangle(460, 315, 248, 36, 0x991b1b)
      .setStrokeStyle(2, 0xfacc15)
      .setInteractive({ useHandCursor: true });

    this.actionBtnLabel = this.add
      .text(460, 308, ID_TEXT.cuju.contextualButtons.pass, {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fffbeb',
      })
      .setOrigin(0.5);

    const actionKeyHint = this.add
      .text(460, 324, ID_TEXT.cuju.actionKeyHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#fde68a',
      })
      .setOrigin(0.5);

    this.actionBtnBg.on('pointerdown', () => {
      if (this.playMode === '1p') {
        this.handleOnePlayerActionInput(this.time.now);
      }
    });

    const controls1pFooter = this.add
      .text(GAME_WIDTH / 2, 347, ID_TEXT.cuju.controlsHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#d6b6a8',
      })
      .setOrigin(0.5);

    this.onePlayerControlsGroup = this.add
      .container(0, 0, [
        this.moveBtnBg,
        moveLabel,
        moveKeyHint,
        this.actionBtnBg,
        this.actionBtnLabel,
        actionKeyHint,
        controls1pFooter,
      ])
      .setDepth(21);

    // --- 2P Dual Keyboard Control Guide Cards ---
    const tp = ID_TEXT.cuju.twoPlayer;

    this.p1PanelBg = this.add
      .rectangle(166, 315, 286, 40, 0x133c3a, 0.96)
      .setStrokeStyle(2, 0x5eead4)
      .setInteractive({ useHandCursor: true });
    const p1Title = this.add
      .text(36, 306, tp.p1PanelTitle, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#5eead4',
      })
      .setOrigin(0, 0.5);
    this.p1ActionLabel = this.add
      .text(296, 306, ID_TEXT.cuju.contextualButtons.pass, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(1, 0.5);
    const p1Keys = this.add
      .text(166, 324, tp.p1KeysHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#ccfbf1',
      })
      .setOrigin(0.5);

    this.p1PanelBg.on('pointerdown', () => {
      if (this.playMode === '2p') {
        this.handleTwoPlayerActionInput('p1', this.time.now);
      }
    });

    this.p2PanelBg = this.add
      .rectangle(474, 315, 286, 40, 0x4a1919, 0.96)
      .setStrokeStyle(2, 0xfdba74)
      .setInteractive({ useHandCursor: true });
    const p2Title = this.add
      .text(344, 306, tp.p2PanelTitle, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fdba74',
      })
      .setOrigin(0, 0.5);
    this.p2ActionLabel = this.add
      .text(604, 306, ID_TEXT.cuju.contextualButtons.tackle, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(1, 0.5);
    const p2Keys = this.add
      .text(474, 324, tp.p2KeysHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#fed7aa',
      })
      .setOrigin(0.5);

    this.p2PanelBg.on('pointerdown', () => {
      if (this.playMode === '2p') {
        this.handleTwoPlayerActionInput('p2', this.time.now);
      }
    });

    const controls2pFooter = this.add
      .text(GAME_WIDTH / 2, 348, tp.controlsHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#e6c2a8',
      })
      .setOrigin(0.5);

    this.twoPlayerControlsGroup = this.add
      .container(0, 0, [
        this.p1PanelBg,
        p1Title,
        this.p1ActionLabel,
        p1Keys,
        this.p2PanelBg,
        p2Title,
        this.p2ActionLabel,
        p2Keys,
        controls2pFooter,
      ])
      .setDepth(21)
      .setVisible(false);
  }

  private createModeSelectOverlay(): void {
    const ms = ID_TEXT.cuju.modeSelect;
    const dim = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x0b0607, 0.84)
      .setInteractive();

    const card = createPixelPanelGraphics(
      this,
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      536,
      264,
      'crimson',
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
        color: '#e6c2a8',
      })
      .setOrigin(0.5);

    this.mode1pCard = this.add
      .rectangle(GAME_WIDTH / 2 - 126, 166, 234, 96, 0x16423a)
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

    this.mode2pCard = this.add
      .rectangle(GAME_WIDTH / 2 + 126, 166, 234, 96, 0x4d1a1a)
      .setStrokeStyle(1.5, 0xa85555)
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

    const guideBg = this.add
      .rectangle(GAME_WIDTH / 2, 242, 490, 40, 0x190b0e, 0.96)
      .setStrokeStyle(1, 0x8f3838);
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
        color: '#e6c2a8',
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
      .setFillStyle(is1P ? 0x1d5e50 : 0x16322d)
      .setStrokeStyle(is1P ? 2.5 : 1, is1P ? 0xfacc15 : 0x4b7780);
    this.mode1pTitle.setColor(is1P ? '#fef08a' : '#9bc4b8');

    this.mode2pCard
      .setFillStyle(!is1P ? 0x7f1d1d : 0x42171b)
      .setStrokeStyle(!is1P ? 2.5 : 1, !is1P ? 0xfacc15 : 0x8f3838);
    this.mode2pTitle.setColor(!is1P ? '#fef08a' : '#e6c2a8');
  }

  private createResultOverlay(): void {
    const dim = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x0b0607, 0.78)
      .setInteractive();

    const card = createPixelPanelGraphics(
      this,
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      496,
      250,
      'crimson',
      { alpha: 0.98, withRollers: true },
    );

    this.resultHeadingText = this.add
      .text(GAME_WIDTH / 2, 90, '', {
        fontFamily: 'monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setOrigin(0.5);

    this.resultGoalSummaryText = this.add
      .text(GAME_WIDTH / 2, 120, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fffbeb',
      })
      .setOrigin(0.5);

    this.resultStatsText = this.add
      .text(GAME_WIDTH / 2, 141, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#e6c2a8',
      })
      .setOrigin(0.5);

    this.resultScoreText = this.add
      .text(GAME_WIDTH / 2, 162, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#5eead4',
      })
      .setOrigin(0.5);

    this.resultDetailText = this.add
      .text(GAME_WIDTH / 2, 196, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#f4f7ec',
        align: 'center',
        wordWrap: { width: 440 },
        lineSpacing: 3,
      })
      .setOrigin(0.5);

    const returnBtn = this.add
      .rectangle(GAME_WIDTH / 2 - 148, 244, 142, 32, 0x26896d)
      .setStrokeStyle(2, NAGA_PALETTE.goldAccent)
      .setInteractive({ useHandCursor: true });
    const returnText = this.add
      .text(GAME_WIDTH / 2 - 148, 244, ID_TEXT.cuju.returnToIslandButton, {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    returnBtn.on('pointerover', () => returnBtn.setFillStyle(0x31a887));
    returnBtn.on('pointerout', () => returnBtn.setFillStyle(0x26896d));
    returnBtn.on('pointerdown', () => this.completeAndExit());

    const retryBtn = this.add
      .rectangle(GAME_WIDTH / 2, 244, 128, 32, 0x7f1d1d)
      .setStrokeStyle(1.5, 0xf4c95d)
      .setInteractive({ useHandCursor: true });
    this.resultRetryText = this.add
      .text(GAME_WIDTH / 2, 244, ID_TEXT.cuju.playAgainButton, {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: NAGA_PALETTE.creamText,
      })
      .setOrigin(0.5);

    retryBtn.on('pointerover', () => retryBtn.setFillStyle(0x991b1b));
    retryBtn.on('pointerout', () => retryBtn.setFillStyle(0x7f1d1d));
    retryBtn.on('pointerdown', () => this.startMatchWithMode(this.playMode));

    const modeBtn = this.add
      .rectangle(GAME_WIDTH / 2 + 148, 244, 128, 32, 0x451a1a)
      .setStrokeStyle(1.5, 0xb45353)
      .setInteractive({ useHandCursor: true });
    const modeText = this.add
      .text(GAME_WIDTH / 2 + 148, 244, ID_TEXT.cuju.twoPlayer.changeModeButton, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#fde68a',
      })
      .setOrigin(0.5);

    modeBtn.on('pointerover', () => modeBtn.setFillStyle(0x5c2323));
    modeBtn.on('pointerout', () => modeBtn.setFillStyle(0x451a1a));
    modeBtn.on('pointerdown', () => this.openModeSelect());

    this.resultHintText = this.add
      .text(GAME_WIDTH / 2, 281, ID_TEXT.cuju.resultControlsHint, {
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
        this.resultGoalSummaryText,
        this.resultStatsText,
        this.resultScoreText,
        this.resultDetailText,
        returnBtn,
        returnText,
        retryBtn,
        this.resultRetryText,
        modeBtn,
        modeText,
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
    this.upKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
    this.downKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN);
    this.leftKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
    this.rightKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
    this.wKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.sKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    this.aKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.dKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.fKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F);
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

  // =========================================================================
  // Live Visual & HUD Updates
  // =========================================================================

  private syncVisuals(time: number): void {
    const activeActors =
      this.playMode === '2p' ? this.twoPlayerState.actors : this.state.actors;
    const activeBall =
      this.playMode === '2p' ? this.twoPlayerState.ball : this.state.ball;

    this.dynamicOverlayGraphics.clear();
    const xiaoLiLaneY = LANE_Y[activeActors.xiao_li.lane];
    this.dynamicOverlayGraphics.fillStyle(0xfef08a, 0.08);
    this.dynamicOverlayGraphics.fillRect(
      FIELD_LEFT_X + 2,
      xiaoLiLaneY - 30,
      FIELD_WIDTH - 4,
      60,
    );

    if (this.playMode === '2p') {
      const p2LaneY = LANE_Y[activeActors.opp_striker.lane];
      this.dynamicOverlayGraphics.fillStyle(0xfb923c, 0.08);
      this.dynamicOverlayGraphics.fillRect(
        FIELD_LEFT_X + 2,
        p2LaneY - 30,
        FIELD_WIDTH - 4,
        60,
      );
    }

    const bob = Math.sin(time * 0.012) * 1.5;

    for (const actorId of Object.keys(this.actorSprites) as CujuActorId[]) {
      const actor = activeActors[actorId];
      const sprite = this.actorSprites[actorId];
      const sx = fieldXToScreenX(actor.x);
      const sy = lanePosToScreenY(actor.lanePos);
      sprite.setPosition(sx, sy + (actor.id === 'xiao_li' ? bob : -bob * 0.6));
      sprite.setDepth(10 + Math.round(sy * 0.05));
    }

    const xiaoLiPos = this.actorSprites.xiao_li;
    this.xiaoLiHalo.setPosition(xiaoLiPos.x, xiaoLiPos.y + 13);
    this.xiaoLiTag.setPosition(xiaoLiPos.x, xiaoLiPos.y - 22);

    const mateTopPos = this.actorSprites.teammate_top;
    this.mateTopTag.setPosition(mateTopPos.x, mateTopPos.y - 20);
    const mateBotPos = this.actorSprites.teammate_bot;
    this.mateBotTag.setPosition(mateBotPos.x, mateBotPos.y - 20);
    const p2CaptainPos = this.actorSprites.opp_striker;
    this.p2Halo.setPosition(p2CaptainPos.x, p2CaptainPos.y + 13);
    this.p2CaptainTag.setPosition(p2CaptainPos.x, p2CaptainPos.y - 22);
    const keeperPos = this.actorSprites.opp_keeper;
    this.keeperTag.setPosition(keeperPos.x, keeperPos.y - 22);

    // Ball position
    let bx = fieldXToScreenX(activeBall.x);
    let by = lanePosToScreenY(activeBall.lanePos);
    if (activeBall.mode === 'carried' && activeBall.carrierId) {
      const carrier = activeActors[activeBall.carrierId];
      bx += carrier.team === 'player' ? 14 : -14;
      by += 8;
    }

    const ballHop =
      activeBall.mode === 'shooting'
        ? -4
        : activeBall.mode === 'passing'
          ? -3
          : Math.abs(Math.sin(time * 0.016)) * -2;
    this.ballShadow.setPosition(bx, by + 6);
    this.ballSprite.setPosition(bx, by + ballHop);
    this.ballSprite.anims.timeScale = activeBall.mode === 'carried' ? 0.55 : 1.75;

    // Aim directional indicator when carrier is in shoot zone
    if (activeBall.mode === 'carried' && activeBall.carrierId) {
      const carrier = activeActors[activeBall.carrierId];
      const cx = fieldXToScreenX(carrier.x);
      const cy = lanePosToScreenY(carrier.lanePos);
      if (this.playMode === '1p' && carrier.team === 'player') {
        if (getContextualCujuAction(this.state) === 'shoot') {
          this.dynamicOverlayGraphics.lineStyle(2, 0xfacc15, 0.55);
          this.dynamicOverlayGraphics.lineBetween(cx + 16, cy, FIELD_RIGHT_X, cy);
        }
      } else if (this.playMode === '2p') {
        if (
          carrier.team === 'player' &&
          getContextualCujuTwoPlayerAction(this.twoPlayerState, 'p1') === 'shoot'
        ) {
          this.dynamicOverlayGraphics.lineStyle(2, 0x5eead4, 0.55);
          this.dynamicOverlayGraphics.lineBetween(cx + 16, cy, FIELD_RIGHT_X, cy);
        } else if (
          carrier.team === 'opponent' &&
          getContextualCujuTwoPlayerAction(this.twoPlayerState, 'p2') === 'shoot'
        ) {
          this.dynamicOverlayGraphics.lineStyle(2, 0xfdba74, 0.55);
          this.dynamicOverlayGraphics.lineBetween(cx - 16, cy, FIELD_LEFT_X, cy);
        }
      }
    }
  }

  private updateHudDisplays(): void {
    if (this.playMode === '2p') {
      const tp = ID_TEXT.cuju.twoPlayer;
      this.scoreBoardText.setText(
        `${tp.p1TeamName}  ${this.twoPlayerState.p1Goals} - ${this.twoPlayerState.p2Goals}  ${tp.p2TeamName}`,
      );
      this.timerText
        .setText(ID_TEXT.cuju.timerLabel(formatClock(this.twoPlayerState.remainingSeconds)))
        .setColor(
          this.twoPlayerState.remainingSeconds <= 10 ? NAGA_PALETTE.dangerText : '#fef08a',
        );
      this.pointsText.setText(
        `2P Lokal • Target ${CUJU_TWO_PLAYER_CONFIG.targetGoalsForMercyWin} Gol`,
      );

      const p1Action = getContextualCujuTwoPlayerAction(this.twoPlayerState, 'p1');
      const p2Action = getContextualCujuTwoPlayerAction(this.twoPlayerState, 'p2');
      this.p1ActionLabel.setText(ID_TEXT.cuju.contextualButtons[p1Action]);
      this.p2ActionLabel.setText(ID_TEXT.cuju.contextualButtons[p2Action]);
      return;
    }

    const score = calculateCujuScore(this.state);
    this.scoreBoardText.setText(
      `${ID_TEXT.cuju.playerTeamName}  ${this.state.playerGoals} - ${this.state.opponentGoals}  ${ID_TEXT.cuju.opponentTeamName}`,
    );
    this.timerText
      .setText(ID_TEXT.cuju.timerLabel(formatClock(this.state.remainingSeconds)))
      .setColor(
        this.state.remainingSeconds <= 10 ? NAGA_PALETTE.dangerText : '#fef08a',
      );
    this.pointsText.setText(ID_TEXT.cuju.scoreLabel(score));

    const actionKind = getContextualCujuAction(this.state);
    this.actionBtnLabel.setText(ID_TEXT.cuju.contextualButtons[actionKind]);
    if (actionKind === 'shoot') {
      this.actionBtnBg.setFillStyle(0xb91c1c).setStrokeStyle(2, 0xfef08a);
    } else if (actionKind === 'pass') {
      this.actionBtnBg.setFillStyle(0x0f766e).setStrokeStyle(2, 0x5eead4);
    } else {
      this.actionBtnBg.setFillStyle(0x9a3412).setStrokeStyle(2, 0xfbbf24);
    }
  }

  private finishOnePlayerMatch(): void {
    const matchResult = evaluateCujuMatch(this.state, this.config.virtueReward);
    this.finalResult = { ...matchResult, mode: '1p' };
    this.resultAcceptInputAfterTime = this.time.now + 380;
    this.goalBannerContainer.setVisible(false);

    // Persist immediately so progress survives browser refresh on result screen
    const store = getProgressStore(this);
    store.recordMiniGameResult(this.finalResult);
    this.game.events.emit(GAME_EVENTS.PROGRESS_UPDATED);
    getAudioManager(this).playSfx(matchResult.won ? 'win' : 'lose');

    this.resultHeadingText
      .setText(
        matchResult.won
          ? ID_TEXT.cuju.resultHeadingWin
          : ID_TEXT.cuju.resultHeadingLose,
      )
      .setColor(matchResult.won ? '#fde68a' : NAGA_PALETTE.dangerText);

    this.resultGoalSummaryText.setText(
      ID_TEXT.cuju.resultGoalSummary(
        this.state.playerGoals,
        this.state.opponentGoals,
      ),
    );

    this.resultStatsText.setText(
      ID_TEXT.cuju.resultStatsLine(
        this.state.passesCompleted,
        this.state.shotsTaken,
        this.state.tacklesWon,
      ),
    );

    this.resultScoreText.setText(
      ID_TEXT.cuju.resultScoreLine(matchResult.score, matchResult.maxScore),
    );

    if (matchResult.won && matchResult.virtueEarned) {
      const virtueLabel = ID_TEXT.virtues[matchResult.virtueEarned].fullName;
      this.resultDetailText.setText(ID_TEXT.cuju.resultWinDetail(virtueLabel));
    } else if (this.state.playerGoals === this.state.opponentGoals) {
      this.resultDetailText.setText(ID_TEXT.cuju.resultLoseDrawDetail);
    } else {
      this.resultDetailText.setText(ID_TEXT.cuju.resultLoseBehindDetail);
    }

    this.resultRetryText.setText(ID_TEXT.cuju.playAgainButton);
    this.resultHintText.setText(ID_TEXT.cuju.resultControlsHint);
    this.resultOverlay.setVisible(true);
  }

  private finishTwoPlayerMatch(): void {
    const duel = evaluateCujuTwoPlayerMatch(this.twoPlayerState);

    // Local 2P NEVER saves to ProgressStore or alters tournament virtues/scores
    this.finalResult = {
      miniGameId: 'cuju_ball',
      won: false,
      score: 0,
      maxScore: CUJU_CONFIG.maxTotalScore,
      virtueEarned: null,
      mode: '2p',
    };
    this.resultAcceptInputAfterTime = this.time.now + 380;
    this.goalBannerContainer.setVisible(false);

    const tp = ID_TEXT.cuju.twoPlayer;
    if (duel.winner === 'p1') {
      this.resultHeadingText.setText(tp.resultHeadingP1Win).setColor('#5eead4');
    } else if (duel.winner === 'p2') {
      this.resultHeadingText.setText(tp.resultHeadingP2Win).setColor('#fdba74');
    } else {
      this.resultHeadingText.setText(tp.resultHeadingDraw).setColor('#fde68a');
    }

    this.resultGoalSummaryText.setText(tp.resultGoalSummary(duel.p1Goals, duel.p2Goals));
    this.resultStatsText.setText(
      tp.resultStatsLine(duel.p1Passes, duel.p1Tackles, duel.p2Passes, duel.p2Tackles),
    );
    this.resultScoreText.setText(tp.resultScoreLine(duel.p1Score, duel.p2Score));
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
}
