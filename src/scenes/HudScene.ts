import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, NAGA_PALETTE, SCENE_KEYS } from '../game/config.js';
import {
  GAME_EVENTS,
  getAudioManager,
  getProgressStore,
  type CollectiblePickedUpPayload,
  type PlayerFormChangedPayload,
  type PlayerPositionPayload,
  type RegionChangedPayload,
  type SecretDiscoveredPayload,
} from '../game/gameState.js';
import { DRAGON_GATE_TILE } from '../game/dragonGate.js';
import {
  BONUS_MINIGAME_SPOTS,
  ISLAND_MAP_COLS,
  ISLAND_MAP_HEIGHT_TILES,
  ISLAND_NPCS,
  MINIGAME_PLACEHOLDERS,
  PLAYABLE_MINIGAME_SPOTS,
} from '../game/islandMapData.js';
import {
  REGION_DEFINITIONS,
  REGION_ORDER,
  getRegionNeighbors,
  type RegionId,
} from '../game/islandRegions.js';
import {
  SECRET_AREAS,
  SECRET_AREA_ORDER,
  type SecretAreaId,
} from '../game/islandWorldData.js';
import { TEXTURE_KEYS } from '../game/textures/textureKeys.js';
import { drawPixelPanelFrame, type PixelPanelTheme } from '../game/ui/pixelUi.js';
import { VIRTUE_DEFINITIONS, VIRTUE_ORDER, type VirtueId } from '../game/virtues.js';
import { ID_TEXT } from '../i18n/id.js';
import {
  BONUS_MINI_GAME_IDS,
  type BonusMiniGameId,
  type MiniGameId,
} from '../minigames/types.js';

interface VirtueSlotVisual {
  readonly medallion: Phaser.GameObjects.Image;
  readonly hanzi: Phaser.GameObjects.Text;
  readonly label: Phaser.GameObjects.Text;
}

interface MinimapQuadrantVisual {
  readonly rect: Phaser.GameObjects.Rectangle;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

interface MinimapMiniGameDot {
  readonly miniGameId: MiniGameId;
  readonly marker: Phaser.GameObjects.Rectangle;
}

interface MinimapBonusDot {
  readonly bonusId: BonusMiniGameId;
  readonly marker: Phaser.GameObjects.Rectangle;
}

interface MinimapSecretDot {
  readonly secretId: SecretAreaId;
  readonly marker: Phaser.GameObjects.Rectangle;
}

interface BonusBadgeSlotVisual {
  readonly box: Phaser.GameObjects.Rectangle;
  readonly label: Phaser.GameObjects.Text;
}

const VIRTUE_MEDALLION_KEYS: Readonly<Record<VirtueId, string>> = {
  ren: TEXTURE_KEYS.UI_VIRTUE_REN,
  yi: TEXTURE_KEYS.UI_VIRTUE_YI,
  li: TEXTURE_KEYS.UI_VIRTUE_LI,
  zhi: TEXTURE_KEYS.UI_VIRTUE_ZHI,
  xin: TEXTURE_KEYS.UI_VIRTUE_XIN,
};

const REGION_PANEL_THEMES: Readonly<Record<RegionId, PixelPanelTheme>> = {
  naga: 'jade',
  qilin: 'gold',
  gui: 'plum',
  fenghuang: 'crimson',
};

export class HudScene extends Phaser.Scene {
  private slotVisuals: Partial<Record<VirtueId, VirtueSlotVisual>> = {};
  private virtuesPanelFrame!: Phaser.GameObjects.Graphics;
  private countText!: Phaser.GameObjects.Text;

  // Dynamic Active Region Badge (top-left)
  private regionFrameGraphics!: Phaser.GameObjects.Graphics;
  private regionDot!: Phaser.GameObjects.Rectangle;
  private regionNameText!: Phaser.GameObjects.Text;
  private regionSubText!: Phaser.GameObjects.Text;

  // Collectibles Panel (top-center)
  private collectiblesPanelFrame!: Phaser.GameObjects.Graphics;
  private coinCountText!: Phaser.GameObjects.Text;
  private scrollCountText!: Phaser.GameObjects.Text;

  // Compact Bonus Six Arts (Shu) Badge Strip
  private bonusPanelBg!: Phaser.GameObjects.Rectangle;
  private bonusCountText!: Phaser.GameObjects.Text;
  private bonusSlots: Partial<Record<BonusMiniGameId, BonusBadgeSlotVisual>> = {};

  // Compact Minimap & Compass (top-left below region badge)
  private minimapOriginX = 24;
  private minimapOriginY = 79;
  private minimapWidth = 88;
  private minimapHeight = 52;
  private minimapQuads: Partial<Record<RegionId, MinimapQuadrantVisual>> = {};
  private minimapMiniGameDots: MinimapMiniGameDot[] = [];
  private minimapBonusDots: MinimapBonusDot[] = [];
  private minimapSecretDots: MinimapSecretDot[] = [];
  private minimapActiveOutline!: Phaser.GameObjects.Rectangle;
  private minimapPlayerDot!: Phaser.GameObjects.Rectangle;
  private directionLine1!: Phaser.GameObjects.Text;
  private directionLine2!: Phaser.GameObjects.Text;

  // Subtle Secrets Counter pill & Audio Mute toggle (bottom bar)
  private secretsPillBg!: Phaser.GameObjects.Rectangle;
  private secretsPillText!: Phaser.GameObjects.Text;
  private audioBtnBg!: Phaser.GameObjects.Rectangle;
  private audioBtnIcon!: Phaser.GameObjects.Image;
  private audioBtnText!: Phaser.GameObjects.Text;

  // Dragon Gate unlocked indicator (HUD & Minimap) + Koi/Dragon form toggle
  private minimapDragonGateMarker!: Phaser.GameObjects.Rectangle;
  private dragonGatePillBg!: Phaser.GameObjects.Rectangle;
  private dragonGatePillText!: Phaser.GameObjects.Text;
  private formToggleBtnBg!: Phaser.GameObjects.Rectangle;
  private formToggleBtnText!: Phaser.GameObjects.Text;

  // Banners
  private bannerContainer!: Phaser.GameObjects.Container;
  private bannerBg!: Phaser.GameObjects.Rectangle;
  private bannerText!: Phaser.GameObjects.Text;
  private bannerTween: Phaser.Tweens.Tween | null = null;

  private regionBannerContainer!: Phaser.GameObjects.Container;
  private regionBannerBg!: Phaser.GameObjects.Rectangle;
  private regionBannerText!: Phaser.GameObjects.Text;
  private regionBannerTween: Phaser.Tweens.Tween | null = null;

  constructor() {
    super(SCENE_KEYS.HUD);
  }

  public create(): void {
    this.cameras.main.roundPixels = true;

    this.minimapMiniGameDots = [];
    this.minimapBonusDots = [];
    this.minimapSecretDots = [];

    this.createRegionBadge();
    this.createCollectiblesPanel();
    this.createBonusBadgesPanel();
    this.createMinimapPanel();
    this.createDragonGateAndFormPills();
    this.createVirtuesPanel();
    this.createControlsHint();
    this.createAudioMuteButton();
    this.createSecretsPill();
    this.createBanners();

    this.refreshProgressUi();
    this.refreshAudioButtonUi();
    this.applyActiveRegion('naga');

    this.game.events.on(GAME_EVENTS.PROGRESS_UPDATED, this.refreshProgressUi, this);
    this.game.events.on(GAME_EVENTS.VIRTUE_EARNED, this.showVirtueEarnedBanner, this);
    this.game.events.on(
      GAME_EVENTS.BONUS_BADGE_EARNED,
      this.showBonusBadgeEarnedBanner,
      this,
    );
    this.game.events.on(
      GAME_EVENTS.COLLECTIBLE_PICKED_UP,
      this.handleCollectiblePickedUp,
      this,
    );
    this.game.events.on(
      GAME_EVENTS.SECRET_DISCOVERED,
      this.handleSecretDiscovered,
      this,
    );
    this.game.events.on(GAME_EVENTS.REGION_CHANGED, this.handleRegionChanged, this);
    this.game.events.on(
      GAME_EVENTS.PLAYER_POSITION_UPDATED,
      this.handlePlayerPositionUpdated,
      this,
    );
    this.game.events.on(GAME_EVENTS.AUDIO_MUTE_CHANGED, this.refreshAudioButtonUi, this);
    this.game.events.on(GAME_EVENTS.PLAYER_FORM_CHANGED, this.handlePlayerFormChanged, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(GAME_EVENTS.PROGRESS_UPDATED, this.refreshProgressUi, this);
      this.game.events.off(GAME_EVENTS.VIRTUE_EARNED, this.showVirtueEarnedBanner, this);
      this.game.events.off(
        GAME_EVENTS.BONUS_BADGE_EARNED,
        this.showBonusBadgeEarnedBanner,
        this,
      );
      this.game.events.off(
        GAME_EVENTS.COLLECTIBLE_PICKED_UP,
        this.handleCollectiblePickedUp,
        this,
      );
      this.game.events.off(
        GAME_EVENTS.SECRET_DISCOVERED,
        this.handleSecretDiscovered,
        this,
      );
      this.game.events.off(GAME_EVENTS.REGION_CHANGED, this.handleRegionChanged, this);
      this.game.events.off(
        GAME_EVENTS.PLAYER_POSITION_UPDATED,
        this.handlePlayerPositionUpdated,
        this,
      );
      this.game.events.off(GAME_EVENTS.AUDIO_MUTE_CHANGED, this.refreshAudioButtonUi, this);
      this.game.events.off(GAME_EVENTS.PLAYER_FORM_CHANGED, this.handlePlayerFormChanged, this);
    });
  }

  private createRegionBadge(): void {
    this.regionFrameGraphics = this.add.graphics().setDepth(10);
    drawPixelPanelFrame(this.regionFrameGraphics, 101, 28, 182, 36, 'jade', {
      alpha: 0.94,
      withShadow: false,
    });

    this.regionDot = this.add
      .rectangle(23, 28, 8, 8, REGION_DEFINITIONS.naga.palette.accentColor)
      .setStrokeStyle(1, 0xffffff)
      .setDepth(11);

    this.regionNameText = this.add
      .text(33, 14, ID_TEXT.regions.naga.name, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: NAGA_PALETTE.jadeText,
      })
      .setDepth(11);

    this.regionSubText = this.add
      .text(33, 29, ID_TEXT.regions.naga.subtitle, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: NAGA_PALETTE.mutedText,
      })
      .setDepth(11);
  }

  private createCollectiblesPanel(): void {
    const panelX = 196;
    const panelY = 10;
    const panelW = 176;
    const panelH = 36;

    this.collectiblesPanelFrame = this.add.graphics().setDepth(10);
    drawPixelPanelFrame(
      this.collectiblesPanelFrame,
      panelX + panelW / 2,
      panelY + panelH / 2,
      panelW,
      panelH,
      'scroll',
      { alpha: 0.94, withShadow: false },
    );

    this.add
      .text(panelX + 10, panelY + 5, ID_TEXT.hud.collectiblesHeading, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: NAGA_PALETTE.goldText,
      })
      .setDepth(11);

    this.add
      .image(panelX + 17, panelY + 25, TEXTURE_KEYS.COLLECTIBLE_COIN)
      .setDisplaySize(13, 13)
      .setDepth(11);
    this.coinCountText = this.add
      .text(panelX + 26, panelY + 20, ID_TEXT.hud.coinShort(0, 8), {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setDepth(11);

    this.add
      .image(panelX + 94, panelY + 25, TEXTURE_KEYS.COLLECTIBLE_SCROLL)
      .setDisplaySize(14, 14)
      .setDepth(11);
    this.scrollCountText = this.add
      .text(panelX + 104, panelY + 20, ID_TEXT.hud.scrollShort(0, 4), {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fde68a',
      })
      .setDepth(11);
  }

  private createBonusBadgesPanel(): void {
    const panelX = 196;
    const panelY = 48;
    const panelW = 176;
    const panelH = 18;

    this.bonusPanelBg = this.add
      .rectangle(panelX, panelY, panelW, panelH, 0x102330, 0.94)
      .setOrigin(0, 0)
      .setStrokeStyle(1.5, 0x38bdf8)
      .setDepth(10);

    this.add
      .text(panelX + 6, panelY + 4, ID_TEXT.hud.bonusHeading, {
        fontFamily: 'monospace',
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#7dd3fc',
      })
      .setDepth(11);

    this.bonusSlots = {};
    const slotDefs: readonly { id: BonusMiniGameId; x: number; text: string }[] = [
      { id: 'shu_calligraphy', x: panelX + 80, text: ID_TEXT.hud.bonusShortCalligraphy },
      { id: 'shu_math', x: panelX + 122, text: ID_TEXT.hud.bonusShortMath },
    ];

    for (const def of slotDefs) {
      const box = this.add
        .rectangle(def.x, panelY + 9, 38, 12, 0x152c38, 0.95)
        .setStrokeStyle(1, 0x3b636e)
        .setDepth(11);
      const label = this.add
        .text(def.x, panelY + 9, def.text, {
          fontFamily: 'monospace',
          fontSize: '8px',
          fontStyle: 'bold',
          color: '#648391',
        })
        .setOrigin(0.5)
        .setDepth(12);
      this.bonusSlots[def.id] = { box, label };
    }

    this.bonusCountText = this.add
      .text(panelX + panelW - 5, panelY + 4, ID_TEXT.hud.bonusCount(0, BONUS_MINI_GAME_IDS.length), {
        fontFamily: 'monospace',
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#cbd5e1',
      })
      .setOrigin(1, 0)
      .setDepth(11);
  }

  private tileToMinimapPos(col: number, row: number): { x: number; y: number } {
    const nx = (col + 0.5) / ISLAND_MAP_COLS;
    const ny = (row + 0.5) / ISLAND_MAP_HEIGHT_TILES;
    return {
      x: Math.round(this.minimapOriginX + nx * this.minimapWidth),
      y: Math.round(this.minimapOriginY + ny * this.minimapHeight),
    };
  }

  private createMinimapPanel(): void {
    const panelX = 10;
    const panelY = 52;
    const panelW = 118;
    const panelH = 126;

    const frame = this.add.graphics().setDepth(10);
    drawPixelPanelFrame(frame, panelX + panelW / 2, panelY + panelH / 2, panelW, panelH, 'scroll', {
      alpha: 0.92,
      withShadow: false,
    });

    this.add
      .text(panelX + 10, panelY + 6, ID_TEXT.hud.minimapTitle, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: NAGA_PALETTE.goldText,
      })
      .setDepth(11);

    const mx = this.minimapOriginX;
    const my = this.minimapOriginY;
    const halfW = this.minimapWidth / 2;
    const halfH = this.minimapHeight / 2;

    const quadSpecs: readonly { id: RegionId; x: number; y: number }[] = [
      { id: 'naga', x: mx, y: my },
      { id: 'qilin', x: mx + halfW, y: my },
      { id: 'gui', x: mx, y: my + halfH },
      { id: 'fenghuang', x: mx + halfW, y: my + halfH },
    ];

    this.minimapQuads = {};
    for (const spec of quadSpecs) {
      const def = REGION_DEFINITIONS[spec.id];
      const rect = this.add
        .rectangle(spec.x, spec.y, halfW, halfH, def.palette.minimapFill, 0.92)
        .setOrigin(0, 0)
        .setStrokeStyle(1, 0x0b151c)
        .setDepth(11);

      this.add
        .text(
          spec.x + halfW / 2,
          spec.y + halfH / 2,
          ID_TEXT.regions[spec.id].mapCode,
          {
            fontFamily: 'monospace',
            fontSize: '9px',
            fontStyle: 'bold',
            color: '#f8fafc',
          },
        )
        .setOrigin(0.5)
        .setAlpha(0.45)
        .setDepth(12);

      this.minimapQuads[spec.id] = {
        rect,
        x: spec.x,
        y: spec.y,
        w: halfW,
        h: halfH,
      };
    }

    // Subtle river ribbon & gateway connector ticks on the 4 borders
    const g = this.add.graphics().setDepth(12);
    g.fillStyle(0x38bdf8, 0.45);
    g.fillRect(mx + 16, my + 1, 5, halfH - 2);
    g.fillStyle(0x7e22ce, 0.45);
    g.fillRect(mx + 16, my + halfH + 1, 5, halfH - 2);
    g.fillStyle(0xfef08a, 0.95);
    g.fillRect(mx + halfW - 2, my + Math.round(halfH * 0.5) - 1, 4, 3);
    g.fillRect(mx + Math.round(halfW * 0.66) - 1, my + halfH - 2, 3, 4);
    g.fillRect(mx + halfW + Math.round(halfW * 0.45) - 1, my + halfH - 2, 3, 4);
    g.fillRect(mx + halfW - 2, my + halfH + Math.round(halfH * 0.45) - 1, 4, 3);

    for (const npc of ISLAND_NPCS) {
      const pos = this.tileToMinimapPos(npc.tile.col, npc.tile.row);
      if (npc.id === 'xiezhi') {
        const marker = this.add
          .rectangle(pos.x, pos.y, 4, 4, 0xfacc15)
          .setAngle(45)
          .setStrokeStyle(0.75, 0x0f172a)
          .setDepth(14);
        this.minimapMiniGameDots.push({ miniGameId: 'she_archery', marker });
      } else {
        this.add
          .rectangle(pos.x, pos.y, 3, 3, 0x67e8f9)
          .setStrokeStyle(0.5, 0x0f172a)
          .setDepth(13);
      }
    }

    for (const spot of PLAYABLE_MINIGAME_SPOTS) {
      const pos = this.tileToMinimapPos(spot.tile.col, spot.tile.row);
      const marker = this.add
        .rectangle(pos.x, pos.y, 4, 4, 0xfacc15)
        .setAngle(45)
        .setStrokeStyle(0.75, 0x0f172a)
        .setDepth(14);
      this.minimapMiniGameDots.push({ miniGameId: spot.id, marker });
    }

    for (const spot of BONUS_MINIGAME_SPOTS) {
      const pos = this.tileToMinimapPos(spot.tile.col, spot.tile.row);
      const marker = this.add
        .rectangle(pos.x, pos.y, 4, 4, 0x38bdf8)
        .setStrokeStyle(0.75, 0x0f172a)
        .setDepth(14);
      this.minimapBonusDots.push({ bonusId: spot.id, marker });
    }

    for (const secretId of SECRET_AREA_ORDER) {
      const def = SECRET_AREAS[secretId];
      const pos = this.tileToMinimapPos(def.markerTile.col, def.markerTile.row);
      const marker = this.add
        .rectangle(pos.x, pos.y, 4, 4, 0xe879f9)
        .setAngle(45)
        .setStrokeStyle(0.75, 0xfef08a)
        .setDepth(15)
        .setVisible(false);
      this.minimapSecretDots.push({ secretId, marker });
    }

    const dgPos = this.tileToMinimapPos(DRAGON_GATE_TILE.col, DRAGON_GATE_TILE.row);
    this.minimapDragonGateMarker = this.add
      .rectangle(dgPos.x, dgPos.y, 6, 6, 0xfde047)
      .setAngle(45)
      .setStrokeStyle(1, 0xffffff)
      .setDepth(17)
      .setVisible(false);
    this.tweens.add({
      targets: this.minimapDragonGateMarker,
      scaleX: 1.35,
      scaleY: 1.35,
      alpha: 0.72,
      duration: 620,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    for (const spot of MINIGAME_PLACEHOLDERS) {
      const pos = this.tileToMinimapPos(spot.tile.col, spot.tile.row);
      this.add
        .rectangle(pos.x, pos.y, 3, 3, 0xcbd5e1)
        .setAngle(45)
        .setAlpha(0.85)
        .setDepth(13);
    }

    this.minimapActiveOutline = this.add
      .rectangle(mx, my, halfW, halfH)
      .setOrigin(0, 0)
      .setFillStyle(0xffffff, 0)
      .setStrokeStyle(1.5, REGION_DEFINITIONS.naga.palette.minimapActiveStroke)
      .setDepth(15);

    const compassStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'monospace',
      fontSize: '8px',
      fontStyle: 'bold',
      color: '#fde68a',
    };
    this.add
      .text(mx + halfW, my - 6, ID_TEXT.hud.compassShort.north, compassStyle)
      .setOrigin(0.5)
      .setDepth(12);
    this.add
      .text(mx + halfW, my + this.minimapHeight + 6, ID_TEXT.hud.compassShort.south, compassStyle)
      .setOrigin(0.5)
      .setDepth(12);
    this.add
      .text(mx - 6, my + halfH, ID_TEXT.hud.compassShort.west, compassStyle)
      .setOrigin(0.5)
      .setDepth(12);
    this.add
      .text(mx + this.minimapWidth + 6, my + halfH, ID_TEXT.hud.compassShort.east, compassStyle)
      .setOrigin(0.5)
      .setDepth(12);

    this.minimapPlayerDot = this.add
      .rectangle(mx + 8, my + 12, 5, 5, 0xf97316)
      .setStrokeStyle(1, 0xffffff)
      .setDepth(16);

    this.tweens.add({
      targets: this.minimapPlayerDot,
      scaleX: 1.25,
      scaleY: 1.25,
      duration: 550,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.directionLine1 = this.add
      .text(panelX + 9, panelY + 89, '', {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: '#e2e8f0',
      })
      .setDepth(12);

    this.directionLine2 = this.add
      .text(panelX + 9, panelY + 100, '', {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: '#e2e8f0',
      })
      .setDepth(12);

    this.add
      .text(panelX + 8, panelY + 112, ID_TEXT.hud.minimapLegend, {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: '#9bc4b8',
      })
      .setDepth(12);
  }

  private createVirtuesPanel(): void {
    // Five Virtues (Wu Chang) HUD panel with high-contrast 16-bit locked vs unlocked medallions!
    const panelWidth = 252;
    const panelHeight = 58;
    const panelX = GAME_WIDTH - panelWidth - 10;
    const panelY = 10;

    this.virtuesPanelFrame = this.add.graphics().setDepth(10);
    drawPixelPanelFrame(
      this.virtuesPanelFrame,
      panelX + panelWidth / 2,
      panelY + panelHeight / 2,
      panelWidth,
      panelHeight,
      'scroll',
      { alpha: 0.95, withShadow: false },
    );

    this.add
      .text(panelX + 11, panelY + 6, ID_TEXT.hud.virtuesHeading, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: NAGA_PALETTE.goldText,
      })
      .setDepth(11);

    this.countText = this.add
      .text(panelX + panelWidth - 11, panelY + 6, '0/5', {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: NAGA_PALETTE.creamText,
      })
      .setOrigin(1, 0)
      .setDepth(11);

    this.slotVisuals = {};
    const slotStartX = panelX + 31;
    const slotSpacing = 47;
    const slotY = panelY + 37;

    VIRTUE_ORDER.forEach((virtueId, index) => {
      const def = VIRTUE_DEFINITIONS[virtueId];
      const cx = slotStartX + index * slotSpacing;

      const medallion = this.add
        .image(cx, slotY, TEXTURE_KEYS.UI_VIRTUE_LOCKED)
        .setDepth(11);

      const hanzi = this.add
        .text(cx, slotY - 4, def.hanzi, {
          fontFamily: 'monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#5a7f87',
        })
        .setOrigin(0.5)
        .setDepth(12);

      const label = this.add
        .text(cx, slotY + 7, ID_TEXT.virtues[virtueId].shortName, {
          fontFamily: 'monospace',
          fontSize: '8px',
          fontStyle: 'bold',
          color: '#5a7f87',
        })
        .setOrigin(0.5)
        .setDepth(12);

      this.slotVisuals[virtueId] = { medallion, hanzi, label };
    });
  }

  private createDragonGateAndFormPills(): void {
    const pillX = 10;
    const pillW = 118;

    this.dragonGatePillBg = this.add
      .rectangle(pillX, 182, pillW, 19, 0x6b2210, 0.96)
      .setOrigin(0, 0)
      .setStrokeStyle(1.5, 0xfde047)
      .setDepth(11)
      .setVisible(false);
    this.dragonGatePillText = this.add
      .text(pillX + pillW / 2, 191, ID_TEXT.hud.dragonGateReadyPill, {
        fontFamily: 'monospace',
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(0.5)
      .setDepth(12)
      .setVisible(false);

    this.tweens.add({
      targets: this.dragonGatePillBg,
      alpha: 0.78,
      duration: 850,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.formToggleBtnBg = this.add
      .rectangle(pillX, 204, pillW, 18, 0x123a3f, 0.96)
      .setOrigin(0, 0)
      .setStrokeStyle(1.5, 0x5eead4)
      .setDepth(11)
      .setInteractive({ useHandCursor: true })
      .setVisible(false);
    this.formToggleBtnText = this.add
      .text(pillX + pillW / 2, 213, ID_TEXT.hud.formDragonPill, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(0.5)
      .setDepth(12)
      .setVisible(false);

    this.formToggleBtnBg.on('pointerover', () => {
      this.formToggleBtnBg.setFillStyle(0x1b5259, 0.98);
    });
    this.formToggleBtnBg.on('pointerout', () => {
      this.formToggleBtnBg.setFillStyle(0x123a3f, 0.96);
    });
    this.formToggleBtnBg.on('pointerdown', () => {
      const store = getProgressStore(this);
      if (!store.isDragonFormUnlocked()) {
        return;
      }
      getAudioManager(this).unlock();
      const nextForm = store.togglePlayerForm();
      this.game.events.emit(GAME_EVENTS.PLAYER_FORM_CHANGED, {
        form: nextForm,
      } satisfies PlayerFormChangedPayload);
      this.refreshProgressUi();
    });
  }

  private createControlsHint(): void {
    this.add
      .rectangle(10, GAME_HEIGHT - 26, 384, 18, 0x13262e, 0.9)
      .setOrigin(0, 0)
      .setStrokeStyle(1.5, 0x8f6b40)
      .setDepth(10);

    this.add
      .text(16, GAME_HEIGHT - 21, ID_TEXT.hud.controlsCompact, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#e5d5b0',
      })
      .setDepth(11);
  }

  private createAudioMuteButton(): void {
    const btnX = 400;
    const btnY = GAME_HEIGHT - 26;
    const btnW = 76;
    const btnH = 18;

    this.audioBtnBg = this.add
      .rectangle(btnX, btnY, btnW, btnH, 0x13363c, 0.94)
      .setOrigin(0, 0)
      .setStrokeStyle(1.5, 0x35b89a)
      .setDepth(10)
      .setInteractive({ useHandCursor: true });

    this.audioBtnIcon = this.add
      .image(btnX + 10, btnY + btnH / 2, TEXTURE_KEYS.UI_AUDIO_ON)
      .setDepth(11);

    this.audioBtnText = this.add
      .text(btnX + 45, btnY + btnH / 2, ID_TEXT.hud.audioOnPill, {
        fontFamily: 'monospace',
        fontSize: '8.5px',
        fontStyle: 'bold',
        color: '#a7f3d0',
      })
      .setOrigin(0.5)
      .setDepth(11);

    this.audioBtnBg.on('pointerover', () => {
      this.audioBtnBg.setStrokeStyle(1.5, 0xfef08a);
    });
    this.audioBtnBg.on('pointerout', () => {
      this.refreshAudioButtonUi();
    });
    this.audioBtnBg.on('pointerdown', () => {
      const audio = getAudioManager(this);
      audio.toggleMuted();
      if (!audio.isMuted()) {
        audio.playSfx('menu_click');
      }
      this.refreshAudioButtonUi();
    });
  }

  private createSecretsPill(): void {
    const pillX = 482;
    const pillY = GAME_HEIGHT - 26;
    const pillW = GAME_WIDTH - pillX - 10;
    const pillH = 18;

    this.secretsPillBg = this.add
      .rectangle(pillX, pillY, pillW, pillH, 0x1b142d, 0.92)
      .setOrigin(0, 0)
      .setStrokeStyle(1.5, 0x9359d6)
      .setDepth(10);

    this.secretsPillText = this.add
      .text(
        pillX + pillW / 2,
        pillY + pillH / 2,
        ID_TEXT.hud.secretsCounter(0, SECRET_AREA_ORDER.length),
        {
          fontFamily: 'monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#e9d5ff',
        },
      )
      .setOrigin(0.5)
      .setDepth(11);
  }

  private createBanners(): void {
    this.bannerBg = this.add
      .rectangle(0, 0, 456, 28, 0x133c36, 0.96)
      .setStrokeStyle(2, NAGA_PALETTE.goldAccent);
    this.bannerText = this.add
      .text(0, 0, '', {
        fontFamily: 'monospace',
        fontSize: '9.5px',
        fontStyle: 'bold',
        color: NAGA_PALETTE.goldText,
      })
      .setOrigin(0.5);
    this.bannerContainer = this.add
      .container(378, 84, [this.bannerBg, this.bannerText])
      .setDepth(22)
      .setAlpha(0);

    this.regionBannerBg = this.add
      .rectangle(0, 0, 360, 26, NAGA_PALETTE.panelBg, 0.95)
      .setStrokeStyle(2, NAGA_PALETTE.panelBorder);
    this.regionBannerText = this.add
      .text(0, 0, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: NAGA_PALETTE.jadeText,
      })
      .setOrigin(0.5);
    this.regionBannerContainer = this.add
      .container(GAME_WIDTH / 2 + 24, 84, [this.regionBannerBg, this.regionBannerText])
      .setDepth(20)
      .setAlpha(0);
  }

  private handleRegionChanged(payload: RegionChangedPayload): void {
    this.applyActiveRegion(payload.regionId);
    if (!payload.silent) {
      this.showRegionEnteredBanner(payload.regionId, Boolean(payload.fastTravel));
    }
  }

  private applyActiveRegion(regionId: RegionId): void {
    const def = REGION_DEFINITIONS[regionId];
    const regionText = ID_TEXT.regions[regionId];

    this.regionFrameGraphics.clear();
    drawPixelPanelFrame(
      this.regionFrameGraphics,
      101,
      28,
      182,
      36,
      REGION_PANEL_THEMES[regionId],
      { alpha: 0.94, withShadow: false },
    );
    this.regionDot.setFillStyle(def.palette.accentColor);
    this.regionNameText.setText(regionText.name).setColor(def.palette.accentText);
    this.regionSubText.setText(regionText.subtitle).setColor(def.palette.subText);

    const activeQuad = this.minimapQuads[regionId];
    if (activeQuad) {
      this.minimapActiveOutline
        .setPosition(activeQuad.x, activeQuad.y)
        .setStrokeStyle(1.5, def.palette.minimapActiveStroke);
    }

    const neighbors = getRegionNeighbors(regionId);
    const formatted = neighbors.map((entry) =>
      ID_TEXT.hud.directionPair(
        ID_TEXT.hud.compassShort[entry.direction],
        ID_TEXT.regions[entry.regionId].shortName,
      ),
    );
    this.directionLine1.setText(formatted[0] ?? '');
    this.directionLine2.setText(formatted[1] ?? '');
  }

  private handlePlayerPositionUpdated(payload: PlayerPositionPayload): void {
    const dotX = Math.round(this.minimapOriginX + payload.normalizedX * this.minimapWidth);
    const dotY = Math.round(this.minimapOriginY + payload.normalizedY * this.minimapHeight);
    this.minimapPlayerDot.setPosition(dotX, dotY);
  }

  private showRegionEnteredBanner(regionId: RegionId, isFastTravel = false): void {
    const def = REGION_DEFINITIONS[regionId];
    const regionText = ID_TEXT.regions[regionId];

    this.regionBannerBg.setFillStyle(def.palette.panelBg, 0.95);
    this.regionBannerBg.setStrokeStyle(
      2,
      isFastTravel ? NAGA_PALETTE.goldAccent : def.palette.borderColor,
    );
    const message = isFastTravel
      ? ID_TEXT.hud.fastTravelBanner(regionText.name)
      : ID_TEXT.hud.regionEnteredBanner(regionText.name, regionText.subtitle);
    this.regionBannerText
      .setText(message)
      .setColor(isFastTravel ? NAGA_PALETTE.goldText : def.palette.accentText);

    if (this.regionBannerTween) {
      this.regionBannerTween.stop();
    }
    this.regionBannerContainer.setAlpha(1);
    this.regionBannerTween = this.tweens.add({
      targets: this.regionBannerContainer,
      alpha: 0,
      delay: 1900,
      duration: 500,
      ease: 'Quad.easeIn',
    });
  }

  private refreshProgressUi(): void {
    const store = getProgressStore(this);
    const progress = store.load();
    const earnedSet = new Set<VirtueId>(progress.virtues);
    const completedSet = new Set<MiniGameId>(progress.completedMiniGames);
    const completedBonusSet = new Set<BonusMiniGameId>(progress.completedBonusMiniGames);
    const visitedSet = new Set<RegionId>(progress.visitedRegions);
    const counts = store.getCollectibleCounts();

    // Update Five Virtues panel with high-contrast 16-bit locked vs unlocked medallions
    const allVirtuesEarned = progress.virtues.length >= VIRTUE_ORDER.length;
    const panelWidth = 252;
    const panelHeight = 58;
    const panelX = GAME_WIDTH - panelWidth - 10;
    const panelY = 10;
    this.virtuesPanelFrame.clear();
    drawPixelPanelFrame(
      this.virtuesPanelFrame,
      panelX + panelWidth / 2,
      panelY + panelHeight / 2,
      panelWidth,
      panelHeight,
      allVirtuesEarned ? 'gold' : 'scroll',
      { alpha: 0.95, withShadow: false },
    );

    this.countText
      .setText(ID_TEXT.hud.virtueCount(progress.virtues.length, VIRTUE_ORDER.length))
      .setColor(allVirtuesEarned ? '#fde047' : NAGA_PALETTE.creamText);

    for (const virtueId of VIRTUE_ORDER) {
      const slot = this.slotVisuals[virtueId];
      if (!slot) {
        continue;
      }
      const earned = earnedSet.has(virtueId);

      if (earned) {
        slot.medallion.setTexture(VIRTUE_MEDALLION_KEYS[virtueId]);
        slot.hanzi.setColor('#071a20');
        slot.label.setColor('#071a20');
      } else {
        slot.medallion.setTexture(TEXTURE_KEYS.UI_VIRTUE_LOCKED);
        slot.hanzi.setColor('#5c7e88');
        slot.label.setColor('#5c7e88');
      }
    }

    this.coinCountText.setText(ID_TEXT.hud.coinShort(counts.coins, counts.maxCoins));
    this.scrollCountText.setText(
      ID_TEXT.hud.scrollShort(counts.scrolls, counts.maxScrolls),
    );

    for (const regionId of REGION_ORDER) {
      const quad = this.minimapQuads[regionId];
      if (quad) {
        const visited = visitedSet.has(regionId);
        quad.rect.setFillStyle(
          REGION_DEFINITIONS[regionId].palette.minimapFill,
          visited ? 0.94 : 0.52,
        );
      }
    }

    for (const dot of this.minimapMiniGameDots) {
      const won = completedSet.has(dot.miniGameId);
      dot.marker.setFillStyle(won ? 0x34d399 : 0xfacc15);
    }

    const bonusEarnedCount = progress.completedBonusMiniGames.length;
    const allBonusEarned = bonusEarnedCount >= BONUS_MINI_GAME_IDS.length;
    this.bonusPanelBg.setStrokeStyle(
      1.5,
      allBonusEarned ? NAGA_PALETTE.goldAccent : 0x38bdf8,
    );
    this.bonusCountText
      .setText(ID_TEXT.hud.bonusCount(bonusEarnedCount, BONUS_MINI_GAME_IDS.length))
      .setColor(allBonusEarned ? '#fde047' : '#e0f2fe');

    for (const bonusId of BONUS_MINI_GAME_IDS) {
      const slot = this.bonusSlots[bonusId];
      if (!slot) {
        continue;
      }
      const won = completedBonusSet.has(bonusId);
      if (won) {
        slot.box.setFillStyle(0x38bdf8, 0.96).setStrokeStyle(1.5, NAGA_PALETTE.goldAccent);
        slot.label.setColor('#082032');
      } else {
        slot.box.setFillStyle(0x152c38, 0.95).setStrokeStyle(1, 0x3b636e);
        slot.label.setColor('#648391');
      }
    }

    for (const dot of this.minimapBonusDots) {
      const won = completedBonusSet.has(dot.bonusId);
      dot.marker.setFillStyle(won ? 0x34d399 : 0x38bdf8);
    }

    const discoveredSecretsSet = new Set<SecretAreaId>(progress.discoveredSecrets);
    const secretCounts = store.getSecretCounts();
    const allSecretsFound = secretCounts.discovered >= secretCounts.total;
    this.secretsPillBg
      .setFillStyle(allSecretsFound ? 0x2a1f10 : 0x1b142d, 0.92)
      .setStrokeStyle(1.5, allSecretsFound ? NAGA_PALETTE.goldAccent : 0x9359d6);
    this.secretsPillText
      .setText(ID_TEXT.hud.secretsCounter(secretCounts.discovered, secretCounts.total))
      .setColor(allSecretsFound ? '#fde047' : secretCounts.discovered > 0 ? '#f0abfc' : '#e9d5ff');

    for (const dot of this.minimapSecretDots) {
      dot.marker.setVisible(discoveredSecretsSet.has(dot.secretId));
    }

    const dragonGateOpen = store.isDragonGateUnlocked();
    this.minimapDragonGateMarker.setVisible(dragonGateOpen);
    this.dragonGatePillBg.setVisible(dragonGateOpen);
    this.dragonGatePillText.setVisible(dragonGateOpen);

    const dragonFormUnlocked = store.isDragonFormUnlocked();
    const activeForm = store.getActiveForm();
    this.formToggleBtnBg.setVisible(dragonFormUnlocked);
    this.formToggleBtnText.setVisible(dragonFormUnlocked);
    if (dragonFormUnlocked) {
      const isDragon = activeForm === 'dragon';
      this.formToggleBtnBg
        .setFillStyle(isDragon ? 0x164242 : 0x1e3046, 0.96)
        .setStrokeStyle(1.5, isDragon ? 0xfde047 : 0x67e8f9);
      this.formToggleBtnText
        .setText(isDragon ? ID_TEXT.hud.formDragonPill : ID_TEXT.hud.formKoiPill)
        .setColor(isDragon ? '#fef08a' : '#bae6fd');
    }
  }

  private refreshAudioButtonUi(): void {
    if (!this.audioBtnBg || !this.audioBtnText) {
      return;
    }
    const muted = getAudioManager(this).isMuted();
    this.audioBtnBg
      .setFillStyle(muted ? 0x3b1b1d : 0x13363c, 0.94)
      .setStrokeStyle(1.5, muted ? 0xf87171 : 0x35b89a);
    this.audioBtnIcon.setTexture(muted ? TEXTURE_KEYS.UI_AUDIO_OFF : TEXTURE_KEYS.UI_AUDIO_ON);
    this.audioBtnText
      .setText(muted ? ID_TEXT.hud.audioOffPill : ID_TEXT.hud.audioOnPill)
      .setColor(muted ? '#fecaca' : '#a7f3d0');
  }

  private handlePlayerFormChanged(payload: PlayerFormChangedPayload): void {
    this.refreshProgressUi();

    if (this.regionBannerTween) {
      this.regionBannerTween.stop();
    }
    this.regionBannerContainer.setAlpha(0);

    const isDragon = payload.form === 'dragon';
    this.bannerBg
      .setFillStyle(isDragon ? 0x143c38 : 0x142c44, 0.96)
      .setStrokeStyle(2, isDragon ? NAGA_PALETTE.goldAccent : 0x67e8f9);
    this.bannerText
      .setText(
        isDragon ? ID_TEXT.hud.formSwitchedToDragon : ID_TEXT.hud.formSwitchedToKoi,
      )
      .setColor(isDragon ? '#fef08a' : '#bae6fd');
    this.bannerContainer.setAlpha(1).setY(84);

    if (this.bannerTween) {
      this.bannerTween.stop();
    }
    this.bannerTween = this.tweens.add({
      targets: this.bannerContainer,
      alpha: 0,
      delay: 1800,
      duration: 450,
      ease: 'Quad.easeIn',
    });
  }

  private handleCollectiblePickedUp(payload: CollectiblePickedUpPayload): void {
    this.refreshProgressUi();

    const store = getProgressStore(this);
    const counts = store.getCollectibleCounts();
    const itemText = ID_TEXT.collectibles.items[payload.id];

    this.tweens.add({
      targets: [this.coinCountText, this.scrollCountText],
      alpha: 0.65,
      duration: 140,
      yoyo: true,
      repeat: 1,
    });

    if (this.regionBannerTween) {
      this.regionBannerTween.stop();
    }
    this.regionBannerContainer.setAlpha(0);

    this.bannerBg.setFillStyle(0x2e2310, 0.96).setStrokeStyle(2, NAGA_PALETTE.goldAccent);
    this.bannerText
      .setText(
        ID_TEXT.hud.collectiblePickedUpBanner(itemText.name, counts.total, counts.maxTotal),
      )
      .setColor('#fef08a');
    this.bannerContainer.setAlpha(1).setY(84);

    if (this.bannerTween) {
      this.bannerTween.stop();
    }
    this.bannerTween = this.tweens.add({
      targets: this.bannerContainer,
      alpha: 0,
      delay: 2000,
      duration: 500,
      ease: 'Quad.easeIn',
    });
  }

  private handleSecretDiscovered(payload: SecretDiscoveredPayload): void {
    this.refreshProgressUi();

    const store = getProgressStore(this);
    const secretCounts = store.getSecretCounts();
    const secretName = ID_TEXT.hud.secretAreaNames[payload.id];

    this.tweens.add({
      targets: [this.secretsPillBg, this.secretsPillText],
      scaleX: 1.06,
      scaleY: 1.06,
      duration: 180,
      yoyo: true,
      repeat: 1,
    });

    if (this.regionBannerTween) {
      this.regionBannerTween.stop();
    }
    this.regionBannerContainer.setAlpha(0);

    this.bannerBg.setFillStyle(0x28163b, 0.96).setStrokeStyle(2, NAGA_PALETTE.goldAccent);
    this.bannerText
      .setText(
        ID_TEXT.hud.secretDiscoveredBanner(
          secretName,
          secretCounts.discovered,
          secretCounts.total,
        ),
      )
      .setColor('#fef08a');
    this.bannerContainer.setAlpha(1).setY(84);

    if (this.bannerTween) {
      this.bannerTween.stop();
    }
    this.bannerTween = this.tweens.add({
      targets: this.bannerContainer,
      alpha: 0,
      delay: 2600,
      duration: 500,
      ease: 'Quad.easeIn',
    });
  }

  private showVirtueEarnedBanner(virtueId: VirtueId): void {
    this.refreshProgressUi();

    if (this.regionBannerTween) {
      this.regionBannerTween.stop();
    }
    this.regionBannerContainer.setAlpha(0);

    const store = getProgressStore(this);
    const virtueName = ID_TEXT.virtues[virtueId].fullName;
    const unlockedCount = store.getVirtueCount();
    const gateJustOpened = store.isDragonGateUnlocked();
    this.bannerBg
      .setFillStyle(gateJustOpened ? 0x451f0d : 0x133c36, 0.96)
      .setStrokeStyle(2, NAGA_PALETTE.goldAccent);
    this.bannerText
      .setText(
        gateJustOpened
          ? ID_TEXT.hud.dragonGateUnlockedBanner
          : ID_TEXT.hud.virtueEarnedProgressBanner(
              virtueName,
              unlockedCount,
              VIRTUE_ORDER.length,
            ),
      )
      .setColor(gateJustOpened ? '#fef08a' : NAGA_PALETTE.goldText);
    this.bannerContainer.setAlpha(1);
    this.bannerContainer.setY(78);

    const slot = this.slotVisuals[virtueId];
    if (slot) {
      this.tweens.add({
        targets: [slot.medallion, slot.hanzi, slot.label],
        scaleX: 1.16,
        scaleY: 1.16,
        duration: 240,
        yoyo: true,
        repeat: 2,
      });
    }

    if (this.bannerTween) {
      this.bannerTween.stop();
    }
    this.bannerTween = this.tweens.add({
      targets: this.bannerContainer,
      alpha: 0,
      delay: 3200,
      duration: 600,
      ease: 'Quad.easeIn',
    });
  }

  private showBonusBadgeEarnedBanner(bonusId: BonusMiniGameId): void {
    this.refreshProgressUi();

    if (this.regionBannerTween) {
      this.regionBannerTween.stop();
    }
    this.regionBannerContainer.setAlpha(0);

    const badgeName = ID_TEXT.hud.bonusBadgeNames[bonusId];
    this.bannerBg.setFillStyle(0x0c3448, 0.96).setStrokeStyle(2, 0x38bdf8);
    this.bannerText
      .setText(ID_TEXT.hud.bonusBadgeEarnedBanner(badgeName))
      .setColor('#e0f2fe');
    this.bannerContainer.setAlpha(1);
    this.bannerContainer.setY(84);

    const slot = this.bonusSlots[bonusId];
    if (slot) {
      this.tweens.add({
        targets: [slot.box, slot.label],
        scaleX: 1.16,
        scaleY: 1.16,
        duration: 240,
        yoyo: true,
        repeat: 2,
      });
    }

    if (this.bannerTween) {
      this.bannerTween.stop();
    }
    this.bannerTween = this.tweens.add({
      targets: this.bannerContainer,
      alpha: 0,
      delay: 3200,
      duration: 600,
      ease: 'Quad.easeIn',
    });
  }
}
