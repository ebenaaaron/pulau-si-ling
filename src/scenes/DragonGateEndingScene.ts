import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, NAGA_PALETTE, SCENE_KEYS, TILE_SIZE } from '../game/config.js';
import { DRAGON_GATE_RETURN_TILE } from '../game/dragonGate.js';
import { GAME_EVENTS, getAudioManager, getProgressStore } from '../game/gameState.js';
import {
  ANIM_KEYS,
  SHEET_KEYS,
  TEXTURE_KEYS,
} from '../game/textures/textureKeys.js';
import { createPixelPanelGraphics } from '../game/ui/pixelUi.js';
import { VIRTUE_DEFINITIONS, VIRTUE_ORDER, type VirtueId } from '../game/virtues.js';
import { ID_TEXT } from '../i18n/id.js';
import { BONUS_MINI_GAME_IDS } from '../minigames/types.js';
import type { IslandSceneData } from './IslandScene.js';

type EndingPhase = 'waterfall' | 'transforming' | 'dragon_soar' | 'kongzi_wisdom' | 'summary';

interface WaterfallDroplet {
  readonly rect: Phaser.GameObjects.Rectangle;
  readonly speed: number;
  readonly baseX: number;
}

const VIRTUE_MEDALLION_KEYS: Readonly<Record<VirtueId, string>> = {
  ren: TEXTURE_KEYS.UI_VIRTUE_REN,
  yi: TEXTURE_KEYS.UI_VIRTUE_YI,
  li: TEXTURE_KEYS.UI_VIRTUE_LI,
  zhi: TEXTURE_KEYS.UI_VIRTUE_ZHI,
  xin: TEXTURE_KEYS.UI_VIRTUE_XIN,
};

export class DragonGateEndingScene extends Phaser.Scene {
  private phase: EndingPhase = 'waterfall';
  private kongziLineIndex = 0;
  private selectedSummaryBtn: 0 | 1 = 0;
  private canAdvanceAfter = 0;

  private waterfallDrops: WaterfallDroplet[] = [];
  private sparkles: Phaser.GameObjects.Rectangle[] = [];
  private virtueOrbs: Phaser.GameObjects.Container[] = [];

  private xiaoLiActor!: Phaser.GameObjects.Sprite;
  private dragonAura!: Phaser.GameObjects.Arc;
  private flashOverlay!: Phaser.GameObjects.Rectangle;

  // Story caption & Kongzi silhouette narration box
  private captionContainer!: Phaser.GameObjects.Container;
  private captionPortraitFrame!: Phaser.GameObjects.Rectangle;
  private captionPortrait!: Phaser.GameObjects.Image;
  private captionSpeakerText!: Phaser.GameObjects.Text;
  private captionBodyText!: Phaser.GameObjects.Text;
  private captionHintText!: Phaser.GameObjects.Text;

  // Summary & Credits screen
  private summaryContainer!: Phaser.GameObjects.Container;
  private continueBtnBg!: Phaser.GameObjects.Rectangle;
  private continueBtnText!: Phaser.GameObjects.Text;
  private replayBtnBg!: Phaser.GameObjects.Rectangle;
  private replayBtnText!: Phaser.GameObjects.Text;

  // Corner Audio Mute button
  private audioBtnBg!: Phaser.GameObjects.Rectangle;
  private audioBtnIcon!: Phaser.GameObjects.Image;
  private audioBtnText!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENE_KEYS.DRAGON_GATE_ENDING);
  }

  public init(): void {
    this.phase = 'waterfall';
    this.kongziLineIndex = 0;
    this.selectedSummaryBtn = 0;
    this.canAdvanceAfter = 0;
    this.waterfallDrops = [];
    this.sparkles = [];
    this.virtueOrbs = [];
  }

  public create(): void {
    this.cameras.main.roundPixels = true;

    if (this.scene.isActive(SCENE_KEYS.HUD)) {
      this.scene.stop(SCENE_KEYS.HUD);
    }

    const audio = getAudioManager(this);
    audio.playBgm('ending');

    // Unlock and persist Dragon Form as soon as Xiao Li ascends the Dragon Gate
    const store = getProgressStore(this);
    store.unlockDragonForm();
    this.game.events.emit(GAME_EVENTS.DRAGON_FORM_UNLOCKED);
    this.game.events.emit(GAME_EVENTS.PROGRESS_UPDATED);

    this.drawCeremonialStage();
    this.createCaptionAndKongziUi();
    this.createSummaryAndCreditsUi();
    this.createCornerAudioButton();
    this.setupControls();

    this.startWaterfallPhase();
  }

  public update(time: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000;

    // Rising golden-aqua spiritual waterfall droplets
    for (const drop of this.waterfallDrops) {
      drop.rect.y -= drop.speed * dt;
      drop.rect.x = Math.round(drop.baseX + Math.sin(time * 0.004 + drop.baseX) * 2);
      if (drop.rect.y < 86) {
        drop.rect.y = 266;
      }
    }

    // Gentle floating celestial sparkles
    this.sparkles.forEach((sp, idx) => {
      sp.y -= (10 + (idx % 4) * 4) * dt;
      sp.setAlpha(0.35 + 0.55 * (0.5 + 0.5 * Math.sin(time * 0.005 + idx)));
      if (sp.y < 14) {
        sp.y = 250;
      }
    });

    // Gentle radiant soar once transformed into Dragon
    if (this.phase === 'dragon_soar' || this.phase === 'kongzi_wisdom') {
      this.xiaoLiActor.y = Math.round(90 + Math.sin(time * 0.0038) * 5);
      this.dragonAura.setPosition(this.xiaoLiActor.x, this.xiaoLiActor.y);
      this.dragonAura.setScale(1 + Math.sin(time * 0.005) * 0.08);
    }
  }

  // =========================================================================
  // 16-bit Pixel Ceremonial Stage: Dawn Sky, Waterfall, Dragon Gate & 5 Medallions
  // =========================================================================

  private drawCeremonialStage(): void {
    const cx = GAME_WIDTH / 2;

    // Stepped 16-bit celestial dawn sky bands
    const sky = this.add.graphics().setDepth(0);
    const bands: readonly { readonly y: number; readonly h: number; readonly col: number }[] = [
      { y: 0, h: 36, col: 0x152545 },
      { y: 36, h: 36, col: 0x223d66 },
      { y: 72, h: 34, col: 0x355c82 },
      { y: 106, h: 32, col: 0x5c7c8f },
      { y: 138, h: 34, col: 0xb08b5c },
      { y: 172, h: 34, col: 0xdf9f4f },
      { y: 206, h: 34, col: 0xf0be6c },
      { y: 240, h: 120, col: 0x154b66 },
    ];
    for (const band of bands) {
      sky.fillStyle(band.col, 1);
      sky.fillRect(0, band.y, GAME_WIDTH, band.h);
    }

    // Radiant pixel sun disc behind the Dragon Gate
    this.add.image(cx, 122, TEXTURE_KEYS.TITLE_SUN).setScale(2).setAlpha(0.75).setDepth(1);

    // Stepped 16-bit distant sacred mountain peaks framing the gate
    const peaks = this.add.graphics().setDepth(2);
    for (let x = 0; x < 232; x += 4) {
      const dist = Math.abs(x - 108);
      const topY = Math.min(244, 144 + Math.round(dist * 0.85));
      peaks.fillStyle(0x1f354d, 1);
      peaks.fillRect(x, topY, 4, 246 - topY);
      if (x < 108) {
        peaks.fillStyle(0x314e6b, 1);
        peaks.fillRect(x, topY, 4, 6);
      }
    }
    for (let x = 408; x < GAME_WIDTH; x += 4) {
      const dist = Math.abs(x - 532);
      const topY = Math.min(244, 142 + Math.round(dist * 0.85));
      peaks.fillStyle(0x1f354d, 1);
      peaks.fillRect(x, topY, 4, 246 - topY);
      if (x < 532) {
        peaks.fillStyle(0x314e6b, 1);
        peaks.fillRect(x, topY, 4, 6);
      }
    }
    peaks.fillStyle(0x13425c, 1);
    peaks.fillRect(0, 242, GAME_WIDTH, 118);

    // Rising pixel waterfall column feeding into the Dragon Gate arch
    const streamBg = this.add.graphics().setDepth(3);
    streamBg.fillStyle(0x0ea5e9, 0.72);
    streamBg.fillRect(cx - 46, 92, 92, 174);
    streamBg.fillStyle(0x38bdf8, 0.76);
    streamBg.fillRect(cx - 34, 94, 68, 172);
    streamBg.fillStyle(0xbae6fd, 0.56);
    streamBg.fillRect(cx - 18, 96, 36, 170);

    for (let i = 0; i < 24; i += 1) {
      const baseX = cx - 38 + ((i * 19) % 76);
      const y = 94 + ((i * 37) % 170);
      const drop = this.add
        .rectangle(baseX, y, i % 3 === 0 ? 4 : 3, 12, i % 2 === 0 ? 0xfef9c3 : 0xe0f2fe, 0.84)
        .setDepth(4);
      this.waterfallDrops.push({
        rect: drop,
        speed: 68 + (i % 5) * 18,
        baseX,
      });
    }

    // Grand animated illuminated Dragon Gate centerpiece at crisp integer 2x pixel scale!
    const gateSprite = this.add
      .sprite(cx, 128, SHEET_KEYS.DRAGON_GATE_OPEN, 0)
      .setScale(2)
      .setDepth(5);
    if (this.anims.exists(ANIM_KEYS.DRAGON_GATE_OPEN_FLOW)) {
      gateSprite.play(ANIM_KEYS.DRAGON_GATE_OPEN_FLOW);
    }

    // Floating golden light sparkles across sky
    for (let i = 0; i < 18; i += 1) {
      const sp = this.add
        .rectangle(
          Phaser.Math.Between(24, GAME_WIDTH - 24),
          Phaser.Math.Between(20, 236),
          3,
          3,
          i % 2 === 0 ? 0xfef08a : 0xbae6fd,
          0.72,
        )
        .setDepth(6);
      this.sparkles.push(sp);
    }

    // 5 Wu Chang 16-bit Virtue Medallions arranged in a luminous arc above the gate
    this.virtueOrbs = [];
    VIRTUE_ORDER.forEach((virtueId, idx) => {
      const def = VIRTUE_DEFINITIONS[virtueId];
      const angle = Phaser.Math.DegToRad(-150 + idx * 30);
      const ox = Math.round(cx + Math.cos(angle) * 136);
      const oy = Math.round(114 + Math.sin(angle) * 58);
      const medallion = this.add
        .image(0, 0, VIRTUE_MEDALLION_KEYS[virtueId])
        .setDisplaySize(32, 22);
      const hanzi = this.add
        .text(0, 0, def.hanzi, {
          fontFamily: 'monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#071a20',
        })
        .setOrigin(0.5);
      const container = this.add.container(ox, oy, [medallion, hanzi]).setDepth(7);
      this.tweens.add({
        targets: container,
        y: oy - 6,
        duration: 1200 + idx * 140,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.virtueOrbs.push(container);
    });

    // Radiant Dragon transformation aura + Animated Xiao Li Sprite (begins as Koi at base of waterfall)
    this.dragonAura = this.add
      .circle(cx, 222, 36, 0xfef08a, 0)
      .setStrokeStyle(2, 0x5eead4, 0)
      .setDepth(8);

    this.xiaoLiActor = this.add
      .sprite(cx, 222, SHEET_KEYS.XIAO_LI_KOI, 12)
      .setScale(2)
      .setDepth(9);
    if (this.anims.exists(ANIM_KEYS.XIAO_LI_KOI_WALK_UP)) {
      this.xiaoLiActor.play(ANIM_KEYS.XIAO_LI_KOI_WALK_UP);
    }

    // Top-left ceremonial title ribbon
    createPixelPanelGraphics(this, 136, 22, 252, 26, 'wood', {
      alpha: 0.94,
      withShadow: false,
    }).setDepth(14);
    this.add
      .text(22, 16, `✦ ${ID_TEXT.dragonGate.ending.sceneTitle}`, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setDepth(15);

    // Full-screen white-gold flash overlay for Dragon transformation moment
    this.flashOverlay = this.add
      .rectangle(cx, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0xfffbeb, 0)
      .setDepth(40);
  }

  // =========================================================================
  // 16-bit Scroll Caption & Respectful Kongzi Silhouette Narration Box
  // =========================================================================

  private createCaptionAndKongziUi(): void {
    const boxW = 580;
    const boxH = 98;
    const boxX = GAME_WIDTH / 2;
    const boxY = GAME_HEIGHT - 58;

    const frame = createPixelPanelGraphics(this, boxX, boxY, boxW, boxH, 'scroll', {
      alpha: 0.96,
      withRollers: true,
      withShadow: true,
    });
    const clickZone = this.add
      .rectangle(boxX, boxY, boxW, boxH, 0x000000, 0)
      .setInteractive({ useHandCursor: true });

    clickZone.on('pointerdown', () => this.handleAdvanceRequest());

    this.captionPortraitFrame = this.add
      .rectangle(boxX - boxW / 2 + 42, boxY, 56, 62, 0x2b1d10)
      .setStrokeStyle(2, 0xf4c95d);
    this.captionPortrait = this.add
      .image(boxX - boxW / 2 + 42, boxY, TEXTURE_KEYS.ICON_DRAGON_GATE)
      .setScale(2);

    this.captionSpeakerText = this.add.text(boxX - boxW / 2 + 80, boxY - 38, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#fde68a',
    });

    this.captionBodyText = this.add.text(boxX - boxW / 2 + 80, boxY - 19, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#fffbeb',
      wordWrap: { width: 482 },
      lineSpacing: 3,
    });

    this.captionHintText = this.add
      .text(boxX + boxW / 2 - 16, boxY + 36, ID_TEXT.dragonGate.ending.continueHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#5eead4',
      })
      .setOrigin(1, 0.5);

    this.captionContainer = this.add
      .container(0, 0, [
        frame,
        clickZone,
        this.captionPortraitFrame,
        this.captionPortrait,
        this.captionSpeakerText,
        this.captionBodyText,
        this.captionHintText,
      ])
      .setDepth(25);
  }

  // =========================================================================
  // 16-bit Scroll Tournament Summary & Credits Overlay
  // =========================================================================

  private createSummaryAndCreditsUi(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2 + 4;
    const panelW = 556;
    const panelH = 308;
    const leftEdge = cx - panelW / 2;
    const topEdge = cy - panelH / 2;

    const store = getProgressStore(this);
    const progress = store.load();
    const collectibles = store.getCollectibleCounts();
    const secrets = store.getSecretCounts();
    const calDone = store.hasWonBonusMiniGame('shu_calligraphy');
    const mathDone = store.hasWonBonusMiniGame('shu_math');
    const endText = ID_TEXT.dragonGate.ending;

    const elements: Phaser.GameObjects.GameObject[] = [];

    const dimmer = this.add.rectangle(cx, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x0b1520, 0.74);
    const frame = createPixelPanelGraphics(this, cx, cy, panelW, panelH, 'scroll', {
      alpha: 0.98,
      withRollers: true,
      withShadow: true,
    });
    elements.push(dimmer, frame);

    // Header + animated Dragon Xiao Li emblem
    const dragonIcon = this.add
      .sprite(leftEdge + 40, topEdge + 36, SHEET_KEYS.XIAO_LI_DRAGON, 0)
      .setScale(1.3);
    if (this.anims.exists(ANIM_KEYS.XIAO_LI_DRAGON_IDLE_SIDE)) {
      dragonIcon.play(ANIM_KEYS.XIAO_LI_DRAGON_IDLE_SIDE);
    }
    const heading = this.add.text(leftEdge + 68, topEdge + 16, endText.summaryTitle, {
      fontFamily: 'monospace',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#fef08a',
      stroke: '#291506',
      strokeThickness: 3,
    });
    const subtitle = this.add.text(leftEdge + 68, topEdge + 36, endText.summarySubtitle, {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#99f6e4',
    });
    elements.push(dragonIcon, heading, subtitle);

    // 5/5 Wu Chang 16-bit medallion badges row
    const virtueBox = this.add
      .rectangle(cx, topEdge + 80, panelW - 36, 42, 0x122634, 0.95)
      .setStrokeStyle(1.5, 0x35b89a);
    const virtueLabel = this.add.text(
      leftEdge + 28,
      topEdge + 66,
      endText.virtuesSummary(progress.virtues.length, VIRTUE_ORDER.length),
      {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fde68a',
      },
    );
    elements.push(virtueBox, virtueLabel);

    VIRTUE_ORDER.forEach((virtueId, idx) => {
      const def = VIRTUE_DEFINITIONS[virtueId];
      const bx = leftEdge + 314 + idx * 45;
      const by = topEdge + 80;
      const medallion = this.add
        .image(bx, by, VIRTUE_MEDALLION_KEYS[virtueId])
        .setDisplaySize(40, 26);
      const txt = this.add
        .text(bx, by, `${def.hanzi}${ID_TEXT.virtues[virtueId].shortName}`, {
          fontFamily: 'monospace',
          fontSize: '8px',
          fontStyle: 'bold',
          color: '#071a20',
        })
        .setOrigin(0.5);
      elements.push(medallion, txt);
    });

    // Stats block
    const statsBox = this.add
      .rectangle(cx, topEdge + 146, panelW - 36, 78, 0x101c28, 0.95)
      .setStrokeStyle(1, 0x475569);
    const registryQuizScore = this.registry.get('quizScore');
    const quizScore =
      typeof registryQuizScore === 'number'
        ? registryQuizScore
        : store.getBestQuizScore();

    const statsLines = [
      `★ ${endText.bonusSummary(
        progress.completedBonusMiniGames.length,
        BONUS_MINI_GAME_IDS.length,
        calDone,
        mathDone,
      )}`,
      `✦ ${endText.secretsSummary(secrets.discovered, secrets.total)}`,
      `◈ ${endText.collectiblesSummary(
        collectibles.coins,
        collectibles.maxCoins,
        collectibles.scrolls,
        collectibles.maxScrolls,
      )}`,
      ...(quizScore > 0 ? [`✧ ${endText.quizScoreSummary(quizScore, 5)}`] : []),
    ];
    const statsText = this.add.text(leftEdge + 28, topEdge + 111, statsLines.join('\n'), {
      fontFamily: 'monospace',
      fontSize: '9.5px',
      color: '#f1f5f9',
      lineSpacing: 3,
    });
    const dragonNote = this.add.text(
      leftEdge + 28,
      topEdge + 166,
      endText.dragonFormUnlockedNote,
      {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fef08a',
      },
    );
    elements.push(statsBox, statsText, dragonNote);

    // Credits box
    const creditsBox = this.add
      .rectangle(cx, topEdge + 220, panelW - 36, 56, 0x181726, 0.92)
      .setStrokeStyle(1, 0x7c5c34);
    const creditsHeading = this.add.text(leftEdge + 28, topEdge + 196, endText.creditsHeading, {
      fontFamily: 'monospace',
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#fde68a',
    });
    const creditsBody = this.add.text(
      leftEdge + 28,
      topEdge + 210,
      endText.creditsLines.join('\n'),
      {
        fontFamily: 'monospace',
        fontSize: '8.5px',
        color: '#cbd5e1',
        lineSpacing: 3,
      },
    );
    elements.push(creditsBox, creditsHeading, creditsBody);

    // Action buttons
    const btnY = topEdge + panelH - 28;
    const audio = getAudioManager(this);

    this.continueBtnBg = this.add
      .rectangle(cx - 102, btnY, 174, 30, 0x26896d)
      .setStrokeStyle(2, 0xfef08a)
      .setInteractive({ useHandCursor: true });
    this.continueBtnText = this.add
      .text(cx - 102, btnY, endText.continueExploreButton, {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    this.replayBtnBg = this.add
      .rectangle(cx + 102, btnY, 174, 30, 0x6b3c1c)
      .setStrokeStyle(1.5, 0xdca454)
      .setInteractive({ useHandCursor: true });
    this.replayBtnText = this.add
      .text(cx + 102, btnY, endText.replayEndingButton, {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(0.5);

    this.continueBtnBg.on('pointerover', () => {
      this.selectedSummaryBtn = 0;
      this.renderSummaryButtonFocus();
    });
    this.continueBtnBg.on('pointerdown', () => {
      audio.unlock();
      audio.playSfx('menu_click');
      this.continueExploringIsland();
    });

    this.replayBtnBg.on('pointerover', () => {
      this.selectedSummaryBtn = 1;
      this.renderSummaryButtonFocus();
    });
    this.replayBtnBg.on('pointerdown', () => {
      audio.unlock();
      audio.playSfx('menu_click');
      this.scene.restart();
    });

    elements.push(
      this.continueBtnBg,
      this.continueBtnText,
      this.replayBtnBg,
      this.replayBtnText,
    );

    this.summaryContainer = this.add
      .container(0, 0, elements)
      .setDepth(45)
      .setVisible(false);
  }

  private renderSummaryButtonFocus(): void {
    const contSelected = this.selectedSummaryBtn === 0;
    this.continueBtnBg
      .setFillStyle(contSelected ? 0x2ca07e : 0x1e5c4c)
      .setStrokeStyle(contSelected ? 2 : 1, contSelected ? 0xfef08a : 0x4b8779);
    this.continueBtnText.setColor(contSelected ? '#ffffff' : '#cbd5e1');

    this.replayBtnBg
      .setFillStyle(!contSelected ? 0x8d5226 : 0x5c3114)
      .setStrokeStyle(!contSelected ? 2 : 1, !contSelected ? 0xfef08a : 0x9c6a3c);
    this.replayBtnText.setColor(!contSelected ? '#ffffff' : '#e6d3b3');
  }

  private createCornerAudioButton(): void {
    const audio = getAudioManager(this);
    const btnX = GAME_WIDTH - 86;
    const btnY = 10;

    this.audioBtnBg = this.add
      .rectangle(btnX, btnY, 76, 22, 0x13363c, 0.94)
      .setOrigin(0, 0)
      .setStrokeStyle(1.5, 0x35b89a)
      .setDepth(60)
      .setInteractive({ useHandCursor: true });

    this.audioBtnIcon = this.add
      .image(btnX + 10, btnY + 11, TEXTURE_KEYS.UI_AUDIO_ON)
      .setDepth(61);

    this.audioBtnText = this.add
      .text(btnX + 46, btnY + 11, '', {
        fontFamily: 'monospace',
        fontSize: '8.5px',
        fontStyle: 'bold',
        color: '#a7f3d0',
      })
      .setOrigin(0.5)
      .setDepth(61);

    const syncLabel = (): void => {
      const muted = audio.isMuted();
      this.audioBtnBg
        .setFillStyle(muted ? 0x3b1b1d : 0x13363c, 0.94)
        .setStrokeStyle(1.5, muted ? 0xf87171 : 0x35b89a);
      this.audioBtnIcon.setTexture(muted ? TEXTURE_KEYS.UI_AUDIO_OFF : TEXTURE_KEYS.UI_AUDIO_ON);
      this.audioBtnText
        .setText(muted ? ID_TEXT.hud.audioOffPill : ID_TEXT.hud.audioOnPill)
        .setColor(muted ? '#fecaca' : '#a7f3d0');
    };
    syncLabel();

    this.audioBtnBg.on('pointerdown', () => {
      audio.toggleMuted();
      if (!audio.isMuted()) {
        audio.playSfx('menu_click');
      }
      syncLabel();
    });

    this.game.events.on(GAME_EVENTS.AUDIO_MUTE_CHANGED, syncLabel, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(GAME_EVENTS.AUDIO_MUTE_CHANGED, syncLabel, this);
    });
  }

  // =========================================================================
  // Cutscene Phases & Choreography
  // =========================================================================

  private startWaterfallPhase(): void {
    this.phase = 'waterfall';
    this.canAdvanceAfter = this.time.now + 380;

    this.captionPortrait.setTexture(TEXTURE_KEYS.ICON_DRAGON_GATE).setScale(2);
    this.captionSpeakerText
      .setText(ID_TEXT.dragonGate.speakerName)
      .setColor('#fef08a');
    this.captionBodyText.setText(ID_TEXT.dragonGate.ending.stage1Caption);

    this.tweens.add({
      targets: this.xiaoLiActor,
      y: 212,
      duration: 680,
      yoyo: true,
      repeat: 2,
      ease: 'Sine.easeInOut',
    });

    this.time.delayedCall(3200, () => {
      if (this.phase === 'waterfall') {
        this.startLeapAndTransformPhase();
      }
    });
  }

  private startLeapAndTransformPhase(): void {
    if (this.phase !== 'waterfall') {
      return;
    }
    this.phase = 'transforming';
    this.canAdvanceAfter = this.time.now + 1350;
    const cx = GAME_WIDTH / 2;
    const audio = getAudioManager(this);

    this.tweens.killTweensOf(this.xiaoLiActor);
    audio.playSfx('dash');

    for (const orb of this.virtueOrbs) {
      this.tweens.killTweensOf(orb);
      this.tweens.add({
        targets: orb,
        x: cx,
        y: 112,
        scaleX: 0.35,
        scaleY: 0.35,
        alpha: 0.15,
        duration: 720,
        ease: 'Cubic.easeIn',
      });
    }

    // Xiao Li leaps upward through the golden Longmen waterfall!
    this.tweens.add({
      targets: this.xiaoLiActor,
      y: 88,
      duration: 820,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        audio.playSfx('dragon_transform');
        this.flashOverlay.setAlpha(0.92);
        this.tweens.add({
          targets: this.flashOverlay,
          alpha: 0,
          duration: 950,
          ease: 'Quad.easeOut',
        });

        // Xiao Li emerges in animated 16-bit Dragon Form!
        this.xiaoLiActor
          .setTexture(SHEET_KEYS.XIAO_LI_DRAGON, 0)
          .setPosition(cx, 90)
          .setScale(2);
        if (this.anims.exists(ANIM_KEYS.XIAO_LI_DRAGON_IDLE_SIDE)) {
          this.xiaoLiActor.play(ANIM_KEYS.XIAO_LI_DRAGON_IDLE_SIDE);
        }

        this.dragonAura
          .setPosition(cx, 90)
          .setFillStyle(0xfef08a, 0.22)
          .setStrokeStyle(2, 0x5eead4, 0.72);

        this.virtueOrbs.forEach((orb, idx) => {
          const angle = Phaser.Math.DegToRad(-150 + idx * 30);
          this.tweens.add({
            targets: orb,
            x: Math.round(cx + Math.cos(angle) * 144),
            y: Math.round(102 + Math.sin(angle) * 52),
            scaleX: 1,
            scaleY: 1,
            alpha: 1,
            duration: 650,
            ease: 'Back.easeOut',
          });
        });

        this.phase = 'dragon_soar';
        this.captionPortrait.setTexture(TEXTURE_KEYS.XIAO_LI_DRAGON).setScale(1.3);
        this.captionSpeakerText
          .setText(ID_TEXT.dragonGate.ending.dragonSpeakerName)
          .setColor('#5eead4');
        this.captionBodyText.setText(ID_TEXT.dragonGate.ending.stage2Caption);
      },
    });
  }

  private startKongziWisdomPhase(): void {
    this.phase = 'kongzi_wisdom';
    this.kongziLineIndex = 0;
    this.canAdvanceAfter = this.time.now + 260;

    // Respectful non-playable silhouette + voice narration only (per AGENT.md)
    this.captionPortraitFrame.setFillStyle(0x2b1e10).setStrokeStyle(2, 0xf4c95d);
    this.captionPortrait.setTexture(TEXTURE_KEYS.KONGZI_SILHOUETTE).setScale(1.22);
    this.captionSpeakerText
      .setText(ID_TEXT.dragonGate.ending.kongziVoiceLabel)
      .setColor('#fde68a');
    this.renderKongziLine();
  }

  private renderKongziLine(): void {
    const lines = ID_TEXT.dragonGate.ending.kongziClosingLines;
    const text = lines[this.kongziLineIndex] ?? '';
    this.captionBodyText.setText(text);
    getAudioManager(this).playSfx('dialogue_blip');
  }

  private showSummaryPhase(): void {
    this.phase = 'summary';
    this.selectedSummaryBtn = 0;
    this.captionContainer.setVisible(false);
    this.summaryContainer.setVisible(true);
    this.renderSummaryButtonFocus();
    getAudioManager(this).playSfx('win');
  }

  private handleAdvanceRequest(): void {
    if (this.time.now < this.canAdvanceAfter) {
      return;
    }
    const audio = getAudioManager(this);
    audio.unlock();

    if (this.phase === 'waterfall') {
      this.startLeapAndTransformPhase();
      return;
    }
    if (this.phase === 'dragon_soar') {
      this.startKongziWisdomPhase();
      return;
    }
    if (this.phase === 'kongzi_wisdom') {
      const lines = ID_TEXT.dragonGate.ending.kongziClosingLines;
      if (this.kongziLineIndex < lines.length - 1) {
        this.kongziLineIndex += 1;
        this.canAdvanceAfter = this.time.now + 200;
        this.renderKongziLine();
      } else {
        this.showSummaryPhase();
      }
      return;
    }
    if (this.phase === 'summary') {
      audio.playSfx('menu_click');
      if (this.selectedSummaryBtn === 0) {
        this.continueExploringIsland();
      } else {
        this.scene.restart();
      }
    }
  }

  private setupControls(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) {
      return;
    }
    const audio = getAudioManager(this);

    keyboard.on('keydown-SPACE', () => this.handleAdvanceRequest());
    keyboard.on('keydown-ENTER', () => this.handleAdvanceRequest());
    keyboard.on('keydown-E', () => this.handleAdvanceRequest());

    const switchSummaryChoice = (): void => {
      if (this.phase !== 'summary') {
        return;
      }
      this.selectedSummaryBtn = this.selectedSummaryBtn === 0 ? 1 : 0;
      audio.playSfx('menu_hover');
      this.renderSummaryButtonFocus();
    };
    keyboard.on('keydown-LEFT', switchSummaryChoice);
    keyboard.on('keydown-RIGHT', switchSummaryChoice);
    keyboard.on('keydown-A', switchSummaryChoice);
    keyboard.on('keydown-D', switchSummaryChoice);

    keyboard.on('keydown-M', () => {
      audio.toggleMuted();
      if (!audio.isMuted()) {
        audio.playSfx('menu_click');
      }
    });
  }

  private continueExploringIsland(): void {
    const returnX = DRAGON_GATE_RETURN_TILE.col * TILE_SIZE + TILE_SIZE / 2;
    const returnY = DRAGON_GATE_RETURN_TILE.row * TILE_SIZE + TILE_SIZE / 2;
    this.scene.start(SCENE_KEYS.ISLAND, {
      playerX: returnX,
      playerY: returnY,
      returnedFromEnding: true,
    } satisfies IslandSceneData);
  }
}

export { NAGA_PALETTE };
