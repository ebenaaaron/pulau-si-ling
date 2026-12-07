import Phaser from 'phaser';
import {
  GAME_HEIGHT,
  GAME_WIDTH,
  NAGA_PALETTE,
  NPC_INTERACT_RADIUS,
  SCENE_KEYS,
  TILE_SIZE,
} from '../game/config.js';
import {
  GAME_EVENTS,
  REGISTRY_KEYS,
  getAudioManager,
  getProgressStore,
  type CollectiblePickedUpPayload,
  type PlayerFormChangedPayload,
  type PlayerPositionPayload,
  type RegionChangedPayload,
  type SecretDiscoveredPayload,
} from '../game/gameState.js';
import {
  DRAGON_GATE_TILE,
  isDragonGateThresholdTile,
  type PlayerForm,
} from '../game/dragonGate.js';
import {
  BONUS_MINIGAME_SPOTS,
  DECORATIVE_TARGET_TILES,
  FLOWER_BLOSSOM_DECOR_TILES,
  ISLAND_MAP_COLS,
  ISLAND_MAP_HEIGHT_TILES,
  ISLAND_MAP_ROWS,
  ISLAND_NPCS,
  MARSH_LANTERN_DECOR_TILES,
  MINIGAME_PLACEHOLDERS,
  PLAYABLE_MINIGAME_SPOTS,
  PLAYER_SPAWN_TILE,
  RIVER_LOTUS_TILES,
  TEMPLE_SCROLL_DECOR_TILES,
  type BonusMiniGameSpotDefinition,
  type IslandNpcDefinition,
  type IslandTileCode,
  type MiniGamePlaceholderDefinition,
  type PlayableMiniGameSpotDefinition,
} from '../game/islandMapData.js';
import {
  REGION_DEFINITIONS,
  REGION_ORDER,
  detectRegionByWorldPos,
  evaluateRegionTransition,
  type RegionId,
} from '../game/islandRegions.js';
import {
  ELDER_KOI_NPC,
  ISLAND_BUILDINGS,
  ISLAND_COLLECTIBLES,
  ISLAND_LANDMARK_PROPS,
  ISLAND_RESIDENTS,
  ISLAND_SIGNPOSTS,
  ISLAND_STELES,
  SECRET_AREAS,
  SISHU_BOOKS,
  detectSecretAreaAtTile,
  getFastTravelDestinations,
  getRegionCollectibleProgress,
  getVirtueReactionTier,
  type CollectibleDefinition,
  type FastTravelDestination,
  type IslandBuildingDefinition,
  type IslandBuildingKind,
  type LandmarkPropDefinition,
  type LandmarkPropKind,
  type ResidentNpcDefinition,
  type SecretAreaId,
  type SignpostDefinition,
  type SiShuBookDefinition,
  type SteleDefinition,
} from '../game/islandWorldData.js';
import {
  createPlayerMobilityState,
  updatePlayerMobility,
  type PlayerMobilityState,
} from '../game/playerMobility.js';
import {
  ANIM_KEYS,
  SHEET_KEYS,
  TEXTURE_KEYS,
} from '../game/textures/textureKeys.js';
import { createPixelPanelGraphics } from '../game/ui/pixelUi.js';
import {
  SHE_VIRTUE_REWARD,
  VIRTUE_DEFINITIONS,
  VIRTUE_ORDER,
  type VirtueId,
} from '../game/virtues.js';
import {
  MASTER_ARDO_MORAL_SPEC,
  STORY_NPCS,
  evaluateMasterArdoMoralChoice,
  hasCompletedMasterMiniGame,
  type StoryHeroMasterId,
  type StoryNpcDefinition,
  type StoryNpcId,
} from '../game/storyContent.js';
import { ID_TEXT, formatMasterDynamicLines } from '../i18n/id.js';
import type {
  BonusMiniGameConfig,
  BonusMiniGameId,
  MiniGameConfig,
  MiniGameId,
  MiniGameResult,
} from '../minigames/types.js';
import { IslandAtmosphereController } from './islandAtmosphere.js';

export interface IslandSceneData {
  readonly playerX?: number;
  readonly playerY?: number;
  readonly newlyEarnedVirtue?: VirtueId | null;
  readonly newlyEarnedBonusBadge?: BonusMiniGameId | null;
  readonly returnedFromEnding?: boolean;
}

type ActiveUiMode =
  | 'none'
  | 'dialogue'
  | 'moral_choice'
  | 'virtue_card'
  | 'shop'
  | 'encyclopedia'
  | 'fast_travel';

interface DialogueChoices {
  readonly primaryLabel: string;
  readonly secondaryLabel: string;
  readonly onPrimary: () => void;
  readonly onSecondary?: () => void;
}

interface ScriptedDialogueBeat {
  readonly speakerName: string;
  readonly portraitKey: string;
  readonly accentHex: string;
  readonly borderColor: number;
  readonly line: string;
  readonly onEnter?: () => void;
}

interface DialogueState {
  speakerName: string;
  portraitKey: string;
  accentHex: string;
  borderColor: number;
  lines: readonly string[];
  beats?: readonly ScriptedDialogueBeat[];
  lineIndex: number;
  selectedChoice: 0 | 1;
  choices: DialogueChoices | null;
  lastLineHint?: string;
  onClose?: () => void;
}

interface StoryNpcRuntime {
  readonly def: StoryNpcDefinition;
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly nametag: Phaser.GameObjects.Text;
  readonly halo: Phaser.GameObjects.Ellipse;
  readonly statusMarker: Phaser.GameObjects.Image | null;
}

const VIRTUE_CARD_MEDALLION_KEYS: Readonly<Record<VirtueId, string>> = {
  ren: TEXTURE_KEYS.UI_VIRTUE_REN,
  yi: TEXTURE_KEYS.UI_VIRTUE_YI,
  li: TEXTURE_KEYS.UI_VIRTUE_LI,
  zhi: TEXTURE_KEYS.UI_VIRTUE_ZHI,
  xin: TEXTURE_KEYS.UI_VIRTUE_XIN,
};

interface InteractableEntity {
  readonly id: string;
  readonly sprite: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image;
  readonly solid: boolean;
  readonly promptText: string;
  readonly promptOffsetY?: number;
  readonly onInteract: () => void;
}

interface StrollingResidentRuntime {
  readonly def: ResidentNpcDefinition;
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly waypoints: readonly { readonly x: number; readonly y: number }[];
  targetIndex: number;
  pauseUntil: number;
}

interface CollectibleRuntime {
  readonly def: CollectibleDefinition;
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly halo: Phaser.GameObjects.Ellipse;
  collected: boolean;
}

interface BuildingRoofRuntime {
  readonly roofSprite: Phaser.GameObjects.Image;
  readonly behindMinX: number;
  readonly behindMaxX: number;
  readonly behindMinY: number;
  readonly behindMaxY: number;
}

interface ChimneyEmitPoint {
  readonly x: number;
  readonly y: number;
}

interface ShopRowVisual {
  readonly bg: Phaser.GameObjects.Rectangle;
  readonly label: Phaser.GameObjects.Text;
}

interface EncyclopediaRowVisual {
  readonly bg: Phaser.GameObjects.Rectangle;
  readonly label: Phaser.GameObjects.Text;
}

interface FastTravelRowVisual {
  readonly bg: Phaser.GameObjects.Rectangle;
  readonly label: Phaser.GameObjects.Text;
  readonly statusText: Phaser.GameObjects.Text;
}

const COLLECTIBLE_PICKUP_RADIUS = 24;

function computeYSortDepth(baseY: number): number {
  return 100 + Math.round(baseY);
}

export class IslandScene extends Phaser.Scene {
  private initData: IslandSceneData = {};
  private worldWidth = ISLAND_MAP_COLS * TILE_SIZE;
  private worldHeight = ISLAND_MAP_HEIGHT_TILES * TILE_SIZE;

  private player!: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
  private playerForm: PlayerForm = 'koi';
  private playerFacing: 'down' | 'up' | 'left' | 'right' = 'right';
  private mobilityState: PlayerMobilityState = createPlayerMobilityState();
  private sprintBarBg!: Phaser.GameObjects.Rectangle;
  private sprintBarFill!: Phaser.GameObjects.Rectangle;
  private atmosphere!: IslandAtmosphereController;

  private interactables: InteractableEntity[] = [];
  private strollingResidents: StrollingResidentRuntime[] = [];
  private collectibles: CollectibleRuntime[] = [];
  private buildingRoofs: BuildingRoofRuntime[] = [];
  private chimneyPoints: ChimneyEmitPoint[] = [];
  private dragonGateAutoTriggerReady = true;
  private interactPrompt!: Phaser.GameObjects.Text;

  private nagaWaterTiles: Phaser.GameObjects.Image[] = [];
  private guiWaterTiles: Phaser.GameObjects.Image[] = [];
  private waterFrame = 0;

  private currentRegionId: RegionId | null = null;
  private lastEmittedPosX = -9999;
  private lastEmittedPosY = -9999;

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
  };
  private shiftKey!: Phaser.Input.Keyboard.Key;
  private interactKeys: Phaser.Input.Keyboard.Key[] = [];
  private digitKeys: Phaser.Input.Keyboard.Key[] = [];
  private escapeKey!: Phaser.Input.Keyboard.Key;
  private muteKey!: Phaser.Input.Keyboard.Key;
  private formToggleKey!: Phaser.Input.Keyboard.Key;

  private storyNpcRuntimes: Partial<Record<StoryNpcId, StoryNpcRuntime>> = {};
  private rivalNatanIntroExited = false;
  private rivalGateConfrontationCooldownUntil = 0;

  // Pertanyaan Sikap Moral Modal UI (Hanya di Master Ardo — tanpa hadiah Wu Chang)
  private moralContainer!: Phaser.GameObjects.Container;
  private moralSelectedIndex: 0 | 1 = 0;
  private moralSolved = false;
  private moralPortrait!: Phaser.GameObjects.Image;
  private moralHeaderText!: Phaser.GameObjects.Text;
  private moralSituationText!: Phaser.GameObjects.Text;
  private moralOptionBgs: Phaser.GameObjects.Rectangle[] = [];
  private moralOptionTexts: Phaser.GameObjects.Text[] = [];
  private moralFeedbackBox!: Phaser.GameObjects.Rectangle;
  private moralFeedbackText!: Phaser.GameObjects.Text;
  private moralContinueBg!: Phaser.GameObjects.Rectangle;
  private moralContinueText!: Phaser.GameObjects.Text;

  // Kartu Kebajikan Wu Chang Pop-up UI
  private virtueCardContainer!: Phaser.GameObjects.Container;
  private virtueCardQueue: VirtueId[] = [];
  private afterVirtueCardsCallback: (() => void) | null = null;
  private virtueCardMedallion!: Phaser.GameObjects.Image;
  private virtueCardHanzi!: Phaser.GameObjects.Text;
  private virtueCardTitle!: Phaser.GameObjects.Text;
  private virtueCardSubtitle!: Phaser.GameObjects.Text;
  private virtueCardMeaning!: Phaser.GameObjects.Text;
  private virtueCardExample!: Phaser.GameObjects.Text;
  private virtueCardProgressText!: Phaser.GameObjects.Text;

  private uiMode: ActiveUiMode = 'none';
  private uiCooldownUntil = 0;

  // Dialogue UI elements
  private dialogueState: DialogueState = {
    speakerName: '',
    portraitKey: TEXTURE_KEYS.XIEZHI,
    accentHex: NAGA_PALETTE.goldText,
    borderColor: NAGA_PALETTE.goldAccent,
    lines: [],
    lineIndex: 0,
    selectedChoice: 0,
    choices: null,
  };
  private dialogueContainer!: Phaser.GameObjects.Container;
  private dialogueBg!: Phaser.GameObjects.Rectangle;
  private dialoguePortraitFrame!: Phaser.GameObjects.Rectangle;
  private dialoguePortrait!: Phaser.GameObjects.Image;
  private dialogueSpeakerText!: Phaser.GameObjects.Text;
  private dialogueBodyText!: Phaser.GameObjects.Text;
  private dialogueHintText!: Phaser.GameObjects.Text;
  private acceptBtnBg!: Phaser.GameObjects.Rectangle;
  private acceptBtnText!: Phaser.GameObjects.Text;
  private declineBtnBg!: Phaser.GameObjects.Rectangle;
  private declineBtnText!: Phaser.GameObjects.Text;

  // Pixiu simple shop panel UI
  private shopContainer!: Phaser.GameObjects.Container;
  private shopSelectedIndex = 0;
  private shopRows: ShopRowVisual[] = [];
  private shopCollectibleHeader!: Phaser.GameObjects.Text;
  private shopDetailSwatch!: Phaser.GameObjects.Rectangle;
  private shopDetailName!: Phaser.GameObjects.Text;
  private shopDetailRegion!: Phaser.GameObjects.Text;
  private shopDetailBadge!: Phaser.GameObjects.Text;
  private shopDetailProgress!: Phaser.GameObjects.Text;
  private shopDetailDesc!: Phaser.GameObjects.Text;
  private shopDetailNote!: Phaser.GameObjects.Text;

  // Baize encyclopedia panel UI
  private encyclopediaContainer!: Phaser.GameObjects.Container;
  private encyclopediaSelectedIndex = 0;
  private encyclopediaRows: EncyclopediaRowVisual[] = [];

  // Shishi Fast Travel panel UI
  private fastTravelContainer!: Phaser.GameObjects.Container;
  private fastTravelOriginRegion: RegionId = 'naga';
  private fastTravelDestinations: readonly FastTravelDestination[] = [];
  private fastTravelSelectedIndex = 0;
  private fastTravelRows: FastTravelRowVisual[] = [];
  private fastTravelCloseRow!: { bg: Phaser.GameObjects.Rectangle; label: Phaser.GameObjects.Text };
  private fastTravelHintText!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENE_KEYS.ISLAND);
  }

  public init(data?: IslandSceneData): void {
    this.initData = data ? { ...data } : {};
    // Bersihkan Phaser settings.data segera setelah dibaca agar koordinat/flag lama tidak bocor saat restart
    if (this.sys?.settings) {
      this.sys.settings.data = {};
    }
    this.worldWidth = ISLAND_MAP_COLS * TILE_SIZE;
    this.worldHeight = ISLAND_MAP_HEIGHT_TILES * TILE_SIZE;
    this.playerForm = 'koi';
    this.playerFacing = 'right';
    this.mobilityState = createPlayerMobilityState();
    this.interactables = [];
    this.strollingResidents = [];
    this.collectibles = [];
    this.buildingRoofs = [];
    this.chimneyPoints = [];
    this.dragonGateAutoTriggerReady = !Boolean(data?.returnedFromEnding);
    this.nagaWaterTiles = [];
    this.guiWaterTiles = [];
    this.waterFrame = 0;
    this.currentRegionId = null;
    this.lastEmittedPosX = -9999;
    this.lastEmittedPosY = -9999;
    this.uiMode = 'none';
    this.uiCooldownUntil = 0;
    this.shopSelectedIndex = 0;
    this.shopRows = [];
    this.encyclopediaSelectedIndex = 0;
    this.encyclopediaRows = [];
    this.fastTravelSelectedIndex = 0;
    this.fastTravelRows = [];
    this.fastTravelDestinations = [];
    this.storyNpcRuntimes = {};
    this.rivalNatanIntroExited = false;
    this.rivalGateConfrontationCooldownUntil = 0;
    this.moralOptionBgs = [];
    this.moralOptionTexts = [];
    this.moralSolved = false;
    this.virtueCardQueue = [];
    this.afterVirtueCardsCallback = null;
  }

  public create(): void {
    this.physics.world.setBounds(0, 0, this.worldWidth, this.worldHeight);

    const obstacles = this.physics.add.staticGroup();
    this.buildTileMap(obstacles);
    this.placeDecorations(obstacles);
    this.placeLandmarkProps(obstacles);
    this.createVillageBuildings(obstacles);
    this.createDragonGate();
    this.placeLandmarkSigns();
    this.createNpcs();
    this.createStoryNpcs();
    this.createResidentNpcs();
    this.createInteractiveSteles();
    this.createDirectionSignposts();
    this.createCollectibles();
    this.createPlayableMiniGameSpots();
    this.createBonusMiniGameSpots();
    this.createMiniGamePlaceholders();
    this.createSecretAreas();
    this.createPlayer();

    this.physics.add.collider(this.player, obstacles);
    for (const entity of this.interactables) {
      if (entity.solid) {
        this.physics.add.collider(this.player, entity.sprite);
      }
    }

    // Shared floating interaction prompt rendered above whichever interactable is nearest
    this.interactPrompt = this.add
      .text(0, 0, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#102930f2',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(2200)
      .setVisible(false);

    // Camera follows Xiao Li smoothly across all four interconnected regions
    this.cameras.main.setBounds(0, 0, this.worldWidth, this.worldHeight);
    this.cameras.main.startFollow(this.player, true, 0.16, 0.16);
    this.cameras.main.roundPixels = true;

    this.setupInputs();
    this.createDialogueUi();
    this.createMoralChoiceUi();
    this.createVirtueCardUi();
    this.createPixiuShopUi();
    this.createBaizeEncyclopediaUi();
    this.createFastTravelUi();

    // Animate 4-frame 16-bit water shimmer in Wilayah Naga (river) and Wilayah Kura-kura (marsh)
    const nagaWaterFrames = [
      TEXTURE_KEYS.WATER_0,
      TEXTURE_KEYS.WATER_1,
      TEXTURE_KEYS.WATER_2,
      TEXTURE_KEYS.WATER_3,
    ] as const;
    const guiWaterFrames = [
      TEXTURE_KEYS.GUI_WATER_0,
      TEXTURE_KEYS.GUI_WATER_1,
      TEXTURE_KEYS.GUI_WATER_2,
      TEXTURE_KEYS.GUI_WATER_3,
    ] as const;
    this.time.addEvent({
      delay: 340,
      loop: true,
      callback: () => {
        this.waterFrame = (this.waterFrame + 1) % 4;
        const nagaKey = nagaWaterFrames[this.waterFrame];
        const guiKey = guiWaterFrames[this.waterFrame];
        for (const tile of this.nagaWaterTiles) {
          tile.setTexture(nagaKey);
        }
        for (const tile of this.guiWaterTiles) {
          tile.setTexture(guiKey);
        }
      },
    });

    // Gentle chimney smoke puffs drifting up from village homes
    this.time.addEvent({
      delay: 1150,
      loop: true,
      callback: () => {
        for (const pt of this.chimneyPoints) {
          const puff = this.add
            .image(pt.x + Phaser.Math.Between(-2, 2), pt.y, TEXTURE_KEYS.PARTICLE_SMOKE)
            .setDepth(2020)
            .setAlpha(0.58)
            .setScale(0.7);
          this.tweens.add({
            targets: puff,
            x: pt.x + Phaser.Math.Between(5, 11),
            y: pt.y - 24,
            scaleX: 1.45,
            scaleY: 1.45,
            alpha: 0,
            duration: 1900,
            ease: 'Quad.easeOut',
            onComplete: () => puff.destroy(),
          });
        }
      },
    });

    // Launch persistent HUD overlay (region indicator, minimap, collectibles & Five Virtues)
    if (!this.scene.isActive(SCENE_KEYS.HUD)) {
      this.scene.launch(SCENE_KEYS.HUD);
    }
    this.scene.bringToTop(SCENE_KEYS.HUD);

    const initialRegion = detectRegionByWorldPos(
      this.player.x,
      this.player.y,
      TILE_SIZE,
    );
    this.currentRegionId = initialRegion;
    this.registry.set(REGISTRY_KEYS.ACTIVE_REGION, initialRegion);
    getProgressStore(this).markRegionVisited(initialRegion);
    this.atmosphere = new IslandAtmosphereController(this, initialRegion);
    getAudioManager(this).playRegionBgm(initialRegion);

    const onFormChanged = (payload: PlayerFormChangedPayload): void => {
      this.applyPlayerFormVisual(payload.form, true);
    };
    this.game.events.on(GAME_EVENTS.PLAYER_FORM_CHANGED, onFormChanged, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(GAME_EVENTS.PLAYER_FORM_CHANGED, onFormChanged, this);
      this.setModalHudHidden(false);
    });

    // Sync HUD setelah launch & tampilkan Kartu Kebajikan HANYA jika baru menyelesaikan mini-game.
    // Auto-trigger dialog awal Wilayah 1 dimatikan agar Xiao Li spawn bebas dan bisa melihat Master Eben & Rival Natan.
    this.time.delayedCall(80, () => {
      this.game.events.emit(GAME_EVENTS.PROGRESS_UPDATED);
      this.emitRegionChanged(initialRegion, null, true);
      this.emitPlayerPosition(true);

      const earnedVirtue = this.initData.newlyEarnedVirtue ?? null;

      if (earnedVirtue) {
        this.showVirtueCards([earnedVirtue], () => {
          this.game.events.emit(GAME_EVENTS.VIRTUE_EARNED, earnedVirtue);
          this.syncStoryNpcStates();
        });
      } else if (this.initData.newlyEarnedBonusBadge) {
        this.game.events.emit(
          GAME_EVENTS.BONUS_BADGE_EARNED,
          this.initData.newlyEarnedBonusBadge,
        );
      }
    });
  }

  public update(time: number, delta: number): void {
    this.atmosphere.update(time, delta);

    if (this.muteKey && Phaser.Input.Keyboard.JustDown(this.muteKey)) {
      const audio = getAudioManager(this);
      audio.toggleMuted();
      if (!audio.isMuted()) {
        audio.playSfx('menu_click');
      }
    }

    if (this.uiMode !== 'none') {
      this.player.setVelocity(0, 0);
      this.playPlayerDirectionalAnim(false, 1);
      this.sprintBarBg.setVisible(false);
      this.sprintBarFill.setVisible(false);
      const allowConfirm = time >= this.uiCooldownUntil;
      if (this.uiMode === 'dialogue') {
        this.handleDialogueKeyboard(allowConfirm);
      } else if (this.uiMode === 'moral_choice') {
        this.handleMoralChoiceKeyboard(allowConfirm);
      } else if (this.uiMode === 'virtue_card') {
        this.handleVirtueCardKeyboard(allowConfirm);
      } else if (this.uiMode === 'shop') {
        this.handleShopKeyboard();
      } else if (this.uiMode === 'encyclopedia') {
        this.handleEncyclopediaKeyboard(allowConfirm);
      } else if (this.uiMode === 'fast_travel') {
        this.handleFastTravelKeyboard(allowConfirm);
      }
      return;
    }

    if (Phaser.Input.Keyboard.JustDown(this.escapeKey)) {
      getAudioManager(this).playSfx('menu_click');
      this.scene.stop(SCENE_KEYS.HUD);
      this.scene.start(SCENE_KEYS.MENU, { resetDone: false });
      return;
    }

    if (this.formToggleKey && Phaser.Input.Keyboard.JustDown(this.formToggleKey)) {
      this.togglePlayerForm();
    }

    this.updatePlayerMovement(time, delta);
    this.updateBuildingRoofTransparencies();
    this.updateStrollingResidents(time, delta);
    this.updateCollectiblePickups();
    this.updateRegionTracking();
    this.updateSecretAreaDiscovery();
    this.updateDragonGateEntry();
    this.updateInteractableProximity(time);
  }

  // =========================================================================
  // World Map & Decor Construction
  // =========================================================================

  private buildTileMap(obstacles: Phaser.Physics.Arcade.StaticGroup): void {
    for (let row = 0; row < ISLAND_MAP_HEIGHT_TILES; row += 1) {
      const line = ISLAND_MAP_ROWS[row];
      for (let col = 0; col < ISLAND_MAP_COLS; col += 1) {
        const code = line[col] as IslandTileCode;
        const x = col * TILE_SIZE + TILE_SIZE / 2;
        const y = row * TILE_SIZE + TILE_SIZE / 2;

        if (code === 'W') {
          const water = obstacles.create(
            x,
            y,
            TEXTURE_KEYS.WATER_0,
          ) as Phaser.Physics.Arcade.Image;
          water.setDepth(0);
          water.refreshBody();
          this.nagaWaterTiles.push(water);
          continue;
        }

        if (code === 'S') {
          const swamp = obstacles.create(
            x,
            y,
            TEXTURE_KEYS.GUI_WATER_0,
          ) as Phaser.Physics.Arcade.Image;
          swamp.setDepth(0);
          swamp.refreshBody();
          this.guiWaterTiles.push(swamp);
          continue;
        }

        const solidObstacle = this.resolveSolidTileConfig(code);
        if (solidObstacle) {
          if (solidObstacle.underlayKey) {
            this.add.image(x, y, solidObstacle.underlayKey).setDepth(0);
          }
          const obs = obstacles.create(
            x,
            y,
            solidObstacle.textureKey,
          ) as Phaser.Physics.Arcade.Image;
          obs.setDepth(computeYSortDepth(y + TILE_SIZE / 2 - 2));
          obs.refreshBody();
          continue;
        }

        const groundKey = this.resolveWalkableGroundTexture(code);
        this.add.image(x, y, groundKey).setDepth(0);
      }
    }
  }

  private resolveSolidTileConfig(
    code: IslandTileCode,
  ): { textureKey: string; underlayKey?: string } | null {
    switch (code) {
      case 'B':
        return { textureKey: TEXTURE_KEYS.BAMBOO, underlayKey: TEXTURE_KEYS.GRASS };
      case 'T':
        return { textureKey: TEXTURE_KEYS.LANTERN, underlayKey: TEXTURE_KEYS.COURTYARD };
      case 'Y':
        return { textureKey: TEXTURE_KEYS.QILIN_TREE, underlayKey: TEXTURE_KEYS.QILIN_GRASS };
      case 'K':
        return { textureKey: TEXTURE_KEYS.QILIN_TEMPLE_WALL };
      case 'I':
        return {
          textureKey: TEXTURE_KEYS.QILIN_GATE_PILLAR,
          underlayKey: TEXTURE_KEYS.QILIN_MARBLE,
        };
      case 'V':
        return {
          textureKey: TEXTURE_KEYS.GUI_ROCK_WILLOW,
          underlayKey: TEXTURE_KEYS.GUI_MARSH_GRASS,
        };
      case 'L':
        return {
          textureKey: TEXTURE_KEYS.FENGHUANG_FLOWER_BUSH,
          underlayKey: TEXTURE_KEYS.FENGHUANG_GRASS,
        };
      case 'X':
        return {
          textureKey: TEXTURE_KEYS.FENGHUANG_HILL_CLIFF,
          underlayKey: TEXTURE_KEYS.FENGHUANG_GRASS,
        };
      case 'Z':
        return {
          textureKey: TEXTURE_KEYS.FENGHUANG_SHOP_STALL,
          underlayKey: TEXTURE_KEYS.FENGHUANG_PLAZA,
        };
      default:
        return null;
    }
  }

  private resolveWalkableGroundTexture(code: IslandTileCode): string {
    switch (code) {
      case 'P':
        return TEXTURE_KEYS.PATH;
      case 'R':
        return TEXTURE_KEYS.BRIDGE;
      case 'C':
        return TEXTURE_KEYS.COURTYARD;
      case 'Q':
        return TEXTURE_KEYS.QILIN_GRASS;
      case 'M':
        return TEXTURE_KEYS.QILIN_MARBLE;
      case 'U':
        return TEXTURE_KEYS.GUI_MARSH_GRASS;
      case 'O':
        return TEXTURE_KEYS.GUI_BOARDWALK;
      case 'F':
        return TEXTURE_KEYS.FENGHUANG_GRASS;
      case 'H':
        return TEXTURE_KEYS.FENGHUANG_PLAZA;
      case 'E':
        return TEXTURE_KEYS.GATE_THRESHOLD;
      case 'G':
      default:
        return TEXTURE_KEYS.GRASS;
    }
  }

  private placeDecorations(obstacles: Phaser.Physics.Arcade.StaticGroup): void {
    // Floating lotus pads in Wilayah Naga river
    for (const coord of RIVER_LOTUS_TILES) {
      const x = coord.col * TILE_SIZE + TILE_SIZE / 2;
      const y = coord.row * TILE_SIZE + TILE_SIZE / 2;
      const lotus = this.add.image(x, y, TEXTURE_KEYS.LOTUS).setDepth(1);
      this.tweens.add({
        targets: lotus,
        y: y - 2,
        duration: 1500,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // Archery target props in Wilayah Naga courtyard
    for (const coord of DECORATIVE_TARGET_TILES) {
      const x = coord.col * TILE_SIZE + TILE_SIZE / 2;
      const y = coord.row * TILE_SIZE + TILE_SIZE / 2;
      const prop = obstacles.create(
        x,
        y,
        TEXTURE_KEYS.TARGET_PROP,
      ) as Phaser.Physics.Arcade.Image;
      prop.setDepth(computeYSortDepth(y + 12));
      prop.refreshBody();
    }

    // Flower blossom clusters in Wilayah Burung Hong (calm Tier 1 background flourish)
    for (const coord of FLOWER_BLOSSOM_DECOR_TILES) {
      const x = coord.col * TILE_SIZE + TILE_SIZE / 2;
      const y = coord.row * TILE_SIZE + TILE_SIZE / 2;
      this.add.image(x, y, TEXTURE_KEYS.FLOWER_PETAL_DECO).setDepth(1).setAlpha(0.75);
    }

    // Glowing violet marsh lanterns in Wilayah Kura-kura
    for (const coord of MARSH_LANTERN_DECOR_TILES) {
      const x = coord.col * TILE_SIZE + TILE_SIZE / 2;
      const y = coord.row * TILE_SIZE + TILE_SIZE / 2;
      const orb = this.add.image(x, y, TEXTURE_KEYS.MARSH_LANTERN_DECO).setDepth(2);
      this.tweens.add({
        targets: orb,
        alpha: 0.48,
        y: y - 3,
        duration: 1700,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // Golden-white scrolls in Wilayah Qilin
    for (const coord of TEMPLE_SCROLL_DECOR_TILES) {
      const x = coord.col * TILE_SIZE + TILE_SIZE / 2;
      const y = coord.row * TILE_SIZE + TILE_SIZE / 2;
      this.add.image(x, y, TEXTURE_KEYS.TEMPLE_SCROLL_DECO).setDepth(2).setAlpha(0.8);
    }
  }

  private getLandmarkPropTextureKey(kind: LandmarkPropKind): string {
    switch (kind) {
      case 'bamboo_clump':
        return TEXTURE_KEYS.PROP_BAMBOO_CLUMP;
      case 'canopy_bamboo':
        return TEXTURE_KEYS.PROP_CANOPY_BAMBOO;
      case 'canopy_ginkgo':
        return TEXTURE_KEYS.PROP_CANOPY_GINKGO;
      case 'bridge_post':
        return TEXTURE_KEYS.PROP_BRIDGE_POST;
      case 'river_rock':
        return TEXTURE_KEYS.PROP_RIVER_ROCK;
      case 'lotus_bloom':
        return TEXTURE_KEYS.PROP_LOTUS_BLOOM;
      case 'garden_arch_h':
        return TEXTURE_KEYS.PROP_GARDEN_ARCH_H;
      case 'garden_arch_v':
        return TEXTURE_KEYS.PROP_GARDEN_ARCH_V;
      case 'red_lantern':
        return TEXTURE_KEYS.PROP_RED_LANTERN;
      case 'fenghuang_pavilion':
        return TEXTURE_KEYS.PROP_FENGHUANG_PAVILION;
      case 'flower_bed':
        return TEXTURE_KEYS.PROP_FLOWER_BED;
      case 'pier_post':
        return TEXTURE_KEYS.PROP_PIER_POST;
      case 'marsh_stone_lantern':
        return TEXTURE_KEYS.PROP_MARSH_STONE_LANTERN;
      case 'marsh_reeds':
        return TEXTURE_KEYS.PROP_MARSH_REEDS;
      case 'mossy_boulder':
        return TEXTURE_KEYS.PROP_MOSSY_BOULDER;
      case 'temple_stairs':
        return TEXTURE_KEYS.PROP_TEMPLE_STAIRS;
      case 'temple_pillar':
        return TEXTURE_KEYS.PROP_TEMPLE_PILLAR;
      case 'tournament_banner_naga':
        return TEXTURE_KEYS.PROP_BANNER_NAGA;
      case 'tournament_banner_fenghuang':
        return TEXTURE_KEYS.PROP_BANNER_FENGHUANG;
      case 'tournament_banner_gui':
        return TEXTURE_KEYS.PROP_BANNER_GUI;
      case 'tournament_banner_qilin':
        return TEXTURE_KEYS.PROP_BANNER_QILIN;
    }
  }

  private placeLandmarkProps(obstacles: Phaser.Physics.Arcade.StaticGroup): void {
    for (const prop of ISLAND_LANDMARK_PROPS) {
      this.spawnLandmarkProp(prop, obstacles);
    }
  }

  private spawnLandmarkProp(
    def: LandmarkPropDefinition,
    obstacles: Phaser.Physics.Arcade.StaticGroup,
  ): void {
    const textureKey = this.getLandmarkPropTextureKey(def.kind);
    const tileCenterX = def.tile.col * TILE_SIZE + TILE_SIZE / 2;
    const tileCenterY = def.tile.row * TILE_SIZE + TILE_SIZE / 2;
    const tileBottomY = (def.tile.row + 1) * TILE_SIZE;

    if (def.layer === 'ground') {
      const groundImg = this.add.image(tileCenterX, tileCenterY, textureKey).setDepth(2);
      if (def.kind === 'lotus_bloom') {
        this.tweens.add({
          targets: groundImg,
          y: tileCenterY - 2,
          duration: 1800,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
      return;
    }

    if (def.layer === 'overhead') {
      const yPos = def.kind === 'garden_arch_h' ? tileCenterY - 6 : tileCenterY;
      this.add.image(tileCenterX, yPos, textureKey).setDepth(1850);
      return;
    }

    // Y-sorted tall prop anchored by its base at the bottom of its tile
    const frame = this.textures.getFrame(textureKey);
    const texW = frame ? frame.width : TILE_SIZE;
    const texH = frame ? frame.height : TILE_SIZE;
    const spriteY = tileBottomY - texH / 2;
    const depth = computeYSortDepth(tileBottomY - 4);

    const obj = this.add.image(tileCenterX, spriteY, textureKey).setDepth(depth);

    if (def.solid) {
      const colW = def.colliderSize?.w ?? Math.min(20, texW - 6);
      const colH = def.colliderSize?.h ?? 14;
      const footCenterY = tileBottomY - colH / 2 - 2;
      const footZone = this.add.zone(tileCenterX, footCenterY, colW, colH);
      obstacles.add(footZone);
    }

    // Subtle festive motion for tournament banners & soft warm aura for lanterns
    if (def.kind.startsWith('tournament_banner_')) {
      this.tweens.add({
        targets: obj,
        scaleX: 0.94,
        duration: 1050 + ((def.tile.col * 73) % 450),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    } else if (def.kind === 'red_lantern' || def.kind === 'marsh_stone_lantern') {
      const glowColor = def.kind === 'red_lantern' ? 0xf59e0b : 0xa855f7;
      const glow = this.add
        .ellipse(tileCenterX, tileBottomY - 18, 30, 18, glowColor, 0.16)
        .setDepth(depth - 1);
      this.tweens.add({
        targets: glow,
        alpha: 0.28,
        duration: 1400 + ((def.tile.row * 61) % 500),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }

  private getBuildingTextureKeys(kind: IslandBuildingKind): {
    readonly wall: string;
    readonly roof: string;
  } {
    switch (kind) {
      case 'naga_cottage':
        return {
          wall: TEXTURE_KEYS.BUILDING_NAGA_WALL,
          roof: TEXTURE_KEYS.BUILDING_NAGA_ROOF,
        };
      case 'fenghuang_teahouse':
        return {
          wall: TEXTURE_KEYS.BUILDING_FENGHUANG_WALL,
          roof: TEXTURE_KEYS.BUILDING_FENGHUANG_ROOF,
        };
      case 'pixiu_shop':
        return {
          wall: TEXTURE_KEYS.BUILDING_PIXIU_WALL,
          roof: TEXTURE_KEYS.BUILDING_PIXIU_ROOF,
        };
      case 'gui_stilt_house':
        return {
          wall: TEXTURE_KEYS.BUILDING_GUI_WALL,
          roof: TEXTURE_KEYS.BUILDING_GUI_ROOF,
        };
      case 'baize_library':
        return {
          wall: TEXTURE_KEYS.BUILDING_BAIZE_WALL,
          roof: TEXTURE_KEYS.BUILDING_BAIZE_ROOF,
        };
      case 'qilin_dorm':
        return {
          wall: TEXTURE_KEYS.BUILDING_QILIN_WALL,
          roof: TEXTURE_KEYS.BUILDING_QILIN_ROOF,
        };
    }
  }

  private createVillageBuildings(obstacles: Phaser.Physics.Arcade.StaticGroup): void {
    for (const def of ISLAND_BUILDINGS) {
      this.spawnVillageBuilding(def, obstacles);
    }
  }

  private spawnVillageBuilding(
    def: IslandBuildingDefinition,
    obstacles: Phaser.Physics.Arcade.StaticGroup,
  ): void {
    const cols = def.footprintTiles.map((t) => t.col);
    const rows = def.footprintTiles.map((t) => t.row);
    const minCol = Math.min(...cols);
    const maxCol = Math.max(...cols);
    const maxRow = Math.max(...rows);

    const spanCols = maxCol - minCol + 1;
    const centerX = ((minCol + maxCol + 1) * TILE_SIZE) / 2;
    const baseY = (maxRow + 1) * TILE_SIZE;

    const texKeys = this.getBuildingTextureKeys(def.kind);
    const wallFrame = this.textures.getFrame(texKeys.wall);
    const roofFrame = this.textures.getFrame(texKeys.roof);
    const wallH = wallFrame ? wallFrame.height : 36;
    const roofW = roofFrame ? roofFrame.width : spanCols * TILE_SIZE + 10;
    const roofH = roofFrame ? roofFrame.height : 34;

    // 1. Wall / Foundation layer (Y-sorted against Xiao Li)
    const wallY = baseY - wallH / 2;
    const wallDepth = computeYSortDepth(baseY - 4);
    this.add.image(centerX, wallY, texKeys.wall).setDepth(wallDepth);

    // 2. Separate Roof layer (stays cleanly overhead when Xiao Li walks behind, and fades smoothly)
    const roofY = baseY - wallH - roofH / 2 + 12;
    const roofDepth = computeYSortDepth(baseY + 14);
    const roofSprite = this.add.image(centerX, roofY, texKeys.roof).setDepth(roofDepth);

    this.buildingRoofs.push({
      roofSprite,
      behindMinX: centerX - roofW / 2 - 4,
      behindMaxX: centerX + roofW / 2 + 4,
      behindMinY: roofY - roofH / 2 - 4,
      behindMaxY: baseY - 12,
    });

    // 3. Precise foundation collider box (never snags on roof eaves or side margins)
    if (!def.replacesSolidTiles) {
      const colW = spanCols * TILE_SIZE - 10;
      const colH = 20;
      const footZone = this.add.zone(centerX, baseY - colH / 2 - 2, colW, colH);
      obstacles.add(footZone);
    }

    // 4. Calm living details: warm breathing window glow, swaying lantern & gentle chimney smoke
    if (def.hasWindowGlow) {
      const glowOffsetX = def.role === 'landmark' ? 0 : 12;
      const glowW = def.role === 'landmark' ? 68 : 20;
      const windowGlow = this.add
        .ellipse(centerX + glowOffsetX, baseY - 18, glowW, 12, 0xfef08a, 0.16)
        .setDepth(wallDepth + 1);
      this.tweens.add({
        targets: windowGlow,
        alpha: 0.28,
        duration: 1850 + ((minCol * 83) % 550),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    if (def.hasLantern) {
      const lx = centerX - (spanCols * TILE_SIZE) / 2 + 12;
      const ly = baseY - wallH + 16;
      const lanternBody = this.add
        .rectangle(lx, ly, 5, 7, def.regionId === 'gui' ? 0xfcd34d : 0xf59e0b)
        .setStrokeStyle(1, def.regionId === 'fenghuang' ? 0x991b1b : 0x78350f)
        .setOrigin(0.5, 0)
        .setDepth(wallDepth + 2);
      const lanternAura = this.add
        .ellipse(lx, ly + 4, 18, 12, 0xfacc15, 0.18)
        .setDepth(wallDepth + 1);
      this.tweens.add({
        targets: lanternBody,
        angle: { from: -5, to: 5 },
        duration: 1500 + ((maxRow * 71) % 450),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.tweens.add({
        targets: lanternAura,
        alpha: 0.3,
        duration: 1500,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    if (def.hasChimneySmoke) {
      this.chimneyPoints.push({
        x: centerX + roofW / 2 - 14,
        y: roofY - roofH / 2 + 4,
      });
    }

    const bText = ID_TEXT.buildings[def.id];

    // 5. Visual hierarchy: high-contrast gilded signs on Landmark buildings (Pixiu Shop & Baize Library);
    //    clean atmospheric door interaction (1-line flavor text, no interior scene) on ordinary residences.
    if (def.role === 'landmark') {
      const signBgColor = def.id === 'building_pixiu_shop' ? '#7f1d1df0' : '#4a3210f0';
      const signTextColor = def.id === 'building_pixiu_shop' ? '#fef08a' : '#fffbeb';
      this.add
        .text(centerX, roofY - roofH / 2 - 5, `★ ${bText.signLabel}`, {
          fontFamily: 'monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: signTextColor,
          backgroundColor: signBgColor,
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(2045);

      if (def.id === 'building_baize_library') {
        const doorX = def.doorTile.col * TILE_SIZE + TILE_SIZE / 2;
        const doorY = def.doorTile.row * TILE_SIZE + TILE_SIZE / 2;
        const anchor = this.add.image(doorX, doorY - 10, TEXTURE_KEYS.PARTICLE_SMOKE).setAlpha(0);
        this.interactables.push({
          id: def.id,
          sprite: anchor,
          solid: false,
          promptText: bText.interactPrompt,
          promptOffsetY: -22,
          onInteract: () => this.openBuildingAtmosphereDialogue(def),
        });
      }
    } else {
      const doorX = def.doorTile.col * TILE_SIZE + TILE_SIZE / 2;
      const doorY = def.doorTile.row * TILE_SIZE + TILE_SIZE / 2;
      const doorAnchor = this.add
        .image(doorX, doorY - 12, TEXTURE_KEYS.PARTICLE_SMOKE)
        .setAlpha(0)
        .setInteractive({ useHandCursor: true });

      const entity: InteractableEntity = {
        id: def.id,
        sprite: doorAnchor,
        solid: false,
        promptText: bText.interactPrompt,
        promptOffsetY: -22,
        onInteract: () => this.openBuildingAtmosphereDialogue(def),
      };

      doorAnchor.on('pointerdown', () => {
        if (this.uiMode === 'none' && this.isNearSprite(doorAnchor)) {
          entity.onInteract();
        }
      });

      this.interactables.push(entity);
    }
  }

  private createDragonGate(): void {
    const store = getProgressStore(this);
    const unlocked = store.isDragonGateUnlocked();
    const earnedVirtues = store.getProgress().virtues;

    const gateX = DRAGON_GATE_TILE.col * TILE_SIZE + TILE_SIZE / 2;
    const gateBaseY = (DRAGON_GATE_TILE.row + 1) * TILE_SIZE;
    const gateSpriteY = gateBaseY - 38;
    const gateDepth = computeYSortDepth(gateBaseY - 16);

    const gateSprite = unlocked
      ? this.add
          .sprite(gateX, gateSpriteY, SHEET_KEYS.DRAGON_GATE_OPEN, 0)
          .setDepth(gateDepth)
          .setInteractive({ useHandCursor: true })
          .play(ANIM_KEYS.DRAGON_GATE_OPEN_FLOW)
      : this.add
          .image(gateX, gateSpriteY, TEXTURE_KEYS.DRAGON_GATE_LOCKED)
          .setDepth(gateDepth)
          .setInteractive({ useHandCursor: true });

    // 5 Wu Chang Virtue Orbs embedded along the Dragon Gate arch beam
    VIRTUE_ORDER.forEach((virtueId, idx) => {
      const def = VIRTUE_DEFINITIONS[virtueId];
      const earned = earnedVirtues.includes(virtueId);
      const orbX = gateX - 28 + idx * 14;
      const orbY = gateSpriteY - 13;
      const orb = this.add
        .circle(orbX, orbY, 3.2, earned ? def.colorNumber : 0x334155, earned ? 1 : 0.72)
        .setStrokeStyle(1, earned ? 0xfffbeb : 0x1e293b)
        .setDepth(gateDepth + 2);
      if (earned) {
        this.tweens.add({
          targets: orb,
          scaleX: 1.25,
          scaleY: 1.25,
          alpha: 0.82,
          duration: 950 + idx * 110,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    });

    if (unlocked) {
      // Luminous rising waterfall aura signaling that Xiao Li can enter the Dragon Gate!
      const aura = this.add
        .ellipse(gateX, gateBaseY - 14, 56, 20, 0x38bdf8, 0.34)
        .setStrokeStyle(1.5, 0xfef08a, 0.85)
        .setDepth(3);
      this.tweens.add({
        targets: aura,
        scaleX: 1.15,
        scaleY: 1.18,
        alpha: 0.55,
        duration: 900,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // High-contrast gilded Dragon Gate crest plaque & floating emblem
    this.add
      .text(
        gateX,
        gateSpriteY - 43,
        unlocked
          ? `✦ ${ID_TEXT.dragonGate.plaqueLabel} ✦`
          : ID_TEXT.dragonGate.plaqueLabel,
        {
          fontFamily: 'monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: unlocked ? '#fef08a' : '#e2e8f0',
          backgroundColor: unlocked ? '#7f1d1df0' : '#1e293be0',
          padding: { x: 6, y: 2 },
        },
      )
      .setOrigin(0.5)
      .setDepth(2050);

    this.addFloatingMarker(gateX, gateSpriteY - 58, TEXTURE_KEYS.ICON_DRAGON_GATE);

    const interactAnchor = this.add
      .image(gateX, gateBaseY - 12, TEXTURE_KEYS.PARTICLE_SMOKE)
      .setAlpha(0);

    const entity: InteractableEntity = {
      id: 'dragon_gate',
      sprite: interactAnchor,
      solid: false,
      promptText: unlocked
        ? ID_TEXT.dragonGate.interactPromptOpen
        : ID_TEXT.dragonGate.interactPromptLocked,
      promptOffsetY: -62,
      onInteract: () => this.openDragonGateDialogue(),
    };

    gateSprite.on('pointerdown', () => {
      if (this.uiMode === 'none' && this.isNearSprite(interactAnchor)) {
        entity.onInteract();
      }
    });

    this.interactables.push(entity);
  }

  private placeLandmarkSigns(): void {
    // Kuil-Akademi banner above central courtyard in Wilayah Qilin
    this.add
      .text(47 * TILE_SIZE + 16, 5 * TILE_SIZE + 12, 'Kuil-Akademi Si Ling', {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fffbeb',
        backgroundColor: '#5c4114dd',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(2040);
  }

  // =========================================================================
  // NPCs, Residents, Steles, Signposts, Collectibles & Mini-Game Spots
  // =========================================================================

  private addInteractiveHalo(x: number, y: number, color: number, width = 30): Phaser.GameObjects.Ellipse {
    const halo = this.add
      .ellipse(x, y + 10, width, 12, color, 0.24)
      .setStrokeStyle(1, color, 0.65)
      .setDepth(3);
    this.tweens.add({
      targets: halo,
      scaleX: 1.12,
      scaleY: 1.12,
      alpha: 0.42,
      duration: 1150,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    return halo;
  }

  private addFloatingMarker(x: number, y: number, textureKey: string): Phaser.GameObjects.Image {
    const icon = this.add.image(x, y, textureKey).setDepth(2050);
    this.tweens.add({
      targets: icon,
      y: y - 4,
      duration: 720,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    return icon;
  }

  private createNpcs(): void {
    const store = getProgressStore(this);
    const hasRen = store.hasVirtue(SHE_VIRTUE_REWARD);

    for (const def of ISLAND_NPCS) {
      const x = def.tile.col * TILE_SIZE + TILE_SIZE / 2;
      const y = def.tile.row * TILE_SIZE + TILE_SIZE / 2;
      const npcAnim = this.getNpcSheetAndAnim(def);
      const regionPalette = REGION_DEFINITIONS[def.regionId].palette;

      const haloColor = def.id === 'xiezhi' ? NAGA_PALETTE.goldAccent : regionPalette.accentColor;
      this.addInteractiveHalo(x, y, haloColor, 32);

      const sprite = this.physics.add
        .sprite(x, y, npcAnim.sheetKey, 0)
        .setImmovable(true)
        .setDepth(computeYSortDepth(y + 12));
      sprite.play(npcAnim.idleAnim);
      sprite.body.setSize(22, 18);
      sprite.body.setOffset(5, 10);
      sprite.setInteractive({ useHandCursor: true });

      const shortLabel = this.getNpcShortLabel(def);
      const promptText = this.getNpcInteractPrompt(def);

      this.add
        .text(x, y + 22, shortLabel, {
          fontFamily: 'monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: def.id === 'xiezhi' ? NAGA_PALETTE.goldText : regionPalette.accentText,
          backgroundColor: '#0f172ad8',
          padding: { x: 4, y: 1 },
        })
        .setOrigin(0.5)
        .setDepth(2030);

      // Clear floating role / sport markers above every major NPC
      if (def.id === 'xiezhi') {
        this.addFloatingMarker(x - 8, y - 25, TEXTURE_KEYS.ICON_SPORT_SHE);
        this.addFloatingMarker(
          x + 8,
          y - 25,
          hasRen ? TEXTURE_KEYS.ICON_STAR_DONE : TEXTURE_KEYS.EXCLAIM,
        );
      } else if (def.id === 'pixiu') {
        this.addFloatingMarker(x, y - 25, TEXTURE_KEYS.ICON_SHOP);
      } else if (def.id === 'baize') {
        this.addFloatingMarker(x, y - 25, TEXTURE_KEYS.ICON_BOOK);
      } else {
        this.addFloatingMarker(x, y - 25, TEXTURE_KEYS.ICON_WARP);
      }

      const entity: InteractableEntity = {
        id: def.id,
        sprite,
        solid: true,
        promptText,
        promptOffsetY: -42,
        onInteract: () => this.interactWithNpc(def),
      };

      sprite.on('pointerdown', () => {
        if (this.uiMode === 'none' && this.isNearSprite(sprite)) {
          entity.onInteract();
        }
      });

      this.interactables.push(entity);
    }
  }

  private getStoryNpcVisuals(id: StoryNpcId): {
    readonly sheetKey: string;
    readonly portraitKey: string;
    readonly idleAnim: string;
    readonly nametag: string;
    readonly interactPrompt: string;
  } {
    switch (id) {
      case 'master_eben':
        return {
          sheetKey: SHEET_KEYS.MASTER_EBEN,
          portraitKey: TEXTURE_KEYS.MASTER_EBEN,
          idleAnim: ANIM_KEYS.MASTER_EBEN_IDLE,
          nametag: ID_TEXT.story.masters.master_eben.nametag,
          interactPrompt: ID_TEXT.story.masters.master_eben.interactPrompt,
        };
      case 'master_nanda':
        return {
          sheetKey: SHEET_KEYS.MASTER_NANDA,
          portraitKey: TEXTURE_KEYS.MASTER_NANDA,
          idleAnim: ANIM_KEYS.MASTER_NANDA_IDLE,
          nametag: ID_TEXT.story.masters.master_nanda.nametag,
          interactPrompt: ID_TEXT.story.masters.master_nanda.interactPrompt,
        };
      case 'master_ardo':
        return {
          sheetKey: SHEET_KEYS.MASTER_ARDO,
          portraitKey: TEXTURE_KEYS.MASTER_ARDO,
          idleAnim: ANIM_KEYS.MASTER_ARDO_IDLE,
          nametag: ID_TEXT.story.masters.master_ardo.nametag,
          interactPrompt: ID_TEXT.story.masters.master_ardo.interactPrompt,
        };
      case 'rival_natan_intro':
        return {
          sheetKey: SHEET_KEYS.RIVAL_NATAN,
          portraitKey: TEXTURE_KEYS.RIVAL_NATAN,
          idleAnim: ANIM_KEYS.RIVAL_NATAN_IDLE,
          nametag: ID_TEXT.story.rivalNatanGate.nametag,
          interactPrompt: ID_TEXT.story.wilayah1IntroPrompt,
        };
      case 'rival_natan_gate':
        return {
          sheetKey: SHEET_KEYS.RIVAL_NATAN,
          portraitKey: TEXTURE_KEYS.RIVAL_NATAN,
          idleAnim: ANIM_KEYS.RIVAL_NATAN_IDLE,
          nametag: ID_TEXT.story.rivalNatanGate.nametag,
          interactPrompt: ID_TEXT.story.rivalNatanGate.interactPrompt,
        };
    }
  }

  private createStoryNpcs(): void {
    const store = getProgressStore(this);
    const introAlreadyDone = store.hasCompletedStoryStep('wilayah1_intro');
    const quizInterceptActive =
      store.isDragonGateUnlocked() && !store.hasCompletedStoryStep('dragon_gate_quiz');

    for (const def of STORY_NPCS) {
      if (def.id === 'rival_natan_intro' && introAlreadyDone) {
        continue;
      }

      const activeTile =
        def.id === 'rival_natan_gate' && quizInterceptActive && def.interceptTile
          ? def.interceptTile
          : def.tile;

      const x = activeTile.col * TILE_SIZE + TILE_SIZE / 2;
      const y = activeTile.row * TILE_SIZE + TILE_SIZE / 2;
      const visuals = this.getStoryNpcVisuals(def.id);

      const halo = this.addInteractiveHalo(x, y, def.accentColor, 34);

      const isSolid = def.id !== 'rival_natan_intro' && def.id !== 'rival_natan_gate';
      const sprite = isSolid
        ? this.physics.add
            .sprite(x, y, visuals.sheetKey, 0)
            .setImmovable(true)
            .setDepth(computeYSortDepth(y + 12))
        : this.add
            .sprite(x, y, visuals.sheetKey, 0)
            .setDepth(computeYSortDepth(y + 12));

      if (this.anims.exists(visuals.idleAnim)) {
        sprite.play(visuals.idleAnim);
      }
      if (isSolid && sprite.body) {
        (sprite.body as Phaser.Physics.Arcade.Body).setSize(22, 18);
        (sprite.body as Phaser.Physics.Arcade.Body).setOffset(5, 10);
      }
      sprite.setInteractive({ useHandCursor: true });

      // Floating nametag WAJIB tampil jelas di atas kepala masing-masing sprite anggota kelompok
      const nametag = this.add
        .text(x, y - 26, visuals.nametag, {
          fontFamily: 'monospace',
          fontSize: '9.5px',
          fontStyle: 'bold',
          color: def.nametagTextHex,
          backgroundColor: def.nametagBgHex,
          padding: { x: 5, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(2045);

      let statusMarker: Phaser.GameObjects.Image | null = null;
      if (def.id === 'master_eben') {
        // Tanda '!' hanya muncul sebelum adegan intro Wilayah 1 bersama Rival Natan dipicu
        statusMarker = this.addFloatingMarker(x, y - 42, TEXTURE_KEYS.EXCLAIM);
        statusMarker.setVisible(!introAlreadyDone);
      } else if (def.id === 'master_ardo') {
        const done = store.hasCompletedStoryStep(MASTER_ARDO_MORAL_SPEC.dilemmaId);
        statusMarker = this.addFloatingMarker(
          x,
          y - 42,
          done ? TEXTURE_KEYS.ICON_STAR_DONE : TEXTURE_KEYS.EXCLAIM,
        );
      } else if (def.id === 'rival_natan_gate') {
        const passed = store.hasCompletedStoryStep('dragon_gate_quiz');
        statusMarker = this.addFloatingMarker(
          x,
          y - 42,
          passed ? TEXTURE_KEYS.ICON_STAR_DONE : TEXTURE_KEYS.EXCLAIM,
        );
        statusMarker.setVisible(quizInterceptActive || !passed);
      }

      this.storyNpcRuntimes[def.id] = {
        def,
        sprite,
        nametag,
        halo,
        statusMarker,
      };

      const entity: InteractableEntity = {
        id: `story_${def.id}`,
        sprite,
        solid: isSolid,
        promptText: visuals.interactPrompt,
        promptOffsetY: -56,
        onInteract: () => this.interactWithStoryNpc(def.id),
      };

      sprite.on('pointerdown', () => {
        if (this.uiMode === 'none' && this.isNearSprite(sprite)) {
          entity.onInteract();
        }
      });

      this.interactables.push(entity);
    }
  }

  private syncStoryNpcStates(): void {
    const store = getProgressStore(this);
    const ebenRuntime = this.storyNpcRuntimes.master_eben;
    if (ebenRuntime?.statusMarker) {
      ebenRuntime.statusMarker.setVisible(!store.hasCompletedStoryStep('wilayah1_intro'));
    }

    const ardoRuntime = this.storyNpcRuntimes.master_ardo;
    if (ardoRuntime?.statusMarker) {
      const done = store.hasCompletedStoryStep(MASTER_ARDO_MORAL_SPEC.dilemmaId);
      ardoRuntime.statusMarker.setTexture(
        done ? TEXTURE_KEYS.ICON_STAR_DONE : TEXTURE_KEYS.EXCLAIM,
      );
    }

    const natanGate = this.storyNpcRuntimes.rival_natan_gate;
    if (natanGate) {
      const quizInterceptActive =
        store.isDragonGateUnlocked() && !store.hasCompletedStoryStep('dragon_gate_quiz');
      const targetTile =
        quizInterceptActive && natanGate.def.interceptTile
          ? natanGate.def.interceptTile
          : natanGate.def.tile;
      const nx = targetTile.col * TILE_SIZE + TILE_SIZE / 2;
      const ny = targetTile.row * TILE_SIZE + TILE_SIZE / 2;
      natanGate.sprite.setPosition(nx, ny).setDepth(computeYSortDepth(ny + 12));
      natanGate.nametag.setPosition(nx, ny - 26);
      natanGate.halo.setPosition(nx, ny + 10);
      if (natanGate.statusMarker) {
        this.tweens.killTweensOf(natanGate.statusMarker);
        natanGate.statusMarker.setPosition(nx, ny - 42);
        natanGate.statusMarker.setTexture(
          store.hasCompletedStoryStep('dragon_gate_quiz')
            ? TEXTURE_KEYS.ICON_STAR_DONE
            : TEXTURE_KEYS.EXCLAIM,
        );
      }
    }
  }

  private playWilayah1IntroCutscene(): void {
    const store = getProgressStore(this);
    const ebenText = ID_TEXT.story.masters.master_eben;
    const ebenDef = STORY_NPCS.find((n) => n.id === 'master_eben');
    const ebenAccentHex = ebenDef?.accentHex ?? '#6ee7b7';
    const ebenBorderColor = ebenDef?.accentColor ?? 0x34d399;

    const beats: ScriptedDialogueBeat[] = ID_TEXT.story.wilayah1Intro.map((entry) => {
      if (entry.speakerKey === 'kongzi') {
        return {
          speakerName: entry.speakerName,
          portraitKey: TEXTURE_KEYS.KONGZI_SILHOUETTE,
          accentHex: '#fde68a',
          borderColor: NAGA_PALETTE.goldAccent,
          line: entry.line,
        };
      }
      if (entry.speakerKey === 'master_eben') {
        return {
          speakerName: entry.speakerName,
          portraitKey: TEXTURE_KEYS.MASTER_EBEN,
          accentHex: ebenAccentHex,
          borderColor: ebenBorderColor,
          line: entry.line,
        };
      }
      return {
        speakerName: entry.speakerName,
        portraitKey: TEXTURE_KEYS.RIVAL_NATAN,
        accentHex: '#fca5a5',
        borderColor: 0xef4444,
        line: entry.line,
        onEnter: entry.triggerNatanExit
          ? () => this.playRivalNatanWilayah1Exit()
          : undefined,
      };
    });

    // Sambung otomatis: segera setelah Rival Natan pergi menuju Gerbang Naga,
    // Master Eben langsung melanjutkan dialog pengarahan pribadi kepada Xiao Li
    // (menyambut, menjelaskan misi 5 Kebajikan Wu Chang, dan lokasi arena mini-game).
    for (const line of ebenText.conversationLines) {
      beats.push({
        speakerName: ebenText.speakerHeader,
        portraitKey: TEXTURE_KEYS.MASTER_EBEN,
        accentHex: ebenAccentHex,
        borderColor: ebenBorderColor,
        line,
      });
    }

    // Jika pemain sempat mengumpulkan kebajikan sebelum memicu adegan intro Wilayah 1,
    // tampilkan pula progres dinamis Wu Chang aktual di akhir pengarahan.
    const unlockedCount = store.getVirtueCount();
    if (unlockedCount > 0) {
      const miniGameDone = hasCompletedMasterMiniGame(
        'master_eben',
        store.getCompletedMiniGames(),
      );
      const dynamicFollowUp = formatMasterDynamicLines({
        masterId: 'master_eben',
        unlockedCount,
        totalVirtues: VIRTUE_ORDER.length,
        hasWonRegionMiniGame: miniGameDone,
      });
      for (const line of dynamicFollowUp) {
        beats.push({
          speakerName: ebenText.speakerHeader,
          portraitKey: TEXTURE_KEYS.MASTER_EBEN,
          accentHex: ebenAccentHex,
          borderColor: ebenBorderColor,
          line,
        });
      }
    }

    this.openDialogueSequence(beats, () => {
      this.playRivalNatanWilayah1Exit();
      store.markStoryStepCompleted('wilayah1_intro');
      this.syncStoryNpcStates();
    });
  }

  private playRivalNatanWilayah1Exit(): void {
    if (this.rivalNatanIntroExited) {
      return;
    }
    this.rivalNatanIntroExited = true;
    getProgressStore(this).markStoryStepCompleted('wilayah1_intro');
    this.interactables = this.interactables.filter(
      (entity) => entity.id !== 'story_rival_natan_intro',
    );
    const natan = this.storyNpcRuntimes.rival_natan_intro;
    if (!natan) {
      this.syncStoryNpcStates();
      return;
    }
    getAudioManager(this).playSfx('dash');
    const exitX = 16 * TILE_SIZE + TILE_SIZE / 2;
    const exitY = 11 * TILE_SIZE + TILE_SIZE / 2;

    this.tweens.add({
      targets: natan.sprite,
      x: exitX,
      y: exitY,
      alpha: 0,
      duration: 680,
      ease: 'Cubic.easeIn',
      onComplete: () => natan.sprite.destroy(),
    });
    this.tweens.add({
      targets: natan.nametag,
      x: exitX,
      y: exitY - 26,
      alpha: 0,
      duration: 680,
      ease: 'Cubic.easeIn',
      onComplete: () => natan.nametag.destroy(),
    });
    this.tweens.add({
      targets: natan.halo,
      x: exitX,
      y: exitY + 10,
      alpha: 0,
      duration: 500,
      ease: 'Quad.easeIn',
      onComplete: () => natan.halo.destroy(),
    });
    delete this.storyNpcRuntimes.rival_natan_intro;
    this.syncStoryNpcStates();
  }

  private getResidentTextureKey(regionId: RegionId): string {
    switch (regionId) {
      case 'naga':
        return TEXTURE_KEYS.RESIDENT_NAGA;
      case 'qilin':
        return TEXTURE_KEYS.RESIDENT_QILIN;
      case 'gui':
        return TEXTURE_KEYS.RESIDENT_GUI;
      case 'fenghuang':
        return TEXTURE_KEYS.RESIDENT_FENGHUANG;
    }
  }

  private getResidentSheetAndAnims(regionId: RegionId): {
    readonly sheetKey: string;
    readonly idleAnim: string;
    readonly walkAnim: string;
  } {
    switch (regionId) {
      case 'naga':
        return {
          sheetKey: SHEET_KEYS.RESIDENT_NAGA,
          idleAnim: ANIM_KEYS.RESIDENT_NAGA_IDLE,
          walkAnim: ANIM_KEYS.RESIDENT_NAGA_WALK,
        };
      case 'qilin':
        return {
          sheetKey: SHEET_KEYS.RESIDENT_QILIN,
          idleAnim: ANIM_KEYS.RESIDENT_QILIN_IDLE,
          walkAnim: ANIM_KEYS.RESIDENT_QILIN_WALK,
        };
      case 'gui':
        return {
          sheetKey: SHEET_KEYS.RESIDENT_GUI,
          idleAnim: ANIM_KEYS.RESIDENT_GUI_IDLE,
          walkAnim: ANIM_KEYS.RESIDENT_GUI_WALK,
        };
      case 'fenghuang':
        return {
          sheetKey: SHEET_KEYS.RESIDENT_FENGHUANG,
          idleAnim: ANIM_KEYS.RESIDENT_FENGHUANG_IDLE,
          walkAnim: ANIM_KEYS.RESIDENT_FENGHUANG_WALK,
        };
    }
  }

  private createResidentNpcs(): void {
    for (const def of ISLAND_RESIDENTS) {
      const x = def.tile.col * TILE_SIZE + TILE_SIZE / 2;
      const y = def.tile.row * TILE_SIZE + TILE_SIZE / 2;
      const animSpec = this.getResidentSheetAndAnims(def.regionId);
      const residentText = ID_TEXT.residents[def.id];

      // Smaller, understated sprite with NO bright halo, NO '!' marker, and NO permanent bold nameplate
      const isSolid = def.behavior === 'stationary';
      let sprite: Phaser.GameObjects.Sprite;

      if (isSolid) {
        const physSprite = this.physics.add
          .sprite(x, y, animSpec.sheetKey, 0)
          .setImmovable(true)
          .setDepth(computeYSortDepth(y + 10));
        physSprite.body.setSize(16, 12);
        physSprite.body.setOffset(4, 10);
        physSprite.play(animSpec.idleAnim);
        sprite = physSprite;
      } else {
        sprite = this.add
          .sprite(x, y, animSpec.sheetKey, 0)
          .setDepth(computeYSortDepth(y + 10));
        sprite.play(animSpec.idleAnim);
        const waypoints = (def.patrolWaypoints ?? [def.tile]).map((wp) => ({
          x: wp.col * TILE_SIZE + TILE_SIZE / 2,
          y: wp.row * TILE_SIZE + TILE_SIZE / 2,
        }));
        this.strollingResidents.push({
          def,
          sprite,
          waypoints,
          targetIndex: waypoints.length > 1 ? 1 : 0,
          pauseUntil: 0,
        });
      }

      sprite.setInteractive({ useHandCursor: true });

      const entity: InteractableEntity = {
        id: def.id,
        sprite,
        solid: isSolid,
        promptText: residentText.interactPrompt,
        promptOffsetY: -24,
        onInteract: () => this.openResidentDialogue(def),
      };

      sprite.on('pointerdown', () => {
        if (this.uiMode === 'none' && this.isNearSprite(sprite)) {
          entity.onInteract();
        }
      });

      this.interactables.push(entity);
    }
  }

  private createInteractiveSteles(): void {
    for (const def of ISLAND_STELES) {
      const x = def.tile.col * TILE_SIZE + TILE_SIZE / 2;
      const tileBottomY = (def.tile.row + 1) * TILE_SIZE;
      const spriteY = tileBottomY - 19; // 28x38 stele grounded on tile bottom
      const steleText = ID_TEXT.steles[def.id];

      this.addInteractiveHalo(x, tileBottomY - 14, NAGA_PALETTE.goldAccent, 26);

      const sprite = this.physics.add
        .sprite(x, spriteY, TEXTURE_KEYS.PROP_STELE)
        .setImmovable(true)
        .setDepth(computeYSortDepth(tileBottomY - 4));
      sprite.body.setSize(20, 14);
      sprite.body.setOffset(4, 21);
      sprite.setInteractive({ useHandCursor: true });

      this.addFloatingMarker(x, spriteY - 25, TEXTURE_KEYS.ICON_STELE);

      const entity: InteractableEntity = {
        id: def.id,
        sprite,
        solid: true,
        promptText: steleText.interactPrompt,
        promptOffsetY: -42,
        onInteract: () => this.openSteleDialogue(def),
      };

      sprite.on('pointerdown', () => {
        if (this.uiMode === 'none' && this.isNearSprite(sprite)) {
          entity.onInteract();
        }
      });

      this.interactables.push(entity);
    }
  }

  private createDirectionSignposts(): void {
    for (const def of ISLAND_SIGNPOSTS) {
      const x = def.tile.col * TILE_SIZE + TILE_SIZE / 2;
      const tileBottomY = (def.tile.row + 1) * TILE_SIZE;
      const spriteY = tileBottomY - 17; // 28x34 signpost grounded on tile bottom
      const signText = ID_TEXT.signposts[def.id];

      const sprite = this.physics.add
        .sprite(x, spriteY, TEXTURE_KEYS.PROP_SIGNPOST)
        .setImmovable(true)
        .setDepth(computeYSortDepth(tileBottomY - 4));
      sprite.body.setSize(16, 12);
      sprite.body.setOffset(6, 19);
      sprite.setInteractive({ useHandCursor: true });

      this.addFloatingMarker(x, spriteY - 23, TEXTURE_KEYS.ICON_SIGN);

      const entity: InteractableEntity = {
        id: def.id,
        sprite,
        solid: true,
        promptText: signText.interactPrompt,
        promptOffsetY: -40,
        onInteract: () => this.openSignpostDialogue(def),
      };

      sprite.on('pointerdown', () => {
        if (this.uiMode === 'none' && this.isNearSprite(sprite)) {
          entity.onInteract();
        }
      });

      this.interactables.push(entity);
    }
  }

  private createCollectibles(): void {
    const store = getProgressStore(this);

    for (const def of ISLAND_COLLECTIBLES) {
      if (store.hasCollectedItem(def.id)) {
        continue;
      }

      const x = def.tile.col * TILE_SIZE + TILE_SIZE / 2;
      const y = def.tile.row * TILE_SIZE + TILE_SIZE / 2;
      const sheetKey =
        def.kind === 'coin'
          ? SHEET_KEYS.COLLECTIBLE_COIN
          : SHEET_KEYS.COLLECTIBLE_SCROLL;
      const animKey =
        def.kind === 'coin'
          ? ANIM_KEYS.COLLECTIBLE_COIN_SPIN
          : ANIM_KEYS.COLLECTIBLE_SCROLL_GLOW;
      const haloColor = def.kind === 'coin' ? 0xfacc15 : 0xfef08a;

      const halo = this.addInteractiveHalo(x, y - 2, haloColor, 22);
      const sprite = this.add
        .sprite(x, y, sheetKey, 0)
        .setDepth(computeYSortDepth(y + 10));
      sprite.play(animKey);

      this.tweens.add({
        targets: sprite,
        y: y - 5,
        duration: 850 + ((def.tile.col * 47) % 300),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      this.collectibles.push({
        def,
        sprite,
        halo,
        collected: false,
      });
    }
  }

  private getPlayableSportIconKey(spot: PlayableMiniGameSpotDefinition): string {
    switch (spot.id) {
      case 'li_ritual':
        return TEXTURE_KEYS.ICON_SPORT_LI;
      case 'mount_tai_climb':
        return TEXTURE_KEYS.ICON_SPORT_TAI;
      case 'yu_chariot':
        return TEXTURE_KEYS.ICON_SPORT_YU;
      case 'yue_music':
        return TEXTURE_KEYS.ICON_SPORT_YUE;
      case 'journey_run':
        return TEXTURE_KEYS.ICON_SPORT_JOURNEY;
      case 'cuju_ball':
        return TEXTURE_KEYS.ICON_SPORT_CUJU;
    }
  }

  private createPlayableMiniGameSpots(): void {
    const store = getProgressStore(this);

    for (const spot of PLAYABLE_MINIGAME_SPOTS) {
      const x = spot.tile.col * TILE_SIZE + TILE_SIZE / 2;
      const y = spot.tile.row * TILE_SIZE + TILE_SIZE / 2;
      const spotText = ID_TEXT.playableSpots[spot.id];
      const textureKey = this.getPlayableSpotTextureKey(spot);
      const alreadyWon = store.hasWonMiniGame(spot.id);

      this.addInteractiveHalo(
        x,
        y,
        alreadyWon ? 0x35d49a : NAGA_PALETTE.goldAccent,
        34,
      );

      const sprite = this.physics.add
        .sprite(x, y, textureKey)
        .setImmovable(true)
        .setDepth(computeYSortDepth(y + 12));
      sprite.body.setSize(22, 18);
      sprite.body.setOffset(5, 10);
      sprite.setInteractive({ useHandCursor: true });

      this.add
        .text(x, y + 22, spotText.mapLabel, {
          fontFamily: 'monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: NAGA_PALETTE.goldText,
          backgroundColor: '#0f172ad8',
          padding: { x: 4, y: 1 },
        })
        .setOrigin(0.5)
        .setDepth(2030);

      // Sport emblem + bouncing '!' (or golden completion star if already won)
      this.addFloatingMarker(x - 8, y - 25, this.getPlayableSportIconKey(spot));
      this.addFloatingMarker(
        x + 8,
        y - 25,
        alreadyWon ? TEXTURE_KEYS.ICON_STAR_DONE : TEXTURE_KEYS.EXCLAIM,
      );

      const entity: InteractableEntity = {
        id: `playable_${spot.id}`,
        sprite,
        solid: true,
        promptText: spotText.interactPrompt,
        promptOffsetY: -42,
        onInteract: () => this.openPlayableSpotDialogue(spot),
      };

      sprite.on('pointerdown', () => {
        if (this.uiMode === 'none' && this.isNearSprite(sprite)) {
          entity.onInteract();
        }
      });

      this.interactables.push(entity);
    }
  }

  private getPlayableSpotTextureKey(spot: PlayableMiniGameSpotDefinition): string {
    switch (spot.id) {
      case 'li_ritual':
        return TEXTURE_KEYS.LI_OPPONENT;
      case 'mount_tai_climb':
        return TEXTURE_KEYS.TAI_GATE_ICON;
      case 'yu_chariot':
        return TEXTURE_KEYS.YU_SPOT_ICON;
      case 'yue_music':
        return TEXTURE_KEYS.YUE_SPOT_ICON;
      case 'journey_run':
        return TEXTURE_KEYS.JOURNEY_SPOT_ICON;
      case 'cuju_ball':
        return TEXTURE_KEYS.CUJU_SPOT_ICON;
    }
  }

  private getBonusSportIconKey(spot: BonusMiniGameSpotDefinition): string {
    switch (spot.id) {
      case 'shu_calligraphy':
        return TEXTURE_KEYS.ICON_SPORT_CALLIGRAPHY;
      case 'shu_math':
        return TEXTURE_KEYS.ICON_SPORT_MATH;
    }
  }

  private getBonusSpotTextureKey(spot: BonusMiniGameSpotDefinition): string {
    switch (spot.id) {
      case 'shu_calligraphy':
        return TEXTURE_KEYS.CALLIGRAPHY_SPOT_ICON;
      case 'shu_math':
        return TEXTURE_KEYS.MATH_SPOT_ICON;
    }
  }

  private createBonusMiniGameSpots(): void {
    const store = getProgressStore(this);

    for (const spot of BONUS_MINIGAME_SPOTS) {
      const x = spot.tile.col * TILE_SIZE + TILE_SIZE / 2;
      const y = spot.tile.row * TILE_SIZE + TILE_SIZE / 2;
      const spotText = ID_TEXT.bonusSpots[spot.id];
      const textureKey = this.getBonusSpotTextureKey(spot);
      const alreadyWon = store.hasWonBonusMiniGame(spot.id);

      this.addInteractiveHalo(x, y, alreadyWon ? 0x35d49a : 0x38bdf8, 34);

      const sprite = this.physics.add
        .sprite(x, y, textureKey)
        .setImmovable(true)
        .setDepth(computeYSortDepth(y + 12));
      sprite.body.setSize(24, 18);
      sprite.body.setOffset(4, 10);
      sprite.setInteractive({ useHandCursor: true });

      this.add
        .text(x, y + 22, spotText.mapLabel, {
          fontFamily: 'monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: alreadyWon ? '#6ee7b7' : '#7dd3fc',
          backgroundColor: '#0f172ad8',
          padding: { x: 4, y: 1 },
        })
        .setOrigin(0.5)
        .setDepth(2030);

      // Distinct bonus Six Arts floating emblem + completion/exclamation icon
      this.addFloatingMarker(x - 8, y - 25, this.getBonusSportIconKey(spot));
      this.addFloatingMarker(
        x + 8,
        y - 25,
        alreadyWon ? TEXTURE_KEYS.ICON_BONUS_BADGE : TEXTURE_KEYS.EXCLAIM,
      );

      const entity: InteractableEntity = {
        id: `bonus_${spot.id}`,
        sprite,
        solid: true,
        promptText: spotText.interactPrompt,
        promptOffsetY: -42,
        onInteract: () => this.openBonusSpotDialogue(spot),
      };

      sprite.on('pointerdown', () => {
        if (this.uiMode === 'none' && this.isNearSprite(sprite)) {
          entity.onInteract();
        }
      });

      this.interactables.push(entity);
    }
  }

  private createMiniGamePlaceholders(): void {
    for (const spot of MINIGAME_PLACEHOLDERS) {
      const x = spot.tile.col * TILE_SIZE + TILE_SIZE / 2;
      const y = spot.tile.row * TILE_SIZE + TILE_SIZE / 2;
      const spotText = ID_TEXT.placeholders[spot.id];
      const regionPalette = REGION_DEFINITIONS[spot.regionId].palette;
      const textureKey = this.getPlaceholderTextureKey(spot);

      this.addInteractiveHalo(x, y, regionPalette.accentColor, 28);

      const sprite = this.physics.add
        .sprite(x, y, textureKey)
        .setImmovable(true)
        .setDepth(computeYSortDepth(y + 12));
      sprite.body.setSize(22, 18);
      sprite.body.setOffset(5, 10);
      sprite.setInteractive({ useHandCursor: true });

      this.add
        .text(x, y + 22, spotText.mapLabel, {
          fontFamily: 'monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: regionPalette.accentText,
          backgroundColor: '#0f172ad8',
          padding: { x: 4, y: 1 },
        })
        .setOrigin(0.5)
        .setDepth(2030);

      this.addFloatingMarker(x, y - 25, TEXTURE_KEYS.ICON_SPORT_SOON);

      const entity: InteractableEntity = {
        id: `placeholder_${spot.id}`,
        sprite,
        solid: true,
        promptText: spotText.interactPrompt,
        promptOffsetY: -42,
        onInteract: () => this.openPlaceholderDialogue(spot),
      };

      sprite.on('pointerdown', () => {
        if (this.uiMode === 'none' && this.isNearSprite(sprite)) {
          entity.onInteract();
        }
      });

      this.interactables.push(entity);
    }
  }

  private createSecretAreas(): void {
    // --- Secret 1: Ruang Kitab Si Shu (Four Books Chamber behind Kuil-Akademi) ---
    this.add
      .text(
        58 * TILE_SIZE + 16,
        1 * TILE_SIZE + 26,
        ID_TEXT.secrets.sishuChamber.plaqueLabel,
        {
          fontFamily: 'monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#fef08a',
          backgroundColor: '#3b240ce0',
          padding: { x: 5, y: 1 },
        },
      )
      .setOrigin(0.5)
      .setDepth(2040);

    for (const book of SISHU_BOOKS) {
      const x = book.tile.col * TILE_SIZE + TILE_SIZE / 2;
      const y = book.tile.row * TILE_SIZE + TILE_SIZE / 2;
      const bookText = ID_TEXT.secrets.sishuChamber.books[book.id];

      this.addInteractiveHalo(x, y, 0xf4c95d, 26);

      const sprite = this.physics.add
        .sprite(x, y, TEXTURE_KEYS.SISHU_BOOK_STAND)
        .setImmovable(true)
        .setDepth(computeYSortDepth(y + 12));
      sprite.body.setSize(20, 14);
      sprite.body.setOffset(6, 14);
      sprite.setInteractive({ useHandCursor: true });

      this.add
        .text(x, y + 20, bookText.shortLabel, {
          fontFamily: 'monospace',
          fontSize: '8px',
          fontStyle: 'bold',
          color: '#fde68a',
          backgroundColor: '#1c140ad8',
          padding: { x: 3, y: 1 },
        })
        .setOrigin(0.5)
        .setDepth(2030);

      this.addFloatingMarker(x, y - 22, TEXTURE_KEYS.ICON_SECRET);

      const entity: InteractableEntity = {
        id: `sishu_${book.id}`,
        sprite,
        solid: true,
        promptText: bookText.interactPrompt,
        promptOffsetY: -38,
        onInteract: () => this.openSiShuBookDialogue(book),
      };

      sprite.on('pointerdown', () => {
        if (this.uiMode === 'none' && this.isNearSprite(sprite)) {
          entity.onInteract();
        }
      });

      this.interactables.push(entity);
    }

    // --- Secret 2: Kolam Koi Tua (Hidden Elder Koi Pond in SE Wilayah Naga) ---
    const koiX = ELDER_KOI_NPC.tile.col * TILE_SIZE + TILE_SIZE / 2;
    const koiY = ELDER_KOI_NPC.tile.row * TILE_SIZE + TILE_SIZE / 2;

    this.add
      .text(
        29 * TILE_SIZE + 16,
        17 * TILE_SIZE + 24,
        ID_TEXT.secrets.elderKoi.plaqueLabel,
        {
          fontFamily: 'monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#a5f3fc',
          backgroundColor: '#0c2a33e0',
          padding: { x: 5, y: 1 },
        },
      )
      .setOrigin(0.5)
      .setDepth(2040);

    this.addInteractiveHalo(koiX, koiY, 0x67e8f9, 32);

    const koiSprite = this.add
      .sprite(koiX, koiY, SHEET_KEYS.ELDER_KOI, 0)
      .setDepth(computeYSortDepth(koiY + 8))
      .setInteractive({ useHandCursor: true });
    koiSprite.play(ANIM_KEYS.ELDER_KOI_IDLE);

    this.tweens.add({
      targets: koiSprite,
      y: koiY - 3,
      duration: 1400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add
      .text(koiX, koiY + 21, ID_TEXT.secrets.elderKoi.shortLabel, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fef08a',
        backgroundColor: '#0f2933d8',
        padding: { x: 4, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(2030);

    this.addFloatingMarker(koiX, koiY - 23, TEXTURE_KEYS.ICON_SECRET);

    const koiEntity: InteractableEntity = {
      id: ELDER_KOI_NPC.id,
      sprite: koiSprite,
      solid: false,
      promptText: ID_TEXT.secrets.elderKoi.interactPrompt,
      promptOffsetY: -40,
      onInteract: () => this.openElderKoiDialogue(),
    };

    koiSprite.on('pointerdown', () => {
      if (this.uiMode === 'none' && this.isNearSprite(koiSprite)) {
        koiEntity.onInteract();
      }
    });

    this.interactables.push(koiEntity);
  }

  private getNpcSheetAndAnim(def: IslandNpcDefinition): {
    readonly sheetKey: string;
    readonly idleAnim: string;
  } {
    switch (def.id) {
      case 'xiezhi':
        return { sheetKey: SHEET_KEYS.XIEZHI, idleAnim: ANIM_KEYS.XIEZHI_IDLE };
      case 'pixiu':
        return { sheetKey: SHEET_KEYS.PIXIU, idleAnim: ANIM_KEYS.PIXIU_IDLE };
      case 'baize':
        return { sheetKey: SHEET_KEYS.BAIZE, idleAnim: ANIM_KEYS.BAIZE_IDLE };
      case 'shishi_naga':
        return {
          sheetKey: SHEET_KEYS.SHISHI_NAGA,
          idleAnim: ANIM_KEYS.SHISHI_NAGA_IDLE,
        };
      case 'shishi_qilin':
        return {
          sheetKey: SHEET_KEYS.SHISHI_QILIN,
          idleAnim: ANIM_KEYS.SHISHI_QILIN_IDLE,
        };
      case 'shishi_gui':
        return {
          sheetKey: SHEET_KEYS.SHISHI_GUI,
          idleAnim: ANIM_KEYS.SHISHI_GUI_IDLE,
        };
      case 'shishi_fenghuang':
        return {
          sheetKey: SHEET_KEYS.SHISHI_FENGHUANG,
          idleAnim: ANIM_KEYS.SHISHI_FENGHUANG_IDLE,
        };
    }
  }

  private getNpcShortLabel(def: IslandNpcDefinition): string {
    switch (def.id) {
      case 'xiezhi':
        return 'Xiezhi';
      case 'pixiu':
        return ID_TEXT.npcs.pixiu.shortLabel;
      case 'baize':
        return ID_TEXT.npcs.baize.shortLabel;
      case 'shishi_naga':
      case 'shishi_qilin':
      case 'shishi_gui':
      case 'shishi_fenghuang':
        return ID_TEXT.npcs.shishi[def.regionId].shortLabel;
    }
  }

  private getNpcInteractPrompt(def: IslandNpcDefinition): string {
    switch (def.id) {
      case 'xiezhi':
        return ID_TEXT.island.interactPrompt;
      case 'pixiu':
        return ID_TEXT.npcs.pixiu.interactPrompt;
      case 'baize':
        return ID_TEXT.npcs.baize.interactPrompt;
      case 'shishi_naga':
      case 'shishi_qilin':
      case 'shishi_gui':
      case 'shishi_fenghuang':
        return ID_TEXT.npcs.shishi[def.regionId].interactPrompt;
    }
  }

  private getPlaceholderTextureKey(spot: MiniGamePlaceholderDefinition): string {
    switch (spot.regionId) {
      case 'qilin':
        return TEXTURE_KEYS.CHALLENGE_STAND_QILIN;
      case 'fenghuang':
        return TEXTURE_KEYS.CHALLENGE_STAND_FENGHUANG;
      case 'gui':
      case 'naga':
        return TEXTURE_KEYS.CHALLENGE_STAND_GUI;
    }
  }

  private interactWithNpc(def: IslandNpcDefinition): void {
    switch (def.id) {
      case 'xiezhi':
        this.openXiezhiDialogue();
        break;
      case 'pixiu':
        this.openPixiuDialogue();
        break;
      case 'baize':
        this.openBaizeEncyclopedia();
        break;
      case 'shishi_naga':
      case 'shishi_qilin':
      case 'shishi_gui':
      case 'shishi_fenghuang':
        this.openShishiDialogue(def.regionId);
        break;
    }
  }

  // =========================================================================
  // Player Movement, Sprint/Dash, Residents, Collectibles & Region Tracking
  // =========================================================================

  private createPlayer(): void {
    const defaultX = PLAYER_SPAWN_TILE.col * TILE_SIZE + TILE_SIZE / 2;
    const defaultY = PLAYER_SPAWN_TILE.row * TILE_SIZE + TILE_SIZE / 2;
    const hasValidCustomSpawn =
      typeof this.initData.playerX === 'number' &&
      Number.isFinite(this.initData.playerX) &&
      typeof this.initData.playerY === 'number' &&
      Number.isFinite(this.initData.playerY);
    const spawnX = hasValidCustomSpawn ? (this.initData.playerX as number) : defaultX;
    const spawnY = hasValidCustomSpawn ? (this.initData.playerY as number) : defaultY;
    const activeForm = getProgressStore(this).getActiveForm();
    const initialSheet =
      activeForm === 'dragon' ? SHEET_KEYS.XIAO_LI_DRAGON : SHEET_KEYS.XIAO_LI_KOI;

    this.player = this.physics.add
      .sprite(spawnX, spawnY, initialSheet, 0)
      .setDepth(computeYSortDepth(spawnY + 12))
      .setCollideWorldBounds(true);

    this.applyPlayerFormVisual(activeForm, false);

    // Subtle slim cyan bubble-energy bar shown below Xiao Li only while sprinting/recharging
    this.sprintBarBg = this.add
      .rectangle(spawnX, spawnY + 20, 24, 4, 0x0f172a, 0.72)
      .setOrigin(0.5)
      .setDepth(2100)
      .setVisible(false);
    this.sprintBarFill = this.add
      .rectangle(spawnX - 11, spawnY + 20, 22, 2, 0x67e8f9, 0.95)
      .setOrigin(0, 0.5)
      .setDepth(2101)
      .setVisible(false);
  }

  private setupInputs(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) {
      return;
    }

    this.cursors = keyboard.createCursorKeys();
    this.wasd = {
      up: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      down: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      left: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      right: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };
    this.shiftKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    this.interactKeys = [
      keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E),
      keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER),
    ];
    this.digitKeys = [
      keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
      keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TWO),
    ];
    this.escapeKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    this.muteKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.M);
    this.formToggleKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F);
  }

  private updatePlayerMovement(_time: number, delta: number): void {
    let dx = 0;
    let dy = 0;

    if (this.cursors.left.isDown || this.wasd.left.isDown) {
      dx -= 1;
    }
    if (this.cursors.right.isDown || this.wasd.right.isDown) {
      dx += 1;
    }
    if (this.cursors.up.isDown || this.wasd.up.isDown) {
      dy -= 1;
    }
    if (this.cursors.down.isDown || this.wasd.down.isDown) {
      dy += 1;
    }

    if (dx !== 0 && dy !== 0) {
      const invSqrt2 = Math.SQRT1_2;
      dx *= invSqrt2;
      dy *= invSqrt2;
    }

    const isMoving = dx !== 0 || dy !== 0;
    const shiftDown = Boolean(this.shiftKey?.isDown || this.cursors.shift?.isDown);
    const mobility = updatePlayerMobility(
      this.mobilityState,
      shiftDown,
      isMoving,
      delta / 1000,
    );

    const vx = dx * mobility.speed;
    const vy = dy * mobility.speed;
    this.player.setVelocity(vx, vy);
    this.player.setDepth(computeYSortDepth(this.player.y + 12));

    if (isMoving) {
      if (Math.abs(dx) >= Math.abs(dy)) {
        this.playerFacing = dx < 0 ? 'left' : 'right';
      } else {
        this.playerFacing = dy < 0 ? 'up' : 'down';
      }
    }

    const animTimeScale = mobility.isDashing ? 1.85 : mobility.isSprinting ? 1.45 : 1.0;
    this.player.setScale(1, 1);
    this.playPlayerDirectionalAnim(isMoving, animTimeScale);

    if (mobility.isDashing || mobility.isSprinting) {
      if (mobility.dashTriggered) {
        getAudioManager(this).playSfx('dash');
      } else if (isMoving) {
        getAudioManager(this).playSfx('step');
      }
      this.atmosphere.spawnSprintDroplet(
        this.player.x,
        this.player.y,
        vx,
        vy,
        mobility.dashTriggered,
      );
    } else if (isMoving) {
      getAudioManager(this).playSfx('step');
    }

    const showBar = mobility.energyRatio < 0.99;
    this.sprintBarBg.setVisible(showBar);
    this.sprintBarFill.setVisible(showBar);
    if (showBar) {
      const barY = this.player.y + 20;
      this.sprintBarBg.setPosition(this.player.x, barY);
      this.sprintBarFill
        .setPosition(this.player.x - 11, barY)
        .setDisplaySize(Math.max(1, Math.round(22 * mobility.energyRatio)), 2);
      this.sprintBarFill.setFillStyle(
        mobility.isDashing ? 0xfef08a : mobility.isSprinting ? 0x67e8f9 : 0x5eead4,
        0.95,
      );
    }
  }

  private updateStrollingResidents(time: number, delta: number): void {
    const dt = Math.min(delta, 64) / 1000;

    for (const resident of this.strollingResidents) {
      if (resident.waypoints.length < 2) {
        continue;
      }
      const animSpec = this.getResidentSheetAndAnims(resident.def.regionId);

      const distToPlayer = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        resident.sprite.x,
        resident.sprite.y,
      );

      // Pause politely & face Xiao Li when nearby so strolling NPCs never disrupt or block
      if (distToPlayer <= NPC_INTERACT_RADIUS) {
        resident.sprite.setFlipX(this.player.x < resident.sprite.x);
        resident.sprite.anims.play(animSpec.idleAnim, true);
        continue;
      }

      if (time < resident.pauseUntil) {
        resident.sprite.anims.play(animSpec.idleAnim, true);
        continue;
      }

      const target = resident.waypoints[resident.targetIndex];
      const dx = target.x - resident.sprite.x;
      const dy = target.y - resident.sprite.y;
      const dist = Math.hypot(dx, dy);
      const speed = resident.def.strollSpeed ?? 30;

      if (dist <= 2) {
        resident.sprite.setPosition(target.x, target.y);
        resident.targetIndex = (resident.targetIndex + 1) % resident.waypoints.length;
        resident.pauseUntil = time + 1100;
        resident.sprite.anims.play(animSpec.idleAnim, true);
      } else {
        const step = Math.min(dist, speed * dt);
        resident.sprite.x += (dx / dist) * step;
        resident.sprite.y += (dy / dist) * step;
        if (Math.abs(dx) > 1) {
          resident.sprite.setFlipX(dx < 0);
        }
        resident.sprite.anims.play(animSpec.walkAnim, true);
      }

      resident.sprite.setDepth(computeYSortDepth(resident.sprite.y + 10));
    }
  }

  private updateCollectiblePickups(): void {
    const store = getProgressStore(this);

    for (const item of this.collectibles) {
      if (item.collected) {
        continue;
      }
      const dist = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        item.sprite.x,
        item.sprite.y,
      );
      if (dist > COLLECTIBLE_PICKUP_RADIUS) {
        continue;
      }

      item.collected = true;
      const pickupX = item.sprite.x;
      const pickupY = item.sprite.y;
      item.sprite.destroy();
      item.halo.destroy();

      const { added } = store.collectItem(item.def.id);
      if (added) {
        getAudioManager(this).playSfx('collect');
        const popLabel =
          item.def.kind === 'coin'
            ? `+1 ${ID_TEXT.collectibles.coinName}`
            : `+1 ${ID_TEXT.collectibles.scrollName}`;
        const popText = this.add
          .text(pickupX, pickupY - 8, popLabel, {
            fontFamily: 'monospace',
            fontSize: '10px',
            fontStyle: 'bold',
            color: '#fef08a',
            backgroundColor: '#102930dd',
            padding: { x: 5, y: 2 },
          })
          .setOrigin(0.5)
          .setDepth(2250);

        this.tweens.add({
          targets: popText,
          y: pickupY - 34,
          alpha: 0,
          duration: 1050,
          ease: 'Quad.easeOut',
          onComplete: () => popText.destroy(),
        });

        const payload: CollectiblePickedUpPayload = {
          id: item.def.id,
          kind: item.def.kind,
          regionId: item.def.regionId,
        };
        this.game.events.emit(GAME_EVENTS.PROGRESS_UPDATED);
        this.game.events.emit(GAME_EVENTS.COLLECTIBLE_PICKED_UP, payload);
      }
    }
  }

  private updateRegionTracking(): void {
    const detected = detectRegionByWorldPos(this.player.x, this.player.y, TILE_SIZE);
    const transition = evaluateRegionTransition(this.currentRegionId, detected);

    if (transition.changed) {
      this.currentRegionId = transition.to;
      this.registry.set(REGISTRY_KEYS.ACTIVE_REGION, transition.to);
      const { added } = getProgressStore(this).markRegionVisited(transition.to);
      if (added) {
        this.game.events.emit(GAME_EVENTS.PROGRESS_UPDATED);
      }
      this.atmosphere.setRegion(transition.to);
      getAudioManager(this).playRegionBgm(transition.to);
      this.emitRegionChanged(transition.to, transition.from, false);
    }

    this.emitPlayerPosition(false);
  }

  private updateSecretAreaDiscovery(): void {
    const col = Math.floor(this.player.x / TILE_SIZE);
    const row = Math.floor(this.player.y / TILE_SIZE);
    const secretId = detectSecretAreaAtTile(col, row);
    if (secretId) {
      this.recordSecretDiscovered(secretId);
    }
  }

  private recordSecretDiscovered(secretId: SecretAreaId): void {
    const { added } = getProgressStore(this).discoverSecret(secretId);
    if (!added) {
      return;
    }
    getAudioManager(this).playSfx('secret');
    const payload: SecretDiscoveredPayload = {
      id: secretId,
      regionId: SECRET_AREAS[secretId].regionId,
    };
    this.game.events.emit(GAME_EVENTS.PROGRESS_UPDATED);
    this.game.events.emit(GAME_EVENTS.SECRET_DISCOVERED, payload);
  }

  private updateBuildingRoofTransparencies(): void {
    const px = this.player.x;
    const py = this.player.y;
    for (const entry of this.buildingRoofs) {
      const behindRoof =
        px >= entry.behindMinX &&
        px <= entry.behindMaxX &&
        py >= entry.behindMinY &&
        py <= entry.behindMaxY;
      const targetAlpha = behindRoof ? 0.5 : 1;
      if (Math.abs(entry.roofSprite.alpha - targetAlpha) > 0.02) {
        entry.roofSprite.setAlpha(
          Phaser.Math.Linear(entry.roofSprite.alpha, targetAlpha, 0.22),
        );
      }
    }
  }

  private updateDragonGateEntry(): void {
    const store = getProgressStore(this);
    const col = Math.floor(this.player.x / TILE_SIZE);
    const row = Math.floor(this.player.y / TILE_SIZE);
    const inThreshold = isDragonGateThresholdTile(col, row);
    const inNatanInterceptZone = row <= 4 && col >= 46 && col <= 48;

    // Saat Wu Chang 5/5 & Kuis Gerbang Naga belum lulus, Rival Natan mengadang di depan Gerbang Naga!
    if (
      store.isDragonGateUnlocked() &&
      !store.hasCompletedStoryStep('dragon_gate_quiz')
    ) {
      if (
        (inThreshold || inNatanInterceptZone) &&
        this.time.now >= this.rivalGateConfrontationCooldownUntil
      ) {
        this.rivalGateConfrontationCooldownUntil = this.time.now + 2600;
        this.dragonGateAutoTriggerReady = false;
        this.openRivalNatanGateDialogue();
      }
      return;
    }

    if (!inThreshold) {
      if (row >= 5) {
        this.dragonGateAutoTriggerReady = true;
      }
      return;
    }

    if (!this.dragonGateAutoTriggerReady) {
      return;
    }
    if (!store.isDragonGateUnlocked()) {
      return;
    }
    this.dragonGateAutoTriggerReady = false;
    this.launchDragonGateEnding();
  }

  private playPlayerDirectionalAnim(isMoving: boolean, timeScale: number): void {
    if (!this.player) {
      return;
    }
    const isDragon = this.playerForm === 'dragon';
    let animKey: string;
    if (this.playerFacing === 'up') {
      animKey = isDragon
        ? isMoving
          ? ANIM_KEYS.XIAO_LI_DRAGON_WALK_UP
          : ANIM_KEYS.XIAO_LI_DRAGON_IDLE_UP
        : isMoving
          ? ANIM_KEYS.XIAO_LI_KOI_WALK_UP
          : ANIM_KEYS.XIAO_LI_KOI_IDLE_UP;
      this.player.setFlipX(false);
    } else if (this.playerFacing === 'down') {
      animKey = isDragon
        ? isMoving
          ? ANIM_KEYS.XIAO_LI_DRAGON_WALK_DOWN
          : ANIM_KEYS.XIAO_LI_DRAGON_IDLE_DOWN
        : isMoving
          ? ANIM_KEYS.XIAO_LI_KOI_WALK_DOWN
          : ANIM_KEYS.XIAO_LI_KOI_IDLE_DOWN;
      this.player.setFlipX(false);
    } else {
      animKey = isDragon
        ? isMoving
          ? ANIM_KEYS.XIAO_LI_DRAGON_WALK_SIDE
          : ANIM_KEYS.XIAO_LI_DRAGON_IDLE_SIDE
        : isMoving
          ? ANIM_KEYS.XIAO_LI_KOI_WALK_SIDE
          : ANIM_KEYS.XIAO_LI_KOI_IDLE_SIDE;
      this.player.setFlipX(this.playerFacing === 'left');
    }

    this.player.anims.play(animKey, true);
    this.player.anims.timeScale = timeScale;
  }

  private applyPlayerFormVisual(form: PlayerForm, withEffect: boolean): void {
    if (!this.player) {
      return;
    }
    this.playerForm = form;
    const isDragon = form === 'dragon';
    this.player.setTexture(
      isDragon ? SHEET_KEYS.XIAO_LI_DRAGON : SHEET_KEYS.XIAO_LI_KOI,
      0,
    );
    if (isDragon) {
      // Preserve identical 18x16 collision hitbox on 36x36 dragon sprite so navigation never snags
      this.player.body.setSize(18, 16);
      this.player.body.setOffset(9, 14);
    } else {
      this.player.body.setSize(18, 16);
      this.player.body.setOffset(7, 10);
    }
    this.playPlayerDirectionalAnim(false, 1);

    if (withEffect) {
      getAudioManager(this).playSfx('form_switch');
      this.atmosphere?.spawnSprintDroplet(this.player.x, this.player.y, 0, 0, true);
    }
  }

  private togglePlayerForm(): void {
    const store = getProgressStore(this);
    if (!store.isDragonFormUnlocked()) {
      return;
    }
    const nextForm = store.togglePlayerForm();
    this.game.events.emit(GAME_EVENTS.PLAYER_FORM_CHANGED, {
      form: nextForm,
    } satisfies PlayerFormChangedPayload);
    this.game.events.emit(GAME_EVENTS.PROGRESS_UPDATED);
  }

  private emitRegionChanged(
    regionId: RegionId,
    previousRegionId: RegionId | null,
    silent: boolean,
    fastTravel = false,
  ): void {
    const payload: RegionChangedPayload = {
      regionId,
      previousRegionId,
      silent,
      fastTravel,
    };
    this.game.events.emit(GAME_EVENTS.REGION_CHANGED, payload);
  }

  private emitPlayerPosition(force: boolean): void {
    const movedEnough =
      Math.abs(this.player.x - this.lastEmittedPosX) >= 3 ||
      Math.abs(this.player.y - this.lastEmittedPosY) >= 3;

    if (!force && !movedEnough) {
      return;
    }

    this.lastEmittedPosX = this.player.x;
    this.lastEmittedPosY = this.player.y;

    const payload: PlayerPositionPayload = {
      normalizedX: Phaser.Math.Clamp(this.player.x / this.worldWidth, 0, 1),
      normalizedY: Phaser.Math.Clamp(this.player.y / this.worldHeight, 0, 1),
      regionId:
        this.currentRegionId ??
        detectRegionByWorldPos(this.player.x, this.player.y, TILE_SIZE),
    };
    this.game.events.emit(GAME_EVENTS.PLAYER_POSITION_UPDATED, payload);
  }

  private isNearSprite(sprite: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image): boolean {
    const dist = Phaser.Math.Distance.Between(
      this.player.x,
      this.player.y,
      sprite.x,
      sprite.y,
    );
    return dist <= NPC_INTERACT_RADIUS;
  }

  private updateInteractableProximity(time: number): void {
    let nearest: InteractableEntity | null = null;
    let nearestDist = Number.POSITIVE_INFINITY;

    for (const entity of this.interactables) {
      const dist = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        entity.sprite.x,
        entity.sprite.y,
      );
      if (dist <= NPC_INTERACT_RADIUS && dist < nearestDist) {
        nearest = entity;
        nearestDist = dist;
      }
    }

    if (nearest) {
      const offsetY = nearest.promptOffsetY ?? -38;
      this.interactPrompt
        .setText(nearest.promptText)
        .setPosition(nearest.sprite.x, nearest.sprite.y + offsetY)
        .setVisible(true);

      if (time >= this.uiCooldownUntil && this.wasInteractJustPressed()) {
        nearest.onInteract();
      }
    } else {
      this.interactPrompt.setVisible(false);
    }
  }

  private wasInteractJustPressed(): boolean {
    return this.interactKeys.some((key) => Phaser.Input.Keyboard.JustDown(key));
  }

  private wasUpJustPressed(): boolean {
    return (
      Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
      Phaser.Input.Keyboard.JustDown(this.wasd.up)
    );
  }

  private wasDownJustPressed(): boolean {
    return (
      Phaser.Input.Keyboard.JustDown(this.cursors.down) ||
      Phaser.Input.Keyboard.JustDown(this.wasd.down)
    );
  }

  // =========================================================================
  // Generalized Dialogue Box UI (Xiezhi, Pixiu intro, Baize topic, Shishi, Placeholders)
  // =========================================================================

  private createDialogueUi(): void {
    const boxWidth = 576;
    const boxHeight = 108;
    const boxX = GAME_WIDTH / 2;
    const boxY = GAME_HEIGHT - 84;

    const scrollFrame = createPixelPanelGraphics(
      this,
      boxX,
      boxY,
      boxWidth,
      boxHeight,
      'scroll',
      { alpha: 0.96, withRollers: true },
    );

    this.dialogueBg = this.add
      .rectangle(boxX, boxY, boxWidth - 10, boxHeight - 10, 0x102028, 0.25)
      .setStrokeStyle(1.5, NAGA_PALETTE.goldAccent)
      .setInteractive({ useHandCursor: true });

    this.dialogueBg.on('pointerdown', () => {
      if (this.uiMode !== 'dialogue') {
        return;
      }
      if (!this.isOnLastDialogueLine()) {
        this.advanceDialogue();
      } else if (!this.dialogueState.choices) {
        this.finishDialogue();
      }
    });

    const portraitWoodFrame = createPixelPanelGraphics(
      this,
      boxX - boxWidth / 2 + 44,
      boxY,
      58,
      58,
      'wood',
      { withShadow: false },
    );

    this.dialoguePortraitFrame = this.add
      .rectangle(boxX - boxWidth / 2 + 44, boxY, 48, 48, 0x16333c)
      .setStrokeStyle(1.5, NAGA_PALETTE.panelBorder);
    this.dialoguePortrait = this.add
      .image(boxX - boxWidth / 2 + 44, boxY, TEXTURE_KEYS.XIEZHI)
      .setScale(1.25);

    this.dialogueSpeakerText = this.add.text(
      boxX - boxWidth / 2 + 84,
      boxY - 43,
      '',
      {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: NAGA_PALETTE.goldText,
      },
    );

    this.dialogueBodyText = this.add.text(boxX - boxWidth / 2 + 84, boxY - 23, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: NAGA_PALETTE.creamText,
      wordWrap: { width: 468 },
      lineSpacing: 3,
    });

    this.dialogueHintText = this.add
      .text(boxX + boxWidth / 2 - 16, boxY + 41, ID_TEXT.island.dialogueAdvanceHint, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: NAGA_PALETTE.jadeText,
      })
      .setOrigin(1, 0.5);

    // Optional 2-choice buttons shown on final dialogue line when choices != null
    const choiceY = boxY + 34;
    this.acceptBtnBg = this.add
      .rectangle(boxX - 58, choiceY, 206, 24, 0x26896d)
      .setStrokeStyle(2, NAGA_PALETTE.goldAccent)
      .setInteractive({ useHandCursor: true });
    this.acceptBtnText = this.add
      .text(boxX - 58, choiceY, ID_TEXT.island.acceptChallenge, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    this.declineBtnBg = this.add
      .rectangle(boxX + 162, choiceY, 198, 24, 0x1d3b42)
      .setStrokeStyle(1, 0x4b7780)
      .setInteractive({ useHandCursor: true });
    this.declineBtnText = this.add
      .text(boxX + 162, choiceY, ID_TEXT.island.declineChallenge, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: NAGA_PALETTE.mutedText,
      })
      .setOrigin(0.5);

    this.acceptBtnBg.on('pointerover', () => {
      this.dialogueState.selectedChoice = 0;
      this.renderDialogue();
    });
    this.acceptBtnBg.on('pointerdown', () => {
      this.dialogueState.choices?.onPrimary();
    });

    this.declineBtnBg.on('pointerover', () => {
      this.dialogueState.selectedChoice = 1;
      this.renderDialogue();
    });
    this.declineBtnBg.on('pointerdown', () => {
      if (this.dialogueState.choices?.onSecondary) {
        this.dialogueState.choices.onSecondary();
      } else {
        this.closeDialogue();
      }
    });

    this.dialogueContainer = this.add
      .container(0, 0, [
        scrollFrame,
        this.dialogueBg,
        portraitWoodFrame,
        this.dialoguePortraitFrame,
        this.dialoguePortrait,
        this.dialogueSpeakerText,
        this.dialogueBodyText,
        this.dialogueHintText,
        this.acceptBtnBg,
        this.acceptBtnText,
        this.declineBtnBg,
        this.declineBtnText,
      ])
      .setScrollFactor(0)
      .setDepth(5000)
      .setVisible(false);
  }

  private openDialogue(config: {
    speakerName: string;
    portraitKey: string;
    accentHex: string;
    borderColor: number;
    lines: readonly string[];
    choices?: DialogueChoices | null;
    lastLineHint?: string;
    onClose?: () => void;
  }): void {
    this.uiMode = 'dialogue';
    this.uiCooldownUntil = this.time.now + 120;
    this.dialogueState = {
      speakerName: config.speakerName,
      portraitKey: config.portraitKey,
      accentHex: config.accentHex,
      borderColor: config.borderColor,
      lines: config.lines,
      lineIndex: 0,
      selectedChoice: 0,
      choices: config.choices ?? null,
      lastLineHint: config.lastLineHint,
      onClose: config.onClose,
    };

    this.interactPrompt.setVisible(false);
    this.moralContainer.setVisible(false);
    this.virtueCardContainer.setVisible(false);
    this.shopContainer.setVisible(false);
    this.encyclopediaContainer.setVisible(false);
    this.fastTravelContainer.setVisible(false);
    this.dialogueContainer.setVisible(true);
    getAudioManager(this).playSfx('dialogue_blip');
    this.renderDialogue();
  }

  private openDialogueSequence(
    beats: readonly ScriptedDialogueBeat[],
    onClose?: () => void,
  ): void {
    const first = beats[0];
    if (!first) {
      return;
    }
    this.uiMode = 'dialogue';
    this.uiCooldownUntil = this.time.now + 120;
    this.dialogueState = {
      speakerName: first.speakerName,
      portraitKey: first.portraitKey,
      accentHex: first.accentHex,
      borderColor: first.borderColor,
      lines: beats.map((b) => b.line),
      beats,
      lineIndex: 0,
      selectedChoice: 0,
      choices: null,
      onClose,
    };

    this.interactPrompt.setVisible(false);
    this.moralContainer.setVisible(false);
    this.virtueCardContainer.setVisible(false);
    this.shopContainer.setVisible(false);
    this.encyclopediaContainer.setVisible(false);
    this.fastTravelContainer.setVisible(false);
    this.dialogueContainer.setVisible(true);
    getAudioManager(this).playSfx('dialogue_blip');
    first.onEnter?.();
    this.renderDialogue();
  }

  private closeDialogue(): void {
    this.uiMode = 'none';
    this.uiCooldownUntil = this.time.now + 140;
    this.dialogueContainer.setVisible(false);
  }

  private finishDialogue(): void {
    const callback = this.dialogueState.onClose;
    this.closeDialogue();
    if (callback) {
      callback();
    }
  }

  private isOnLastDialogueLine(): boolean {
    return this.dialogueState.lineIndex >= this.dialogueState.lines.length - 1;
  }

  private renderDialogue(): void {
    const activeBeat = this.dialogueState.beats?.[this.dialogueState.lineIndex];
    const speakerName = activeBeat?.speakerName ?? this.dialogueState.speakerName;
    const portraitKey = activeBeat?.portraitKey ?? this.dialogueState.portraitKey;
    const accentHex = activeBeat?.accentHex ?? this.dialogueState.accentHex;
    const borderColor = activeBeat?.borderColor ?? this.dialogueState.borderColor;

    this.dialogueBg.setStrokeStyle(2, borderColor);
    this.dialoguePortraitFrame.setStrokeStyle(1.5, borderColor);
    this.dialoguePortrait
      .setTexture(portraitKey)
      .setScale(portraitKey === TEXTURE_KEYS.KONGZI_SILHOUETTE ? 1.0 : 1.25);
    this.dialogueSpeakerText.setText(speakerName).setColor(accentHex);

    const text =
      activeBeat?.line ?? this.dialogueState.lines[this.dialogueState.lineIndex] ?? '';
    this.dialogueBodyText.setText(text);

    const onLast = this.isOnLastDialogueLine();
    const choices = this.dialogueState.choices;
    const showChoices = onLast && choices !== null;

    this.acceptBtnBg.setVisible(showChoices);
    this.acceptBtnText.setVisible(showChoices);
    this.declineBtnBg.setVisible(showChoices);
    this.declineBtnText.setVisible(showChoices);

    if (showChoices && choices) {
      this.dialogueHintText.setVisible(false);
      this.acceptBtnText.setText(choices.primaryLabel);
      this.declineBtnText.setText(choices.secondaryLabel);

      const acceptSelected = this.dialogueState.selectedChoice === 0;
      this.acceptBtnBg.setFillStyle(acceptSelected ? 0x2ca07e : 0x1d4b47);
      this.acceptBtnBg.setStrokeStyle(
        acceptSelected ? 2 : 1,
        acceptSelected ? NAGA_PALETTE.goldAccent : 0x4b7780,
      );
      this.acceptBtnText.setColor(acceptSelected ? '#ffffff' : NAGA_PALETTE.mutedText);

      this.declineBtnBg.setFillStyle(!acceptSelected ? 0x355c66 : 0x1d3b42);
      this.declineBtnBg.setStrokeStyle(
        !acceptSelected ? 2 : 1,
        !acceptSelected ? NAGA_PALETTE.goldAccent : 0x4b7780,
      );
      this.declineBtnText.setColor(!acceptSelected ? '#ffffff' : NAGA_PALETTE.mutedText);
    } else {
      this.dialogueHintText.setVisible(true);
      this.dialogueHintText.setText(
        onLast
          ? (this.dialogueState.lastLineHint ?? ID_TEXT.island.dialogueCloseHint)
          : ID_TEXT.island.dialogueAdvanceHint,
      );
    }
  }

  private handleDialogueKeyboard(allowConfirm: boolean): void {
    if (Phaser.Input.Keyboard.JustDown(this.escapeKey)) {
      this.closeDialogue();
      return;
    }

    if (this.isOnLastDialogueLine()) {
      const choices = this.dialogueState.choices;
      if (choices) {
        if (
          Phaser.Input.Keyboard.JustDown(this.cursors.left) ||
          Phaser.Input.Keyboard.JustDown(this.wasd.left)
        ) {
          this.dialogueState.selectedChoice = 0;
          this.renderDialogue();
        } else if (
          Phaser.Input.Keyboard.JustDown(this.cursors.right) ||
          Phaser.Input.Keyboard.JustDown(this.wasd.right)
        ) {
          this.dialogueState.selectedChoice = 1;
          this.renderDialogue();
        } else if (allowConfirm && this.wasInteractJustPressed()) {
          if (this.dialogueState.selectedChoice === 0) {
            choices.onPrimary();
          } else if (choices.onSecondary) {
            choices.onSecondary();
          } else {
            this.closeDialogue();
          }
        }
        return;
      }

      if (allowConfirm && this.wasInteractJustPressed()) {
        this.finishDialogue();
      }
      return;
    }

    if (allowConfirm && this.wasInteractJustPressed()) {
      this.advanceDialogue();
    }
  }

  private advanceDialogue(): void {
    if (this.dialogueState.lineIndex < this.dialogueState.lines.length - 1) {
      this.dialogueState.lineIndex += 1;
      getAudioManager(this).playSfx('dialogue_blip');
      const activeBeat = this.dialogueState.beats?.[this.dialogueState.lineIndex];
      activeBeat?.onEnter?.();
      this.renderDialogue();
    }
  }

  // =========================================================================
  // Modal Layer Helper — Pastikan modal selalu di lapisan PALING ATAS di atas HUD
  // =========================================================================

  private setModalHudHidden(hidden: boolean): void {
    if (!this.scene.isActive(SCENE_KEYS.HUD)) {
      return;
    }
    if (hidden) {
      this.scene.setVisible(false, SCENE_KEYS.HUD);
      this.scene.bringToTop(SCENE_KEYS.ISLAND);
    } else {
      this.scene.setVisible(true, SCENE_KEYS.HUD);
      this.scene.bringToTop(SCENE_KEYS.HUD);
    }
  }

  // =========================================================================
  // Moral Dilemma Modal UI (2 Opsi Pilihan Sikap Wu Chang — Tanpa Game Over)
  // =========================================================================

  private createMoralChoiceUi(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const panelW = 548;
    const panelH = 292;
    const leftEdge = cx - panelW / 2;
    const topEdge = cy - panelH / 2;

    const elements: Phaser.GameObjects.GameObject[] = [];

    const dimmer = this.add
      .rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x050b10, 0.8)
      .setInteractive();
    const frame = createPixelPanelGraphics(this, cx, cy, panelW, panelH, 'scroll', {
      alpha: 0.99,
      withRollers: true,
      withShadow: true,
    });
    elements.push(dimmer, frame);

    const portraitBg = this.add
      .rectangle(leftEdge + 38, topEdge + 46, 46, 46, 0x16333c)
      .setStrokeStyle(1.5, NAGA_PALETTE.goldAccent);
    this.moralPortrait = this.add
      .image(leftEdge + 38, topEdge + 46, TEXTURE_KEYS.MASTER_ARDO)
      .setScale(1.15);

    const badge = this.add.text(leftEdge + 72, topEdge + 13, ID_TEXT.story.moralUi.badge, {
      fontFamily: 'monospace',
      fontSize: '8.5px',
      fontStyle: 'bold',
      color: '#5eead4',
    });
    this.moralHeaderText = this.add.text(leftEdge + 72, topEdge + 26, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#fef08a',
      wordWrap: { width: 454 },
    });
    this.moralSituationText = this.add.text(leftEdge + 72, topEdge + 44, '', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#fffbeb',
      wordWrap: { width: 454 },
      lineSpacing: 2.5,
    });
    elements.push(
      portraitBg,
      this.moralPortrait,
      badge,
      this.moralHeaderText,
      this.moralSituationText,
    );

    // 2 clickable wide option buttons with generous safe margins
    this.moralOptionBgs = [];
    this.moralOptionTexts = [];
    for (let idx = 0; idx < 2; idx += 1) {
      const optY = topEdge + 118 + idx * 46;
      const optBg = this.add
        .rectangle(cx, optY, panelW - 36, 40, 0x16323d, 0.97)
        .setStrokeStyle(1.5, 0x4b7780)
        .setInteractive({ useHandCursor: true });
      const optTxt = this.add
        .text(leftEdge + 28, optY, '', {
          fontFamily: 'monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#f8fafc',
          wordWrap: { width: panelW - 56 },
          lineSpacing: 2,
        })
        .setOrigin(0, 0.5);

      const optionIdx = idx as 0 | 1;
      optBg.on('pointerover', () => {
        if (this.uiMode !== 'moral_choice' || this.moralSolved) {
          return;
        }
        this.moralSelectedIndex = optionIdx;
        this.renderMoralChoiceUi();
      });
      optBg.on('pointerdown', () => {
        if (this.uiMode !== 'moral_choice' || this.moralSolved) {
          return;
        }
        this.selectMoralOption(optionIdx);
      });

      this.moralOptionBgs.push(optBg);
      this.moralOptionTexts.push(optTxt);
      elements.push(optBg, optTxt);
    }

    // Feedback / Reflection banner box
    this.moralFeedbackBox = this.add
      .rectangle(cx, topEdge + 220, panelW - 36, 58, 0x0f2029, 0.98)
      .setStrokeStyle(1.5, 0x35b89a);
    this.moralFeedbackText = this.add
      .text(leftEdge + 28, topEdge + 220, ID_TEXT.story.moralUi.chooseHint, {
        fontFamily: 'monospace',
        fontSize: '8.5px',
        color: '#9bc4b8',
        wordWrap: { width: panelW - 56 },
        lineSpacing: 2,
      })
      .setOrigin(0, 0.5);

    this.moralContinueBg = this.add
      .rectangle(cx, topEdge + panelH - 22, 232, 24, 0x26896d)
      .setStrokeStyle(2, 0xfef08a)
      .setInteractive({ useHandCursor: true })
      .setVisible(false);
    this.moralContinueText = this.add
      .text(cx, topEdge + panelH - 22, ID_TEXT.story.moralUi.praiseContinueButton, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setVisible(false);

    this.moralContinueBg.on('pointerdown', () => {
      if (this.uiMode === 'moral_choice' && this.moralSolved) {
        this.completeMoralChoice();
      }
    });

    elements.push(
      this.moralFeedbackBox,
      this.moralFeedbackText,
      this.moralContinueBg,
      this.moralContinueText,
    );

    this.moralContainer = this.add
      .container(0, 0, elements)
      .setScrollFactor(0)
      .setDepth(9000)
      .setVisible(false);
  }

  private openMoralChoiceModal(): void {
    const masterText = ID_TEXT.story.masters.master_ardo;
    const visuals = this.getStoryNpcVisuals('master_ardo');

    this.uiMode = 'moral_choice';
    this.uiCooldownUntil = this.time.now + 150;
    this.moralSelectedIndex = 0;
    this.moralSolved = false;

    this.interactPrompt.setVisible(false);
    this.dialogueContainer.setVisible(false);
    this.virtueCardContainer.setVisible(false);
    this.shopContainer.setVisible(false);
    this.encyclopediaContainer.setVisible(false);
    this.fastTravelContainer.setVisible(false);
    this.setModalHudHidden(true);

    this.moralPortrait.setTexture(visuals.portraitKey);
    this.moralHeaderText.setText(masterText.moralTitle);
    this.moralSituationText.setText(masterText.moralSituation);
    this.moralOptionTexts[0].setText(masterText.moralOptions[0].label);
    this.moralOptionTexts[1].setText(masterText.moralOptions[1].label);
    this.moralFeedbackBox
      .setFillStyle(0x0f2029, 0.98)
      .setStrokeStyle(1.5, 0x35b89a);
    this.moralFeedbackText
      .setText(ID_TEXT.story.moralUi.chooseHint)
      .setColor('#9bc4b8');
    this.moralContinueBg.setVisible(false);
    this.moralContinueText.setVisible(false);

    this.moralContainer.setVisible(true);
    getAudioManager(this).playSfx('dialogue_blip');
    this.renderMoralChoiceUi();
  }

  private closeMoralChoiceModal(): void {
    this.moralContainer.setVisible(false);
    this.uiMode = 'none';
    this.uiCooldownUntil = this.time.now + 140;
    this.setModalHudHidden(false);
  }

  private renderMoralChoiceUi(): void {
    for (let idx = 0; idx < 2; idx += 1) {
      const bg = this.moralOptionBgs[idx];
      const txt = this.moralOptionTexts[idx];
      const selected = idx === this.moralSelectedIndex;
      if (this.moralSolved) {
        const isCorrect = idx === MASTER_ARDO_MORAL_SPEC.correctOptionIndex;
        bg.setFillStyle(isCorrect ? 0x165344 : 0x1a202c, 0.97).setStrokeStyle(
          isCorrect ? 2 : 1,
          isCorrect ? 0x5eead4 : 0x334155,
        );
        txt.setColor(isCorrect ? '#ffffff' : '#64748b');
      } else {
        bg.setFillStyle(selected ? 0x204d5c : 0x142c36, 0.97).setStrokeStyle(
          selected ? 2 : 1,
          selected ? NAGA_PALETTE.goldAccent : 0x4b7780,
        );
        txt.setColor(selected ? '#fffbeb' : '#cbd5e1');
      }
    }
  }

  private selectMoralOption(choiceIndex: 0 | 1): void {
    this.moralSelectedIndex = choiceIndex;
    const masterText = ID_TEXT.story.masters.master_ardo;
    const evalResult = evaluateMasterArdoMoralChoice(choiceIndex);
    const audio = getAudioManager(this);

    if (evalResult.isCorrect) {
      // Menjawab benar hanya menampilkan pujian/refleksi ajaran TANPA membuka kebajikan Wu Chang apa pun
      this.moralSolved = true;
      audio.playSfx('win');
      this.moralFeedbackBox
        .setFillStyle(0x10382e, 0.98)
        .setStrokeStyle(2, 0x5eead4);
      this.moralFeedbackText
        .setText(masterText.moralOptions[choiceIndex].feedback)
        .setColor('#a7f3d0');
      this.moralContinueBg.setVisible(true);
      this.moralContinueText.setVisible(true);
      this.uiCooldownUntil = this.time.now + 180;
    } else {
      // Tidak game over — berikan penjelasan reflektif singkat lalu beri kesempatan memilih kembali
      audio.playSfx('lose');
      this.moralFeedbackBox
        .setFillStyle(0x3b1f16, 0.98)
        .setStrokeStyle(2, 0xf59e0b);
      this.moralFeedbackText
        .setText(masterText.moralOptions[choiceIndex].feedback)
        .setColor('#fde68a');
      this.moralOptionBgs[choiceIndex]
        .setFillStyle(0x4a2218, 0.97)
        .setStrokeStyle(2, 0xf87171);
      return;
    }

    this.renderMoralChoiceUi();
  }

  private completeMoralChoice(): void {
    const store = getProgressStore(this);
    store.markStoryStepCompleted(MASTER_ARDO_MORAL_SPEC.dilemmaId);

    this.moralContainer.setVisible(false);
    this.uiMode = 'none';
    this.uiCooldownUntil = this.time.now + 160;
    this.setModalHudHidden(false);

    this.game.events.emit(GAME_EVENTS.PROGRESS_UPDATED);
    this.syncStoryNpcStates();

    // Tampilkan dialog pujian & refleksi ajaran saja (TANPA membuka Wu Chang / Kartu Kebajikan)
    const masterText = ID_TEXT.story.masters.master_ardo;
    const visuals = this.getStoryNpcVisuals('master_ardo');
    const def = STORY_NPCS.find((n) => n.id === 'master_ardo');
    const dynamicLines = formatMasterDynamicLines({
      masterId: 'master_ardo',
      unlockedCount: store.getVirtueCount(),
      totalVirtues: VIRTUE_ORDER.length,
      hasWonRegionMiniGame: hasCompletedMasterMiniGame(
        'master_ardo',
        store.getCompletedMiniGames(),
      ),
    });

    this.openDialogue({
      speakerName: masterText.speakerHeader,
      portraitKey: visuals.portraitKey,
      accentHex: def?.accentHex ?? NAGA_PALETTE.goldText,
      borderColor: def?.accentColor ?? NAGA_PALETTE.goldAccent,
      lines: [...masterText.postMoralPraiseLines, ...dynamicLines],
    });
  }

  private handleMoralChoiceKeyboard(allowConfirm: boolean): void {
    if (this.moralSolved) {
      if (allowConfirm && (this.wasInteractJustPressed() || Phaser.Input.Keyboard.JustDown(this.escapeKey))) {
        this.completeMoralChoice();
      }
      return;
    }

    if (Phaser.Input.Keyboard.JustDown(this.escapeKey)) {
      this.closeMoralChoiceModal();
      return;
    }

    if (this.digitKeys[0] && Phaser.Input.Keyboard.JustDown(this.digitKeys[0])) {
      this.selectMoralOption(0);
      return;
    }
    if (this.digitKeys[1] && Phaser.Input.Keyboard.JustDown(this.digitKeys[1])) {
      this.selectMoralOption(1);
      return;
    }

    if (this.wasUpJustPressed() || this.wasDownJustPressed()) {
      this.moralSelectedIndex = this.moralSelectedIndex === 0 ? 1 : 0;
      getAudioManager(this).playSfx('menu_hover');
      this.renderMoralChoiceUi();
    } else if (allowConfirm && this.wasInteractJustPressed()) {
      this.selectMoralOption(this.moralSelectedIndex);
    }
  }

  // =========================================================================
  // Pop-up "Kartu Kebajikan" Wu Chang (Ren, Yi, Li, Zhi, Xin)
  // =========================================================================

  private createVirtueCardUi(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const panelW = 516;
    const panelH = 280;
    const leftEdge = cx - panelW / 2;
    const topEdge = cy - panelH / 2;

    const elements: Phaser.GameObjects.GameObject[] = [];

    const dimmer = this.add
      .rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x050b10, 0.8)
      .setInteractive();
    const frame = createPixelPanelGraphics(this, cx, cy, panelW, panelH, 'gold', {
      alpha: 0.99,
      withRollers: true,
      withShadow: true,
    });
    elements.push(dimmer, frame);

    const header = this.add
      .text(cx, topEdge + 18, ID_TEXT.virtueCards.headerBadge, {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fef08a',
        stroke: '#2b1605',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    const medallionBox = this.add
      .rectangle(leftEdge + 54, topEdge + 60, 60, 44, 0x162930, 0.96)
      .setStrokeStyle(2, 0xf4c95d);
    this.virtueCardMedallion = this.add
      .image(leftEdge + 54, topEdge + 60, TEXTURE_KEYS.UI_VIRTUE_REN)
      .setDisplaySize(48, 32);
    this.virtueCardHanzi = this.add
      .text(leftEdge + 54, topEdge + 60, '仁', {
        fontFamily: 'monospace',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#071a20',
      })
      .setOrigin(0.5);

    this.virtueCardTitle = this.add.text(leftEdge + 94, topEdge + 40, '', {
      fontFamily: 'monospace',
      fontSize: '12.5px',
      fontStyle: 'bold',
      color: '#fffbeb',
    });
    this.virtueCardSubtitle = this.add.text(leftEdge + 94, topEdge + 59, '', {
      fontFamily: 'monospace',
      fontSize: '9.5px',
      fontStyle: 'bold',
      color: '#5eead4',
    });

    // Box 1: Arti asli dalam ajaran Khonghucu
    const meaningBox = this.add
      .rectangle(cx, topEdge + 126, panelW - 36, 70, 0x14222c, 0.97)
      .setStrokeStyle(1.5, 0x35b89a);
    const meaningHeading = this.add.text(
      leftEdge + 28,
      topEdge + 96,
      ID_TEXT.virtueCards.meaningHeading,
      {
        fontFamily: 'monospace',
        fontSize: '9.5px',
        fontStyle: 'bold',
        color: '#fde68a',
      },
    );
    this.virtueCardMeaning = this.add.text(leftEdge + 28, topEdge + 110, '', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#f8fafc',
      wordWrap: { width: panelW - 56 },
      lineSpacing: 2.5,
    });

    // Box 2: 1 contoh penerapan dalam kehidupan sehari-hari
    const exampleBox = this.add
      .rectangle(cx, topEdge + 202, panelW - 36, 62, 0x1d1a2b, 0.97)
      .setStrokeStyle(1.5, 0xe6b84c);
    const exampleHeading = this.add.text(
      leftEdge + 28,
      topEdge + 176,
      ID_TEXT.virtueCards.exampleHeading,
      {
        fontFamily: 'monospace',
        fontSize: '9.5px',
        fontStyle: 'bold',
        color: '#fde68a',
      },
    );
    this.virtueCardExample = this.add.text(leftEdge + 28, topEdge + 190, '', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#e2e8f0',
      wordWrap: { width: panelW - 56 },
      lineSpacing: 2.5,
    });

    // Footer: Progress & Continue Button
    this.virtueCardProgressText = this.add
      .text(leftEdge + 24, topEdge + panelH - 22, '', {
        fontFamily: 'monospace',
        fontSize: '9.5px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(0, 0.5);

    const continueBg = this.add
      .rectangle(leftEdge + panelW - 108, topEdge + panelH - 22, 182, 24, 0x26896d)
      .setStrokeStyle(2, 0xfef08a)
      .setInteractive({ useHandCursor: true });
    const continueTxt = this.add
      .text(
        leftEdge + panelW - 108,
        topEdge + panelH - 22,
        ID_TEXT.virtueCards.continueButton,
        {
          fontFamily: 'monospace',
          fontSize: '9.5px',
          fontStyle: 'bold',
          color: '#ffffff',
        },
      )
      .setOrigin(0.5);

    continueBg.on('pointerover', () => continueBg.setFillStyle(0x2ca07e));
    continueBg.on('pointerout', () => continueBg.setFillStyle(0x26896d));
    continueBg.on('pointerdown', () => {
      if (this.uiMode === 'virtue_card') {
        this.closeCurrentVirtueCard();
      }
    });

    elements.push(
      header,
      medallionBox,
      this.virtueCardMedallion,
      this.virtueCardHanzi,
      this.virtueCardTitle,
      this.virtueCardSubtitle,
      meaningBox,
      meaningHeading,
      this.virtueCardMeaning,
      exampleBox,
      exampleHeading,
      this.virtueCardExample,
      this.virtueCardProgressText,
      continueBg,
      continueTxt,
    );

    this.virtueCardContainer = this.add
      .container(0, 0, elements)
      .setScrollFactor(0)
      .setDepth(9100)
      .setVisible(false);
  }

  private showVirtueCards(
    virtues: readonly VirtueId[],
    onAllClosed?: () => void,
  ): void {
    if (virtues.length === 0) {
      onAllClosed?.();
      return;
    }
    this.virtueCardQueue = [...virtues];
    this.afterVirtueCardsCallback = onAllClosed ?? null;
    this.showNextVirtueCard();
  }

  private showNextVirtueCard(): void {
    const nextVirtue = this.virtueCardQueue.shift();
    if (!nextVirtue) {
      this.virtueCardContainer.setVisible(false);
      this.uiMode = 'none';
      this.uiCooldownUntil = this.time.now + 150;
      this.setModalHudHidden(false);
      const cb = this.afterVirtueCardsCallback;
      this.afterVirtueCardsCallback = null;
      cb?.();
      return;
    }

    const def = VIRTUE_DEFINITIONS[nextVirtue];
    const cardText = ID_TEXT.virtueCards.cards[nextVirtue];
    const store = getProgressStore(this);

    this.uiMode = 'virtue_card';
    this.uiCooldownUntil = this.time.now + 180;
    this.interactPrompt.setVisible(false);
    this.dialogueContainer.setVisible(false);
    this.moralContainer.setVisible(false);
    this.setModalHudHidden(true);

    this.virtueCardMedallion.setTexture(VIRTUE_CARD_MEDALLION_KEYS[nextVirtue]);
    this.virtueCardHanzi.setText(def.hanzi);
    this.virtueCardTitle.setText(cardText.title).setColor(def.glowHex);
    this.virtueCardSubtitle.setText(cardText.subtitle);
    this.virtueCardMeaning.setText(cardText.meaning);
    this.virtueCardExample.setText(cardText.dailyExample);
    this.virtueCardProgressText.setText(
      ID_TEXT.virtueCards.progressNote(store.getVirtueCount(), VIRTUE_ORDER.length),
    );

    this.virtueCardContainer.setVisible(true);
    getAudioManager(this).playSfx('secret');
  }

  private closeCurrentVirtueCard(): void {
    getAudioManager(this).playSfx('menu_click');
    this.showNextVirtueCard();
  }

  private handleVirtueCardKeyboard(allowConfirm: boolean): void {
    if (
      allowConfirm &&
      (this.wasInteractJustPressed() || Phaser.Input.Keyboard.JustDown(this.escapeKey))
    ) {
      this.closeCurrentVirtueCard();
    }
  }

  // =========================================================================
  // Story NPC Interactions (Master Eben, Master Nanda, Master Ardo, Rival Natan)
  // - Master Eben & Master Nanda: murni NPC percakapan (tanpa kuis moral & tanpa tombol mengambang)
  // - Master Ardo: dialog utuh lalu langsung buka modal 1 Pertanyaan Moral (tanpa hadiah Wu Chang)
  // =========================================================================

  private interactWithStoryNpc(id: StoryNpcId): void {
    if (id === 'rival_natan_intro') {
      this.playWilayah1IntroCutscene();
      return;
    }
    if (id === 'master_eben' || id === 'master_nanda' || id === 'master_ardo') {
      this.openMasterDialogue(id);
      return;
    }
    if (id === 'rival_natan_gate') {
      this.openRivalNatanGateDialogue();
    }
  }

  private openMasterDialogue(masterId: StoryHeroMasterId): void {
    const store = getProgressStore(this);
    const masterText = ID_TEXT.story.masters[masterId];
    const visuals = this.getStoryNpcVisuals(masterId);
    const def = STORY_NPCS.find((n) => n.id === masterId);
    const accentHex = def?.accentHex ?? NAGA_PALETTE.goldText;
    const borderColor = def?.accentColor ?? NAGA_PALETTE.goldAccent;

    // Jika adegan konflik awal Wilayah 1 belum pernah diputar, jalankan dulu saat berinteraksi dengan Master Eben
    if (masterId === 'master_eben' && !store.hasCompletedStoryStep('wilayah1_intro')) {
      this.playWilayah1IntroCutscene();
      return;
    }

    const miniGameDone = hasCompletedMasterMiniGame(
      masterId,
      store.getCompletedMiniGames(),
    );
    const unlockedCount = store.getVirtueCount();

    // Master Eben (kunjungan ulang setelah adegan konflik & pengarahan Wilayah 1 selesai):
    // tampilkan dialog pengingat singkat + progres dinamis Wu Chang (X/5).
    if (masterId === 'master_eben') {
      const ebenText = ID_TEXT.story.masters.master_eben;
      const dynamicLines = formatMasterDynamicLines({
        masterId: 'master_eben',
        unlockedCount,
        totalVirtues: VIRTUE_ORDER.length,
        hasWonRegionMiniGame: miniGameDone,
      });
      const lines: string[] =
        unlockedCount >= VIRTUE_ORDER.length
          ? [...dynamicLines]
          : [ebenText.reminderLine, ...dynamicLines];

      this.openDialogue({
        speakerName: ebenText.speakerHeader,
        portraitKey: visuals.portraitKey,
        accentHex,
        borderColor,
        lines,
      });
      return;
    }

    // Master Nanda: murni NPC percakapan (cerita wilayah, konflik Natan, ajaran Khonghucu & arah arena)
    if (masterId === 'master_nanda') {
      const lines: string[] = [...masterText.conversationLines];
      if (miniGameDone) {
        lines.push(masterText.arenaAppreciationLine);
      }
      lines.push(ID_TEXT.story.dynamicProgress.statusLine(unlockedCount, VIRTUE_ORDER.length));
      if (unlockedCount >= VIRTUE_ORDER.length) {
        lines.push(ID_TEXT.story.dynamicProgress.dragonGateReadyLine);
      }

      this.openDialogue({
        speakerName: masterText.speakerHeader,
        portraitKey: visuals.portraitKey,
        accentHex,
        borderColor,
        lines,
      });
      return;
    }

    // Master Ardo: satu-satunya Master yang memiliki 1 Pertanyaan Moral (keadilan/sportivitas)
    const moralDone = store.hasCompletedStoryStep(MASTER_ARDO_MORAL_SPEC.dilemmaId);
    if (moralDone) {
      const ardoText = ID_TEXT.story.masters.master_ardo;
      const dynamicLines = formatMasterDynamicLines({
        masterId: 'master_ardo',
        unlockedCount,
        totalVirtues: VIRTUE_ORDER.length,
        hasWonRegionMiniGame: miniGameDone,
      });
      this.openDialogue({
        speakerName: ardoText.speakerHeader,
        portraitKey: visuals.portraitKey,
        accentHex,
        borderColor,
        lines: [ardoText.postMoralPraiseLines[0], ...dynamicLines],
      });
      return;
    }

    // Tanpa tombol mengambang: baca dialog Master Ardo sampai baris terakhir utuh, lalu langsung buka modal Pertanyaan Moral
    const ardoIntroLines = miniGameDone
      ? [
          ...masterText.conversationLines.slice(0, 2),
          masterText.arenaAppreciationLine,
          masterText.conversationLines[2],
        ]
      : masterText.conversationLines;

    this.openDialogue({
      speakerName: masterText.speakerHeader,
      portraitKey: visuals.portraitKey,
      accentHex,
      borderColor,
      lines: ardoIntroLines,
      lastLineHint: ID_TEXT.story.moralUi.openModalDialogueHint,
      onClose: () => this.openMoralChoiceModal(),
    });
  }

  private openRivalNatanGateDialogue(): void {
    const store = getProgressStore(this);
    const gateText = ID_TEXT.story.rivalNatanGate;
    const unlocked = store.isDragonGateUnlocked();
    const quizPassed = store.hasCompletedStoryStep('dragon_gate_quiz');

    if (!unlocked) {
      this.openDialogue({
        speakerName: gateText.speakerHeader,
        portraitKey: TEXTURE_KEYS.RIVAL_NATAN,
        accentHex: '#fca5a5',
        borderColor: 0xef4444,
        lines: gateText.beforeFiveVirtuesLines,
      });
      return;
    }

    if (quizPassed) {
      this.openDialogue({
        speakerName: gateText.speakerHeader,
        portraitKey: TEXTURE_KEYS.RIVAL_NATAN,
        accentHex: '#fca5a5',
        borderColor: 0xef4444,
        lines: gateText.afterQuizPassedLines,
        choices: {
          primaryLabel: gateText.enterGateAfterQuizLabel,
          secondaryLabel: gateText.replayQuizLabel,
          onPrimary: () => this.launchDragonGateEnding(),
          onSecondary: () => this.launchDragonGateQuiz(),
        },
      });
      return;
    }

    this.openDialogue({
      speakerName: gateText.speakerHeader,
      portraitKey: TEXTURE_KEYS.RIVAL_NATAN,
      accentHex: '#fca5a5',
      borderColor: 0xef4444,
      lines: gateText.confrontationLines,
      choices: {
        primaryLabel: gateText.acceptQuizLabel,
        secondaryLabel: gateText.declineQuizLabel,
        onPrimary: () => this.launchDragonGateQuiz(),
      },
    });
  }

  private launchDragonGateQuiz(): void {
    this.closeDialogue();
    getAudioManager(this).playSfx('menu_click');
    this.scene.stop(SCENE_KEYS.HUD);
    this.scene.start(SCENE_KEYS.DRAGON_GATE_QUIZ);
  }

  // =========================================================================
  // NPC & Placeholder Dialogue Launchers
  // =========================================================================

  private openXiezhiDialogue(): void {
    const store = getProgressStore(this);
    const alreadyWon = store.hasVirtue(SHE_VIRTUE_REWARD);

    this.openDialogue({
      speakerName: ID_TEXT.island.npcNameXiezhi,
      portraitKey: TEXTURE_KEYS.XIEZHI,
      accentHex: NAGA_PALETTE.goldText,
      borderColor: NAGA_PALETTE.goldAccent,
      lines: alreadyWon
        ? ID_TEXT.island.xiezhiVictoryRepeatLines
        : ID_TEXT.island.xiezhiIntroLines,
      choices: {
        primaryLabel: ID_TEXT.island.acceptChallenge,
        secondaryLabel: ID_TEXT.island.declineChallenge,
        onPrimary: () => this.acceptArcheryChallenge(),
      },
    });
  }

  private openPixiuDialogue(): void {
    const palette = REGION_DEFINITIONS.fenghuang.palette;
    const counts = getProgressStore(this).getCollectibleCounts();
    const lines =
      counts.total > 0
        ? ID_TEXT.npcs.pixiu.greetingWithCollectibles(counts.coins, counts.scrolls)
        : ID_TEXT.npcs.pixiu.greetingLines;

    this.openDialogue({
      speakerName: ID_TEXT.npcs.pixiu.name,
      portraitKey: TEXTURE_KEYS.PIXIU,
      accentHex: NAGA_PALETTE.goldText,
      borderColor: palette.borderColor,
      lines,
      choices: {
        primaryLabel: ID_TEXT.npcs.pixiu.openShopChoice,
        secondaryLabel: ID_TEXT.npcs.pixiu.declineChoice,
        onPrimary: () => this.openPixiuShop(),
      },
    });
  }

  private openShishiDialogue(regionId: RegionId): void {
    const shishiText = ID_TEXT.npcs.shishi[regionId];
    const palette = REGION_DEFINITIONS[regionId].palette;
    const portraitKey =
      regionId === 'naga'
        ? TEXTURE_KEYS.SHISHI_NAGA
        : regionId === 'qilin'
          ? TEXTURE_KEYS.SHISHI_QILIN
          : regionId === 'gui'
            ? TEXTURE_KEYS.SHISHI_GUI
            : TEXTURE_KEYS.SHISHI_FENGHUANG;

    this.openDialogue({
      speakerName: shishiText.name,
      portraitKey,
      accentHex: palette.accentText,
      borderColor: palette.borderColor,
      lines: shishiText.lines,
      choices: {
        primaryLabel: ID_TEXT.npcs.shishiFastTravel.openChoice,
        secondaryLabel: ID_TEXT.npcs.shishiFastTravel.closeChoice,
        onPrimary: () => this.openFastTravelUi(regionId),
      },
    });
  }

  private openResidentDialogue(def: ResidentNpcDefinition): void {
    const residentText = ID_TEXT.residents[def.id];
    const palette = REGION_DEFINITIONS[def.regionId].palette;
    const virtueCount = getProgressStore(this).getVirtueCount();
    const tier = getVirtueReactionTier(virtueCount);

    this.openDialogue({
      speakerName: residentText.name,
      portraitKey: this.getResidentTextureKey(def.regionId),
      accentHex: palette.accentText,
      borderColor: palette.borderColor,
      lines: residentText.reactions[tier],
    });
  }

  private openSteleDialogue(def: SteleDefinition): void {
    const steleText = ID_TEXT.steles[def.id];
    const palette = REGION_DEFINITIONS[def.regionId].palette;

    this.openDialogue({
      speakerName: steleText.title,
      portraitKey: TEXTURE_KEYS.PROP_STELE,
      accentHex: NAGA_PALETTE.goldText,
      borderColor: palette.borderColor,
      lines: steleText.lines,
    });
  }

  private openSignpostDialogue(def: SignpostDefinition): void {
    const signText = ID_TEXT.signposts[def.id];
    const palette = REGION_DEFINITIONS[def.regionId].palette;

    this.openDialogue({
      speakerName: signText.title,
      portraitKey: TEXTURE_KEYS.PROP_SIGNPOST,
      accentHex: NAGA_PALETTE.goldText,
      borderColor: palette.borderColor,
      lines: signText.lines,
    });
  }

  private openPlayableSpotDialogue(spot: PlayableMiniGameSpotDefinition): void {
    const store = getProgressStore(this);
    const alreadyWon = store.hasWonMiniGame(spot.id);
    const spotText = ID_TEXT.playableSpots[spot.id];
    const palette = REGION_DEFINITIONS[spot.regionId].palette;

    this.openDialogue({
      speakerName: spotText.title,
      portraitKey: this.getPlayableSpotTextureKey(spot),
      accentHex: NAGA_PALETTE.goldText,
      borderColor: palette.borderColor,
      lines: alreadyWon ? spotText.victoryRepeatLines : spotText.introLines,
      choices: {
        primaryLabel: ID_TEXT.island.acceptChallenge,
        secondaryLabel: ID_TEXT.island.declineChallenge,
        onPrimary: () => this.acceptPlayableMiniGame(spot),
      },
    });
  }

  private openBonusSpotDialogue(spot: BonusMiniGameSpotDefinition): void {
    const store = getProgressStore(this);
    const alreadyWon = store.hasWonBonusMiniGame(spot.id);
    const spotText = ID_TEXT.bonusSpots[spot.id];

    this.openDialogue({
      speakerName: spotText.title,
      portraitKey: this.getBonusSpotTextureKey(spot),
      accentHex: '#7dd3fc',
      borderColor: 0x38bdf8,
      lines: alreadyWon ? spotText.victoryRepeatLines : spotText.introLines,
      choices: {
        primaryLabel: ID_TEXT.island.acceptChallenge,
        secondaryLabel: ID_TEXT.island.declineChallenge,
        onPrimary: () => this.acceptBonusMiniGame(spot),
      },
    });
  }

  private openPlaceholderDialogue(spot: MiniGamePlaceholderDefinition): void {
    const spotText = ID_TEXT.placeholders[spot.id];
    const palette = REGION_DEFINITIONS[spot.regionId].palette;

    this.openDialogue({
      speakerName: spotText.title,
      portraitKey: this.getPlaceholderTextureKey(spot),
      accentHex: palette.accentText,
      borderColor: palette.borderColor,
      lines: spotText.lines,
    });
  }

  private openSiShuBookDialogue(book: SiShuBookDefinition): void {
    this.recordSecretDiscovered('sishu_chamber');
    const bookText = ID_TEXT.secrets.sishuChamber.books[book.id];
    const palette = REGION_DEFINITIONS.qilin.palette;

    this.openDialogue({
      speakerName: bookText.title,
      portraitKey: TEXTURE_KEYS.SISHU_BOOK_STAND,
      accentHex: palette.accentText,
      borderColor: palette.borderColor,
      lines: bookText.lines,
    });
  }

  private openElderKoiDialogue(): void {
    this.recordSecretDiscovered('elder_koi_pond');
    const virtueCount = getProgressStore(this).getVirtueCount();
    const tier = getVirtueReactionTier(virtueCount);
    const palette = REGION_DEFINITIONS.naga.palette;

    this.openDialogue({
      speakerName: ID_TEXT.secrets.elderKoi.name,
      portraitKey: TEXTURE_KEYS.ELDER_KOI,
      accentHex: palette.accentText,
      borderColor: palette.borderColor,
      lines: ID_TEXT.secrets.elderKoi.reactions[tier],
    });
  }

  private openBuildingAtmosphereDialogue(def: IslandBuildingDefinition): void {
    const bText = ID_TEXT.buildings[def.id];
    const palette = REGION_DEFINITIONS[def.regionId].palette;
    const portraitKey =
      def.id === 'building_baize_library'
        ? TEXTURE_KEYS.BAIZE
        : def.id === 'building_pixiu_shop'
          ? TEXTURE_KEYS.PIXIU
          : this.getResidentTextureKey(def.regionId);

    this.openDialogue({
      speakerName: bText.name,
      portraitKey,
      accentHex: palette.accentText,
      borderColor: palette.borderColor,
      lines: [bText.atmosphereLine],
    });
  }

  private openDragonGateDialogue(): void {
    const store = getProgressStore(this);
    const unlocked = store.isDragonGateUnlocked();
    const palette = REGION_DEFINITIONS.qilin.palette;

    if (!unlocked) {
      const missing = store.getMissingVirtues();
      const missingNames = missing.map((v) => ID_TEXT.virtues[v].fullName);
      this.openDialogue({
        speakerName: ID_TEXT.dragonGate.speakerName,
        portraitKey: TEXTURE_KEYS.ICON_DRAGON_GATE,
        accentHex: palette.accentText,
        borderColor: palette.borderColor,
        lines: ID_TEXT.dragonGate.lockedLines(
          store.getVirtueCount(),
          VIRTUE_ORDER.length,
          missingNames,
        ),
      });
      return;
    }

    // Jika Wu Chang sudah 5/5 namun Kuis Gerbang Naga vs Rival Natan belum lulus, adang dulu!
    if (!store.hasCompletedStoryStep('dragon_gate_quiz')) {
      this.openRivalNatanGateDialogue();
      return;
    }

    this.openDialogue({
      speakerName: ID_TEXT.dragonGate.speakerName,
      portraitKey: TEXTURE_KEYS.ICON_DRAGON_GATE,
      accentHex: '#fef08a',
      borderColor: NAGA_PALETTE.goldAccent,
      lines: ID_TEXT.dragonGate.openPromptLines,
      choices: {
        primaryLabel: ID_TEXT.dragonGate.enterGateChoice,
        secondaryLabel: ID_TEXT.dragonGate.stayChoice,
        onPrimary: () => this.launchDragonGateEnding(),
      },
    });
  }

  private launchDragonGateEnding(): void {
    this.closeDialogue();
    getAudioManager(this).playSfx('menu_click');
    this.scene.stop(SCENE_KEYS.HUD);
    this.scene.start(SCENE_KEYS.DRAGON_GATE_ENDING);
  }

  // =========================================================================
  // Pixiu Simple Souvenir Shop Panel UI
  // =========================================================================

  private createPixiuShopUi(): void {
    // Positioned right of the top-left minimap (x: 134..610) & below top-right HUD panels (y: 88..324)
    const panelX = 372;
    const panelY = 206;
    const panelW = 476;
    const panelH = 244;
    const leftEdge = panelX - panelW / 2;
    const topEdge = panelY - panelH / 2;

    const elements: Phaser.GameObjects.GameObject[] = [];

    const bg = createPixelPanelGraphics(
      this,
      panelX,
      panelY,
      panelW,
      panelH,
      'crimson',
      { alpha: 0.96, withRollers: true },
    );
    elements.push(bg);

    const portrait = this.add
      .image(leftEdge + 28, topEdge + 28, TEXTURE_KEYS.PIXIU)
      .setScale(1.1);
    elements.push(portrait);

    const titleText = this.add.text(
      leftEdge + 54,
      topEdge + 10,
      ID_TEXT.npcs.pixiu.shop.title,
      {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f4c95d',
      },
    );
    const subtitleText = this.add.text(
      leftEdge + 54,
      topEdge + 26,
      ID_TEXT.npcs.pixiu.shop.subtitle,
      {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#e6c2a8',
      },
    );
    this.shopCollectibleHeader = this.add.text(leftEdge + 54, topEdge + 39, '', {
      fontFamily: 'monospace',
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#fef08a',
      backgroundColor: '#451a1acc',
      padding: { x: 5, y: 1 },
    });
    elements.push(titleText, subtitleText, this.shopCollectibleHeader);

    // Item list rows on left column
    this.shopRows = [];
    const items = ID_TEXT.npcs.pixiu.shop.items;
    items.forEach((item, idx) => {
      const rowY = topEdge + 74 + idx * 32;
      const rowBg = this.add
        .rectangle(leftEdge + 108, rowY, 194, 26, 0x3b1d22)
        .setStrokeStyle(1, 0x7c3a3a)
        .setInteractive({ useHandCursor: true });

      const swatch = this.add
        .rectangle(
          leftEdge + 24,
          rowY,
          12,
          12,
          Phaser.Display.Color.HexStringToColor(item.swatchHex).color,
        )
        .setStrokeStyle(1, 0xfffbeb);

      const label = this.add
        .text(leftEdge + 36, rowY, item.name, {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#f4f7ec',
        })
        .setOrigin(0, 0.5);

      rowBg.on('pointerover', () => {
        this.shopSelectedIndex = idx;
        this.renderPixiuShop();
      });
      rowBg.on('pointerdown', () => {
        this.shopSelectedIndex = idx;
        this.renderPixiuShop();
      });

      this.shopRows.push({ bg: rowBg, label });
      elements.push(rowBg, swatch, label);
    });

    // Item detail pane on right column
    const detailX = leftEdge + 338;
    const detailBg = this.add
      .rectangle(detailX, topEdge + 126, 246, 144, 0x1b0d10, 0.92)
      .setStrokeStyle(1, 0x9e4733);
    elements.push(detailBg);

    this.shopDetailSwatch = this.add
      .rectangle(detailX - 102, topEdge + 72, 20, 20, 0x35d49a)
      .setStrokeStyle(1.5, 0xfef08a);
    this.shopDetailName = this.add.text(detailX - 84, topEdge + 60, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#fef08a',
      wordWrap: { width: 196 },
    });
    this.shopDetailRegion = this.add.text(detailX - 84, topEdge + 75, '', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#fca5a5',
    });

    this.shopDetailBadge = this.add.text(
      detailX - 112,
      topEdge + 92,
      ID_TEXT.npcs.pixiu.shop.comingSoonBadge,
      {
        fontFamily: 'monospace',
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#0f172a',
        backgroundColor: '#f4c95d',
        padding: { x: 4, y: 1 },
      },
    );

    this.shopDetailProgress = this.add.text(detailX - 112, topEdge + 108, '', {
      fontFamily: 'monospace',
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#5eead4',
    });

    this.shopDetailDesc = this.add.text(detailX - 112, topEdge + 122, '', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#f4f7ec',
      wordWrap: { width: 224 },
      lineSpacing: 2,
    });

    this.shopDetailNote = this.add.text(detailX - 112, topEdge + 158, '', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#fcd34d',
      wordWrap: { width: 224 },
      lineSpacing: 2,
    });

    elements.push(
      this.shopDetailSwatch,
      this.shopDetailName,
      this.shopDetailRegion,
      this.shopDetailBadge,
      this.shopDetailProgress,
      this.shopDetailDesc,
      this.shopDetailNote,
    );

    // Bottom hint & Close button
    const hintText = this.add
      .text(leftEdge + 14, topEdge + panelH - 18, ID_TEXT.npcs.pixiu.shop.controlsHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#e6c2a8',
      })
      .setOrigin(0, 0.5);

    const closeBtnBg = this.add
      .rectangle(leftEdge + panelW - 72, topEdge + panelH - 22, 120, 24, 0x8f1d1d)
      .setStrokeStyle(1.5, 0xf4c95d)
      .setInteractive({ useHandCursor: true });
    const closeBtnText = this.add
      .text(
        leftEdge + panelW - 72,
        topEdge + panelH - 22,
        ID_TEXT.npcs.pixiu.shop.closeButton,
        {
          fontFamily: 'monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#ffffff',
        },
      )
      .setOrigin(0.5);

    closeBtnBg.on('pointerover', () => closeBtnBg.setFillStyle(0xb92b27));
    closeBtnBg.on('pointerout', () => closeBtnBg.setFillStyle(0x8f1d1d));
    closeBtnBg.on('pointerdown', () => this.closePixiuShop());

    elements.push(hintText, closeBtnBg, closeBtnText);

    this.shopContainer = this.add
      .container(0, 0, elements)
      .setScrollFactor(0)
      .setDepth(5100)
      .setVisible(false);
  }

  private openPixiuShop(): void {
    this.dialogueContainer.setVisible(false);
    this.encyclopediaContainer.setVisible(false);
    this.fastTravelContainer.setVisible(false);
    this.interactPrompt.setVisible(false);
    this.uiMode = 'shop';
    this.uiCooldownUntil = this.time.now + 140;
    this.shopSelectedIndex = 0;
    this.shopContainer.setVisible(true);
    this.renderPixiuShop();
  }

  private closePixiuShop(): void {
    this.shopContainer.setVisible(false);
    this.uiMode = 'none';
    this.uiCooldownUntil = this.time.now + 150;
  }

  private renderPixiuShop(): void {
    const store = getProgressStore(this);
    const counts = store.getCollectibleCounts();
    const collectedIds = store.getCollectedItems();
    const items = ID_TEXT.npcs.pixiu.shop.items;
    const active = items[this.shopSelectedIndex] ?? items[0];
    const regionProg = getRegionCollectibleProgress(active.regionId, collectedIds);
    const remainingInRegion =
      regionProg.coinsTotal -
      regionProg.coinsFound +
      (regionProg.scrollsTotal - regionProg.scrollsFound);

    this.shopCollectibleHeader.setText(
      ID_TEXT.npcs.pixiu.shop.collectibleHeader(
        counts.coins,
        counts.maxCoins,
        counts.scrolls,
        counts.maxScrolls,
      ),
    );

    this.shopRows.forEach((row, idx) => {
      const selected = idx === this.shopSelectedIndex;
      const itemProg = getRegionCollectibleProgress(items[idx].regionId, collectedIds);
      const prefix = itemProg.allCollected ? '★ ' : '';
      row.bg.setFillStyle(selected ? 0x6b2525 : 0x3b1d22);
      row.bg.setStrokeStyle(selected ? 2 : 1, selected ? 0xf4c95d : 0x7c3a3a);
      row.label
        .setText(`${prefix}${items[idx].name}`)
        .setColor(selected ? '#fffbeb' : itemProg.allCollected ? '#fde68a' : '#d6c3b8');
    });

    this.shopDetailSwatch.setFillStyle(
      Phaser.Display.Color.HexStringToColor(active.swatchHex).color,
    );
    this.shopDetailName.setText(active.name);
    this.shopDetailRegion.setText(active.regionTag);

    if (regionProg.allCollected) {
      this.shopDetailBadge
        .setText(ID_TEXT.npcs.pixiu.shop.collectorReadyBadge)
        .setBackgroundColor('#34d399')
        .setColor('#052e16');
    } else {
      this.shopDetailBadge
        .setText(ID_TEXT.npcs.pixiu.shop.comingSoonBadge)
        .setBackgroundColor('#f4c95d')
        .setColor('#0f172a');
    }

    this.shopDetailProgress.setText(
      ID_TEXT.npcs.pixiu.shop.regionProgressLine(
        regionProg.coinsFound,
        regionProg.coinsTotal,
        regionProg.scrollsFound,
        regionProg.scrollsTotal,
      ),
    );
    this.shopDetailDesc.setText(active.description);
    this.shopDetailNote.setText(
      regionProg.allCollected
        ? ID_TEXT.npcs.pixiu.shop.collectorCompleteNote(active.regionTag)
        : counts.total > 0
          ? ID_TEXT.npcs.pixiu.shop.collectorProgressNote(active.regionTag, remainingInRegion)
          : active.merchantNote,
    );
  }

  private handleShopKeyboard(): void {
    const total = ID_TEXT.npcs.pixiu.shop.items.length;

    if (
      Phaser.Input.Keyboard.JustDown(this.escapeKey) ||
      Phaser.Input.Keyboard.JustDown(this.interactKeys[1])
    ) {
      this.closePixiuShop();
      return;
    }

    if (this.wasUpJustPressed()) {
      this.shopSelectedIndex = (this.shopSelectedIndex - 1 + total) % total;
      this.renderPixiuShop();
    } else if (this.wasDownJustPressed()) {
      this.shopSelectedIndex = (this.shopSelectedIndex + 1) % total;
      this.renderPixiuShop();
    }
  }

  // =========================================================================
  // Baize Encyclopedia Topic Selector UI
  // =========================================================================

  private createBaizeEncyclopediaUi(): void {
    const panelX = 372;
    const panelY = 200;
    const panelW = 476;
    const panelH = 228;
    const leftEdge = panelX - panelW / 2;
    const topEdge = panelY - panelH / 2;

    const elements: Phaser.GameObjects.GameObject[] = [];

    const bg = createPixelPanelGraphics(
      this,
      panelX,
      panelY,
      panelW,
      panelH,
      'gold',
      { alpha: 0.96, withRollers: true },
    );
    elements.push(bg);

    const portraitFrame = this.add
      .rectangle(leftEdge + 36, topEdge + 38, 48, 48, 0x3d321c)
      .setStrokeStyle(1.5, 0xf4c95d);
    const portrait = this.add
      .image(leftEdge + 36, topEdge + 38, TEXTURE_KEYS.BAIZE)
      .setScale(1.25);

    const titleText = this.add.text(
      leftEdge + 70,
      topEdge + 14,
      ID_TEXT.npcs.baize.menuTitle,
      {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fde68a',
      },
    );

    const greetingText = this.add.text(
      leftEdge + 70,
      topEdge + 32,
      ID_TEXT.npcs.baize.menuGreeting,
      {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#f7f3e3',
        wordWrap: { width: 388 },
        lineSpacing: 2,
      },
    );

    elements.push(portraitFrame, portrait, titleText, greetingText);

    // 3 Encyclopedia topic buttons + 1 Close button
    this.encyclopediaRows = [];
    const topics = ID_TEXT.npcs.baize.topics;
    const optionCount = topics.length + 1;

    for (let idx = 0; idx < optionCount; idx += 1) {
      const isCloseRow = idx === topics.length;
      const rowY = topEdge + 92 + idx * 30;
      const labelStr = isCloseRow
        ? ID_TEXT.npcs.baize.closeLabel
        : `${idx + 1}. ${topics[idx].title}`;

      const rowBg = this.add
        .rectangle(panelX, rowY, panelW - 36, 24, 0x382e1c)
        .setStrokeStyle(1, 0x7a6539)
        .setInteractive({ useHandCursor: true });

      const label = this.add
        .text(leftEdge + 30, rowY, labelStr, {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: '#f7f3e3',
        })
        .setOrigin(0, 0.5);

      rowBg.on('pointerover', () => {
        this.encyclopediaSelectedIndex = idx;
        this.renderBaizeEncyclopedia();
      });
      rowBg.on('pointerdown', () => {
        this.encyclopediaSelectedIndex = idx;
        this.activateEncyclopediaSelection();
      });

      this.encyclopediaRows.push({ bg: rowBg, label });
      elements.push(rowBg, label);
    }

    const hint = this.add
      .text(panelX, topEdge + panelH - 14, ID_TEXT.npcs.baize.menuControlsHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#e5d5b0',
      })
      .setOrigin(0.5);
    elements.push(hint);

    this.encyclopediaContainer = this.add
      .container(0, 0, elements)
      .setScrollFactor(0)
      .setDepth(5100)
      .setVisible(false);
  }

  private openBaizeEncyclopedia(selectedIndex = 0): void {
    this.dialogueContainer.setVisible(false);
    this.shopContainer.setVisible(false);
    this.fastTravelContainer.setVisible(false);
    this.interactPrompt.setVisible(false);
    this.uiMode = 'encyclopedia';
    this.uiCooldownUntil = this.time.now + 130;
    this.encyclopediaSelectedIndex = selectedIndex;
    this.encyclopediaContainer.setVisible(true);
    this.renderBaizeEncyclopedia();
  }

  private closeBaizeEncyclopedia(): void {
    this.encyclopediaContainer.setVisible(false);
    this.uiMode = 'none';
    this.uiCooldownUntil = this.time.now + 150;
  }

  private renderBaizeEncyclopedia(): void {
    this.encyclopediaRows.forEach((row, idx) => {
      const selected = idx === this.encyclopediaSelectedIndex;
      row.bg.setFillStyle(selected ? 0x5c4823 : 0x382e1c);
      row.bg.setStrokeStyle(selected ? 2 : 1, selected ? 0xfef08a : 0x7a6539);
      row.label.setColor(selected ? '#fffbeb' : '#d6c9aa');
    });
  }

  private activateEncyclopediaSelection(): void {
    const topics = ID_TEXT.npcs.baize.topics;
    if (this.encyclopediaSelectedIndex >= topics.length) {
      this.closeBaizeEncyclopedia();
      return;
    }

    const chosenIndex = this.encyclopediaSelectedIndex;
    const topic = topics[chosenIndex];
    const palette = REGION_DEFINITIONS.qilin.palette;

    this.openDialogue({
      speakerName: `${ID_TEXT.npcs.baize.shortLabel} — ${topic.title}`,
      portraitKey: TEXTURE_KEYS.BAIZE,
      accentHex: palette.accentText,
      borderColor: palette.borderColor,
      lines: topic.lines,
      onClose: () => {
        this.openBaizeEncyclopedia(chosenIndex);
      },
    });
  }

  private handleEncyclopediaKeyboard(allowConfirm: boolean): void {
    const total = ID_TEXT.npcs.baize.topics.length + 1;

    if (Phaser.Input.Keyboard.JustDown(this.escapeKey)) {
      this.closeBaizeEncyclopedia();
      return;
    }

    if (this.wasUpJustPressed()) {
      this.encyclopediaSelectedIndex =
        (this.encyclopediaSelectedIndex - 1 + total) % total;
      this.renderBaizeEncyclopedia();
    } else if (this.wasDownJustPressed()) {
      this.encyclopediaSelectedIndex = (this.encyclopediaSelectedIndex + 1) % total;
      this.renderBaizeEncyclopedia();
    } else if (allowConfirm && this.wasInteractJustPressed()) {
      this.activateEncyclopediaSelection();
    }
  }

  // =========================================================================
  // Shishi Fast Travel Gate Selector UI
  // =========================================================================

  private createFastTravelUi(): void {
    const panelX = 372;
    const panelY = 206;
    const panelW = 468;
    const panelH = 242;
    const leftEdge = panelX - panelW / 2;
    const topEdge = panelY - panelH / 2;

    const elements: Phaser.GameObjects.GameObject[] = [];

    const bg = createPixelPanelGraphics(
      this,
      panelX,
      panelY,
      panelW,
      panelH,
      'jade',
      { alpha: 0.96, withRollers: true },
    );
    elements.push(bg);

    const icon = this.add
      .image(leftEdge + 28, topEdge + 28, TEXTURE_KEYS.ICON_WARP)
      .setScale(1.8);
    const title = this.add.text(
      leftEdge + 50,
      topEdge + 12,
      ID_TEXT.npcs.shishiFastTravel.panelTitle,
      {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fde68a',
      },
    );
    const subtitle = this.add.text(
      leftEdge + 50,
      topEdge + 28,
      ID_TEXT.npcs.shishiFastTravel.panelSubtitle,
      {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#cbd5e1',
        wordWrap: { width: 400 },
      },
    );
    elements.push(icon, title, subtitle);

    this.fastTravelRows = [];
    REGION_ORDER.forEach((regionId, idx) => {
      const rowY = topEdge + 72 + idx * 29;
      const palette = REGION_DEFINITIONS[regionId].palette;

      const rowBg = this.add
        .rectangle(panelX, rowY, panelW - 32, 24, 0x17333d)
        .setStrokeStyle(1, 0x3b636e)
        .setInteractive({ useHandCursor: true });

      const dot = this.add
        .rectangle(leftEdge + 28, rowY, 8, 8, palette.accentColor)
        .setStrokeStyle(1, 0xffffff);

      const label = this.add
        .text(
          leftEdge + 40,
          rowY,
          ID_TEXT.npcs.shishiFastTravel.gateLabel(ID_TEXT.regions[regionId].name),
          {
            fontFamily: 'monospace',
            fontSize: '10px',
            fontStyle: 'bold',
            color: '#f8fafc',
          },
        )
        .setOrigin(0, 0.5);

      const statusText = this.add
        .text(leftEdge + panelW - 24, rowY, '', {
          fontFamily: 'monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#5eead4',
        })
        .setOrigin(1, 0.5);

      rowBg.on('pointerover', () => {
        this.fastTravelSelectedIndex = idx;
        this.renderFastTravelUi();
      });
      rowBg.on('pointerdown', () => {
        this.fastTravelSelectedIndex = idx;
        this.activateFastTravelSelection();
      });

      this.fastTravelRows.push({ bg: rowBg, label, statusText });
      elements.push(rowBg, dot, label, statusText);
    });

    // Close row below the 4 region gates
    const closeIdx = REGION_ORDER.length;
    const closeRowY = topEdge + 72 + closeIdx * 29;
    const closeBg = this.add
      .rectangle(panelX, closeRowY, panelW - 32, 24, 0x1c313b)
      .setStrokeStyle(1, 0x4b7780)
      .setInteractive({ useHandCursor: true });
    const closeLabel = this.add
      .text(panelX, closeRowY, ID_TEXT.npcs.shishiFastTravel.closeLabel, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#e2e8f0',
      })
      .setOrigin(0.5);

    closeBg.on('pointerover', () => {
      this.fastTravelSelectedIndex = closeIdx;
      this.renderFastTravelUi();
    });
    closeBg.on('pointerdown', () => {
      this.closeFastTravelUi();
    });

    this.fastTravelCloseRow = { bg: closeBg, label: closeLabel };
    elements.push(closeBg, closeLabel);

    this.fastTravelHintText = this.add
      .text(panelX, topEdge + panelH - 14, ID_TEXT.npcs.shishiFastTravel.controlsHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#9bc4b8',
      })
      .setOrigin(0.5);
    elements.push(this.fastTravelHintText);

    this.fastTravelContainer = this.add
      .container(0, 0, elements)
      .setScrollFactor(0)
      .setDepth(5100)
      .setVisible(false);
  }

  private openFastTravelUi(originRegion: RegionId): void {
    const store = getProgressStore(this);
    this.fastTravelOriginRegion = originRegion;
    this.fastTravelDestinations = getFastTravelDestinations(
      originRegion,
      store.getVisitedRegions(),
    );

    const firstSelectable = this.fastTravelDestinations.findIndex((d) => d.selectable);
    this.fastTravelSelectedIndex =
      firstSelectable >= 0 ? firstSelectable : REGION_ORDER.length;

    this.dialogueContainer.setVisible(false);
    this.shopContainer.setVisible(false);
    this.encyclopediaContainer.setVisible(false);
    this.interactPrompt.setVisible(false);
    this.uiMode = 'fast_travel';
    this.uiCooldownUntil = this.time.now + 140;
    this.fastTravelHintText.setText(ID_TEXT.npcs.shishiFastTravel.controlsHint);
    this.fastTravelContainer.setVisible(true);
    this.renderFastTravelUi();
  }

  private closeFastTravelUi(): void {
    this.fastTravelContainer.setVisible(false);
    this.uiMode = 'none';
    this.uiCooldownUntil = this.time.now + 150;
  }

  private renderFastTravelUi(): void {
    const ftText = ID_TEXT.npcs.shishiFastTravel;

    this.fastTravelRows.forEach((row, idx) => {
      const dest = this.fastTravelDestinations[idx];
      if (!dest) {
        return;
      }
      const selected = idx === this.fastTravelSelectedIndex;
      if (dest.isCurrent) {
        row.bg.setFillStyle(selected ? 0x26444f : 0x162b33);
        row.bg.setStrokeStyle(selected ? 2 : 1, selected ? 0x94a3b8 : 0x3b636e);
        row.label.setColor('#cbd5e1');
        row.statusText.setText(ftText.currentBadge).setColor('#94a3b8');
      } else if (dest.selectable) {
        row.bg.setFillStyle(selected ? 0x1f5c57 : 0x17363e);
        row.bg.setStrokeStyle(selected ? 2 : 1, selected ? 0xfacc15 : 0x35b89a);
        row.label.setColor(selected ? '#fffbeb' : '#f1f5f9');
        row.statusText.setText(ftText.readyBadge).setColor('#5eead4');
      } else {
        row.bg.setFillStyle(selected ? 0x232530 : 0x141921);
        row.bg.setStrokeStyle(selected ? 1.5 : 1, selected ? 0x64748b : 0x2d3748);
        row.label.setColor('#64748b');
        row.statusText.setText(ftText.lockedBadge).setColor('#94a3b8');
      }
    });

    const closeSelected = this.fastTravelSelectedIndex === REGION_ORDER.length;
    this.fastTravelCloseRow.bg.setFillStyle(closeSelected ? 0x355c66 : 0x1c313b);
    this.fastTravelCloseRow.bg.setStrokeStyle(
      closeSelected ? 2 : 1,
      closeSelected ? 0xfacc15 : 0x4b7780,
    );
    this.fastTravelCloseRow.label.setColor(closeSelected ? '#ffffff' : '#cbd5e1');
  }

  private activateFastTravelSelection(): void {
    if (this.fastTravelSelectedIndex >= REGION_ORDER.length) {
      this.closeFastTravelUi();
      return;
    }

    const dest = this.fastTravelDestinations[this.fastTravelSelectedIndex];
    if (!dest) {
      return;
    }
    if (!dest.unlocked) {
      this.fastTravelHintText
        .setText(ID_TEXT.npcs.shishiFastTravel.lockedHint)
        .setColor('#fca5a5');
      return;
    }
    if (dest.isCurrent) {
      this.closeFastTravelUi();
      return;
    }

    this.performFastTravel(dest);
  }

  private handleFastTravelKeyboard(allowConfirm: boolean): void {
    const total = REGION_ORDER.length + 1;

    if (Phaser.Input.Keyboard.JustDown(this.escapeKey)) {
      this.closeFastTravelUi();
      return;
    }

    if (this.wasUpJustPressed()) {
      this.fastTravelSelectedIndex = (this.fastTravelSelectedIndex - 1 + total) % total;
      this.fastTravelHintText
        .setText(ID_TEXT.npcs.shishiFastTravel.controlsHint)
        .setColor('#9bc4b8');
      this.renderFastTravelUi();
    } else if (this.wasDownJustPressed()) {
      this.fastTravelSelectedIndex = (this.fastTravelSelectedIndex + 1) % total;
      this.fastTravelHintText
        .setText(ID_TEXT.npcs.shishiFastTravel.controlsHint)
        .setColor('#9bc4b8');
      this.renderFastTravelUi();
    } else if (allowConfirm && this.wasInteractJustPressed()) {
      this.activateFastTravelSelection();
    }
  }

  private performFastTravel(dest: FastTravelDestination): void {
    const previousRegion = this.currentRegionId ?? this.fastTravelOriginRegion;
    const targetX = dest.targetTile.col * TILE_SIZE + TILE_SIZE / 2;
    const targetY = dest.targetTile.row * TILE_SIZE + TILE_SIZE / 2;

    this.closeFastTravelUi();
    this.player.setVelocity(0, 0);
    this.player.setPosition(targetX, targetY);
    this.player.setDepth(computeYSortDepth(targetY + 12));
    this.cameras.main.flash(220, 120, 232, 245, false);

    this.currentRegionId = dest.regionId;
    this.registry.set(REGISTRY_KEYS.ACTIVE_REGION, dest.regionId);
    getProgressStore(this).markRegionVisited(dest.regionId);
    this.atmosphere.setRegion(dest.regionId);
    getAudioManager(this).playRegionBgm(dest.regionId);
    getAudioManager(this).playSfx('dash');
    this.emitRegionChanged(dest.regionId, previousRegion, false, true);
    this.emitPlayerPosition(true);
    this.atmosphere.spawnSprintDroplet(targetX, targetY, 0, 0, true);
  }

  // =========================================================================
  // Mini-Game Launchers (All 7 Core Branches: She, Li, Mount Tai, Yu, Yue, Journey, Cuju)
  // =========================================================================

  private acceptArcheryChallenge(): void {
    this.launchMiniGame(SCENE_KEYS.ARCHERY, 'she_archery', SHE_VIRTUE_REWARD);
  }

  private acceptPlayableMiniGame(spot: PlayableMiniGameSpotDefinition): void {
    let targetSceneKey: string;
    switch (spot.id) {
      case 'li_ritual':
        targetSceneKey = SCENE_KEYS.LI_RITUAL;
        break;
      case 'mount_tai_climb':
        targetSceneKey = SCENE_KEYS.MOUNT_TAI;
        break;
      case 'yu_chariot':
        targetSceneKey = SCENE_KEYS.YU_CHARIOT;
        break;
      case 'yue_music':
        targetSceneKey = SCENE_KEYS.YUE_MUSIC;
        break;
      case 'journey_run':
        targetSceneKey = SCENE_KEYS.KONGZI_JOURNEY;
        break;
      case 'cuju_ball':
        targetSceneKey = SCENE_KEYS.CUJU;
        break;
    }
    this.launchMiniGame(targetSceneKey, spot.id, spot.virtueReward);
  }

  private launchMiniGame(
    targetSceneKey: string,
    miniGameId: MiniGameId,
    virtueReward: VirtueId,
  ): void {
    const store = getProgressStore(this);
    const sceneManager = this.game.scene;
    const hadVirtueBefore = store.hasVirtue(virtueReward);
    const returnX = this.player.x;
    const returnY = this.player.y;

    this.closeDialogue();
    this.scene.stop(SCENE_KEYS.HUD);

    const miniGameConfig: MiniGameConfig = {
      miniGameId,
      virtueReward,
      onComplete: (result: MiniGameResult) => {
        const isTwoPlayer = result.mode === '2p';
        if (!isTwoPlayer) {
          store.recordMiniGameResult(result);
        }
        const newlyEarnedVirtue =
          !isTwoPlayer && result.won && result.virtueEarned && !hadVirtueBefore
            ? result.virtueEarned
            : null;
        sceneManager.stop(targetSceneKey);
        sceneManager.start(SCENE_KEYS.ISLAND, {
          playerX: returnX,
          playerY: returnY,
          newlyEarnedVirtue,
        } satisfies IslandSceneData);
      },
    };

    this.scene.start(targetSceneKey, { config: miniGameConfig });
  }

  private acceptBonusMiniGame(spot: BonusMiniGameSpotDefinition): void {
    const targetSceneKey =
      spot.id === 'shu_calligraphy'
        ? SCENE_KEYS.CALLIGRAPHY
        : SCENE_KEYS.MATH_ABACUS;
    this.launchBonusMiniGame(targetSceneKey, spot.id);
  }

  private launchBonusMiniGame(
    targetSceneKey: string,
    bonusId: BonusMiniGameId,
  ): void {
    const store = getProgressStore(this);
    const sceneManager = this.game.scene;
    const hadBadgeBefore = store.hasWonBonusMiniGame(bonusId);
    const returnX = this.player.x;
    const returnY = this.player.y;

    this.closeDialogue();
    this.scene.stop(SCENE_KEYS.HUD);

    const bonusConfig: BonusMiniGameConfig = {
      miniGameId: bonusId,
      virtueReward: null,
      onComplete: (result: MiniGameResult) => {
        store.recordMiniGameResult(result);
        const newlyEarnedBonusBadge =
          result.won && !hadBadgeBefore ? bonusId : null;
        sceneManager.stop(targetSceneKey);
        sceneManager.start(SCENE_KEYS.ISLAND, {
          playerX: returnX,
          playerY: returnY,
          newlyEarnedBonusBadge,
        } satisfies IslandSceneData);
      },
    };

    this.scene.start(targetSceneKey, { config: bonusConfig });
  }
}
