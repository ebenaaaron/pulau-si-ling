import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../game/config.js';
import {
  GAME_EVENTS,
  createCleanIslandStartData,
  getAudioManager,
  getProgressStore,
  resetAllGameProgress,
} from '../game/gameState.js';
import {
  ANIM_KEYS,
  SHEET_KEYS,
  TEXTURE_KEYS,
} from '../game/textures/textureKeys.js';
import { createPixelPanelGraphics, drawPixelPanelFrame } from '../game/ui/pixelUi.js';
import { VIRTUE_DEFINITIONS, VIRTUE_ORDER, type VirtueId } from '../game/virtues.js';
import { ID_TEXT } from '../i18n/id.js';
import { BONUS_MINI_GAME_IDS, MINI_GAME_IDS } from '../minigames/types.js';

interface MenuSceneData {
  readonly resetDone?: boolean;
}

type MenuModalMode = 'none' | 'opening' | 'audio_settings' | 'confirm_reset' | 'info';

interface MenuButtonEntry {
  readonly id: 'play' | 'group_info' | 'audio' | 'reset' | 'info';
  readonly container: Phaser.GameObjects.Container;
  readonly outerBg: Phaser.GameObjects.Rectangle;
  readonly innerBg: Phaser.GameObjects.Rectangle;
  readonly bevelTop: Phaser.GameObjects.Rectangle;
  readonly label: Phaser.GameObjects.Text;
  readonly baseY: number;
  readonly onActivate: () => void;
}

interface CloudActor {
  readonly sprite: Phaser.GameObjects.Image;
  readonly speed: number;
}

interface BirdActor {
  readonly sprite: Phaser.GameObjects.Image;
  readonly speed: number;
  readonly baseY: number;
  readonly phase: number;
  wingTimer: number;
  wingFrame: 0 | 1;
}

interface DriftingLeafActor {
  readonly sprite: Phaser.GameObjects.Image;
  readonly vx: number;
  readonly vy: number;
  readonly phase: number;
  readonly swayAmp: number;
}

const VIRTUE_MEDALLION_KEYS: Readonly<Record<VirtueId, string>> = {
  ren: TEXTURE_KEYS.UI_VIRTUE_REN,
  yi: TEXTURE_KEYS.UI_VIRTUE_YI,
  li: TEXTURE_KEYS.UI_VIRTUE_LI,
  zhi: TEXTURE_KEYS.UI_VIRTUE_ZHI,
  xin: TEXTURE_KEYS.UI_VIRTUE_XIN,
};

export class MenuScene extends Phaser.Scene {
  private resetDone = false;
  private hasProgress = false;
  private modalMode: MenuModalMode = 'none';
  private selectedButtonIndex = 0;
  private confirmSelectedIndex: 0 | 1 = 1; // Default to 'Batal' for safety
  private audioRowIndex = 0; // 0=Mute, 1=BGM, 2=SFX, 3=Test/Close

  private menuButtons: MenuButtonEntry[] = [];
  private clouds: CloudActor[] = [];
  private birds: BirdActor[] = [];
  private driftingLeaves: DriftingLeafActor[] = [];
  private waterSparkles: Phaser.GameObjects.Rectangle[] = [];
  private mascotSprite!: Phaser.GameObjects.Sprite;

  // Audio Settings Modal controls
  private audioModal!: Phaser.GameObjects.Container;
  private audioRowBgs: Phaser.GameObjects.Rectangle[] = [];
  private audioMuteStatusText!: Phaser.GameObjects.Text;
  private audioMuteIcon!: Phaser.GameObjects.Image;
  private bgmBarBlocks: Phaser.GameObjects.Rectangle[] = [];
  private bgmPercentText!: Phaser.GameObjects.Text;
  private sfxBarBlocks: Phaser.GameObjects.Rectangle[] = [];
  private sfxPercentText!: Phaser.GameObjects.Text;

  // Reset Progress Confirmation Modal controls
  private confirmModal!: Phaser.GameObjects.Container;
  private confirmYesBg!: Phaser.GameObjects.Rectangle;
  private confirmYesText!: Phaser.GameObjects.Text;
  private confirmCancelBg!: Phaser.GameObjects.Rectangle;
  private confirmCancelText!: Phaser.GameObjects.Text;

  // Info / Controls Modal
  private infoModal!: Phaser.GameObjects.Container;

  // Opening Text Box (Sambutan & Info Kelompok) Modal + Top-Right Toggle Pill
  private openingModal!: Phaser.GameObjects.Container;
  private groupTogglePillBg!: Phaser.GameObjects.Rectangle;
  private groupTogglePillText!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENE_KEYS.MENU);
  }

  public init(data?: MenuSceneData): void {
    this.resetDone = Boolean(data?.resetDone);
    if (this.sys?.settings) {
      this.sys.settings.data = {};
    }
    this.modalMode = 'none';
    this.selectedButtonIndex = 0;
    this.confirmSelectedIndex = 1;
    this.audioRowIndex = 0;
    this.menuButtons = [];
    this.clouds = [];
    this.birds = [];
    this.driftingLeaves = [];
    this.waterSparkles = [];
    this.audioRowBgs = [];
    this.bgmBarBlocks = [];
    this.sfxBarBlocks = [];
  }

  public create(): void {
    this.cameras.main.roundPixels = true;

    if (this.scene.isActive(SCENE_KEYS.HUD)) {
      this.scene.stop(SCENE_KEYS.HUD);
    }
    this.scene.bringToTop(SCENE_KEYS.MENU);

    const progressStore = getProgressStore(this);
    const audio = getAudioManager(this);
    const progress = progressStore.load();
    this.hasProgress = progressStore.hasSavedProgress();

    // Schedule cozy pentatonic title theme (plays safely once browser audio unlocks)
    audio.playBgm('title');

    this.drawPixelPanorama(
      progress.dragonFormUnlocked && progress.activeForm === 'dragon',
    );
    this.createTitlePlaque(progress.virtues, progress.dragonFormUnlocked);
    this.createBottomWoodButtons();
    this.createGroupInfoTogglePill();
    this.createOpeningWelcomeModal();
    this.createAudioSettingsModal();
    this.createConfirmResetModal();
    this.createInfoControlsModal();
    this.setupKeyboardNavigation();

    // Tampilkan Opening Text Box otomatis sebagai panel sambutan sebelum mulai
    const openingSeen = Boolean(this.registry.get('openingBoxSeen'));
    if (!this.resetDone && !openingSeen) {
      this.openOpeningModal();
    }

    const syncAudioUi = (): void => {
      this.renderAudioModal();
    };
    this.game.events.on(GAME_EVENTS.AUDIO_MUTE_CHANGED, syncAudioUi, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(GAME_EVENTS.AUDIO_MUTE_CHANGED, syncAudioUi, this);
    });
  }

  public update(time: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000;

    // 1. Slow parallax pixel clouds drifting across morning sky
    for (const cloud of this.clouds) {
      cloud.sprite.x += cloud.speed * dt;
      if (cloud.sprite.x > GAME_WIDTH + 48) {
        cloud.sprite.x = -48;
      }
    }

    // 2. Gentle pixel birds gliding across distant mountains with 2-frame wing flap
    for (const bird of this.birds) {
      bird.sprite.x += bird.speed * dt;
      bird.sprite.y = Math.round(bird.baseY + Math.sin(time * 0.0024 + bird.phase) * 4);
      bird.wingTimer += delta;
      if (bird.wingTimer >= 260) {
        bird.wingTimer = 0;
        bird.wingFrame = bird.wingFrame === 0 ? 1 : 0;
        bird.sprite.setTexture(
          bird.wingFrame === 0 ? TEXTURE_KEYS.TITLE_BIRD_0 : TEXTURE_KEYS.TITLE_BIRD_1,
        );
      }
      if (bird.sprite.x > GAME_WIDTH + 20) {
        bird.sprite.x = -20;
      }
    }

    // 3. Soft drifting petals & bamboo leaves
    for (const leaf of this.driftingLeaves) {
      leaf.sprite.x += (leaf.vx + Math.sin(time * 0.0022 + leaf.phase) * leaf.swayAmp) * dt;
      leaf.sprite.y += leaf.vy * dt;
      if (leaf.sprite.x > GAME_WIDTH + 16 || leaf.sprite.y > GAME_HEIGHT + 16) {
        leaf.sprite.x = Phaser.Math.Between(-20, Math.round(GAME_WIDTH * 0.7));
        leaf.sprite.y = Phaser.Math.Between(-18, 40);
      }
    }

    // 4. Water sun-reflection shimmer
    this.waterSparkles.forEach((sparkle, idx) => {
      const shimmer = 0.3 + 0.55 * (0.5 + 0.5 * Math.sin(time * 0.0032 + idx * 1.15));
      sparkle.setAlpha(shimmer);
    });

    // 5. Pixel-snapped gentle hover for animated Xiao Li mascot
    if (this.mascotSprite) {
      this.mascotSprite.y = Math.round(230 + Math.sin(time * 0.0036) * 3);
    }
  }

  // =========================================================================
  // Authentic 16-bit Pixel Art Pulau Si Ling Panorama (Stepped Bands & Sprites)
  // =========================================================================

  private drawPixelPanorama(showDragonMascot: boolean): void {
    const sky = this.add.graphics().setDepth(0);
    // Stepped 16-bit SNES morning sky bands (no smooth anti-aliased gradient)
    const skyBands: readonly { readonly y: number; readonly h: number; readonly color: number }[] = [
      { y: 0, h: 34, color: 0x225a8a },
      { y: 34, h: 34, color: 0x2f719e },
      { y: 68, h: 32, color: 0x4b8eb0 },
      { y: 100, h: 30, color: 0x73adb8 },
      { y: 130, h: 28, color: 0xa9c7ad },
      { y: 158, h: 28, color: 0xdec895 },
      { y: 186, h: 34, color: 0xf2cf8d },
      { y: 220, h: 34, color: 0xf9e3b4 },
    ];
    for (const band of skyBands) {
      sky.fillStyle(band.color, 1);
      sky.fillRect(0, band.y, GAME_WIDTH, band.h);
    }

    // Pixel-art rising morning sun behind Kuil-Akademi summit
    this.add.image(GAME_WIDTH / 2, 174, TEXTURE_KEYS.TITLE_SUN).setDepth(1);

    // Drifting pixel clouds (integer scale 1 for razor-sharp pixels)
    const cloudConfigs = [
      { x: 66, y: 42, alpha: 0.86, speed: 6.5 },
      { x: 236, y: 28, alpha: 0.78, speed: 5.0 },
      { x: 472, y: 44, alpha: 0.88, speed: 8.0 },
      { x: 584, y: 92, alpha: 0.82, speed: 10.5 },
      { x: 126, y: 100, alpha: 0.84, speed: 11.5 },
    ];
    for (const cfg of cloudConfigs) {
      const sprite = this.add
        .image(cfg.x, cfg.y, TEXTURE_KEYS.TITLE_CLOUD)
        .setAlpha(cfg.alpha)
        .setDepth(2);
      this.clouds.push({ sprite, speed: cfg.speed });
    }

    // Stepped 16-bit distant jade-blue mountain silhouette (drawn in 4px pixel columns)
    const farMountains = this.add.graphics().setDepth(3);
    const sampleMountainY = (x: number): number => {
      const anchors: readonly [number, number][] = [
        [0, 198],
        [68, 162],
        [144, 192],
        [232, 150],
        [320, 126],
        [408, 152],
        [496, 178],
        [576, 154],
        [GAME_WIDTH, 184],
      ];
      for (let i = 0; i < anchors.length - 1; i += 1) {
        const [x0, y0] = anchors[i];
        const [x1, y1] = anchors[i + 1];
        if (x >= x0 && x <= x1) {
          const t = (x - x0) / Math.max(1, x1 - x0);
          return Math.round((y0 + (y1 - y0) * t) / 2) * 2;
        }
      }
      return 190;
    };

    for (let x = 0; x < GAME_WIDTH; x += 4) {
      const topY = sampleMountainY(x);
      farMountains.fillStyle(0x427080, 1);
      farMountains.fillRect(x, topY, 4, 248 - topY);
      // Sunlit left-facing ridge highlight
      const nextY = sampleMountainY(x + 4);
      if (nextY < topY) {
        farMountains.fillStyle(0x6c9da8, 1);
        farMountains.fillRect(x, topY, 4, Math.min(26, 248 - topY));
      } else {
        farMountains.fillStyle(0x345b69, 1);
        farMountains.fillRect(x, topY + 2, 4, 4);
      }
    }

    // Pixel-art Kuil-Akademi & Dragon Gate crest perched cleanly atop the central peak
    this.add.image(GAME_WIDTH / 2, 134, TEXTURE_KEYS.TITLE_TEMPLE_CREST).setDepth(4);

    // Stepped 16-bit rolling jade mid-hills
    const midHills = this.add.graphics().setDepth(5);
    for (let x = 0; x < GAME_WIDTH; x += 4) {
      const leftH = Math.max(0, Math.round(Math.cos(((x - 86) / 185) * (Math.PI / 2)) * 54));
      const rightH = Math.max(0, Math.round(Math.cos(((x - 554) / 190) * (Math.PI / 2)) * 58));
      const midL = Math.max(0, Math.round(Math.cos(((x - 216) / 145) * (Math.PI / 2)) * 34));
      const midR = Math.max(0, Math.round(Math.cos(((x - 428) / 150) * (Math.PI / 2)) * 36));
      const backHillY = 250 - Math.max(leftH, rightH);
      const frontHillY = 252 - Math.max(midL, midR);

      if (backHillY < 250) {
        midHills.fillStyle(0x28634d, 1);
        midHills.fillRect(x, backHillY, 4, 250 - backHillY);
        midHills.fillStyle(0x368062, 1);
        midHills.fillRect(x, backHillY, 4, 4);
      }
      if (frontHillY < 252) {
        midHills.fillStyle(0x327a5b, 1);
        midHills.fillRect(x, frontHillY, 4, 252 - frontHillY);
        midHills.fillStyle(0x479c76, 1);
        midHills.fillRect(x, frontHillY, 4, 3);
      }
    }

    // Pixel-art foreground flora & village landmark sprites
    this.add.image(28, 212, TEXTURE_KEYS.TITLE_BAMBOO_CLUSTER).setDepth(6);
    this.add.image(70, 218, TEXTURE_KEYS.TITLE_BAMBOO_CLUSTER).setDepth(6);
    this.add.image(108, 224, TEXTURE_KEYS.TITLE_BAMBOO_CLUSTER).setFlipX(true).setDepth(6);
    this.add.image(158, 212, TEXTURE_KEYS.TITLE_COTTAGE_MINI).setDepth(6);

    this.add.image(518, 206, TEXTURE_KEYS.TITLE_GINKGO_TREE).setDepth(6);
    this.add.image(556, 200, TEXTURE_KEYS.TITLE_BLOSSOM_TREE).setDepth(6);
    this.add.image(596, 208, TEXTURE_KEYS.TITLE_GINKGO_TREE).setFlipX(true).setDepth(6);
    this.add.image(622, 198, TEXTURE_KEYS.TITLE_BLOSSOM_TREE).setDepth(6);

    // Stepped 16-bit shimmering Si Ling bay foreground
    const water = this.add.graphics().setDepth(7);
    const waterBands: readonly { readonly y: number; readonly h: number; readonly color: number }[] = [
      { y: 250, h: 3, color: 0xc9b487 }, // Sandy shoreline
      { y: 253, h: 16, color: 0x2686a3 },
      { y: 269, h: 20, color: 0x1e718c },
      { y: 289, h: 26, color: 0x185c75 },
      { y: 315, h: 45, color: 0x114559 },
    ];
    for (const band of waterBands) {
      water.fillStyle(band.color, 1);
      water.fillRect(0, band.y, GAME_WIDTH, band.h);
    }

    // Stepped pixel shore banks on far left & right
    water.fillStyle(0x215943, 1);
    water.fillRect(0, 248, 86, 12);
    water.fillRect(0, 260, 56, 8);
    water.fillRect(GAME_WIDTH - 90, 248, 90, 12);
    water.fillRect(GAME_WIDTH - 58, 260, 58, 8);
    water.fillStyle(0x368062, 1);
    water.fillRect(0, 248, 84, 3);
    water.fillRect(GAME_WIDTH - 88, 248, 88, 3);

    // Animated golden water reflections below the rising sun
    const sparkleSpecs = [
      { x: GAME_WIDTH / 2, y: 260, w: 68 },
      { x: GAME_WIDTH / 2 - 4, y: 268, w: 48 },
      { x: GAME_WIDTH / 2 + 6, y: 276, w: 36 },
      { x: 118, y: 266, w: 26 },
      { x: 518, y: 268, w: 30 },
      { x: 208, y: 282, w: 22 },
      { x: 446, y: 284, w: 24 },
    ];
    for (const sp of sparkleSpecs) {
      const bar = this.add.rectangle(sp.x, sp.y, sp.w, 2, 0xfef3c7, 0.55).setDepth(8);
      this.waterSparkles.push(bar);
    }

    // Gliding 2-frame pixel birds across upper sky
    const birdSpecs = [
      { x: 96, y: 118, speed: 18, phase: 0 },
      { x: 118, y: 126, speed: 17.5, phase: 1.4 },
      { x: 460, y: 108, speed: 14.5, phase: 2.8 },
    ];
    for (const bs of birdSpecs) {
      const sprite = this.add
        .image(bs.x, bs.y, TEXTURE_KEYS.TITLE_BIRD_0)
        .setAlpha(0.84)
        .setDepth(5);
      this.birds.push({
        sprite,
        speed: bs.speed,
        baseY: bs.y,
        phase: bs.phase,
        wingTimer: Phaser.Math.Between(0, 220),
        wingFrame: 0,
      });
    }

    // Floating pixel petals & bamboo leaves
    for (let i = 0; i < 10; i += 1) {
      const texKey = i % 2 === 0 ? TEXTURE_KEYS.PARTICLE_PETAL : TEXTURE_KEYS.LEAF;
      const sprite = this.add
        .image(
          Phaser.Math.Between(0, GAME_WIDTH),
          Phaser.Math.Between(10, GAME_HEIGHT - 56),
          texKey,
        )
        .setAlpha(0.75)
        .setDepth(9);
      this.driftingLeaves.push({
        sprite,
        vx: Phaser.Math.FloatBetween(10, 20),
        vy: Phaser.Math.FloatBetween(7, 15),
        phase: i * 0.7,
        swayAmp: Phaser.Math.FloatBetween(8, 15),
      });
    }

    // Animated Xiao Li mascot floating peacefully above the bay at crisp integer 2x pixel scale!
    const sheetKey = showDragonMascot ? SHEET_KEYS.XIAO_LI_DRAGON : SHEET_KEYS.XIAO_LI_KOI;
    const animKey = showDragonMascot
      ? ANIM_KEYS.XIAO_LI_DRAGON_IDLE_SIDE
      : ANIM_KEYS.XIAO_LI_KOI_IDLE_SIDE;

    this.mascotSprite = this.add
      .sprite(GAME_WIDTH / 2, 230, sheetKey, 0)
      .setScale(2)
      .setDepth(10);
    if (this.anims.exists(animKey)) {
      this.mascotSprite.play(animKey);
    }
  }

  // =========================================================================
  // Ornate 16-bit Wooden Scroll Title Plaque & Virtue Progress Ribbon
  // =========================================================================

  private createTitlePlaque(
    earnedVirtues: readonly VirtueId[],
    dragonFormUnlocked: boolean,
  ): void {
    const cx = GAME_WIDTH / 2;
    const cy = 58;
    const plaqueW = 366;
    const plaqueH = 72;

    createPixelPanelGraphics(this, cx, cy, plaqueW, plaqueH, 'wood', {
      withRollers: true,
      withShadow: true,
    }).setDepth(13);

    this.add
      .text(cx, cy - 13, ID_TEXT.gameTitle, {
        fontFamily: 'monospace',
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#fffbeb',
        stroke: '#361907',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(16);

    this.add
      .text(cx, cy + 15, ID_TEXT.gameSubtitle, {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fde68a',
        stroke: '#361907',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(16);

    // Compact saved-progress ribbon with crisp 16-bit Wu Chang mini-medallions
    if (this.hasProgress) {
      const store = getProgressStore(this);
      const secrets = store.getSecretCounts();
      const stripY = 112;

      createPixelPanelGraphics(this, cx, stripY, 396, 26, 'scroll', {
        alpha: 0.92,
        withShadow: false,
      }).setDepth(14);

      const startX = cx - 166;
      VIRTUE_ORDER.forEach((virtueId, idx) => {
        const def = VIRTUE_DEFINITIONS[virtueId];
        const earned = earnedVirtues.includes(virtueId);
        const vx = startX + idx * 28;
        this.add
          .image(vx, stripY, earned ? VIRTUE_MEDALLION_KEYS[virtueId] : TEXTURE_KEYS.UI_VIRTUE_LOCKED)
          .setDisplaySize(24, 16)
          .setDepth(15);
        this.add
          .text(vx, stripY, def.hanzi, {
            fontFamily: 'monospace',
            fontSize: '9px',
            fontStyle: 'bold',
            color: earned ? '#091f24' : '#6c8b94',
          })
          .setOrigin(0.5)
          .setDepth(16);
      });

      const statusBits = [
        `${earnedVirtues.length}/${VIRTUE_ORDER.length}`,
        ID_TEXT.hud.secretsCounter(secrets.discovered, secrets.total),
      ];
      if (dragonFormUnlocked) {
        statusBits.push(ID_TEXT.menu.dragonFormBadge);
      }
      this.add
        .text(cx - 28, stripY, statusBits.join(' • '), {
          fontFamily: 'monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: dragonFormUnlocked ? '#fef08a' : '#f5e6ca',
        })
        .setOrigin(0, 0.5)
        .setDepth(16);
    } else if (this.resetDone) {
      createPixelPanelGraphics(this, cx, 112, 286, 24, 'wood', {
        alpha: 0.94,
        withShadow: false,
      }).setDepth(14);
      this.add
        .text(cx, 112, ID_TEXT.menu.resetConfirmNote, {
          fontFamily: 'monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#fef08a',
        })
        .setOrigin(0.5)
        .setDepth(15);
    }
  }

  // =========================================================================
  // 16-bit Carved Wooden Menu Buttons: Mulai/Lanjutkan, Pengaturan Audio, Reset Progres, Info
  // =========================================================================

  private createBottomWoodButtons(): void {
    const audio = getAudioManager(this);
    const btnY = 302;
    const btnH = 36;

    const specs: readonly {
      id: MenuButtonEntry['id'];
      label: string;
      width: number;
      onActivate: () => void;
    }[] = [
      {
        id: 'play',
        label: this.hasProgress ? ID_TEXT.menu.continueShort : ID_TEXT.menu.startShort,
        width: 102,
        onActivate: () => this.launchIsland(),
      },
      {
        id: 'group_info',
        label: ID_TEXT.menu.groupInfoButton,
        width: 122,
        onActivate: () => this.toggleOpeningModal(),
      },
      {
        id: 'audio',
        label: ID_TEXT.menu.audioSettingsButton,
        width: 132,
        onActivate: () => this.openAudioSettingsModal(),
      },
      {
        id: 'reset',
        label: ID_TEXT.menu.resetProgressButton,
        width: 112,
        onActivate: () => this.openConfirmResetModal(),
      },
      {
        id: 'info',
        label: ID_TEXT.menu.infoControlsButton,
        width: 112,
        onActivate: () => this.openInfoModal(),
      },
    ];

    const gap = 8;
    const totalW =
      specs.reduce((sum, item) => sum + item.width, 0) + gap * (specs.length - 1);
    let cursorX = Math.round((GAME_WIDTH - totalW) / 2);

    this.menuButtons = [];
    specs.forEach((spec, idx) => {
      const cx = Math.round(cursorX + spec.width / 2);
      cursorX += spec.width + gap;

      const shadow = this.add.rectangle(2, 3, spec.width, btnH, 0x0b161f, 0.58);
      const outerBg = this.add
        .rectangle(0, 0, spec.width, btnH, 0x4f2810)
        .setStrokeStyle(2, 0x241106)
        .setInteractive({ useHandCursor: true });
      const innerBg = this.add
        .rectangle(0, 0, spec.width - 8, btnH - 8, 0x874c24)
        .setStrokeStyle(1.5, 0xdca454);
      const bevelTop = this.add.rectangle(0, -(btnH - 12) / 2, spec.width - 12, 2, 0xe8b968, 0.6);

      const label = this.add
        .text(0, 0, spec.label, {
          fontFamily: 'monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#fffbeb',
          stroke: '#361907',
          strokeThickness: 2,
        })
        .setOrigin(0.5);

      const container = this.add
        .container(cx, btnY, [shadow, outerBg, innerBg, bevelTop, label])
        .setDepth(20);

      outerBg.on('pointerover', () => {
        if (this.modalMode !== 'none') {
          return;
        }
        if (this.selectedButtonIndex !== idx) {
          this.selectedButtonIndex = idx;
          audio.playSfx('menu_hover');
          this.renderButtonHighlight();
        }
      });

      outerBg.on('pointerdown', () => {
        if (this.modalMode !== 'none') {
          return;
        }
        audio.unlock();
        this.selectedButtonIndex = idx;
        this.renderButtonHighlight();
        audio.playSfx('menu_click');
        spec.onActivate();
      });

      this.menuButtons.push({
        id: spec.id,
        container,
        outerBg,
        innerBg,
        bevelTop,
        label,
        baseY: btnY,
        onActivate: spec.onActivate,
      });
    });

    this.selectedButtonIndex = 0;
    this.renderButtonHighlight();

    // Compact bottom navigation hint bar
    this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 14, 496, 18, 0x102530, 0.88)
      .setStrokeStyle(1, 0x8f6b40)
      .setDepth(18);
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 14, ID_TEXT.menu.menuNavHint, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#f5e6ca',
      })
      .setOrigin(0.5)
      .setDepth(19);
  }

  private renderButtonHighlight(): void {
    this.menuButtons.forEach((btn, idx) => {
      const selected = idx === this.selectedButtonIndex && this.modalMode === 'none';
      btn.container.setY(selected ? btn.baseY - 2 : btn.baseY);
      btn.outerBg.setStrokeStyle(2, selected ? 0xfef08a : 0x241106);
      const isPrimaryPlay = btn.id === 'play';
      const fillCol = isPrimaryPlay
        ? selected
          ? 0x2a9474
          : 0x1f6e57
        : selected
          ? 0xa86430
          : 0x824820;
      btn.innerBg
        .setFillStyle(fillCol)
        .setStrokeStyle(selected ? 2 : 1.5, selected ? 0xfde047 : 0xdca454);
      btn.bevelTop.setAlpha(selected ? 0.9 : 0.45);
      btn.label.setColor(selected ? '#ffffff' : '#f5e6ca');
    });
  }

  // =========================================================================
  // Opening Text Box (Sambutan & Info Kelompok) + Tombol Buka-Tutup
  // =========================================================================

  private createGroupInfoTogglePill(): void {
    const audio = getAudioManager(this);
    // Digeser turun & masuk ke dalam batas layar agar tombol "× Tutup Info" tampil utuh tidak terpotong
    const pillX = GAME_WIDTH - 70;
    const pillY = 26;

    this.groupTogglePillBg = this.add
      .rectangle(pillX, pillY, 112, 22, 0x163842, 0.94)
      .setStrokeStyle(1.5, 0xf4c95d)
      .setDepth(9100)
      .setInteractive({ useHandCursor: true });

    this.groupTogglePillText = this.add
      .text(pillX, pillY, `✦ ${ID_TEXT.menu.groupInfoButton}`, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(0.5)
      .setDepth(9101);

    this.groupTogglePillBg.on('pointerover', () => {
      this.groupTogglePillBg.setFillStyle(0x215261, 0.98);
    });
    this.groupTogglePillBg.on('pointerout', () => {
      this.syncGroupTogglePillUi();
    });
    this.groupTogglePillBg.on('pointerdown', () => {
      audio.unlock();
      audio.playSfx('menu_click');
      this.toggleOpeningModal();
    });
  }

  private syncGroupTogglePillUi(): void {
    if (!this.groupTogglePillBg || !this.groupTogglePillText) {
      return;
    }
    const isOpen = this.modalMode === 'opening';
    this.groupTogglePillBg
      .setFillStyle(isOpen ? 0x6b2f12 : 0x163842, 0.96)
      .setStrokeStyle(1.5, isOpen ? 0xfef08a : 0xf4c95d);
    this.groupTogglePillText.setText(
      isOpen ? ID_TEXT.menu.openingBox.closePillLabel : `✦ ${ID_TEXT.menu.groupInfoButton}`,
    );
  }

  private createOpeningWelcomeModal(): void {
    const cx = GAME_WIDTH / 2;
    const cy = 192;
    const panelW = 556;
    const panelH = 266;
    const leftEdge = cx - panelW / 2;
    const topEdge = cy - panelH / 2;
    const boxText = ID_TEXT.menu.openingBox;

    const elements: Phaser.GameObjects.GameObject[] = [];

    const dimmer = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x050b10, 0.8)
      .setInteractive();
    const frame = createPixelPanelGraphics(this, cx, cy, panelW, panelH, 'scroll', {
      alpha: 0.99,
      withRollers: true,
      withShadow: true,
    });
    elements.push(dimmer, frame);

    const icon = this.add
      .image(leftEdge + 28, topEdge + 26, TEXTURE_KEYS.XIAO_LI)
      .setScale(0.95);
    const title = this.add
      .text(cx + 8, topEdge + 19, boxText.title, {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fef08a',
        stroke: '#2b1406',
        strokeThickness: 3,
      })
      .setOrigin(0.5);
    const subtitle = this.add
      .text(cx + 8, topEdge + 37, boxText.subtitle, {
        fontFamily: 'monospace',
        fontSize: '9.5px',
        fontStyle: 'bold',
        color: '#5eead4',
      })
      .setOrigin(0.5);
    elements.push(icon, title, subtitle);

    // Penjelasan singkat permainan (Khonghucu, abad ke-6 SM, Guru Kongzi, Xiao Li, Liu Yi, Wu Chang)
    const descBox = this.add
      .rectangle(cx, topEdge + 100, panelW - 36, 96, 0x0f222b, 0.96)
      .setStrokeStyle(1.5, 0x35b89a);
    const descHeading = this.add.text(leftEdge + 28, topEdge + 57, boxText.descriptionHeading, {
      fontFamily: 'monospace',
      fontSize: '9.5px',
      fontStyle: 'bold',
      color: '#fde68a',
    });
    const descBody = this.add.text(leftEdge + 28, topEdge + 71, boxText.descriptionBody, {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#f8fafc',
      wordWrap: { width: panelW - 56 },
      lineSpacing: 3,
    });
    elements.push(descBox, descHeading, descBody);

    // Daftar Nama Lengkap & NIM Pembuat Game
    const teamBox = this.add
      .rectangle(cx, topEdge + 205, panelW - 36, 96, 0x1a1724, 0.96)
      .setStrokeStyle(1.5, 0xe6b84c);
    const teamHeading = this.add.text(leftEdge + 28, topEdge + 163, boxText.teamHeading, {
      fontFamily: 'monospace',
      fontSize: '9.5px',
      fontStyle: 'bold',
      color: '#fde68a',
    });
    elements.push(teamBox, teamHeading);

    const roleColors = ['#6ee7b7', '#fca5a5', '#93c5fd', '#f9a8d4'];
    boxText.teamMembers.forEach((member, idx) => {
      const rowY = topEdge + 180 + idx * 17;
      const memberLine = this.add.text(
        leftEdge + 30,
        rowY,
        `• ${member.name} (${member.nim})`,
        {
          fontFamily: 'monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#fffbeb',
        },
      );
      const roleBadge = this.add
        .text(leftEdge + panelW - 30, rowY + 1, member.roleTag, {
          fontFamily: 'monospace',
          fontSize: '8.5px',
          fontStyle: 'bold',
          color: roleColors[idx] ?? '#fde68a',
        })
        .setOrigin(1, 0);
      elements.push(memberLine, roleBadge);
    });

    this.openingModal = this.add
      .container(0, 0, elements)
      .setDepth(9000)
      .setVisible(false);
  }

  private openOpeningModal(): void {
    this.modalMode = 'opening';
    this.openingModal.setVisible(true);
    this.audioModal.setVisible(false);
    this.confirmModal.setVisible(false);
    this.infoModal.setVisible(false);
    this.renderButtonHighlight();
    this.syncGroupTogglePillUi();
  }

  private toggleOpeningModal(): void {
    if (this.modalMode === 'opening') {
      this.registry.set('openingBoxSeen', true);
      this.closeModals();
    } else {
      this.openOpeningModal();
    }
  }

  // =========================================================================
  // Pengaturan Audio Modal (Mute Toggle + BGM Volume + SFX Volume + Test Sound)
  // =========================================================================

  private createAudioSettingsModal(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const panelW = 446;
    const panelH = 228;
    const leftEdge = cx - panelW / 2;
    const topEdge = cy - panelH / 2;
    const audio = getAudioManager(this);

    const elements: Phaser.GameObjects.GameObject[] = [];

    const dimmer = this.add
      .rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x09131a, 0.72)
      .setInteractive();
    const frame = createPixelPanelGraphics(this, cx, cy, panelW, panelH, 'wood', {
      withRollers: true,
      withShadow: true,
    });
    elements.push(dimmer, frame);

    const title = this.add
      .text(cx, topEdge + 24, ID_TEXT.menu.audioSettingsTitle, {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fef08a',
        stroke: '#331706',
        strokeThickness: 3,
      })
      .setOrigin(0.5);
    elements.push(title);

    // Row 0: Mute / Unmute toggle
    const row0Y = topEdge + 64;
    const row0Bg = this.add
      .rectangle(cx, row0Y, panelW - 40, 32, 0x512b12, 0.92)
      .setStrokeStyle(1.5, 0xc8954c)
      .setInteractive({ useHandCursor: true });
    const row0Label = this.add
      .text(leftEdge + 32, row0Y, ID_TEXT.menu.audioMuteLabel, {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fffbeb',
      })
      .setOrigin(0, 0.5);
    this.audioMuteIcon = this.add.image(leftEdge + panelW - 102, row0Y, TEXTURE_KEYS.UI_AUDIO_ON);
    this.audioMuteStatusText = this.add
      .text(leftEdge + panelW - 86, row0Y, ID_TEXT.menu.audioActiveValue, {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#a7f3d0',
      })
      .setOrigin(0, 0.5);

    row0Bg.on('pointerover', () => {
      this.audioRowIndex = 0;
      this.renderAudioModal();
    });
    row0Bg.on('pointerdown', () => {
      this.audioRowIndex = 0;
      audio.toggleMuted();
      if (!audio.isMuted()) {
        audio.playSfx('menu_click');
      }
      this.renderAudioModal();
    });
    elements.push(row0Bg, row0Label, this.audioMuteIcon, this.audioMuteStatusText);

    // Helper for volume slider rows (BGM & SFX)
    const buildVolumeRow = (
      rowIdx: 1 | 2,
      rowY: number,
      labelStr: string,
      blocksOut: Phaser.GameObjects.Rectangle[],
      onAdjust: (delta: number) => void,
    ): Phaser.GameObjects.Text => {
      const rowBg = this.add
        .rectangle(cx, rowY, panelW - 40, 32, 0x512b12, 0.92)
        .setStrokeStyle(1, 0xc8954c);
      const lbl = this.add
        .text(leftEdge + 32, rowY, labelStr, {
          fontFamily: 'monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#fffbeb',
        })
        .setOrigin(0, 0.5);

      const minusBtn = this.add
        .rectangle(leftEdge + 206, rowY, 22, 20, 0x7c4620)
        .setStrokeStyle(1.5, 0xdca454)
        .setInteractive({ useHandCursor: true });
      const minusTxt = this.add
        .text(leftEdge + 206, rowY, '-', {
          fontFamily: 'monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#fffbeb',
        })
        .setOrigin(0.5);
      minusBtn.on('pointerdown', () => {
        this.audioRowIndex = rowIdx;
        onAdjust(-0.1);
      });

      for (let i = 0; i < 10; i += 1) {
        const bx = leftEdge + 226 + i * 12;
        const blk = this.add
          .rectangle(bx, rowY, 9, 14, 0x2b170b)
          .setStrokeStyle(1, 0x6b4222)
          .setInteractive({ useHandCursor: true });
        blk.on('pointerdown', () => {
          this.audioRowIndex = rowIdx;
          const targetVol = (i + 1) / 10;
          if (rowIdx === 1) {
            audio.unlock();
            audio.setBgmVolume(targetVol);
            audio.playSfx('menu_hover');
          } else {
            audio.unlock();
            audio.setSfxVolume(targetVol);
            audio.playSfx('collect');
          }
          this.renderAudioModal();
        });
        blocksOut.push(blk);
        elements.push(blk);
      }

      const plusBtn = this.add
        .rectangle(leftEdge + 354, rowY, 22, 20, 0x7c4620)
        .setStrokeStyle(1.5, 0xdca454)
        .setInteractive({ useHandCursor: true });
      const plusTxt = this.add
        .text(leftEdge + 354, rowY, '+', {
          fontFamily: 'monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#fffbeb',
        })
        .setOrigin(0.5);
      plusBtn.on('pointerdown', () => {
        this.audioRowIndex = rowIdx;
        onAdjust(0.1);
      });

      const pctText = this.add
        .text(leftEdge + panelW - 28, rowY, '100%', {
          fontFamily: 'monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#fde68a',
        })
        .setOrigin(1, 0.5);

      elements.push(rowBg, lbl, minusBtn, minusTxt, plusBtn, plusTxt, pctText);
      this.audioRowBgs.push(rowBg);
      return pctText;
    };

    this.audioRowBgs = [row0Bg];
    this.bgmPercentText = buildVolumeRow(
      1,
      topEdge + 104,
      ID_TEXT.menu.audioBgmLabel,
      this.bgmBarBlocks,
      (delta) => this.adjustAudioVolume('bgm', delta),
    );
    this.sfxPercentText = buildVolumeRow(
      2,
      topEdge + 144,
      ID_TEXT.menu.audioSfxLabel,
      this.sfxBarBlocks,
      (delta) => this.adjustAudioVolume('sfx', delta),
    );

    // Row 3: Test Sound & Close buttons
    const btnY = topEdge + 184;
    const testBtnBg = this.add
      .rectangle(cx - 86, btnY, 136, 26, 0x1f6e57)
      .setStrokeStyle(1.5, 0x5eead4)
      .setInteractive({ useHandCursor: true });
    const testBtnText = this.add
      .text(cx - 86, btnY, ID_TEXT.menu.audioTestButton, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    testBtnBg.on('pointerdown', () => {
      audio.unlock();
      if (audio.isMuted()) {
        audio.setMuted(false);
      }
      audio.playSfx('collect');
      this.renderAudioModal();
    });

    const closeBtnBg = this.add
      .rectangle(cx + 86, btnY, 136, 26, 0x2e8567)
      .setStrokeStyle(2, 0xfef08a)
      .setInteractive({ useHandCursor: true });
    const closeBtnText = this.add
      .text(cx + 86, btnY, ID_TEXT.menu.audioCloseButton, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    closeBtnBg.on('pointerover', () => {
      this.audioRowIndex = 3;
      this.renderAudioModal();
    });
    closeBtnBg.on('pointerdown', () => {
      audio.playSfx('menu_click');
      this.closeModals();
    });

    const hint = this.add
      .text(cx, topEdge + panelH - 14, ID_TEXT.menu.audioModalHint, {
        fontFamily: 'monospace',
        fontSize: '8.5px',
        color: '#f5e6ca',
      })
      .setOrigin(0.5);

    this.audioRowBgs.push(closeBtnBg);
    elements.push(testBtnBg, testBtnText, closeBtnBg, closeBtnText, hint);

    this.audioModal = this.add
      .container(0, 0, elements)
      .setDepth(50)
      .setVisible(false);
  }

  private adjustAudioVolume(kind: 'bgm' | 'sfx', delta: number): void {
    const audio = getAudioManager(this);
    audio.unlock();
    if (audio.isMuted() && delta > 0) {
      audio.setMuted(false);
    }
    if (kind === 'bgm') {
      const next = Math.round(Phaser.Math.Clamp(audio.getBgmVolume() + delta, 0, 1) * 10) / 10;
      audio.setBgmVolume(next);
      audio.playSfx('menu_hover');
    } else {
      const next = Math.round(Phaser.Math.Clamp(audio.getSfxVolume() + delta, 0, 1) * 10) / 10;
      audio.setSfxVolume(next);
      audio.playSfx('collect');
    }
    this.renderAudioModal();
  }

  private openAudioSettingsModal(): void {
    this.modalMode = 'audio_settings';
    this.audioRowIndex = 0;
    this.openingModal.setVisible(false);
    this.audioModal.setVisible(true);
    this.confirmModal.setVisible(false);
    this.infoModal.setVisible(false);
    this.renderButtonHighlight();
    this.renderAudioModal();
    this.syncGroupTogglePillUi();
  }

  private renderAudioModal(): void {
    if (!this.audioMuteStatusText) {
      return;
    }
    const audio = getAudioManager(this);
    const muted = audio.isMuted();
    const bgmPct = Math.round(audio.getBgmVolume() * 100);
    const sfxPct = Math.round(audio.getSfxVolume() * 100);

    this.audioMuteIcon.setTexture(muted ? TEXTURE_KEYS.UI_AUDIO_OFF : TEXTURE_KEYS.UI_AUDIO_ON);
    this.audioMuteStatusText
      .setText(muted ? ID_TEXT.menu.audioMutedValue : ID_TEXT.menu.audioActiveValue)
      .setColor(muted ? '#fca5a5' : '#a7f3d0');

    const bgmFilled = Math.round(bgmPct / 10);
    this.bgmBarBlocks.forEach((blk, idx) => {
      const active = !muted && idx < bgmFilled;
      blk
        .setFillStyle(active ? 0x35d49a : 0x2b170b)
        .setStrokeStyle(1, active ? 0xfef08a : 0x6b4222);
    });
    this.bgmPercentText.setText(`${bgmPct}%`).setColor(muted ? '#94a3b8' : '#fde68a');

    const sfxFilled = Math.round(sfxPct / 10);
    this.sfxBarBlocks.forEach((blk, idx) => {
      const active = !muted && idx < sfxFilled;
      blk
        .setFillStyle(active ? 0xf4c95d : 0x2b170b)
        .setStrokeStyle(1, active ? 0xfffbeb : 0x6b4222);
    });
    this.sfxPercentText.setText(`${sfxPct}%`).setColor(muted ? '#94a3b8' : '#fde68a');

    this.audioRowBgs.forEach((bg, idx) => {
      const focused = idx === this.audioRowIndex;
      if (idx === 3) {
        bg.setStrokeStyle(focused ? 2.5 : 1.5, focused ? 0xfef08a : 0x5eead4);
      } else {
        bg
          .setFillStyle(focused ? 0x693918 : 0x512b12, 0.94)
          .setStrokeStyle(focused ? 2 : 1, focused ? 0xfef08a : 0xc8954c);
      }
    });
  }

  // =========================================================================
  // Safe Confirmation Modal for Reset Progres (Defaults to 'Batal')
  // =========================================================================

  private createConfirmResetModal(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const panelW = 428;
    const panelH = 176;
    const audio = getAudioManager(this);

    const dimmer = this.add
      .rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x09131a, 0.72)
      .setInteractive();
    const frame = createPixelPanelGraphics(this, cx, cy, panelW, panelH, 'wood', {
      withRollers: true,
      withShadow: true,
    });

    const title = this.add
      .text(cx, cy - 54, ID_TEXT.menu.resetConfirmTitle, {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fef08a',
        stroke: '#331706',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    const bodyText = this.hasProgress
      ? ID_TEXT.menu.resetConfirmBody
      : `${ID_TEXT.menu.noProgressYetNote}\n${ID_TEXT.menu.resetConfirmBody}`;

    const body = this.add
      .text(cx, cy - 10, bodyText, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#fffbeb',
        align: 'center',
        wordWrap: { width: panelW - 46 },
        lineSpacing: 3,
      })
      .setOrigin(0.5);

    this.confirmYesBg = this.add
      .rectangle(cx - 88, cy + 48, 158, 30, 0x991b1b)
      .setStrokeStyle(2, 0xfca5a5)
      .setInteractive({ useHandCursor: true });
    this.confirmYesText = this.add
      .text(cx - 88, cy + 48, ID_TEXT.menu.resetConfirmYes, {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    this.confirmCancelBg = this.add
      .rectangle(cx + 88, cy + 48, 132, 30, 0x2f6b55)
      .setStrokeStyle(2, 0xfde047)
      .setInteractive({ useHandCursor: true });
    this.confirmCancelText = this.add
      .text(cx + 88, cy + 48, ID_TEXT.menu.resetConfirmCancel, {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    this.confirmYesBg.on('pointerover', () => {
      this.confirmSelectedIndex = 0;
      this.renderConfirmModalSelection();
    });
    this.confirmYesBg.on('pointerdown', () => {
      audio.unlock();
      audio.playSfx('menu_click');
      this.performResetProgress();
    });

    this.confirmCancelBg.on('pointerover', () => {
      this.confirmSelectedIndex = 1;
      this.renderConfirmModalSelection();
    });
    this.confirmCancelBg.on('pointerdown', () => {
      audio.unlock();
      audio.playSfx('menu_click');
      this.closeModals();
    });

    this.confirmModal = this.add
      .container(0, 0, [
        dimmer,
        frame,
        title,
        body,
        this.confirmYesBg,
        this.confirmYesText,
        this.confirmCancelBg,
        this.confirmCancelText,
      ])
      .setDepth(50)
      .setVisible(false);
  }

  private openConfirmResetModal(): void {
    this.modalMode = 'confirm_reset';
    this.confirmSelectedIndex = 1; // Always default safely to Batal
    this.openingModal.setVisible(false);
    this.confirmModal.setVisible(true);
    this.audioModal.setVisible(false);
    this.infoModal.setVisible(false);
    this.renderButtonHighlight();
    this.renderConfirmModalSelection();
    this.syncGroupTogglePillUi();
  }

  private renderConfirmModalSelection(): void {
    const yesActive = this.confirmSelectedIndex === 0;
    this.confirmYesBg
      .setFillStyle(yesActive ? 0xb91c1c : 0x7a1c1c)
      .setStrokeStyle(yesActive ? 2 : 1, yesActive ? 0xfef08a : 0x9f4a4a);
    this.confirmYesText.setColor(yesActive ? '#ffffff' : '#e2c5c5');

    this.confirmCancelBg
      .setFillStyle(!yesActive ? 0x2e8567 : 0x225444)
      .setStrokeStyle(!yesActive ? 2 : 1, !yesActive ? 0xfef08a : 0x5d8d7c);
    this.confirmCancelText.setColor(!yesActive ? '#ffffff' : '#d2e8df');
  }

  // =========================================================================
  // Info / Controls Wooden Scroll Overlay Panel
  // =========================================================================

  private createInfoControlsModal(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const panelW = 520;
    const panelH = 282;
    const leftEdge = cx - panelW / 2;
    const topEdge = cy - panelH / 2;
    const audio = getAudioManager(this);
    const store = getProgressStore(this);
    const progress = store.getProgress();
    const collectibles = store.getCollectibleCounts();
    const secrets = store.getSecretCounts();

    const dimmer = this.add
      .rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x09131a, 0.72)
      .setInteractive();
    const frame = createPixelPanelGraphics(this, cx, cy, panelW, panelH, 'wood', {
      withRollers: true,
      withShadow: true,
    });

    const title = this.add
      .text(cx, topEdge + 22, ID_TEXT.menu.infoModalTitle, {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fef08a',
        stroke: '#331706',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    const ctrlBox = this.add
      .rectangle(cx, topEdge + 80, panelW - 36, 78, 0x512b12, 0.92)
      .setStrokeStyle(1, 0xc8954c);
    const ctrlHeading = this.add.text(
      leftEdge + 28,
      topEdge + 46,
      ID_TEXT.menu.infoControlsHeading,
      {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fde68a',
      },
    );
    const ctrlBody = this.add.text(
      leftEdge + 28,
      topEdge + 62,
      ID_TEXT.menu.infoControlsLines.join('\n'),
      {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#fffbeb',
        lineSpacing: 3,
      },
    );

    const aboutBox = this.add
      .rectangle(cx, topEdge + 178, panelW - 36, 102, 0x512b12, 0.92)
      .setStrokeStyle(1, 0xc8954c);
    const aboutHeading = this.add.text(
      leftEdge + 28,
      topEdge + 134,
      ID_TEXT.menu.infoAboutHeading,
      {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fde68a',
      },
    );
    const aboutBody = this.add.text(
      leftEdge + 28,
      topEdge + 150,
      ID_TEXT.menu.infoAboutLines.join('\n'),
      {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#f5e6ca',
        wordWrap: { width: panelW - 56 },
        lineSpacing: 3,
      },
    );

    const progressLineText = [
      ID_TEXT.menu.virtueSummary(progress.virtues.length, VIRTUE_ORDER.length),
      ID_TEXT.menu.completedChallengesSummary(
        progress.completedMiniGames.length,
        MINI_GAME_IDS.length,
      ),
      ID_TEXT.menu.bonusBadgesSummary(
        progress.completedBonusMiniGames.length,
        BONUS_MINI_GAME_IDS.length,
      ),
      ID_TEXT.menu.collectiblesSummary(
        collectibles.coins,
        collectibles.maxCoins,
        collectibles.scrolls,
        collectibles.maxScrolls,
      ),
      ID_TEXT.menu.secretsSummary(secrets.discovered, secrets.total),
    ].join(' • ');

    const progressSummary = this.add.text(leftEdge + 28, topEdge + 206, progressLineText, {
      fontFamily: 'monospace',
      fontSize: '8px',
      fontStyle: 'bold',
      color: '#99f6e4',
      wordWrap: { width: panelW - 56 },
    });

    const closeBtnBg = this.add
      .rectangle(cx, topEdge + panelH - 26, 134, 26, 0x2e8567)
      .setStrokeStyle(2, 0xfef08a)
      .setInteractive({ useHandCursor: true });
    const closeBtnText = this.add
      .text(cx, topEdge + panelH - 26, ID_TEXT.menu.infoModalClose, {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    closeBtnBg.on('pointerover', () => closeBtnBg.setFillStyle(0x3ba37e));
    closeBtnBg.on('pointerout', () => closeBtnBg.setFillStyle(0x2e8567));
    closeBtnBg.on('pointerdown', () => {
      audio.unlock();
      audio.playSfx('menu_click');
      this.closeModals();
    });

    this.infoModal = this.add
      .container(0, 0, [
        dimmer,
        frame,
        title,
        ctrlBox,
        ctrlHeading,
        ctrlBody,
        aboutBox,
        aboutHeading,
        aboutBody,
        progressSummary,
        closeBtnBg,
        closeBtnText,
      ])
      .setDepth(50)
      .setVisible(false);
  }

  private openInfoModal(): void {
    this.modalMode = 'info';
    this.openingModal.setVisible(false);
    this.infoModal.setVisible(true);
    this.audioModal.setVisible(false);
    this.confirmModal.setVisible(false);
    this.renderButtonHighlight();
    this.syncGroupTogglePillUi();
  }

  private closeModals(): void {
    this.modalMode = 'none';
    this.openingModal.setVisible(false);
    this.audioModal.setVisible(false);
    this.confirmModal.setVisible(false);
    this.infoModal.setVisible(false);
    this.renderButtonHighlight();
    this.syncGroupTogglePillUi();
  }

  // =========================================================================
  // Keyboard Controls & Launch Actions
  // =========================================================================

  private setupKeyboardNavigation(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) {
      return;
    }
    const audio = getAudioManager(this);

    const moveHorizontal = (delta: number): void => {
      audio.unlock();
      if (this.modalMode === 'audio_settings') {
        if (this.audioRowIndex === 0) {
          audio.toggleMuted();
          if (!audio.isMuted()) {
            audio.playSfx('menu_click');
          }
          this.renderAudioModal();
        } else if (this.audioRowIndex === 1) {
          this.adjustAudioVolume('bgm', delta * 0.1);
        } else if (this.audioRowIndex === 2) {
          this.adjustAudioVolume('sfx', delta * 0.1);
        }
        return;
      }
      if (this.modalMode === 'opening') {
        return;
      }
      if (this.modalMode === 'confirm_reset') {
        this.confirmSelectedIndex = this.confirmSelectedIndex === 0 ? 1 : 0;
        audio.playSfx('menu_hover');
        this.renderConfirmModalSelection();
        return;
      }
      if (this.modalMode !== 'none' || this.menuButtons.length === 0) {
        return;
      }
      this.selectedButtonIndex =
        (this.selectedButtonIndex + delta + this.menuButtons.length) %
        this.menuButtons.length;
      audio.playSfx('menu_hover');
      this.renderButtonHighlight();
    };

    const moveVertical = (delta: number): void => {
      if (this.modalMode !== 'audio_settings') {
        return;
      }
      audio.unlock();
      this.audioRowIndex = (this.audioRowIndex + delta + 4) % 4;
      audio.playSfx('menu_hover');
      this.renderAudioModal();
    };

    const activateSelection = (): void => {
      audio.unlock();
      if (this.modalMode === 'audio_settings') {
        if (this.audioRowIndex === 0) {
          audio.toggleMuted();
          if (!audio.isMuted()) {
            audio.playSfx('menu_click');
          }
          this.renderAudioModal();
        } else if (this.audioRowIndex === 3) {
          audio.playSfx('menu_click');
          this.closeModals();
        } else {
          audio.playSfx('collect');
        }
        return;
      }
      if (this.modalMode === 'opening') {
        audio.playSfx('menu_click');
        this.registry.set('openingBoxSeen', true);
        this.closeModals();
        return;
      }
      if (this.modalMode === 'info') {
        audio.playSfx('menu_click');
        this.closeModals();
        return;
      }
      if (this.modalMode === 'confirm_reset') {
        audio.playSfx('menu_click');
        if (this.confirmSelectedIndex === 0) {
          this.performResetProgress();
        } else {
          this.closeModals();
        }
        return;
      }
      const active = this.menuButtons[this.selectedButtonIndex];
      if (active) {
        audio.playSfx('menu_click');
        active.onActivate();
      }
    };

    keyboard.on('keydown-LEFT', () => moveHorizontal(-1));
    keyboard.on('keydown-A', () => moveHorizontal(-1));
    keyboard.on('keydown-RIGHT', () => moveHorizontal(1));
    keyboard.on('keydown-D', () => moveHorizontal(1));
    keyboard.on('keydown-UP', () => moveVertical(-1));
    keyboard.on('keydown-W', () => moveVertical(-1));
    keyboard.on('keydown-DOWN', () => moveVertical(1));
    keyboard.on('keydown-S', () => moveVertical(1));
    keyboard.on('keydown-ENTER', activateSelection);
    keyboard.on('keydown-SPACE', activateSelection);
    keyboard.on('keydown-ESC', () => {
      if (this.modalMode !== 'none') {
        audio.unlock();
        audio.playSfx('menu_click');
        if (this.modalMode === 'opening') {
          this.registry.set('openingBoxSeen', true);
        }
        this.closeModals();
      }
    });
    keyboard.on('keydown-M', () => {
      audio.toggleMuted();
      if (!audio.isMuted()) {
        audio.playSfx('menu_click');
      }
      this.renderAudioModal();
    });
  }

  private launchIsland(): void {
    this.scene.start(SCENE_KEYS.ISLAND, createCleanIslandStartData());
  }

  private performResetProgress(): void {
    resetAllGameProgress(this);
    this.scene.restart({ resetDone: true } satisfies MenuSceneData);
  }
}

export { drawPixelPanelFrame };
