import type {
  PlayableMiniGameSpotId,
  UpcomingMiniGameId,
} from '../game/islandMapData.js';
import type { CardinalDirection, RegionId } from '../game/islandRegions.js';
import type {
  CollectibleId,
  IslandBuildingId,
  ResidentNpcId,
  SecretAreaId,
  SignpostId,
  SiShuBookId,
  SteleId,
  VirtueReactionTier,
} from '../game/islandWorldData.js';
import type { VirtueId } from '../game/virtues.js';
import type { StoryHeroMasterId } from '../game/storyContent.js';
import type { QuizQuestionId } from '../game/dragonGateQuiz.js';
import type { BonusMiniGameId } from '../minigames/types.js';
import type { EtiquetteMove, ReturnTimingGrade } from '../minigames/li/liRitualLogic.js';
import type { YueHitGrade, YueInstrument } from '../minigames/yue/yueMusicLogic.js';
import type { JourneyStateId } from '../minigames/journey/kongziJourneyLogic.js';
import type { CujuContextualAction } from '../minigames/cuju/cujuLogic.js';
import type {
  CalligraphyCharacterId,
  StrokeDirection,
  StrokeGrade,
} from '../minigames/calligraphy/calligraphyLogic.js';
import type { AbacusColumn } from '../minigames/math/mathAbacusLogic.js';
import type { XiushenChoiceId } from '../minigames/bossDuel/bossDuelLogic.js';

// Seluruh teks permainan berbahasa Indonesia disimpan terpusat di file ini.
// TODO(review-matakin): Tinjau seluruh istilah Khong Hu Cu (Wu Chang, Enam Seni / Liu Yi,
// She, Li, Yu, Yue, Pengembaraan Kongzi, dan ajaran refleksi diri) agar akurat dan penuh hormat.

export type BaizeTopicId = 'island' | 'virtues' | 'sixArts';

export interface PixiuShopItemText {
  readonly id: string;
  readonly regionId: RegionId;
  readonly name: string;
  readonly regionTag: string;
  readonly description: string;
  readonly merchantNote: string;
  readonly swatchHex: string;
}

export interface BaizeTopicText {
  readonly id: BaizeTopicId;
  readonly title: string;
  readonly lines: readonly string[];
}

export interface ShishiDialogText {
  readonly name: string;
  readonly shortLabel: string;
  readonly interactPrompt: string;
  readonly lines: readonly string[];
}

export interface PlaceholderSpotText {
  readonly title: string;
  readonly mapLabel: string;
  readonly interactPrompt: string;
  readonly lines: readonly string[];
}

export interface PlayableSpotText {
  readonly title: string;
  readonly mapLabel: string;
  readonly interactPrompt: string;
  readonly introLines: readonly string[];
  readonly victoryRepeatLines: readonly string[];
}

export interface ResidentDialogText {
  readonly name: string;
  readonly interactPrompt: string;
  readonly reactions: Readonly<Record<VirtueReactionTier, readonly string[]>>;
}

export interface SteleText {
  readonly title: string;
  readonly mapLabel: string;
  readonly interactPrompt: string;
  readonly lines: readonly string[];
}

export interface SignpostText {
  readonly title: string;
  readonly interactPrompt: string;
  readonly lines: readonly string[];
}

export interface CollectibleItemText {
  readonly name: string;
  readonly regionNote: string;
}

export interface SiShuBookText {
  readonly title: string;
  readonly shortLabel: string;
  readonly interactPrompt: string;
  readonly lines: readonly string[];
}

export interface BuildingDialogText {
  readonly name: string;
  readonly signLabel: string;
  readonly interactPrompt: string;
  readonly atmosphereLine: string;
}

export interface VirtueCardText {
  readonly title: string;
  readonly subtitle: string;
  readonly meaning: string;
  readonly dailyExample: string;
}

export interface MoralDilemmaOptionText {
  readonly label: string;
  readonly feedback: string;
}

export interface StoryConversationMasterText {
  readonly nametag: string;
  readonly speakerHeader: string;
  readonly interactPrompt: string;
  readonly conversationLines: readonly string[];
  readonly reminderLine?: string;
  readonly arenaDirectionLine: string;
  readonly arenaAppreciationLine: string;
}

export interface StoryMoralMasterText extends StoryConversationMasterText {
  readonly moralTitle: string;
  readonly moralSituation: string;
  readonly moralOptions: readonly [MoralDilemmaOptionText, MoralDilemmaOptionText];
  readonly postMoralPraiseLines: readonly string[];
}

export interface QuizQuestionText {
  readonly prompt: string;
  readonly options: readonly [string, string, string, string];
  readonly correctFeedback: string;
  readonly wrongFeedback: string;
}

export interface Wilayah1IntroBeat {
  readonly speakerKey: 'kongzi' | 'master_eben' | 'rival_natan';
  readonly speakerName: string;
  readonly line: string;
  readonly triggerNatanExit?: boolean;
}

export const ID_TEXT = {
  gameTitle: 'Pulau Si Ling',
  gameSubtitle: 'Turnamen Enam Seni',
  sliceBadge: 'Empat Wilayah Suci • Eksplorasi Pulau Si Ling',

  menu: {
    titlePlaqueFull: 'Pulau Si Ling: Turnamen Enam Seni',
    startButton: 'Mulai Petualangan',
    startShort: 'Mulai',
    continueButton: 'Lanjutkan Petualangan',
    continueShort: 'Lanjutkan',
    newGameShort: 'Mulai Baru',
    audioOnButton: 'Audio: Aktif',
    audioOffButton: 'Audio: Bisu',
    audioSettingsButton: 'Pengaturan Audio',
    audioSettingsTitle: 'Pengaturan Audio Pulau Si Ling',
    audioMuteLabel: 'Status Audio',
    audioBgmLabel: 'Musik Latar (BGM)',
    audioSfxLabel: 'Efek Suara (SFX)',
    audioActiveValue: 'Aktif',
    audioMutedValue: 'Bisu',
    audioTestButton: 'Tes Bunyi',
    audioCloseButton: 'Tutup [Esc]',
    audioModalHint: '↑/↓ Pilih  •  ←/→ Ubah Volume  •  Spasi: Ubah  •  Esc: Tutup',
    resetProgressButton: 'Reset Progres',
    resetConfirmTitle: 'Reset Seluruh Progres?',
    resetConfirmBody:
      'Seluruh progres tersimpan (Lima Kebajikan, skor terbaik, koleksi, rahasia, dan wujud Naga) akan dihapus permanen. Yakin ingin mengulang dari awal?',
    resetConfirmYes: 'Ya, Reset Progres',
    resetConfirmCancel: 'Batal',
    noProgressYetNote: 'Belum ada progres tersimpan — data sudah berada di awal.',
    infoControlsButton: 'Info / Kontrol',
    dragonFormBadge: '✦ Wujud Naga Terbuka',
    menuNavHint: '←/→ Pilih  •  Spasi/Enter: Buka  •  M: Audio  •  Klik Tombol',
    newGameConfirmTitle: 'Mulai Petualangan Baru?',
    newGameConfirmBody:
      'Progres tersimpan (Lima Kebajikan, skor terbaik, koleksi, rahasia, dan wujud Naga) akan diatur ulang dari awal. Lanjutkan?',
    newGameConfirmYes: 'Ya, Mulai Baru',
    newGameConfirmCancel: 'Batal',
    infoModalTitle: 'Info & Kontrol — Pulau Si Ling',
    infoModalClose: 'Tutup [Esc]',
    infoControlsHeading: 'Kontrol Permainan',
    infoControlsLines: [
      '• Gerak: WASD / Tombol Panah   • Meluncur (Dash): Shift',
      '• Interaksi & Dialog: Spasi / E / Enter / Klik',
      '• Bisu / Aktifkan Audio: M     • Ganti Wujud Koi ↔ Naga: F',
      '• Kembali ke Menu Utama: Esc   • Mode 2P: Tersedia di Seni Li & Cuju',
    ],
    // TODO(review-matakin): Tinjau ringkasan singkat Lima Kebajikan (Wu Chang), Enam Seni (Liu Yi),
    // dan metafora Gerbang Naga pada panel Info menu utama.
    infoAboutHeading: 'Tentang Turnamen Enam Seni',
    infoAboutLines: [
      'Bantu Xiao Li menyalakan kembali 5/5 Lima Kebajikan (Ren, Yi, Li, Zhi, Xin) melalui 7 cabang turnamen di empat wilayah suci untuk membuka Gerbang Naga di Kuil-Akademi.',
      'Temukan pula 2 cabang Bonus Enam Seni (Kaligrafi & Hitung), 12 koleksi pulau, dan 2 area rahasia tersembunyi.',
    ],
    resetButton: 'Ulangi Progres',
    controlsHint: 'Panah / WASD: Gerak  •  Shift: Meluncur  •  Spasi / E: Interaksi',
    virtueSummary: (earned: number, total: number): string =>
      `Lima Kebajikan Terkumpul: ${earned}/${total}`,
    collectiblesSummary: (
      coins: number,
      maxCoins: number,
      scrolls: number,
      maxScrolls: number,
    ): string => `Koin Kuno ${coins}/${maxCoins} • Gulungan ${scrolls}/${maxScrolls}`,
    bestArcherySummary: (score: number, maxScore: number): string =>
      `Skor Terbaik Memanah (She): ${score}/${maxScore}`,
    completedChallengesSummary: (completed: number, total: number): string =>
      `Cabang Tuntas: ${completed}/${total}`,
    bestSheShort: (score: number): string => `She ${score}`,
    bestLiShort: (score: number): string => `Li ${score}`,
    bestMountTaiShort: (score: number): string => `Gunung Tai ${score}`,
    bestYuShort: (score: number): string => `Yu ${score}`,
    bestYueShort: (score: number): string => `Yue ${score}`,
    bestJourneyShort: (score: number): string => `Pengembaraan ${score}`,
    bestCujuShort: (score: number): string => `Cuju ${score}`,
    // TODO(review-matakin): Tinjau penamaan lencana Bonus Enam Seni (Kaligrafi Shu & Hitung Shu).
    bonusBadgesSummary: (earned: number, total: number): string =>
      `Bonus Enam Seni: ${earned}/${total}`,
    bestCalligraphyShort: (score: number): string => `Kaligrafi ${score}`,
    bestMathShort: (score: number): string => `Hitung ${score}`,
    secretsSummary: (discovered: number, total: number): string =>
      `Rahasia: ${discovered}/${total}`,
    resetConfirmNote: 'Progres telah diatur ulang ke awal.',
    groupInfoButton: 'Info Kelompok',
    // TODO(review-matakin): Tinjau penjelasan pembuka terkait agama Khonghucu, era Tiongkok kuno
    // abad ke-6 SM (Zaman Musim Semi dan Gugur / masa Guru Kongzi), Enam Seni (Liu Yi), dan Wu Chang.
    openingBox: {
      title: 'Pulau Si Ling: Turnamen Enam Seni',
      subtitle: 'Tugas Akhir Mata Kuliah Agama Khonghucu',
      descriptionHeading: 'Tentang Permainan',
      descriptionBody:
        'Game petualangan edukatif bertema agama Khonghucu yang terinspirasi dari era Tiongkok kuno abad ke-6 SM (Zaman Musim Semi dan Gugur / masa Guru Kongzi). Pemain berperan sebagai Xiao Li yang mengikuti Turnamen Enam Seni (Liu Yi), mengambil keputusan bijak, menjawab ujian ajaran, dan mengumpulkan 5 Kebajikan (Wu Chang: Ren, Yi, Li, Zhi, Xin) untuk membuka Gerbang Naga.',
      teamHeading: 'Tim Pembuat Game (Nama Lengkap & NIM)',
      teamMembers: [
        { name: 'Ebenhaezer Aaron Kurniawan', nim: '71261239', roleTag: 'Master Eben' },
        { name: 'Naufal Natanael Muhtadi', nim: '71261291', roleTag: 'Rival Natan' },
        { name: 'Nathanael Gerardo Arianto', nim: '71261241', roleTag: 'Master Ardo' },
        { name: 'Fernanda Margaretha Dias', nim: '71261254', roleTag: 'Master Nanda' },
      ],
      closePillLabel: '× Tutup Info',
    },
  },

  regions: {
    naga: {
      name: 'Wilayah Naga (Long)',
      shortName: 'Naga',
      mapCode: 'N',
      subtitle: 'Hutan Bambu & Sungai',
    },
    fenghuang: {
      name: 'Wilayah Burung Hong',
      shortName: 'Burung Hong',
      mapCode: 'H',
      subtitle: 'Taman & Bukit Bunga',
    },
    gui: {
      name: 'Wilayah Kura-kura',
      shortName: 'Kura-kura',
      mapCode: 'K',
      subtitle: 'Pesisir & Rawa',
    },
    qilin: {
      name: 'Wilayah Qilin',
      shortName: 'Qilin',
      mapCode: 'Q',
      subtitle: 'Padang Rumput & Kuil',
    },
  } satisfies Record<
    RegionId,
    { name: string; shortName: string; mapCode: string; subtitle: string }
  >,

  hud: {
    // TODO(review-matakin): Pastikan penamaan Lima Kebajikan (Wu Chang) sesuai pedoman.
    virtuesHeading: 'Lima Kebajikan',
    regionLabel: 'Wilayah Naga',
    minimapTitle: 'Peta Pulau',
    minimapLegend: '● Kamu ◆ Seni ★ Bonus',
    collectiblesHeading: 'Koleksi Pulau',
    // TODO(review-matakin): Tinjau penamaan ringkas lencana Bonus Enam Seni (Shu/Kaligrafi & Shu/Hitung) pada HUD.
    bonusHeading: 'Bonus Shu',
    bonusShortCalligraphy: '書 Kal',
    bonusShortMath: '數 Hit',
    bonusCount: (earned: number, total: number): string => `${earned}/${total}`,
    bonusBadgeEarnedBanner: (badgeName: string): string =>
      `Lencana Bonus Enam Seni: ${badgeName} diraih!`,
    bonusBadgeNames: {
      shu_calligraphy: 'Kaligrafi (Shu / 書)',
      shu_math: 'Hitung (Shu / 數)',
    } satisfies Record<BonusMiniGameId, string>,
    coinShort: (found: number, total: number): string => `Koin ${found}/${total}`,
    scrollShort: (found: number, total: number): string => `Gulungan ${found}/${total}`,
    compassShort: {
      north: 'U',
      south: 'S',
      east: 'T',
      west: 'B',
    } satisfies Record<CardinalDirection, string>,
    controlsCompact: 'WASD/Panah: Gerak • Shift: Luncur • E: Aksi • M: Audio • Esc: Menu',
    audioOnPill: '♪ Audio',
    audioOffPill: '✕ Bisu',
    dragonGateReadyPill: '★ Gerbang Naga Terbuka!',
    dragonGateReadySub: 'Ke Puncak Kuil Qilin',
    dragonGateUnlockedBanner:
      '5/5 Kebajikan Penuh! Gerbang Naga di puncak Kuil Qilin telah menyala!',
    formDragonPill: '✦ Naga [F]',
    formKoiPill: '● Koi [F]',
    formSwitchedToDragon: 'Xiao Li meluncur dalam Wujud Naga!',
    formSwitchedToKoi: 'Xiao Li kembali ke Wujud Koi dalam gelembung air.',
    virtueCount: (earned: number, total: number): string => `${earned}/${total}`,
    virtueEarnedBanner: (virtueName: string): string =>
      `Kebajikan ${virtueName} telah menyala!`,
    virtueEarnedProgressBanner: (
      virtueName: string,
      unlockedCount: number,
      total: number,
    ): string =>
      `Kebajikan ${virtueName} telah menyala! (Progres Wu Chang: ${unlockedCount}/${total})`,
    regionEnteredBanner: (regionName: string, subtitle: string): string =>
      `Memasuki ${regionName} — ${subtitle}`,
    collectiblePickedUpBanner: (itemName: string, found: number, total: number): string =>
      `Menemukan ${itemName}! (${found}/${total})`,
    fastTravelBanner: (regionName: string): string =>
      `Shishi mengantarmu ke gerbang ${regionName}!`,
    directionPair: (dirCode: string, targetName: string): string =>
      `${dirCode}: ${targetName}`,
    // TODO(review-matakin): Tinjau penamaan area rahasia (Ruang Kitab Si Shu & Kolam Koi Tua) pada HUD.
    secretsCounter: (discovered: number, total: number): string =>
      `✦ Rahasia: ${discovered}/${total}`,
    secretDiscoveredBanner: (secretName: string, discovered: number, total: number): string =>
      `Rahasia Ditemukan: ${secretName}! (${discovered}/${total})`,
    secretAreaNames: {
      sishu_chamber: 'Ruang Kitab Si Shu',
      elder_koi_pond: 'Kolam Koi Tua',
    } satisfies Record<SecretAreaId, string>,
  },

  virtues: {
    // TODO(review-matakin): Verifikasi terjemahan Indonesia untuk Ren, Yi, Li, Zhi, Xin.
    ren: {
      shortName: 'Ren',
      fullName: 'Ren (Cinta Kasih)',
    },
    yi: {
      shortName: 'Yi',
      fullName: 'Yi (Kebenaran)',
    },
    li: {
      shortName: 'Li',
      fullName: 'Li (Kesusilaan)',
    },
    zhi: {
      shortName: 'Zhi',
      fullName: 'Zhi (Kebijaksanaan)',
    },
    xin: {
      shortName: 'Xin',
      fullName: 'Xin (Dapat Dipercaya)',
    },
  } satisfies Record<VirtueId, { shortName: string; fullName: string }>,

  island: {
    interactPrompt: '[Spasi / E] Bicara dengan Xiezhi',
    npcNameXiezhi: 'Xiezhi (Wasit Pulau)',
    dialogueAdvanceHint: 'Spasi / Enter / Klik untuk lanjut',
    dialogueCloseHint: 'Spasi / Enter / Klik untuk tutup',
    choiceHint: 'Panah Kiri/Kanan pilih • Spasi / Enter konfirmasi',
    acceptChallenge: 'Terima Tantangan',
    declineChallenge: 'Nanti Saja',
    // TODO(review-matakin): Tinjau dialog Xiezhi terkait She (Memanah), Ren (Cinta Kasih),
    // dan ajaran klasik memeriksa diri sendiri saat anak panah meleset.
    xiezhiIntroLines: [
      'Salam, Xiao Li! Aku Xiezhi, penjaga kejujuran dan wasit Turnamen Enam Seni.',
      'Di hutan bambu Wilayah Naga ini, ujian pertamamu adalah seni She — Memanah.',
      'Arah angin sungai selalu berubah. Jika panah meleset, tenangkan hati dan periksa diri sendiri.',
      'Raih minimal 250 poin dari 5 anak panah untuk menyalakan kebajikan Ren (Cinta Kasih). Siap bertanding?',
    ],
    xiezhiVictoryRepeatLines: [
      'Luar biasa, Xiao Li! Cahaya kebajikan Ren sudah bersinar bersamamu.',
      'Angin di lembah bambu tetap menguji ketenangan. Ingin berlatih seni She (Memanah) lagi?',
    ],
  },

  npcs: {
    pixiu: {
      name: 'Pixiu (Pedagang Toko Pulau)',
      shortLabel: 'Pixiu',
      interactPrompt: '[Spasi / E] Bicara dengan Pixiu',
      greetingLines: [
        'Selamat datang di Toko Pulau Si Ling, Xiao Li! Aku Pixiu, penjaga cendera mata para peserta turnamen.',
        'Semua kenang-kenangan dari empat wilayah suci sedang kupajang rapi di sini. Mau melihat etalase toko?',
      ],
      greetingWithCollectibles: (coins: number, scrolls: number): readonly string[] => [
        `Wah, mata jeli pedagangku melihat ${coins} Koin Kuno dan ${scrolls} Gulungan bersamamu, Xiao Li!`,
        'Catatan koleksimu langsung kutampilkan di etalase Toko Pulau. Mari kita lihat kenang-kenangan tiap wilayah!',
      ],
      openShopChoice: 'Lihat Toko',
      declineChoice: 'Nanti Saja',
      shop: {
        title: 'Toko Pulau Si Ling — Etalase Souvenir',
        subtitle: 'Koleksi kenang-kenangan dari empat wilayah (pajangan sementara)',
        comingSoonBadge: 'Pajangan • Segera Tersedia',
        collectorReadyBadge: 'Koleksi Wilayah Lengkap • Siap Pesan',
        collectibleHeader: (
          coins: number,
          maxCoins: number,
          scrolls: number,
          maxScrolls: number,
        ): string => `Tas Xiao Li: Koin Kuno ${coins}/${maxCoins} • Gulungan ${scrolls}/${maxScrolls}`,
        regionProgressLine: (
          coins: number,
          maxCoins: number,
          scrolls: number,
          maxScrolls: number,
        ): string => `Temuan Wilayah: Koin ${coins}/${maxCoins} • Gulungan ${scrolls}/${maxScrolls}`,
        collectorProgressNote: (regionTag: string, remaining: number): string =>
          `Pixiu: "Temukan ${remaining} koleksi lagi di ${regionTag} untuk melengkapi catatan kenang-kenangan wilayah ini!"`,
        collectorCompleteNote: (regionTag: string): string =>
          `Pixiu: "Luar biasa! Seluruh Koin Kuno & Gulungan di ${regionTag} sudah kamu kumpulkan — kamu kolektor teladan!"`,
        closeButton: 'Tutup Toko [Esc]',
        controlsHint: 'Panah Atas/Bawah atau Klik pilih item • Esc untuk tutup',
        items: [
          {
            id: 'lampion_naga',
            regionId: 'naga',
            name: 'Lampion Bambu Naga',
            regionTag: 'Wilayah Naga',
            description:
              'Lampion anyaman bambu giok yang memancarkan cahaya lembut di tepi sungai.',
            merchantNote:
              'Pixiu: "Ini pajangan favorit dari Hutan Bambu! Penukaran hadiah akan dibuka di tahap berikutnya."',
            swatchHex: '#35d49a',
          },
          {
            id: 'kipas_fenghuang',
            regionId: 'fenghuang',
            name: 'Kipas Bunga Fenghuang',
            regionTag: 'Wilayah Burung Hong',
            description:
              'Kipas lipat merah-emas berhias kelopak peoni dari bukit taman bunga.',
            merchantNote:
              'Pixiu: "Harum bunganya awet sekali! Nanti bisa kamu tukar dengan medali turnamen."',
            swatchHex: '#ef4444',
          },
          {
            id: 'batu_gui',
            regionId: 'gui',
            name: 'Batu Permata Rawa Gui',
            regionTag: 'Wilayah Kura-kura',
            description:
              'Batu pesisir gelap berkilau ungu yang melambangkan keteguhan dan kesabaran.',
            merchantNote:
              'Pixiu: "Langka dari pesisir rawa! Untuk sekarang silakan dilihat dulu sebagai kenang-kenangan."',
            swatchHex: '#a855f7',
          },
          {
            id: 'pembatas_qilin',
            regionId: 'qilin',
            name: 'Pembatas Kitab Qilin',
            regionTag: 'Wilayah Qilin',
            description:
              'Pembatas buku kayu kuning-putih dengan rumbai emas buatan para pelajar Kuil-Akademi.',
            merchantNote:
              'Pixiu: "Baize sering memakainya saat membaca kitab di Kuil-Akademi. Segera tersedia!"',
            swatchHex: '#f4c95d',
          },
        ] satisfies readonly PixiuShopItemText[],
      },
    },

    baize: {
      name: 'Baize (Pustakawan Pulau)',
      shortLabel: 'Baize',
      interactPrompt: '[Spasi / E] Bicara dengan Baize',
      menuTitle: 'Ensiklopedia Baize — Kuil-Akademi',
      menuGreeting:
        'Salam bijaksana, Xiao Li. Aku Baize, penyimpan catatan Pulau Si Ling. Topik apa yang ingin kamu pelajari?',
      menuControlsHint: 'Panah Atas/Bawah pilih • Spasi/Enter/Klik baca • Esc tutup',
      closeLabel: 'Tutup Ensiklopedia',
      topics: [
        {
          id: 'island',
          title: 'Pulau Si Ling & Legenda Koi',
          // TODO(review-matakin): Tinjau penggambaran simbolik Si Ling (empat hewan suci)
          // dan kisah koi melompati Gerbang Naga sebagai metafora ketekunan belajar.
          lines: [
            'Pulau Si Ling dijaga empat hewan suci: Naga (Long) di hutan bambu, Burung Hong (Fenghuang) di bukit bunga, Kura-kura (Gui) di pesisir rawa, dan Qilin di padang rumput menuju Kuil-Akademi.',
            'Di puncak Wilayah Qilin berdiri Kuil-Akademi tempat para juara Enam Seni berkumpul menjaga harmoni pulau.',
            'Menurut kisah lama, ikan koi kecil yang tekun menempa kebajikan akan membuka Gerbang Naga dan bertumbuh menjadi naga yang bijaksana.',
            'Konon di balik rimbunnya hutan bambu selatan Wilayah Naga, tersembunyi sebuah kolam sunyi tempat seekor Koi Tua merenungkan kisah Gerbang Naga.',
          ],
        },
        {
          id: 'virtues',
          title: 'Lima Kebajikan (Wu Chang)',
          // TODO(review-matakin): Tinjau penjelasan ringkas Lima Kebajikan (Wu Chang:
          // Ren, Yi, Li, Zhi, Xin) agar akurat, sopan, dan sesuai ajaran Khong Hu Cu.
          lines: [
            'Lima Kebajikan atau Wu Chang adalah lima nilai utama penuntun budi pekerti: Ren (Cinta Kasih), Yi (Kebenaran), Li (Kesusilaan), Zhi (Kebijaksanaan), dan Xin (Dapat Dipercaya).',
            'Ketika harmoni Pulau Si Ling terganggu, cahaya kelima kebajikan tercerai-berai ke penjuru wilayah.',
            'Dengan menuntaskan cabang-cabang Turnamen Enam Seni secara jujur dan tenang, kamu menyalakan kembali kelima kebajikan itu satu per satu.',
          ],
        },
        {
          id: 'sixArts',
          title: 'Enam Seni (Liu Yi)',
          // TODO(review-matakin): Tinjau daftar dan penjelasan Enam Seni klasik (Liu Yi:
          // Li, Yue, She, Yu, Shu/Kaligrafi, Shu/Berhitung) serta petunjuk Ruang Kitab Si Shu.
          lines: [
            'Enam Seni klasik atau Liu Yi merupakan enam bidang pembinaan diri: Li (Tata Krama & Ritual), Yue (Musik), She (Memanah), Yu (Mengemudi Kereta), Shu (Kaligrafi / 書), dan Shu (Berhitung / 數).',
            'Di Pulau Si Ling, cabang inti turnamen membuka Lima Kebajikan, sementara dua cabang bonus — Meja Kaligrafi di sayap barat dan Meja Sempoa Hitung di sayap timur pelataran ini — melengkapi Lencana Bonus Enam Seni.',
            'Tujuan turnamen bukan sekadar menang, melainkan melatih ketenangan hati, keseimbangan raga, dan sikap saling menghormati.',
            'Bisikan pustakawan: jika kamu menelusuri celah pepohonan emas di ujung paling timur di belakang Kuil-Akademi, mungkin kamu menemukan Ruang Kitab Si Shu yang dijaga dalam sunyi.',
          ],
        },
      ] satisfies readonly BaizeTopicText[],
    },

    shishi: {
      naga: {
        name: 'Shishi (Penjaga Gerbang Naga)',
        shortLabel: 'Shishi',
        interactPrompt: '[Spasi / E] Bicara dengan Shishi',
        lines: [
          'Selamat datang di Wilayah Naga (Long), Xiao Li! Aku Shishi, singa penjaga gerbang hutan bambu dan sungai ini.',
          'Di seberang jembatan kayu, wasit Xiezhi menantimu untuk ujian seni She (Memanah).',
          'Setelah siap menjelajah, gerbang timur membawamu ke Wilayah Qilin dan gerbang selatan menuju Wilayah Kura-kura.',
        ],
      },
      qilin: {
        name: 'Shishi (Penjaga Gerbang Qilin)',
        shortLabel: 'Shishi',
        interactPrompt: '[Spasi / E] Bicara dengan Shishi',
        // TODO(review-matakin): Tinjau penyebutan seni Li (Ritual/Kesusilaan) dan Kuil-Akademi.
        lines: [
          'Selamat datang di Wilayah Qilin! Padang rumput kuning-putih ini menghantarkanmu ke Gerbang Kuil dan Kuil-Akademi di utara.',
          'Temui pustakawan Baize di pelataran Kuil-Akademi untuk mempelajari sejarah pulau, Lima Kebajikan, dan Enam Seni.',
          'Arena Seni Li (Tata Krama & Etiket) di sisi timur dan Jalur Pengembaraan Kongzi di sisi selatan kini keduanya sudah dibuka untuk ditantang!',
        ],
      },
      gui: {
        name: 'Shishi (Penjaga Gerbang Kura-kura)',
        shortLabel: 'Shishi',
        interactPrompt: '[Spasi / E] Bicara dengan Shishi',
        lines: [
          'Hati-hati melangkah di Wilayah Kura-kura (Gui), Xiao Li! Aku menjaga gerbang pesisir dan rawa hitam-ungu ini.',
          'Gunakan jembatan papan kayu untuk melintasi aliran rawa yang tenang menuju tebing barat dan dermaga selatan.',
          'Tangga Batu Mendaki Gunung Tai di tebing barat dan Lintasan Balap Kereta Yu di dermaga selatan kini keduanya sudah dibuka! Dari gerbang timur, kamu bisa menuju Wilayah Burung Hong.',
        ],
      },
      fenghuang: {
        name: 'Shishi (Penjaga Gerbang Burung Hong)',
        shortLabel: 'Shishi',
        interactPrompt: '[Spasi / E] Bicara dengan Shishi',
        lines: [
          'Salam hangat di Wilayah Burung Hong (Fenghuang)! Taman dan bukit bunga merah-emas ini penuh keceriaan.',
          'Di sisi timur pelataran ada Toko Pulau milik Pixiu tempat kamu dapat melihat pajangan souvenir khas tiap wilayah.',
          'Paviliun Seni Yue (Musik) di sisi tenggara dan Lapangan Cuju di sisi barat daya taman bunga kini keduanya sudah dibuka untuk ditantang!',
        ],
      },
    } satisfies Record<RegionId, ShishiDialogText>,

    shishiFastTravel: {
      openChoice: 'Pindah Cepat Gerbang',
      closeChoice: 'Tutup',
      panelTitle: 'Pindah Cepat Antar-Gerbang Si Ling',
      panelSubtitle:
        'Shishi dapat mengantarmu seketika ke gerbang wilayah yang sudah pernah kamu kunjungi.',
      controlsHint: 'Panah Atas/Bawah pilih • Spasi/Enter/Klik pindah • Esc tutup',
      gateLabel: (regionName: string): string => `Gerbang ${regionName}`,
      currentBadge: 'Lokasi Saat Ini',
      readyBadge: 'Siap Dituju',
      lockedBadge: 'Belum Dikunjungi',
      lockedHint:
        'Jelajahi wilayah ini lebih dulu dengan berjalan kaki agar gerbangnya terbuka untuk pindah cepat.',
      closeLabel: 'Kembali ke Pulau',
    },
  },

  residents: {
    // Wilayah Naga (Long)
    resident_naga_1: {
      name: 'Warga Tepian Sungai',
      interactPrompt: '[Spasi / E] Sapa Warga',
      reactions: {
        early: [
          'Suasana Turnamen Enam Seni tahun ini ramai sekali! Semoga perjalananmu di Pulau Si Ling menyenangkan, Xiao Li.',
        ],
        growing: [
          'Kudengar kamu sudah menyalakan cahaya kebajikan! Air sungai bambu ini terasa lebih jernih saat semangatmu membara.',
        ],
        nearComplete: [
          'Wah, hampir semua kebajikan sudah kamu raih! Para penonton di tepi sungai ramai membicarakan ketekunanmu.',
        ],
        complete: [
          'Kelima kebajikan bersinar penuh bersamamu! Kisah koi yang tekun di sungai ini benar-benar hidup kembali.',
        ],
      },
    },
    resident_naga_2: {
      name: 'Penonton Panahan Bambu',
      interactPrompt: '[Spasi / E] Sapa Penonton',
      reactions: {
        early: [
          'Wasit Xiezhi sedang menunggumu di tengah pelataran batu. Perhatikan arah angin bambu sebelum melepas panah ya!',
        ],
        growing: [
          'Sikap tenangmu mulai terlihat, Xiao Li! Banyak peserta datang jauh-jauh hanya untuk menonton cabang Seni She.',
        ],
        nearComplete: [
          'Luar biasa! Dengan ketenangan sebanyak itu, setiap tantangan turnamen pasti bisa kamu hadapi dengan mantap.',
        ],
        complete: [
          'Juara sejati telah hadir di Hutan Bambu! Sorak-sorai penonton bergema dari sungai sampai gerbang timur.',
        ],
      },
    },
    resident_naga_3: {
      name: 'Pengelana Hutan Bambu',
      interactPrompt: '[Spasi / E] Sapa Pengelana',
      reactions: {
        early: [
          'Coba tekan Shift kalau ingin meluncur lebih cepat dalam gelembung airmu! Sudut hutan bambu juga menyimpan Koin Kuno.',
        ],
        growing: [
          'Langkahmu makin lincah, Xiao Li! Kalau sudah menjelajah wilayah lain, Shishi bisa membantumu pindah cepat antar-gerbang.',
        ],
        nearComplete: [
          'Langkahmu sudah melintasi berbagai wilayah pulau! Tinggal sedikit lagi seluruh harmoni Si Ling pulih kembali.',
        ],
        complete: [
          'Perjalananmu dari tepi hutan bambu hingga menyalakan lima kebajikan sungguh menginspirasi semua warga pulau!',
        ],
      },
    },

    // Wilayah Qilin
    resident_qilin_1: {
      name: 'Pelajar Kuil-Akademi',
      interactPrompt: '[Spasi / E] Sapa Pelajar',
      // TODO(review-matakin): Tinjau penyebutan Kuil-Akademi dan semangat belajar dalam tradisi Khong Hu Cu.
      reactions: {
        early: [
          'Selamat datang di pelataran Kuil-Akademi! Jangan lupa menyapa Baize dan membaca prasasti batu di sisi tangga.',
        ],
        growing: [
          'Cahaya kebajikanmu mulai tampak di bawah panji turnamen! Para pelajar di sini kagum pada kesungguhanmu belajar.',
        ],
        nearComplete: [
          'Hampir seluruh Lima Kebajikan menyala! Baize pasti sangat bangga melihat ketekunanmu menempuh Enam Seni.',
        ],
        complete: [
          'Luar biasa! Seluruh pelataran Kuil-Akademi bersukacita menyambut penyalaan lengkap Lima Kebajikan.',
        ],
      },
    },
    resident_qilin_2: {
      name: 'Penonton Arena Seni Li',
      interactPrompt: '[Spasi / E] Sapa Penonton',
      reactions: {
        early: [
          'Panji empat wilayah berkibar meriah hari ini! Di pelataran timur ini para peserta berlatih saling membalas salam dengan hormat.',
        ],
        growing: [
          'Kamu makin mantap, Xiao Li! Gerak yang tenang dan penuh hormat membuat pertandingan Seni Li indah ditonton.',
        ],
        nearComplete: [
          'Nama Xiao Li sudah dikenal di seluruh padang Qilin! Semua penonton menantikan babak puncak perjalananmu.',
        ],
        complete: [
          'Sungguh anggun dan bijaksana! Kamu memadukan ketangkasan turnamen dengan budi pekerti yang luhur.',
        ],
      },
    },
    resident_qilin_3: {
      name: 'Pengunjung Padang Qilin',
      interactPrompt: '[Spasi / E] Sapa Pengunjung',
      reactions: {
        early: [
          'Padang rumput Qilin begitu terang dan lapang. Ikuti jalan marmer ke selatan untuk menuju taman bunga Burung Hong!',
        ],
        growing: [
          'Senang bertemu lagi, Xiao Li! Berkat usaha gigihmu, suasana festival di puncak pulau terasa makin hangat.',
        ],
        nearComplete: [
          'Hebat sekali! Tidak banyak peserta yang mampu menyalakan kebajikan sebanyak itu dalam satu turnamen.',
        ],
        complete: [
          'Cahaya Lima Kebajikan menerangi seluruh Pulau Si Ling! Festival turnamen tahun ini tidak akan pernah terlupakan.',
        ],
      },
    },

    // Wilayah Kura-kura (Gui)
    resident_gui_1: {
      name: 'Penjaga Lentera Rawa',
      interactPrompt: '[Spasi / E] Sapa Penjaga',
      reactions: {
        early: [
          'Lentera batu redup menandai tepian rawa yang tenang. Ikuti jembatan papan kayu agar langkahmu tetap aman, Xiao Li.',
        ],
        growing: [
          'Kunang-kunang rawa ikut berkilau di dekatmu! Cahaya kebajikan yang kamu bawa menghangatkan pesisir Kura-kura.',
        ],
        nearComplete: [
          'Keteguhan hatimu sekuat karang pesisir Gui! Hampir semua kebajikan telah kamu satukan kembali.',
        ],
        complete: [
          'Pesisir rawa yang sunyi pun kini memancarkan ketenangan penuh. Selamat atas menyalanya seluruh Lima Kebajikan!',
        ],
      },
    },
    resident_gui_2: {
      name: 'Pengamat Dermaga Kereta',
      interactPrompt: '[Spasi / E] Sapa Pengamat',
      reactions: {
        early: [
          'Di dermaga selatan ini kereta mistis Seni Yu biasa dipacu. Kalau ingin uji keteguhan lain, tengok Tangga Gunung Tai di barat!',
        ],
        growing: [
          'Penampilanmu di turnamen sudah jadi buah bibir sampai ke dermaga selatan! Terus jaga fokusmu, Xiao Li.',
        ],
        nearComplete: [
          'Kecepatan dan kendalimu makin seimbang! Sedikit lagi seluruh wilayah pulau akan merayakan pencapaianmu.',
        ],
        complete: [
          'Dari tangga batu Gunung Tai hingga dermaga kereta Yu, semua penonton mengagumi keteguhan langkahmu!',
        ],
      },
    },
    resident_gui_3: {
      name: 'Pelancong Pesisir Gui',
      interactPrompt: '[Spasi / E] Sapa Pelancong',
      reactions: {
        early: [
          'Aku senang menyusuri pinggir rawa mencari Koin Kuno dan Gulungan. Kudengar Pixiu suka mencatat koleksi para penjelajah.',
        ],
        growing: [
          'Halo, Xiao Li! Semakin banyak kebajikan yang menyala, semakin tenang pula ombak gelap di pesisir selatan ini.',
        ],
        nearComplete: [
          'Kagum sekali melihat kemajuanmu! Tinggal satu atau dua langkah lagi menuju harmoni sempurna Pulau Si Ling.',
        ],
        complete: [
          'Kamu telah menaklukkan tantangan empat wilayah dengan hati tenang! Sungguh teladan bagi semua pelancong pulau.',
        ],
      },
    },

    // Wilayah Burung Hong (Fenghuang)
    resident_fenghuang_1: {
      name: 'Pengunjung Toko Pulau',
      interactPrompt: '[Spasi / E] Sapa Pengunjung',
      reactions: {
        early: [
          'Lampion merah-emas di sekitar Toko Pixiu meriah sekali! Kumpulkan Koin Kuno dan Gulungan dari tiap wilayah lalu tunjukkan padanya.',
        ],
        growing: [
          'Wah, peserta berbakat mampir ke taman bunga! Pixiu pasti makin bersemangat menyambutmu dengan kilau kebajikan itu.',
        ],
        nearComplete: [
          'Semua tamu di pelataran toko membicarakan prestasimu, Xiao Li! Festival Burung Hong terasa dua kali lebih semarak.',
        ],
        complete: [
          'Selamat, Xiao Li! Seluruh taman bunga merah-emas bersorak menyambut koi pemberani yang menyalakan Lima Kebajikan!',
        ],
      },
    },
    resident_fenghuang_2: {
      name: 'Pecinta Musik Taman',
      interactPrompt: '[Spasi / E] Sapa Pecinta Musik',
      reactions: {
        early: [
          'Dengarkan dentang lonceng perunggu dan petikan guqin dari Paviliun Seni Yue! Melodinya membuat hati terasa tenteram.',
        ],
        growing: [
          'Harmoni taman bunga semakin hidup sejak kamu mulai menyalakan kebajikan! Jangan lupa mampir ke paviliun kecil di timur laut.',
        ],
        nearComplete: [
          'Alunan musik di taman seolah ikut merayakan perjalananmu! Hampir seluruh cahaya kebajikan kembali menyatu.',
        ],
        complete: [
          'Nada guqin, lonceng perunggu, dan lima cahaya kebajikan kini berpadu dalam harmoni yang sempurna!',
        ],
      },
    },
    resident_fenghuang_3: {
      name: 'Penikmat Festival Bunga',
      interactPrompt: '[Spasi / E] Sapa Penonton',
      reactions: {
        early: [
          'Gerbang lengkung merah-emas ini selalu jadi tempat favorit penonton berfoto dan bersantai selama turnamen berlangsung.',
        ],
        growing: [
          'Kelopak bunga berterbangan lembut menyambutmu, Xiao Li! Terus jelajahi tiap sudut pulau ya.',
        ],
        nearComplete: [
          'Betapa cepatnya kamu bertumbuh! Dari satu wilayah ke wilayah lain, semua penonton mendukung langkahmu.',
        ],
        complete: [
          'Seluruh empat wilayah Si Ling kini kembali serasi berkat ketekunanmu. Selamat menikmati kemeriahan festival!',
        ],
      },
    },
  } satisfies Record<ResidentNpcId, ResidentDialogText>,

  steles: {
    // TODO(review-matakin): Tinjau seluruh teks prasasti batu (pepatah klasik, Wu Chang,
    // Liu Yi, Taishan, Yueji, dan simbolisme Si Ling) agar akurat dan penuh hormat.
    stele_naga_koi: {
      title: 'Prasasti Sungai Naga',
      mapLabel: 'Prasasti',
      interactPrompt: '[Spasi / E] Baca Prasasti Sungai Naga',
      lines: [
        '“Sungai yang mengalir jauh tak pernah tergesa, namun selalu sampai ke muara.”',
        'Prasasti ini mengenang legenda koi kecil Pulau Si Ling: ketekunan menumbuhkan budi pekerti akan membuka jalan menuju Gerbang Naga.',
        'Catatan kecil di tepi batu: "Di balik rimbun bambu sisi timur jalan selatan, air kolam yang tenang masih menyimpan petuah sesepuh koi."',
      ],
    },
    stele_naga_archery: {
      title: 'Prasasti Bambu Lentur',
      mapLabel: 'Prasasti',
      interactPrompt: '[Spasi / E] Baca Prasasti Bambu',
      // TODO(review-matakin): Verifikasi redaksi pepatah refleksi diri pemanah (fan qiu zhu ji) dalam Mengzi/Liji.
      lines: [
        '“Bambu yang lentur tak patah oleh angin; pemanah yang bijak memeriksa hatinya sendiri ketika anak panah meleset.”',
        'Di Hutan Bambu Wilayah Naga, ketenangan napas dan cinta kasih (Ren) selalu dijunjung lebih tinggi daripada sekadar kemenangan.',
      ],
    },
    stele_qilin_six_arts: {
      title: 'Prasasti Enam Seni (Liu Yi)',
      mapLabel: 'Prasasti',
      interactPrompt: '[Spasi / E] Baca Prasasti Enam Seni',
      // TODO(review-matakin): Tinjau penjelasan ringkas Enam Seni (Liu Yi) pada prasasti Kuil-Akademi.
      lines: [
        '“Enam Seni melatih raga agar seimbang dan batin agar teratur: Li, Yue, She, Yu, Kaligrafi, dan Berhitung.”',
        'Kuil-Akademi di Wilayah Qilin dibangun sebagai ruang persaudaraan tempat para peserta mengasah ketangkasan sambil saling menghormati.',
      ],
    },
    stele_qilin_virtues: {
      title: 'Prasasti Lima Kebajikan (Wu Chang)',
      mapLabel: 'Prasasti',
      interactPrompt: '[Spasi / E] Baca Prasasti Wu Chang',
      // TODO(review-matakin): Tinjau redaksi prasasti mengenai Lima Kebajikan (Wu Chang: Ren, Yi, Li, Zhi, Xin)
      // serta petunjuk samar menuju Ruang Kitab Si Shu di balik sisi timur Kuil-Akademi.
      lines: [
        '“Ren menumbuhkan kasih, Yi menegakkan kebenaran, Li menjaga kesusilaan, Zhi menerangi kebijaksanaan, dan Xin mengokohkan kepercayaan.”',
        'Kelima cahaya inilah yang menopang harmoni empat wilayah Pulau Si Ling dari generasi ke generasi.',
        'Ukiran samar di alas prasasti: "Bagi pelajar yang tekun mencari akar ajaran, celah pohon emas di tepi paling timur belakang Kuil-Akademi menyimpan empat kitab pusaka."',
      ],
    },
    stele_gui_taishan: {
      title: 'Prasasti Puncak Gunung Tai',
      mapLabel: 'Prasasti',
      interactPrompt: '[Spasi / E] Baca Prasasti Gunung Tai',
      // TODO(review-matakin): Tinjau rujukan pepatah klasik mendaki Gunung Tai (Taishan) untuk meluaskan wawasan.
      lines: [
        '“Setapak demi setapak menapaki tangga batu, pandangan pun meluas melampaui kabut di bawah.”',
        'Wilayah Kura-kura mengajarkan bahwa kesabaran yang tenang dan wawasan yang jernih (Zhi) mampu melewati jalan terjal sekalipun.',
      ],
    },
    stele_gui_chariot: {
      title: 'Prasasti Dermaga Lintasan Lurus',
      mapLabel: 'Prasasti',
      interactPrompt: '[Spasi / E] Baca Prasasti Lintasan',
      // TODO(review-matakin): Tinjau pepatah mengenai ketertiban lintasan kereta dan kebajikan Yi (Kebenaran).
      lines: [
        '“Kusir yang lurus memegang kendali bukan karena tergesa, melainkan karena patuh pada jalur kebenaran.”',
        'Di pesisir selatan ini, balap kereta Seni Yu mengingatkan setiap peserta untuk melaju cepat tanpa kehilangan kendali diri.',
      ],
    },
    stele_fenghuang_harmony: {
      title: 'Prasasti Harmoni Nada',
      mapLabel: 'Prasasti',
      interactPrompt: '[Spasi / E] Baca Prasasti Harmoni',
      // TODO(review-matakin): Tinjau rujukan ajaran musik klasik (Yueji) tentang ketulusan hati dan harmoni bersama.
      lines: [
        '“Ketika petikan guqin dan dentang lonceng perunggu menepati irama dengan tulus, hati yang berbeda pun berpadu dalam damai.”',
        'Di Taman Bunga Burung Hong, Seni Yue merayakan kejujuran dan sikap dapat dipercaya (Xin) dalam setiap ketukan.',
      ],
    },
    stele_fenghuang_festival: {
      title: 'Prasasti Persatuan Si Ling',
      mapLabel: 'Prasasti',
      interactPrompt: '[Spasi / E] Baca Prasasti Si Ling',
      lines: [
        '“Bambu Naga, bunga Burung Hong, pesisir Kura-kura, dan padang Qilin — empat warna berbeda yang menjaga satu pulau.”',
        'Setiap kali Turnamen Enam Seni digelar, warga dari keempat penjuru berkumpul merayakan persahabatan dan semangat belajar bersama.',
      ],
    },
  } satisfies Record<SteleId, SteleText>,

  signposts: {
    sign_naga_crossroad: {
      title: 'Papan Arah — Persimpangan Naga',
      interactPrompt: '[Spasi / E] Baca Papan Arah',
      lines: [
        'BARAT: Jembatan Kayu & Shishi Penjaga Gerbang Naga  •  TENGAH: Pelataran Memanah (Wasit Xiezhi).',
        'TIMUR: Gerbang menuju Wilayah Qilin (Kuil-Akademi)  •  SELATAN: Gerbang menuju Wilayah Kura-kura (Pesisir & Rawa).',
      ],
    },
    sign_qilin_crossroad: {
      title: 'Papan Arah — Persimpangan Qilin',
      interactPrompt: '[Spasi / E] Baca Papan Arah',
      lines: [
        'UTARA: Tangga Batu Lebar menuju Kuil-Akademi & Pustakawan Baize  •  TIMUR: Arena Seni Li (Tata Krama).',
        'BARAT: Gerbang menuju Wilayah Naga & Shishi Qilin  •  SELATAN: Jalur Pengembaraan & Gerbang Wilayah Burung Hong.',
      ],
    },
    sign_gui_crossroad: {
      title: 'Papan Arah — Persimpangan Kura-kura',
      interactPrompt: '[Spasi / E] Baca Papan Arah',
      lines: [
        'UTARA: Shishi Kura-kura & Gerbang Wilayah Naga  •  BARAT: Jembatan Rawa menuju Tangga Gunung Tai.',
        'SELATAN: Dermaga Kayu Lintasan Kereta Yu  •  TIMUR: Gerbang menuju Wilayah Burung Hong (Taman Bunga).',
      ],
    },
    sign_fenghuang_crossroad: {
      title: 'Papan Arah — Persimpangan Burung Hong',
      interactPrompt: '[Spasi / E] Baca Papan Arah',
      lines: [
        'UTARA: Gerbang Lengkung Taman, Shishi & Wilayah Qilin  •  TIMUR LAUT: Toko Pulau Pixiu & Paviliun Taman.',
        'BARAT: Gerbang menuju Wilayah Kura-kura  •  SELATAN: Lapangan Cuju (Barat Daya) & Paviliun Seni Yue (Tenggara).',
      ],
    },
  } satisfies Record<SignpostId, SignpostText>,

  collectibles: {
    coinName: 'Koin Kuno',
    scrollName: 'Gulungan',
    items: {
      coin_naga_1: {
        name: 'Koin Kuno Hutan Bambu Barat',
        regionNote: 'Ditemukan di sudut rindang barat laut Wilayah Naga.',
      },
      coin_naga_2: {
        name: 'Koin Kuno Tepi Sungai Selatan',
        regionNote: 'Ditemukan di celah rumpun bambu barat daya Wilayah Naga.',
      },
      scroll_naga: {
        name: 'Gulungan Catatan Pemanah Naga',
        regionNote: 'Catatan lama arah angin sungai di utara pelataran Naga.',
      },
      coin_qilin_1: {
        name: 'Koin Kuno Padang Emas',
        regionNote: 'Ditemukan di sudut barat laut padang rumput Qilin.',
      },
      coin_qilin_2: {
        name: 'Koin Kuno Panji Turnamen',
        regionNote: 'Ditemukan di padang tenggara Wilayah Qilin.',
      },
      scroll_qilin: {
        name: 'Gulungan Pustaka Kuil-Akademi',
        regionNote: 'Salinan ringkas catatan pelajar di sisi timur Kuil-Akademi.',
      },
      coin_gui_1: {
        name: 'Koin Kuno Rawa Utara',
        regionNote: 'Ditemukan di antara batu berlumut barat laut Wilayah Kura-kura.',
      },
      coin_gui_2: {
        name: 'Koin Kuno Lentera Pesisir',
        regionNote: 'Ditemukan di tepi rawa timur laut dekat gerbang Gui.',
      },
      scroll_gui: {
        name: 'Gulungan Peta Dermaga Gui',
        regionNote: 'Catatan jalur papan rawa di pesisir barat daya Kura-kura.',
      },
      coin_fenghuang_1: {
        name: 'Koin Kuno Bukit Peoni',
        regionNote: 'Ditemukan di taman bunga barat laut Wilayah Burung Hong.',
      },
      coin_fenghuang_2: {
        name: 'Koin Kuno Teras Bunga Selatan',
        regionNote: 'Ditemukan di hamparan bunga selatan Wilayah Burung Hong.',
      },
      scroll_fenghuang: {
        name: 'Gulungan Syair Paviliun Bunga',
        regionNote: 'Catatan melodi festival di dekat paviliun timur Burung Hong.',
      },
    } satisfies Record<CollectibleId, CollectibleItemText>,
  },

  playableSpots: {
    li_ritual: {
      title: 'Arena Seni Li (Tata Krama & Etiket)',
      mapLabel: 'Seni Li',
      interactPrompt: '[Spasi / E] Tantang Seni Li',
      // TODO(review-matakin): Tinjau deskripsi cabang seni Li (tata krama & saling memberi
      // salam hormat) serta kaitannya dengan kebajikan Li (Kesusilaan) tanpa mengarang ritual.
      introLines: [
        'Selamat datang di Pelataran Seni Li, Xiao Li! Di sini para pelajar berlatih saling membalas salam dengan ketenangan dan sikap hormat.',
        'Perhatikan salam dari Mitra Etiket Qilin lalu balas tepat saat memasuki Zona Balas: tekan Panah Kiri/A untuk Salam Hormat atau Panah Kanan/D untuk Membungkuk.',
        'Selesaikan 8 pertukaran salam dengan skor minimal 500 (maksimal 2 kali salah) untuk menyalakan kebajikan Li (Kesusilaan). Siap bertanding?',
      ],
      victoryRepeatLines: [
        'Salam penuh hormat, Xiao Li! Cahaya kebajikan Li (Kesusilaan) sudah bersinar bersamamu.',
        'Pelataran Qilin selalu terbuka bagi yang ingin melatih keselarasan gerak dan tata krama. Ingin berlatih Seni Li lagi?',
      ],
    },
    mount_tai_climb: {
      title: 'Tangga Batu Mendaki Gunung Tai',
      mapLabel: 'Gunung Tai',
      interactPrompt: '[Spasi / E] Mulai Mendaki Gunung Tai',
      // TODO(review-matakin): Tinjau penggambaran simbolik mendaki Gunung Tai (Taishan)
      // dan pemetaannya terhadap kebajikan Zhi (Kebijaksanaan) dalam tradisi Khong Hu Cu.
      introLines: [
        'Di hadapanmu terbentang Tangga Batu Gunung Tai yang menjulang menembus kabut pesisir Wilayah Kura-kura.',
        'Gunakan Panah Kiri/A dan Panah Kanan/D untuk berpindah jalur menghindari batu menggelinding dan penghalang tangga.',
        'Jaga keteguhan langkah hingga ketinggian 1000 meter di puncak untuk menyalakan kebajikan Zhi (Kebijaksanaan). Siap mendaki?',
      ],
      victoryRepeatLines: [
        'Puncak Gunung Tai telah kamu capai dan cahaya kebajikan Zhi (Kebijaksanaan) sudah bersinar!',
        'Angin puncak tetap menantang keteguhan hati. Ingin mendaki tangga batu Gunung Tai sekali lagi?',
      ],
    },
    yu_chariot: {
      title: 'Lintasan Seni Yu (Kereta Mistis)',
      mapLabel: 'Seni Yu',
      interactPrompt: '[Spasi / E] Tantang Balap Kereta Yu',
      // TODO(review-matakin): Tinjau deskripsi cabang Seni Yu (mengemudi kereta yang ditarik
      // makhluk mistis), rujukan ketertiban jalan/lintasan, dan kaitannya dengan kebajikan Yi (Kebenaran).
      introLines: [
        'Selamat datang di Lintasan Seni Yu, Xiao Li! Di dermaga pesisir Wilayah Kura-kura ini, para peserta menguji ketenangan kendali dalam balap kereta mistis.',
        'Kendalikan kereta yang ditarik kuda naga mistis: gunakan Panah Atas/Bawah atau A untuk pindah jalur menghindari rintangan, dan tekan Spasi atau D untuk memacu akselerasi.',
        'Capai garis finis 1200 meter mendahului Kereta Penantang Gui untuk menyalakan kebajikan Yi (Kebenaran). Siap berpacu?',
      ],
      victoryRepeatLines: [
        'Kendali keretamu sungguh mantap, Xiao Li! Cahaya kebajikan Yi (Kebenaran) sudah bersinar bersamamu.',
        'Lintasan pesisir selalu siap bagi yang ingin melatih keseimbangan dan ketepatan laju. Ingin membalap di Seni Yu sekali lagi?',
      ],
    },
    yue_music: {
      title: 'Paviliun Seni Yue (Musik)',
      mapLabel: 'Seni Yue',
      interactPrompt: '[Spasi / E] Mainkan Seni Yue (Musik)',
      // TODO(review-matakin): Tinjau deskripsi cabang Seni Yue (musik guqin dan lonceng perunggu /
      // bianzhong) serta kaitannya dengan kebajikan Xin (Dapat Dipercaya) dan harmoni batin.
      introLines: [
        'Selamat datang di Paviliun Seni Yue di Taman Bunga Burung Hong! Di sini alunan guqin dan dentang lonceng perunggu berpadu menjaga harmoni pulau.',
        'Amati nada yang mengalir menuju Garis Ketukan: tekan Panah Kiri/A untuk memetik Guqin (jalur atas) atau Panah Kanan/D untuk membunyikan Lonceng Perunggu (jalur bawah).',
        'Tuntaskan lagu dengan akurasi minimal 70% untuk menyalakan kebajikan Xin (Dapat Dipercaya). Siap menabuh harmoni?',
      ],
      victoryRepeatLines: [
        'Alunan guqin dan lonceng perunggunya sungguh selaras, Xiao Li! Cahaya kebajikan Xin (Dapat Dipercaya) sudah bersinar bersamamu.',
        'Paviliun taman bunga selalu menyambut nada yang tulus dan tenang. Ingin memainkan Seni Yue sekali lagi?',
      ],
    },
    journey_run: {
      title: 'Jalur Pengembaraan Kongzi',
      mapLabel: 'Pengembaraan',
      interactPrompt: '[Spasi / E] Mulai Pengembaraan Kongzi',
      // TODO(review-matakin): Tinjau deskripsi cabang Pengembaraan Kongzi (lari jarak jauh antarnegeri
      // dengan pengelolaan stamina), peran Xiao Li sebagai pelari, kehadiran Kongzi hanya sebagai
      // suara narasi/petuah dan siluet guru, serta pemetaannya ke kebajikan Zhi (Kebijaksanaan).
      introLines: [
        'Di hadapanmu membentang Jalur Pengembaraan Kongzi — lintasan lari jarak jauh antarnegeri yang menguji keseimbangan napas dan keteguhan Xiao Li.',
        'Tahan Spasi / → / D untuk Pacu Langkah (menguras stamina), lepas untuk lari stabil, atau tahan ← / A untuk Atur Napas agar stamina cepat pulih sebelum tanjakan.',
        'Dengarkan suara petuah Guru Kongzi di setiap perbatasan negeri dan capai garis akhir 1500 meter dalam 36 detik untuk menyalakan kebajikan Zhi (Kebijaksanaan). Siap berlari?',
      ],
      victoryRepeatLines: [
        'Langkahmu begitu terukur melintasi empat negeri, Xiao Li! Cahaya kebajikan Zhi (Kebijaksanaan) sudah bersinar bersamamu.',
        'Suara petuah di sepanjang jalan antarnegeri selalu siap menemanimu berlatih keseimbangan. Ingin menempuh Pengembaraan Kongzi lagi?',
      ],
    },
    cuju_ball: {
      title: 'Lapangan Cuju Bukit Bunga',
      mapLabel: 'Cuju',
      interactPrompt: '[Spasi / E] Tantang Pertandingan Cuju',
      // TODO(review-matakin): Tinjau deskripsi cabang Cuju (sepak bola kuno Tiongkok format tim),
      // semangat persaudaraan & kerja sama tim, serta pemetaannya ke kebajikan Ren (Cinta Kasih).
      introLines: [
        'Selamat datang di Lapangan Cuju Bukit Bunga! Dalam sepak bola kuno Tiongkok ini, Xiao Li memimpin tim bersama dua rekan setim melawan Tim Burung Hong.',
        'Gunakan ↑ / ↓ / A untuk berpindah jalur posisi, dan tekan Spasi / → / D untuk Mengoper ke rekan terbuka, Menendang ke gawang, atau Mencegat bola lawan.',
        'Cetak gol lebih banyak dari Tim Burung Hong dalam 60 detik (atau capai 5 gol lebih dulu) untuk menyalakan kebajikan Ren (Cinta Kasih). Siap bertanding?',
      ],
      victoryRepeatLines: [
        'Kerja sama timmu di lapangan Cuju sungguh kompak, Xiao Li! Cahaya kebajikan Ren (Cinta Kasih) sudah bersinar bersamamu.',
        'Lapangan merah-emas Bukit Bunga selalu meriah untuk pertandingan persahabatan. Ingin bermain Cuju sekali lagi?',
      ],
    },
  } satisfies Record<PlayableMiniGameSpotId, PlayableSpotText>,

  placeholders: {} as Record<UpcomingMiniGameId, PlaceholderSpotText>,

  bonusSpots: {
    shu_calligraphy: {
      title: 'Meja Bonus Seni Shu — Kaligrafi (書)',
      mapLabel: 'Kaligrafi (Shu)',
      interactPrompt: '[Spasi / E] Latih Kaligrafi (Shu)',
      // TODO(review-matakin): Tinjau deskripsi Seni Shu (Kaligrafi / 書), urutan goresan (bishun),
      // dan kedudukan cabang bonus Enam Seni (Liu Yi) yang memberi Lencana Bonus tanpa mengubah Wu Chang 5/5.
      introLines: [
        'Selamat datang di Meja Kaligrafi Kuil-Akademi, Xiao Li! Seni Shu (書 / Kaligrafi) adalah salah satu pilar Enam Seni klasik (Liu Yi) yang melatih kesabaran, ketertiban, dan kejernihan batin.',
        'Ikuti urutan goresan (bishun) tiga aksara klasik — 工 (Ketekunan), 仁 (Cinta Kasih), dan 正 (Kelurusan Hati). Pilih arah goresan dengan ←/A (Sapuan Kiri), ↓/S (Tegak), atau →/D (Datar), lalu tekan Spasi/Enter tepat saat indikator irama berada di zona emas.',
        'Tuntaskan 12 goresan dengan skor minimal 780 dan akurasi ≥ 70% untuk meraih Lencana Bonus Enam Seni (Kaligrafi). Cabang bonus ini melengkapi Enam Seni tanpa mengubah hitungan 5/5 Lima Kebajikan. Siap menggores kuas?',
      ],
      victoryRepeatLines: [
        'Goresan kuasmu begitu tenang dan tertib, Xiao Li! Lencana Bonus Seni Shu (Kaligrafi) telah tersimpan di catatan Kuil-Akademi.',
        'Kertas xuan dan tinta segar selalu menunggumu di sayap barat pelataran ini. Ingin berlatih Kaligrafi (Shu) sekali lagi?',
      ],
    },
    shu_math: {
      title: 'Meja Bonus Seni Shu — Hitung (數)',
      mapLabel: 'Hitung (Shu)',
      interactPrompt: '[Spasi / E] Tantang Hitung Sempoa (Shu)',
      // TODO(review-matakin): Tinjau deskripsi Seni Shu (Berhitung / 數), alat hitung tradisional
      // Sempoa (Suanpan) & Tongkat Hitung (Chou Suan), serta peran Lencana Bonus Enam Seni.
      introLines: [
        'Selamat datang di Meja Hitung Kuil-Akademi, Xiao Li! Seni Shu (數 / Berhitung) melengkapi Enam Seni klasik (Liu Yi) untuk mengasah ketelitian, keteraturan pikir, dan kejujuran hitungan.',
        'Baca teka-teki yang ditampilkan dengan Tongkat Hitung tradisional (Chou Suan), lalu atur biji Sempoa (Suanpan): gunakan ←/→ (A/D) untuk memilih tiang Puluhan atau Satuan, ↑/↓ (W/S) untuk menggeser biji (biji atas = 5, biji bawah = 1), lalu Spasi/Enter untuk memeriksa jawaban.',
        'Jawab benar minimal 4 dari 6 ronde cepat dengan skor minimal 640 untuk meraih Lencana Bonus Enam Seni (Hitung). Cabang bonus ini melengkapi Enam Seni tanpa mengubah hitungan 5/5 Lima Kebajikan. Siap berhitung?',
      ],
      victoryRepeatLines: [
        'Ketelitian sempoamu mengagumkan, Xiao Li! Lencana Bonus Seni Shu (Hitung) telah tercatat rapi di Kuil-Akademi.',
        'Biji sempoa dan tongkat hitung selalu siap mengasah ketajaman pikirmu. Ingin mencoba tantangan Hitung (Shu) sekali lagi?',
      ],
    },
  } satisfies Record<BonusMiniGameId, PlayableSpotText>,

  archery: {
    // TODO(review-matakin): Tinjau deskripsi seni She dan pepatah refleksi diri saat meleset.
    title: 'Seni She: Memanah',
    subtitle: 'Amati angin dan lepaskan panah dengan satu tombol',
    shootPrompt: 'Tekan [Spasi] atau Klik untuk Memanah',
    flyingLabel: 'Anak panah meluncur...',
    arrowCounter: (current: number, total: number): string =>
      `Panah ${current}/${total}`,
    scoreLabel: (score: number): string => `Skor: ${score}`,
    targetScoreLabel: (passingScore: number): string =>
      `Target Menang: ${passingScore}`,
    windHeading: 'Angin',
    windCalm: 'Tenang (0)',
    windLeft: (strength: number): string => `Kiri ${strength}`,
    windRight: (strength: number): string => `Kanan ${strength}`,
    hitRatings: {
      bullseye: 'Tepat Sasaran! (+100)',
      inner: 'Sangat Baik! (+75)',
      middle: 'Baik (+50)',
      outer: 'Cukup (+25)',
      miss: 'Meleset (+0)',
    },
    // TODO(review-matakin): Verifikasi redaksi ungkapan refleksi diri (fan qiu zhu ji).
    missReflection: 'Panah meleset? Tenangkan napas dan periksa diri sendiri.',
    resultHeadingWin: 'Tantangan She Berhasil!',
    resultHeadingLose: 'Belum Mencapai Target',
    resultScoreLine: (score: number, maxScore: number, passingScore: number): string =>
      `Skor Akhir: ${score} / ${maxScore}  (Target: ${passingScore})`,
    resultWinDetail: (virtueName: string): string =>
      `Xiezhi mengesahkan kemenanganmu! Kebajikan ${virtueName} kini menyala.`,
    resultLoseDetail:
      'Jangan berkecil hati. Amati arah angin, tenangkan diri, dan coba kembali.',
    returnToIslandButton: 'Kembali ke Pulau',
    playAgainButton: 'Main Lagi',
    resultControlsHint: 'Spasi / Enter: Kembali ke Pulau  •  R: Main Lagi',
  },

  liRitual: {
    // TODO(review-matakin): Tinjau seluruh istilah dan deskripsi Seni Li (Ritual/Tata Krama),
    // aksara Hanzi 敬 (Jing/Hormat) & 禮 (Li/Kesusilaan), serta redaksi gerakan salam sopan.
    title: 'Seni Li: Tenis Meja Etiket',
    subtitle: 'Balas setiap salam lawan dengan gerakan dan tempo yang serasi',
    opponentName: 'Mitra Etiket Qilin',
    playerName: 'Xiao Li',
    exchangeCounter: (current: number, total: number): string =>
      `Salam ${current}/${total}`,
    scoreLabel: (score: number): string => `Skor: ${score}`,
    targetScoreLabel: (passingScore: number): string =>
      `Target Menang: ${passingScore}`,
    calmLabel: 'Ketenangan',
    comboLabel: (streak: number): string => `Serasi x${streak}`,
    zoneHint: 'ZONA BALAS',
    controlsHint: '← / A: Salam Hormat  •  → / D: Membungkuk  (atau Klik Tombol)',
    moves: {
      salute: {
        name: 'Salam Hormat',
        shortName: 'Hormat',
        buttonHint: '[← / A]',
        symbol: '敬',
      },
      bow: {
        name: 'Membungkuk',
        shortName: 'Bungkuk',
        buttonHint: '[→ / D]',
        symbol: '禮',
      },
    } satisfies Record<
      EtiquetteMove,
      { name: string; shortName: string; buttonHint: string; symbol: string }
    >,
    incomingCallout: (moveName: string): string => `Lawan memberi: ${moveName}!`,
    returnCallout: 'Balasan serasi meluncur balik!',
    grades: {
      perfect: 'Sempurna! Sangat Serasi (+100)',
      good: 'Baik! Etiket Tepat (+70)',
      early: 'Terlalu Cepat — Tunggu di Zona Balas (+0)',
      late: 'Terlambat Membalas Salam (+0)',
      wrong_move: 'Gerakan Kurang Selaras dengan Salam Lawan (+0)',
    } satisfies Record<ReturnTimingGrade, string>,
    // TODO(review-matakin): Verifikasi pesan nilai keselarasan dan sikap hormat dalam Seni Li.
    etiquetteNote:
      'Dalam Seni Li, ketenangan tempo dan ketulusan membalas salam menjaga harmoni bersama.',
    resultHeadingWin: 'Tantangan Seni Li Berhasil!',
    resultHeadingLose: 'Harmoni Etiket Belum Tercapai',
    resultScoreLine: (score: number, maxScore: number, passingScore: number): string =>
      `Skor Akhir: ${score} / ${maxScore}  (Target: ${passingScore})`,
    resultBreakdown: (perfect: number, good: number, mistakes: number): string =>
      `Sempurna: ${perfect}  •  Baik: ${good}  •  Salah: ${mistakes}`,
    resultWinDetail: (virtueName: string): string =>
      `Pertukaran salam berlangsung penuh hormat! Kebajikan ${virtueName} kini menyala.`,
    resultLoseMistakesDetail:
      'Ketenangan ritme terputus karena terlalu banyak kesalahan. Amati simbol salam dan coba lagi.',
    resultLoseScoreDetail:
      'Skor belum mencapai target. Balas tepat saat lencana salam memasuki Zona Balas emas.',
    returnToIslandButton: 'Kembali ke Pulau',
    playAgainButton: 'Main Lagi',
    resultControlsHint: 'Spasi / Enter: Kembali ke Pulau  •  R: Main Lagi',
    modeSelect: {
      heading: 'Pilih Mode Seni Li',
      subtitle: 'Tentukan latihan turnamen 1 pemain atau duel etiket lokal 2 pemain di satu keyboard.',
      onePlayerTitle: '1 Pemain (Turnamen)',
      onePlayerDesc: 'Lawan Mitra Etiket Qilin & nyalakan Kebajikan Li.',
      twoPlayerTitle: '2 Pemain (Lokal)',
      twoPlayerDesc: 'Duel etiket P1 vs P2 tanpa mengubah progres turnamen.',
      p1KeysSummary: 'Pemain 1 (Kiri): [A/F] Salam Hormat • [D/G] Membungkuk',
      p2KeysSummary: 'Pemain 2 (Kanan): [←/K] Salam Hormat • [→/L] Membungkuk',
      controlsHint: '←/→ atau 1/2 pilih • Spasi/Enter/Klik mulai • Esc kembali',
    },
    twoPlayer: {
      title: 'Seni Li — Mode 2 Pemain Lokal',
      p1Name: 'Pemain 1 (Xiao Li)',
      p2Name: 'Pemain 2 (Mitra Qilin)',
      p1Short: 'P1',
      p2Short: 'P2',
      p1ScoreLabel: (score: number): string => `P1: ${score}`,
      p2ScoreLabel: (score: number): string => `P2: ${score}`,
      p1TurnCallout: (moveName: string): string => `Giliran P1! Balas: ${moveName}`,
      p2TurnCallout: (moveName: string): string => `Giliran P2! Balas: ${moveName}`,
      p1ReturnCallout: 'Balasan P1 meluncur ke sisi P2!',
      p2ReturnCallout: 'Balasan P2 meluncur ke sisi P1!',
      p1ControlsLine: 'P1: [A / F] Salam Hormat  •  [D / G] Membungkuk',
      p2ControlsLine: 'P2: [← / K] Salam Hormat  •  [→ / L] Membungkuk',
      zoneHintP1: 'ZONA P1',
      zoneHintP2: 'ZONA P2',
      resultHeadingP1Win: 'Pemain 1 Menang!',
      resultHeadingP2Win: 'Pemain 2 Menang!',
      resultHeadingDraw: 'Pertandingan Seri!',
      resultScoreLine: (p1Score: number, p2Score: number): string =>
        `Skor Akhir: Pemain 1 (${p1Score})  vs  Pemain 2 (${p2Score})`,
      resultBreakdown: (
        p1Perfect: number,
        p1Mistakes: number,
        p2Perfect: number,
        p2Mistakes: number,
      ): string =>
        `P1 Sempurna ${p1Perfect} / Salah ${p1Mistakes}  •  P2 Sempurna ${p2Perfect} / Salah ${p2Mistakes}`,
      resultNoteNoProgress:
        'Mode 2 Pemain Lokal bersifat persahabatan dan tidak mengubah progres Lima Kebajikan atau skor turnamen.',
      rematchButton: 'Tanding Ulang',
      changeModeButton: 'Ganti Mode',
      resultControlsHint: 'R: Tanding Ulang  •  M: Ganti Mode  •  Spasi/Enter: Pulau',
    },
  },

  mountTai: {
    // TODO(review-matakin): Tinjau deskripsi edukatif Mendaki Gunung Tai (Taishan)
    // dan rujukan klasik tentang meluaskan wawasan dari puncak gunung.
    title: 'Mendaki Gunung Tai',
    subtitle: 'Tapaki tangga batu dan hindari rintangan hingga puncak',
    altitudeLabel: (current: number, target: number): string =>
      `${current} m / ${target} m`,
    progressPercent: (percent: number): string => `${percent}%`,
    summitLabel: 'Puncak',
    scoreLabel: (score: number): string => `Skor: ${score}`,
    livesLabel: 'Keteguhan',
    controlsHint: '← / A: Kiri  •  → / D: Kanan  (atau Klik)',
    summitApproaching: 'Gerbang Puncak Gunung Tai terlihat di depan!',
    obstacleHitFeedback: 'Tersandung rintangan! Jaga keteguhan langkah.',
    steadyFeedback: 'Langkah mantap menapaki tangga batu!',
    resultHeadingWin: 'Puncak Gunung Tai Tercapai!',
    resultHeadingLose: 'Langkah Terhenti di Tangga Batu',
    resultAltitudeLine: (altitude: number, target: number, percent: number): string =>
      `Ketinggian: ${altitude} m / ${target} m (${percent}%)`,
    resultScoreLine: (score: number, maxScore: number): string =>
      `Skor Akhir: ${score} / ${maxScore}`,
    resultWinDetail: (virtueName: string): string =>
      `Dari puncak Gunung Tai, pandangan menjadi luas! Kebajikan ${virtueName} kini menyala.`,
    resultLoseDetail:
      'Keteguhan habis sebelum mencapai puncak. Amati jalur tangga yang terbuka dan coba mendaki kembali.',
    returnToIslandButton: 'Kembali ke Pulau',
    playAgainButton: 'Main Lagi',
    resultControlsHint: 'Spasi / Enter: Kembali ke Pulau  •  R: Main Lagi',
  },

  yuChariot: {
    // TODO(review-matakin): Tinjau istilah Seni Yu (mengemudi kereta), makhluk mistis penarik kereta,
    // dan pesan kebajikan Yi (Kebenaran) mengenai menempuh jalur dengan lurus dan penuh kendali.
    title: 'Seni Yu: Balap Kereta Mistis',
    distanceLabel: (current: number, target: number): string =>
      `Jarak: ${current} m / ${target} m`,
    rankLeading: (gapMeters: number): string =>
      gapMeters > 0 ? `Posisi #1 (+${gapMeters} m)` : 'Posisi #1 (Sejajar)',
    rankTrailing: (gapMeters: number): string => `Posisi #2 (-${gapMeters} m)`,
    scoreLabel: (score: number): string => `Skor: ${score}`,
    boostEnergyLabel: 'Energi Pacu',
    boostStatusActive: 'MELESAT!',
    boostStatusReady: 'Siap Pacu',
    boostStatusCharging: 'Mengisi...',
    progressHeading: 'Progres',
    finishLabel: 'Finis',
    rivalLabel: 'Penantang Gui',
    switchLaneButton: 'Pindah Jalur',
    switchLaneKeyHint: '[↑ / ↓ / W / S / A]',
    boostButton: 'Pacu Akselerasi',
    boostKeyHint: '[Spasi / → / D]',
    controlsHint:
      '↑/↓/A: Pindah Jalur  •  Spasi/D: Akselerasi  (atau Klik Tombol)',
    steadyFeedback: 'Kendali stabil! Hindari rintangan dan pacu saat jalur kosong.',
    hitFeedback: 'Menabrak rintangan! Laju melambat sejenak.',
    boostActiveFeedback: 'Kuda naga mistis melesat kencang di lintasan!',
    boostNotReadyFeedback: 'Energi Pacu belum cukup — melaju tenang untuk mengisi.',
    finishApproachingFeedback: 'Garis finis terlihat di depan! Pertahankan laju!',
    resultHeadingWin: 'Juara Balap Kereta Yu!',
    resultHeadingLose: 'Penantang Mencapai Finis Lebih Dulu',
    resultWinSummary: (timeText: string, leadMeters: number): string =>
      `Posisi #1  •  Waktu ${timeText} dtk  •  Unggul +${leadMeters} m`,
    resultLoseSummary: (distance: number, target: number): string =>
      `Posisi #2  •  Jarak Ditempuh: ${distance} m / ${target} m`,
    resultStatsLine: (dodged: number, hits: number, boosts: number): string =>
      `Rintangan Terhindar: ${dodged}  •  Tabrakan: ${hits}  •  Pacu: ${boosts}x`,
    resultScoreLine: (score: number, maxScore: number): string =>
      `Skor Akhir: ${score} / ${maxScore}`,
    resultWinDetail: (virtueName: string): string =>
      `Keretamu melaju lurus dan terkendali hingga garis finis! Kebajikan ${virtueName} kini menyala.`,
    resultLoseDetail:
      'Penantang lebih cepat mencapai garis finis. Hindari rintangan lintasan dan gunakan Energi Pacu di saat tepat.',
    returnToIslandButton: 'Kembali ke Pulau',
    playAgainButton: 'Main Lagi',
    resultControlsHint: 'Spasi / Enter: Kembali ke Pulau  •  R: Main Lagi',
  },

  yueMusic: {
    // TODO(review-matakin): Tinjau istilah Seni Yue (Musik), alat musik guqin dan lonceng perunggu
    // (bianzhong), serta pesan kebajikan Xin (Dapat Dipercaya) tentang keselarasan irama bersama.
    title: 'Seni Yue: Harmoni Guqin & Lonceng',
    noteCounter: (judged: number, total: number): string =>
      `Ketukan ${judged}/${total}`,
    accuracyLabel: (percent: number): string => `Akurasi: ${percent}%`,
    targetAccuracyLabel: (passingPercent: number): string =>
      `Target Menang: ${passingPercent}%`,
    scoreLabel: (score: number): string => `Skor: ${score}`,
    comboLabel: (streak: number): string => `Harmoni x${streak}`,
    songProgressLabel: 'Alunan',
    hitLineHint: 'GARIS KETUKAN',
    readyPrompt: 'Dengarkan tempo — petik Guqin atau bunyikan Lonceng tepat di garis emas!',
    harmonyNote: 'Dalam Seni Yue, ketulusan menepati ketukan melahirkan harmoni bersama.',
    controlsHint:
      '← / A: Petik Guqin (Atas)  •  → / D: Lonceng Perunggu (Bawah)',
    instruments: {
      guqin: {
        name: 'Guqin',
        buttonLabel: 'Petik Guqin',
        keyHint: '[← / A / J]',
        noteTag: 'Q',
      },
      bell: {
        name: 'Lonceng Perunggu',
        buttonLabel: 'Lonceng Perunggu',
        keyHint: '[→ / D / K]',
        noteTag: 'L',
      },
    } satisfies Record<
      YueInstrument,
      { name: string; buttonLabel: string; keyHint: string; noteTag: string }
    >,
    grades: {
      perfect: 'Sempurna! Nada Sangat Selaras (+50)',
      good: 'Baik! Ketukan Tepat (+35)',
      early: 'Terlalu Cepat — Tunggu di Garis Ketukan (+0)',
      wrong_instrument: 'Instrumen Tertukar antara Guqin & Lonceng (+0)',
      miss: 'Ketukan Terlewat (+0)',
    } satisfies Record<Exclude<YueHitGrade, 'none'>, string>,
    resultHeadingWin: 'Alunan Seni Yue Memukau!',
    resultHeadingLose: 'Harmoni Nada Belum Tercapai',
    resultAccuracyLine: (accuracy: number, passing: number): string =>
      `Akurasi Akhir: ${accuracy}%  (Target: ${passing}%)`,
    resultScoreLine: (score: number, maxScore: number): string =>
      `Skor Akhir: ${score} / ${maxScore}`,
    resultBreakdown: (
      perfect: number,
      good: number,
      miss: number,
      maxStreak: number,
    ): string =>
      `Sempurna: ${perfect}  •  Baik: ${good}  •  Meleset: ${miss}  •  Kombo Maks: ${maxStreak}`,
    resultWinDetail: (virtueName: string): string =>
      `Petikan guqin dan dentang lonceng perunggu berpadu tulus! Kebajikan ${virtueName} kini menyala.`,
    resultLoseDetail:
      'Akurasi belum mencapai target. Perhatikan jalur Guqin (atas) dan Lonceng Perunggu (bawah) saat mencapai garis ketukan.',
    returnToIslandButton: 'Kembali ke Pulau',
    playAgainButton: 'Main Lagi',
    resultControlsHint: 'Spasi / Enter: Kembali ke Pulau  •  R: Main Lagi',
  },

  kongziJourney: {
    // TODO(review-matakin): Tinjau seluruh teks, penamaan negeri pengembaraan (Lu, Wei, Chen, Cai),
    // serta petuah narasi Guru Kongzi agar akurat, sopan, dan menghormati tradisi Khong Hu Cu.
    // ATURAN WAJIB: Karakter yang dimainkan adalah Xiao Li; Kongzi hanya hadir sebagai suara/siluet guru.
    title: 'Pengembaraan Kongzi: Lari Antannegeri',
    runnerLabel: 'Xiao Li',
    mentorBadge: 'Suara Petuah Guru Kongzi',
    distanceLabel: (current: number, target: number): string =>
      `Jarak: ${current} m / ${target} m`,
    timerLabel: (secondsText: string): string => `Waktu: ${secondsText} dtk`,
    scoreLabel: (score: number): string => `Skor: ${score}`,
    staminaHeading: 'Stamina',
    staminaPercent: (percent: number): string => `${percent}%`,
    finishLabel: 'Garis Akhir',
    terrainFlat: 'Medan Datar',
    terrainUphill: 'Tanjakan — Hemat Stamina!',
    paceLabels: {
      sprint: 'MEMACU!',
      steady: 'Lari Stabil',
      recover: 'Mengatur Napas',
      exhausted: 'KELELAHAN!',
    },
    sprintButton: 'Pacu Langkah',
    sprintKeyHint: '[Tahan Spasi / → / D]',
    recoverButton: 'Atur Napas',
    recoverKeyHint: '[Tahan ← / A]',
    controlsHint:
      'Tahan Spasi/→/D: Pacu • Lepas: Stabil • Tahan ←/A: Atur Napas',
    exhaustedWarning:
      'Stamina habis! Xiao Li terengah — lepaskan pacu agar napas segera pulih.',
    recoveredNotice: 'Napas Xiao Li kembali tenang! Seimbangkan langkahmu lagi.',
    milestoneBonusNotice: (stateName: string): string =>
      `Memasuki ${stateName}! Semangat baru (+12 Stamina)`,
    states: {
      lu: {
        name: 'Negeri Lu',
        shortName: 'Lu',
        // TODO(review-matakin): Tinjau parafrase petuah ketekunan belajar dan keseimbangan langkah (Lunyu).
        wisdomQuote:
          '“Perjalanan jauh dimulai dengan langkah yang tenang; belajar tanpa jemu menumbuhkan keteguhan hati.”',
      },
      wei: {
        name: 'Negeri Wei',
        shortName: 'Wei',
        // TODO(review-matakin): Tinjau parafrase petuah keseimbangan (Zhongyong / Jalan Tengah).
        wisdomQuote:
          '“Jangan tergesa hingga kehabisan tenaga, jangan pula berhenti di tengah jalan; jagalah keseimbangan.”',
      },
      chen: {
        name: 'Negeri Chen',
        shortName: 'Chen',
        // TODO(review-matakin): Tinjau parafrase petuah keteguhan seorang Junzi di saat sulit (Negeri Chen-Cai).
        wisdomQuote:
          '“Saat jalan menanjak dan terasa berat, di situlah ketenangan batin dan kebijaksanaan diuji.”',
      },
      cai: {
        name: 'Negeri Cai',
        shortName: 'Cai',
        // TODO(review-matakin): Tinjau parafrase petuah menyelesaikan tanggung jawab hingga akhir dengan tekun.
        wisdomQuote:
          '“Garis akhir semakin dekat — pelihara irama napasmu dan tuntaskan perjalanan dengan hati jernih.”',
      },
    } satisfies Record<
      JourneyStateId,
      { name: string; shortName: string; wisdomQuote: string }
    >,
    resultHeadingWin: 'Pengembaraan Tuntas!',
    resultHeadingLose: 'Waktu Perjalanan Habis',
    resultWinSummary: (timeUsedText: string, remainingText: string): string =>
      `Finis 1500 m  •  Waktu ${timeUsedText} dtk  •  Sisa ${remainingText} dtk`,
    resultLoseSummary: (distance: number, target: number): string =>
      `Jarak Ditempuh: ${distance} m / ${target} m`,
    resultStatsLine: (exhaustions: number, stateName: string): string =>
      `Etape Terakhir: ${stateName}  •  Kelelahan: ${exhaustions}x`,
    resultScoreLine: (score: number, maxScore: number): string =>
      `Skor Akhir: ${score} / ${maxScore}`,
    resultWinDetail: (virtueName: string): string =>
      `Xiao Li menyeimbangkan kecepatan hingga garis akhir! Kebajikan ${virtueName} kini menyala.`,
    resultLoseDetail:
      'Waktu habis sebelum mencapai garis akhir. Pacu langkah saat stamina penuh dan atur napas sebelum stamina menyentuh nol.',
    returnToIslandButton: 'Kembali ke Pulau',
    playAgainButton: 'Main Lagi',
    resultControlsHint: 'Spasi / Enter: Kembali ke Pulau  •  R: Main Lagi',
  },

  cuju: {
    // TODO(review-matakin): Tinjau deskripsi budaya Cuju (sepak bola kuno Tiongkok format tim)
    // serta kaitannya dengan semangat kerja sama tim, sportivitas, dan kebajikan Ren (Cinta Kasih).
    title: 'Cuju: Sepak Bola Kuno Tim',
    playerTeamName: 'Tim Xiao Li',
    opponentTeamName: 'Tim Burung Hong',
    captainTag: 'Xiao Li',
    teammateTag: 'Rekan',
    keeperTag: 'Kiper',
    timerLabel: (timeFormatted: string): string => `Waktu ${timeFormatted}`,
    scoreLabel: (score: number): string => `Poin: ${score}`,
    targetGoalNote: (targetGoals: number): string =>
      `Unggul saat waktu habis atau raih ${targetGoals} gol!`,
    moveButton: 'Pindah Posisi',
    moveKeyHint: '[↑ / ↓ / W / S / A]',
    actionKeyHint: '[Spasi / → / D]',
    contextualButtons: {
      pass: 'Oper ke Rekan',
      shoot: 'Tendang Gol!',
      tackle: 'Cegat Bola!',
    } satisfies Record<CujuContextualAction, string>,
    controlsHint:
      '↑/↓/A: Pindah Jalur  •  Spasi/D: Oper / Tendang / Cegat',
    readyPrompt:
      'Bekerja samalah dengan rekan setim! Oper lintas jalur untuk membuka ruang dari kiper.',
    feedbackGoalPlayer: 'GOL! Kerja sama Tim Xiao Li membobol gawang Cuju!',
    feedbackGoalOpponent: 'Tim Burung Hong mencetak gol! Ayo balas bersama rekan setim!',
    feedbackPassSent: 'Umpan terukur meluncur ke rekan setim!',
    feedbackPassReceived: 'Operan diterima rapi! Tekan Spasi/D untuk menendang!',
    feedbackShotPlayer: 'Tendangan Cuju melesat menuju gawang lawan!',
    feedbackSavedByKeeper: 'Kiper lawan menepis bola! Pindah jalur atau oper dulu sebelum menendang.',
    feedbackBlockedByTeam: 'Pertahanan kokoh! Tim Xiao Li memblok tendangan lawan!',
    feedbackTackleSuccess: 'Cegatan tepat! Bola Cuju kembali dikuasai Tim Xiao Li!',
    feedbackTackleMiss: 'Sejajarkan jalur dengan pembawa bola lawan untuk mencegat!',
    feedbackStolenByOpponent: 'Bola direbut lawan! Pindah jalur atau oper lebih cepat.',
    resultHeadingWin: 'Kemenangan Tim Cuju!',
    resultHeadingLose: 'Pertandingan Cuju Usai',
    resultGoalSummary: (playerGoals: number, opponentGoals: number): string =>
      `Skor Akhir: Tim Xiao Li ${playerGoals} - ${opponentGoals} Tim Burung Hong`,
    resultStatsLine: (passes: number, shots: number, tackles: number): string =>
      `Operan Sukses: ${passes}  •  Tembakan: ${shots}  •  Cegatan: ${tackles}`,
    resultScoreLine: (score: number, maxScore: number): string =>
      `Poin Turnamen: ${score} / ${maxScore}`,
    resultWinDetail: (virtueName: string): string =>
      `Kekompakan timmu membuahkan kemenangan sportif! Kebajikan ${virtueName} kini menyala.`,
    resultLoseDrawDetail:
      'Pertandingan berakhir imbang. Oper ke rekan di jalur kosong agar kiper lawan tak sempat menutup!',
    resultLoseBehindDetail:
      'Tim Burung Hong unggul kali ini. Manfaatkan operan tim dan cegat bola saat lawan menyerang.',
    returnToIslandButton: 'Kembali ke Pulau',
    playAgainButton: 'Main Lagi',
    resultControlsHint: 'Spasi / Enter: Kembali ke Pulau  •  R: Main Lagi',
    modeSelect: {
      heading: 'Pilih Mode Cuju',
      subtitle: 'Mainkan turnamen 1 pemain atau adu strategi 2 pemain lokal di satu keyboard.',
      onePlayerTitle: '1 Pemain (Turnamen)',
      onePlayerDesc: 'Lawan Tim Burung Hong & nyalakan Kebajikan Ren.',
      twoPlayerTitle: '2 Pemain (Lokal)',
      twoPlayerDesc: 'Duel Tim P1 vs Tim P2 (3v3 simetris), progres aman.',
      p1KeysSummary: 'Pemain 1 (Kiri): [W/S] Jalur • [D/F] Oper/Tendang/Cegat',
      p2KeysSummary: 'Pemain 2 (Kanan): [↑/↓] Jalur • [←/L] Oper/Tendang/Cegat',
      controlsHint: '←/→ atau 1/2 pilih • Spasi/Enter/Klik mulai • Esc kembali',
    },
    twoPlayer: {
      title: 'Cuju — Mode 2 Pemain Lokal',
      p1TeamName: 'Pemain 1',
      p2TeamName: 'Pemain 2',
      p1CaptainTag: 'P1',
      p2CaptainTag: 'P2',
      p1KeeperTag: 'Kiper P1',
      p2KeeperTag: 'Kiper P2',
      readyPrompt: 'Duel Cuju 2P! P1 (W/S + D/F) vs P2 (↑/↓ + ←/L) — cetak 5 gol atau unggul saat waktu habis!',
      p1PanelTitle: 'P1 (Tim Naga)',
      p2PanelTitle: 'P2 (Tim Hong)',
      p1KeysHint: '[W/S] Jalur • [D/F] Aksi',
      p2KeysHint: '[↑/↓] Jalur • [←/L] Aksi',
      controlsHint: 'P1: W/S Jalur, D/F Aksi  •  P2: ↑/↓ Jalur, ←/L Aksi',
      feedbackGoalP1: 'GOL untuk Pemain 1! Serangan Tim Naga menembus gawang kanan!',
      feedbackGoalP2: 'GOL untuk Pemain 2! Serangan Tim Burung Hong menembus gawang kiri!',
      feedbackPassP1: 'Pemain 1 mengoper rapi ke rekan setim!',
      feedbackPassP2: 'Pemain 2 mengoper rapi ke rekan setim!',
      feedbackShotP1: 'Tendangan Pemain 1 meluncur ke gawang kanan!',
      feedbackShotP2: 'Tendangan Pemain 2 meluncur ke gawang kiri!',
      feedbackTackleP1: 'Cegatan mantap dari Pemain 1! Bola direbut Tim Naga!',
      feedbackTackleP2: 'Cegatan mantap dari Pemain 2! Bola direbut Tim Burung Hong!',
      feedbackSavedByKeeperP1: 'Kiper Pemain 1 menepis tendangan lawan!',
      feedbackSavedByKeeperP2: 'Kiper Pemain 2 menepis tendangan lawan!',
      resultHeadingP1Win: 'Pemain 1 Menang!',
      resultHeadingP2Win: 'Pemain 2 Menang!',
      resultHeadingDraw: 'Pertandingan Seri!',
      resultGoalSummary: (p1Goals: number, p2Goals: number): string =>
        `Skor Akhir: Pemain 1  ${p1Goals} - ${p2Goals}  Pemain 2`,
      resultStatsLine: (
        p1Passes: number,
        p1Tackles: number,
        p2Passes: number,
        p2Tackles: number,
      ): string =>
        `P1 Oper ${p1Passes} / Cegat ${p1Tackles}  •  P2 Oper ${p2Passes} / Cegat ${p2Tackles}`,
      resultScoreLine: (p1Score: number, p2Score: number): string =>
        `Poin Pertandingan: P1 (${p1Score})  vs  P2 (${p2Score})`,
      resultNoteNoProgress:
        'Mode 2 Pemain Lokal tidak mengubah progres Lima Kebajikan maupun skor terbaik turnamen.',
      rematchButton: 'Tanding Ulang',
      changeModeButton: 'Ganti Mode',
      resultControlsHint: 'R: Tanding Ulang  •  M: Ganti Mode  •  Spasi/Enter: Pulau',
    },
  },

  calligraphy: {
    // TODO(review-matakin): Tinjau istilah Seni Shu (Kaligrafi / 書), aturan urutan goresan (bishun),
    // serta makna edukatif tiga aksara klasik 工 (Gong), 仁 (Ren), dan 正 (Zheng) dalam tradisi Khong Hu Cu.
    title: 'Bonus Seni Shu: Kaligrafi (書)',
    subtitle: 'Ikuti urutan goresan (bishun) dan gores kuas saat irama menyala emas',
    characterCounter: (current: number, total: number): string =>
      `Aksara ${current}/${total}`,
    strokeCounter: (current: number, total: number): string =>
      `Goresan ${current}/${total}`,
    scoreLabel: (score: number): string => `Skor: ${score}`,
    accuracyLabel: (percent: number): string => `Akurasi: ${percent}%`,
    mistakesLabel: (wrong: number, maxWrong: number): string =>
      `Salah Arah: ${wrong}/${maxWrong}`,
    streakLabel: (streak: number): string => `Serasi x${streak}`,
    guideHeading: 'Urutan Goresan (Bishun)',
    rhythmHeading: 'Irama Kuas — Gores di Zona Emas',
    rhythmZoneLabel: 'PAS',
    strokeButtonLabel: 'Gores Kuas!',
    strokeButtonKeyHint: '[Spasi / Enter]',
    controlsHint:
      '←/A: Sapuan Kiri (↙) • ↓/S: Tegak (↓) • →/D: Datar (→) • Spasi: Gores!',
    readyPrompt:
      'Pilih arah goresan yang menyala, lalu tekan Spasi tepat di zona emas irama!',
    sealStampLabel: 'Selesai!',
    directions: {
      left_sweep: {
        name: 'Sapuan Kiri',
        shortName: 'Sapuan ↙',
        arrow: '↙',
        keyHint: '[← / A]',
        // TODO(review-matakin): Verifikasi penamaan istilah goresan kaligrafi Piě (撇 / Sapuan Kiri).
        classicalName: 'Piě (撇)',
      },
      vertical: {
        name: 'Goresan Tegak',
        shortName: 'Tegak ↓',
        arrow: '↓',
        keyHint: '[↓ / S]',
        // TODO(review-matakin): Verifikasi penamaan istilah goresan kaligrafi Shù (竖 / Tegak).
        classicalName: 'Shù (竖)',
      },
      horizontal: {
        name: 'Goresan Datar',
        shortName: 'Datar →',
        arrow: '→',
        keyHint: '[→ / D]',
        // TODO(review-matakin): Verifikasi penamaan istilah goresan kaligrafi Héng (横 / Datar).
        classicalName: 'Héng (横)',
      },
    } satisfies Record<
      StrokeDirection,
      {
        name: string;
        shortName: string;
        arrow: string;
        keyHint: string;
        classicalName: string;
      }
    >,
    characters: {
      gong: {
        meaning: 'Ketekunan & Karya Terampil',
        // TODO(review-matakin): Tinjau penjelasan makna filosofis aksara 工 (Gong).
        note: 'Tiga goresan seimbang melambangkan ketekunan menyatukan langit, bumi, dan karya.',
      },
      ren: {
        meaning: 'Cinta Kasih & Kemanusiaan',
        // TODO(review-matakin): Tinjau penjelasan makna filosofis aksara 仁 (Ren) sebagai inti Wu Chang.
        note: 'Aksara 仁 memadukan unsur manusia dan kebersamaan — wujud kasih yang tulus.',
      },
      zheng: {
        meaning: 'Kelurusan Hati & Ketertiban',
        // TODO(review-matakin): Tinjau penjelasan makna filosofis aksara 正 (Zheng) tentang keteguhan batin.
        note: 'Lima goresan tegas mengingatkan agar langkah dan hati senantiasa lurus serta tenang.',
      },
    } satisfies Record<CalligraphyCharacterId, { meaning: string; note: string }>,
    grades: {
      perfect: 'Sempurna! Goresan & Irama Sangat Selaras (+100)',
      good: 'Baik! Goresan Tepat dan Rapi (+70)',
      off_rhythm: 'Arah Benar, namun Irama Agak Tergesa (+30)',
      wrong_direction: 'Arah Goresan Belum Sesuai Urutan! Perhatikan Panah Panduan.',
    } satisfies Record<StrokeGrade, string>,
    characterCompletedFeedback: (hanzi: string, pinyin: string): string =>
      `Aksara ${hanzi} (${pinyin}) tuntas dengan cap merah!`,
    resultHeadingWin: 'Kaligrafi Seni Shu Tuntas!',
    resultHeadingLose: 'Latihan Kaligrafi Belum Mencapai Target',
    resultScoreLine: (score: number, maxScore: number, passingScore: number): string =>
      `Skor Akhir: ${score} / ${maxScore}  (Target: ${passingScore})`,
    resultAccuracyLine: (accuracy: number, passingAccuracy: number): string =>
      `Akurasi Goresan: ${accuracy}%  (Target: ${passingAccuracy}%)`,
    resultBreakdown: (
      perfect: number,
      good: number,
      offRhythm: number,
      wrongDir: number,
    ): string =>
      `Sempurna: ${perfect}  •  Baik: ${good}  •  Irama Meleset: ${offRhythm}  •  Salah Arah: ${wrongDir}`,
    resultWinDetail:
      'Lencana Bonus Enam Seni — Kaligrafi (Shu / 書) berhasil diraih! (Catatan: cabang bonus tidak mengubah hitungan 5/5 Lima Kebajikan.)',
    resultLoseTooManyMistakes:
      'Tinta terhenti karena terlalu banyak arah goresan yang keliru. Ikuti panah panduan bernomor dan coba lagi.',
    resultLoseScoreDetail:
      'Skor atau akurasi belum mencapai target. Cocokkan arah goresan lalu tekan Spasi tepat saat indikator menyentuh zona emas.',
    returnToIslandButton: 'Kembali ke Pulau',
    playAgainButton: 'Main Lagi',
    resultControlsHint: 'Spasi / Enter: Kembali ke Pulau  •  R: Main Lagi',
  },

  mathAbacus: {
    // TODO(review-matakin): Tinjau istilah Seni Shu (Berhitung / 數), Sempoa tradisional (Suanpan:
    // biji atas bernilai 5 / langit, biji bawah bernilai 1 / bumi), dan Tongkat Hitung (Chou Suan).
    title: 'Bonus Seni Shu: Hitung Sempoa (數)',
    subtitle: 'Baca Tongkat Hitung (Chou Suan) lalu atur biji Sempoa (Suanpan) dengan cepat',
    roundCounter: (current: number, total: number): string =>
      `Ronde ${current}/${total}`,
    timerLabel: (secondsText: string): string => `Waktu: ${secondsText} dtk`,
    scoreLabel: (score: number): string => `Skor: ${score}`,
    correctLabel: (correct: number, total: number): string =>
      `Benar: ${correct}/${total}`,
    streakLabel: (streak: number): string => `Tepat x${streak}`,
    rodsHeading: 'Tongkat Hitung (Chou Suan)',
    suanpanHeading: 'Sempoa (Suanpan)',
    heavenLabel: 'Atas (5)',
    earthLabel: 'Bawah (1)',
    valueReadout: (value: number): string => `Nilai Sempoa: ${value}`,
    columns: {
      tens: {
        name: 'Puluhan',
        shortName: '×10',
      },
      ones: {
        name: 'Satuan',
        shortName: '×1',
      },
    } satisfies Record<AbacusColumn, { name: string; shortName: string }>,
    switchColumnButton: 'Pindah Tiang',
    minusOneButton: '-1',
    plusOneButton: '+1',
    toggleFiveButton: '±5',
    submitButton: (value: number): string => `Periksa (${value})`,
    controlsHint:
      '←/→ (A/D): Pindah Tiang • ↑/↓ (W/S): Atur Biji (±1) • Spasi: Jawab (atau Klik Biji)',
    readyPrompt:
      'Atur tiang Puluhan dan Satuan pada Sempoa, lalu tekan Spasi untuk memeriksa jawaban!',
    feedbackCorrect: (points: number, speedBonus: number): string =>
      `Tepat Sekali! +${points} poin (Bonus Cepat +${speedBonus})`,
    feedbackWrong: (submitted: number, expected: number): string =>
      `Kurang tepat (${submitted}). Jawaban yang benar: ${expected}.`,
    feedbackTimeout: (expected: number): string =>
      `Waktu ronde habis! Jawaban yang benar: ${expected}.`,
    resultHeadingWin: 'Tantangan Hitung Seni Shu Tuntas!',
    resultHeadingLose: 'Tantangan Hitung Belum Mencapai Target',
    resultCorrectLine: (correct: number, total: number, passing: number): string =>
      `Jawaban Benar: ${correct} / ${total} ronde  (Target: ${passing})`,
    resultScoreLine: (score: number, maxScore: number, passingScore: number): string =>
      `Skor Akhir: ${score} / ${maxScore}  (Target: ${passingScore})`,
    resultBreakdown: (
      correct: number,
      wrong: number,
      timeouts: number,
      speedBonus: number,
    ): string =>
      `Benar: ${correct}  •  Salah: ${wrong}  •  Habis Waktu: ${timeouts}  •  Bonus Cepat: +${speedBonus}`,
    resultWinDetail:
      'Lencana Bonus Enam Seni — Hitung (Shu / 數) berhasil diraih! (Catatan: cabang bonus tidak mengubah hitungan 5/5 Lima Kebajikan.)',
    resultLoseDetail:
      'Jumlah jawaban benar atau skor belum mencapai target. Ingat: biji atas bernilai 5 dan tiap biji bawah bernilai 1 — coba lagi!',
    returnToIslandButton: 'Kembali ke Pulau',
    playAgainButton: 'Main Lagi',
    resultControlsHint: 'Spasi / Enter: Kembali ke Pulau  •  R: Main Lagi',
  },

  secrets: {
    // TODO(review-matakin): Tinjau seluruh teks Ruang Kitab Si Shu (四書 / Empat Kitab suci Khong Hu Cu:
    // Da Xue, Zhong Yong, Lun Yu, dan Mengzi) agar ringkasan nilai dan istilah keagamaannya akurat,
    // hormat, dan tidak mengarang ajaran atau ritual.
    sishuChamber: {
      plaqueLabel: 'Ruang Kitab Si Shu (四書)',
      books: {
        da_xue: {
          title: 'Kitab Da Xue (大學 — Ajaran Besar)',
          shortLabel: '大學 Da Xue',
          interactPrompt: '[Spasi / E] Periksa Kitab Da Xue (大學)',
          // TODO(review-matakin): Verifikasi ringkasan ajaran Kitab Da Xue (大學 / Ajaran Besar)
          // tentang menggemilangkan kebajikan, memperbarui diri/mengasihi sesama, dan pembinaan diri.
          lines: [
            'Da Xue (大學 — Ajaran Besar) merupakan salah satu dari Empat Kitab (Si Shu) dalam tradisi Khong Hu Cu.',
            'Kitab ini mengajarkan tiga pokok luhur: menggemilangkan kebajikan yang bercahaya, mengasihi serta membaharui sesama, dan berhenti pada puncak kebaikan.',
            'Nilai utamanya mengingatkan bahwa harmoni dunia berawal dari ketulusan membina diri sendiri, lalu menumbuhkan kerukunan keluarga dan masyarakat.',
          ],
        },
        zhong_yong: {
          title: 'Kitab Zhong Yong (中庸 — Tengah Sempurna)',
          shortLabel: '中庸 Zhong Yong',
          interactPrompt: '[Spasi / E] Periksa Kitab Zhong Yong (中庸)',
          // TODO(review-matakin): Verifikasi ringkasan ajaran Kitab Zhong Yong (中庸 / Tengah Sempurna)
          // mengenai keseimbangan batin, ketulusan (Cheng), dan harmoni (He).
          lines: [
            'Zhong Yong (中庸 — Tengah Sempurna) adalah bagian dari Empat Kitab (Si Shu) yang membahas keseimbangan batin dan keselarasan hidup.',
            'Kitab ini mengajak manusia menempuh jalan tengah yang selaras—tidak berlebihan dan tidak berkekurangan—serta memelihara ketulusan hati (Cheng).',
            'Dengan ketenangan dan keseimbangan batin, seseorang mampu bersikap bijak dalam keadaan lapang maupun saat menghadapi ujian.',
          ],
        },
        lun_yu: {
          title: 'Kitab Lun Yu (論語 — Sabda Suci)',
          shortLabel: '論語 Lun Yu',
          interactPrompt: '[Spasi / E] Periksa Kitab Lun Yu (論語)',
          // TODO(review-matakin): Verifikasi ringkasan Kitab Lun Yu (論語 / Sabda Suci) sebagai kumpulan
          // ajaran dan percakapan Guru Kongzi bersama para muridnya mengenai Ren, Li, bakti, dan belajar.
          lines: [
            'Lun Yu (論語 — Sabda Suci) menghimpun percakapan dan ajaran Guru Kongzi bersama para muridnya mengenai budi pekerti sehari-hari.',
            'Di dalamnya ditekankan pentingnya Cinta Kasih (Ren), Kesusilaan (Li), hormat kepada orang tua, kejujuran, serta sikap rendah hati dalam bergaul.',
            'Kitab ini juga menumbuhkan kegembiraan belajar sepanjang hayat dan semangat memeriksa diri sendiri demi perbaikan budi.',
          ],
        },
        mengzi: {
          title: 'Kitab Mengzi (孟子 — Kitab Mengzi)',
          shortLabel: '孟子 Mengzi',
          interactPrompt: '[Spasi / E] Periksa Kitab Mengzi (孟子)',
          // TODO(review-matakin): Verifikasi ringkasan Kitab Mengzi (孟子) tentang kebaikan watak dasar
          // manusia dan empat benih kebajikan (Ren, Yi, Li, Zhi).
          lines: [
            'Kitab Mengzi (孟子) memuat ajaran dan dialog Mengzi yang memperdalam ajaran Khong Hu Cu tentang kemanusiaan dan keadilan.',
            'Kitab ini mengajarkan bahwa setiap manusia memiliki benih kebaikan dalam nuraninya—belas kasih (Ren), rasa kebenaran (Yi), kesusilaan (Li), dan kebijaksanaan (Zhi).',
            'Sebagaimana tunas yang dirawat dengan sabar, keempat benih kebajikan itu akan tumbuh kokoh bila terus dipupuk melalui perbuatan baik.',
          ],
        },
      } satisfies Record<SiShuBookId, SiShuBookText>,
    },

    // TODO(review-matakin): Tinjau petuah Koi Tua di Kolam Koi Tua mengenai ketekunan belajar,
    // Lima Kebajikan (Wu Chang), dan metafora legenda ikan koi melompati Gerbang Naga.
    elderKoi: {
      plaqueLabel: 'Kolam Koi Tua',
      name: 'Koi Tua (Penunggu Kolam Sunyi)',
      shortLabel: 'Koi Tua',
      interactPrompt: '[Spasi / E] Dengarkan Petuah Koi Tua',
      reactions: {
        early: [
          'Selamat datang di kolam sunyi di balik hutan bambu, Xiao Li. Tidak banyak yang rela melangkah pelan hingga menemukan air yang tenang ini.',
          'Engkau baru memulai perjalananmu mengumpulkan Lima Kebajikan. Ingatlah kisah Gerbang Naga: air terjunnya tidak dilompati oleh kekuatan tergesa, melainkan oleh ketekunan belajar hari demi hari.',
          'Jelajahilah empat wilayah Pulau Si Ling dengan hati terbuka. Setiap latihan Enam Seni akan menjernihkan batinmu setapak demi setapak.',
        ],
        growing: [
          'Ah, riak air kolam ini merasakan cahaya kebajikan pertama yang mulai menyala di dirimu, Xiao Li!',
          'Ketekunan yang konsisten jauh lebih berharga daripada lompatan sesaat. Bila suatu cabang terasa sulit, tenangkan napas seperti permukaan kolam ini lalu coba kembali dengan rendah hati.',
          'Teruskan perjalananmu di Pulau Si Ling—semakin banyak kebajikan yang kauhayati, semakin dekat pula panggilan Gerbang Naga.',
        ],
        nearComplete: [
          'Sungguh mengagumkan, Xiao Li! Sebagian besar cahaya Lima Kebajikan (Wu Chang) telah bersinar hangat bersamamu.',
          'Engkau telah membuktikan bahwa seekor koi kecil mampu menempuh jalan panjang lewat disiplin, rasa hormat, dan semangat belajar yang tidak pernah padam.',
          'Tinggal sedikit lagi kelima kebajikan menyatu sempurna. Jaga ketenangan hatimu agar saat Gerbang Naga terbuka, langkahmu tetap selaras dan bijaksana.',
        ],
        complete: [
          'Kelima cahaya Wu Chang—Ren, Yi, Li, Zhi, dan Xin—telah bersinar penuh di dalam dirimu, Xiao Li! Riak kolam ini ikut bersukacita.',
          'Legenda Gerbang Naga sesungguhnya bukan akhir perjalanan, melainkan awal tanggung jawab untuk membawa kedamaian dan keteladanan bagi sesama.',
          'Meski kelak engkau telah melompati Gerbang Naga dan bertumbuh menjadi naga, jangan pernah berhenti belajar dan menjaga kerendahan hati.',
        ],
      } satisfies Record<VirtueReactionTier, readonly string[]>,
    },
  },

  buildings: {
    building_naga_cottage: {
      name: 'Pondok Bambu Tepi Sungai',
      signLabel: 'Pondok Bambu',
      interactPrompt: '[Spasi / E] Tengok Pondok Bambu',
      atmosphereLine:
        'Aroma teh melati hangat dan gemericik sungai bambu mengalir tenang dari balik jendela pondok.',
    },
    building_fenghuang_teahouse: {
      name: 'Rumah Teh Kelopak Merah',
      signLabel: 'Rumah Teh',
      interactPrompt: '[Spasi / E] Tengok Rumah Teh',
      atmosphereLine:
        'Wangi seduhan teh bunga dan obrolan riang penonton festival terdengar hangat dari dalam rumah teh.',
    },
    building_pixiu_shop: {
      name: 'Toko Pulau Pixiu',
      signLabel: 'Toko Pulau Pixiu',
      interactPrompt: '[Spasi / E] Kunjungi Toko Pixiu',
      atmosphereLine:
        'Etalase kayu merah-emas memajang lampion, kipas bunga, dan kenang-kenangan dari empat wilayah Pulau Si Ling.',
    },
    building_gui_stilt_house: {
      name: 'Rumah Panggung Pesisir',
      signLabel: 'Rumah Panggung',
      interactPrompt: '[Spasi / E] Tengok Rumah Panggung',
      atmosphereLine:
        'Lentera kuning hangat bergoyang pelan di beranda kayu, menemani suara ombak tenang pesisir rawa.',
    },
    building_baize_library: {
      name: 'Balai & Perpustakaan Baize',
      signLabel: 'Perpustakaan Baize',
      interactPrompt: '[Spasi / E] Tengok Perpustakaan Baize',
      atmosphereLine:
        'Rak-rak gulungan bambu dan catatan Enam Seni tersusun rapi di dalam balai yang diterangi pelita hangat.',
    },
    building_qilin_dorm_west: {
      name: 'Rumah Murid Akademi (Barat)',
      signLabel: 'Rumah Murid',
      interactPrompt: '[Spasi / E] Tengok Rumah Murid',
      atmosphereLine:
        'Terdengar alunan lembut latihan membaca kitab dan aroma tinta kaligrafi baru dari dalam ruang belajar murid.',
    },
    building_qilin_dorm_east: {
      name: 'Rumah Murid Akademi (Tenggara)',
      signLabel: 'Rumah Murid',
      interactPrompt: '[Spasi / E] Tengok Rumah Murid',
      atmosphereLine:
        'Sepasang lentera kertas menyala hangat di depan pintu; para murid tengah merapikan alat panah dan sempoa untuk esok hari.',
    },
  } satisfies Record<IslandBuildingId, BuildingDialogText>,

  dragonGate: {
    // TODO(review-matakin): Tinjau teks Gerbang Naga (Longmen), metafora ikan koi melompati arus
    // menuju naga, keterkaitannya dengan Lima Kebajikan (Wu Chang), serta pesan penutup suara/siluet
    // Guru Kongzi agar sepenuhnya akurat, sopan, dan menghormati tradisi Khong Hu Cu.
    plaqueLabel: 'Gerbang Naga',
    speakerName: 'Gerbang Naga — Puncak Kuil-Akademi',
    interactPromptLocked: '[Spasi / E] Periksa Gerbang Naga',
    interactPromptOpen: '[Spasi / E] Masuki Gerbang Naga',
    lockedLines: (
      earned: number,
      total: number,
      missingNames: readonly string[],
    ): readonly string[] => {
      const remaining = Math.max(0, total - earned);
      return [
        `Gerbang Naga masih beristirahat dalam kabut tenang. Baru ${earned}/${total} cahaya Lima Kebajikan yang menyala.`,
        `Kamu masih membutuhkan ${remaining} kebajikan lagi untuk membuka Gerbang Naga: ${missingNames.join(', ')}.`,
      ];
    },
    openPromptLines: [
      'Kelima cahaya Lima Kebajikan — Ren, Yi, Li, Zhi, dan Xin — bersinar penuh menyatu di lengkung Gerbang Naga!',
      'Arus air keemasan mengalir naik menuju puncak gerbang. Apakah Xiao Li siap melompati Gerbang Naga?',
    ],
    enterGateChoice: 'Lompati Gerbang Naga',
    stayChoice: 'Jelajah Dulu',
    ending: {
      sceneTitle: 'Gerbang Naga Pulau Si Ling',
      continueHint: 'Spasi / Enter / Klik untuk lanjut',
      // TODO(review-matakin): Tinjau narasi pembuka cutscene Gerbang Naga dan simbolisme Lima Kebajikan (Wu Chang).
      stage1Caption:
        'Kelima cahaya Wu Chang — Ren (仁), Yi (義), Li (禮), Zhi (智), dan Xin (信) — menyatu membangkitkan arus air keemasan di Gerbang Naga.',
      // TODO(review-matakin): Tinjau narasi metafora koi kecil melompati Gerbang Naga menjadi Naga sebagai lambang ketekunan membina diri.
      stage2Caption:
        'Dengan hati tenang dan tekad yang teruji, Xiao Li melompati arus air menuju cahaya Gerbang Naga... dan bangkit dalam wujud Naga yang bijaksana!',
      dragonSpeakerName: 'Xiao Li — Wujud Naga',
      // TODO(review-matakin): Pastikan penyajian Guru Kongzi hanya sebagai suara & siluet guru (non-playable)
      // dan verifikasi redaksi pesan penutup bijak agar selaras dengan ajaran Khong Hu Cu.
      kongziVoiceLabel: 'Suara Guru (Kongzi)',
      kongziClosingLines: [
        '“Bukan sekadar lompatan yang mengubah ikan koi menjadi naga, melainkan ketekunan membina budi pekerti di setiap langkah kecil.”',
        '“Peliharalah Cinta Kasih (Ren), Kebenaran (Yi), Kesusilaan (Li), Kebijaksanaan (Zhi), dan sikap Dapat Dipercaya (Xin) dalam keseharian.”',
        '“Ketika seseorang terus belajar dengan rendah hati dan membawa damai bagi sesama, harmoni sejati akan selalu hidup di mana pun ia melangkah.”',
      ],
      summaryTitle: 'Ringkasan Turnamen & Kredit',
      summarySubtitle: 'Harmoni Pulau Si Ling Pulih — Wujud Naga Xiao Li Terbuka!',
      virtuesSummary: (earned: number, total: number): string =>
        `Lima Kebajikan (Wu Chang): ${earned}/${total} Penuh`,
      bonusSummary: (
        completed: number,
        total: number,
        calDone: boolean,
        mathDone: boolean,
      ): string =>
        `Bonus Enam Seni: ${completed}/${total}  (Kaligrafi: ${calDone ? 'Tuntas' : 'Belum'} • Hitung: ${mathDone ? 'Tuntas' : 'Belum'})`,
      secretsSummary: (discovered: number, total: number): string =>
        `Area Rahasia Ditemukan: ${discovered}/${total}  (Ruang Si Shu & Kolam Koi Tua)`,
      collectiblesSummary: (
        coins: number,
        maxCoins: number,
        scrolls: number,
        maxScrolls: number,
      ): string =>
        `Koleksi Pulau: Koin Kuno ${coins}/${maxCoins}  •  Gulungan ${scrolls}/${maxScrolls}`,
      dragonFormUnlockedNote:
        '✦ Wujud Naga tersimpan! Di pulau, tekan [F] atau klik tombol HUD untuk berganti wujud Koi ↔ Naga.',
      creditsHeading: 'Kredit — Pulau Si Ling: Turnamen Enam Seni',
      creditsLines: [
        'Tim Pembuat: Ebenhaezer A. Kurniawan (71261239) • Naufal N. Muhtadi (71261291)',
        '             Nathanael G. Arianto (71261241) • Fernanda M. Dias (71261254)',
        'Tugas Akhir Agama Khonghucu • TypeScript • Phaser 3 • Vite',
      ],
      quizScoreSummary: (score: number, total: number): string =>
        `Skor Kuis Gerbang Naga: ${score}/${total} (Lulus Adu Argumen Rival Natan)`,
      continueExploreButton: 'Lanjut Jelajah',
      replayEndingButton: 'Ulangi Ending',
    },
  },

  // =========================================================================
  // Kartu Edukasi Wu Chang (Pop-up setiap kali meraih 1 dari 5 kebajikan)
  // =========================================================================
  virtueCards: {
    // TODO(review-matakin): Tinjau makna asli lima kebajikan Wu Chang (Ren, Yi, Li, Zhi, Xin)
    // dalam ajaran Khonghucu serta contoh penerapan sehari-hari agar akurat dan edukatif.
    headerBadge: '✦ KARTU KEBAJIKAN WU CHANG ✦',
    unlockedSubtitle: 'Kebajikan Baru Telah Menyala!',
    meaningHeading: 'Arti dalam Ajaran Khonghucu:',
    exampleHeading: 'Contoh Penerapan Sehari-hari:',
    progressNote: (earned: number, total: number): string =>
      `Progres Wu Chang: ${earned}/${total} Kebajikan Terkumpul`,
    continueButton: 'Pahami & Lanjut [Spasi]',
    cards: {
      ren: {
        title: 'Ren (仁) — Cinta Kasih',
        subtitle: 'Kemanusiaan & Empati Tulus',
        meaning:
          'Cinta kasih, belas kasihan, dan rasa kemanusiaan tulus terhadap sesama yang menjadi inti pembinaan budi pekerti (Junzi) dalam ajaran Khonghucu.',
        dailyExample:
          'Membantu teman atau sesama yang sedang kesulitan tanpa pamrih serta memperlakukan orang lain dengan hangat dan empati.',
      },
      yi: {
        title: 'Yi (義) — Kebenaran / Keadilan',
        subtitle: 'Integritas & Sportivitas',
        meaning:
          'Sikap menegakkan kebenaran, keadilan, dan kepatutan sesuai nurani—melakukan apa yang benar bukan demi keuntungan pribadi semata.',
        dailyExample:
          'Bermain sportif tanpa curang, berani mengakui kesalahan dengan jujur, dan bersikap adil kepada semua orang.',
      },
      li: {
        title: 'Li (禮) — Kesusilaan / Tata Krama',
        subtitle: 'Sopan Santun & Rasa Hormat',
        meaning:
          'Kesusilaan, tata krama, dan sikap saling menghormati yang menata perilaku lahir-batin serta menjaga harmoni dalam keluarga dan masyarakat.',
        dailyExample:
          'Memberi salam dengan hormat kepada orang tua dan guru, berbicara santun, serta menaati aturan bersama dengan tertib.',
      },
      zhi: {
        title: 'Zhi (智) — Kebijaksanaan',
        subtitle: 'Kejernihan Akal Budi',
        meaning:
          'Kebijaksanaan dan kejernihan nalar untuk membedakan yang benar dari yang keliru, mengambil keputusan dengan tenang, serta gemar belajar.',
        dailyExample:
          'Berpikir jernih sebelum bertindak, tidak mudah terpancing emosi, dan tekun mencari pemahaman yang benar.',
      },
      xin: {
        title: 'Xin (信) — Dapat Dipercaya',
        subtitle: 'Kejujuran & Menepati Janji',
        meaning:
          'Kejujuran, ketulusan hati, dan keselarasan antara ucapan dengan perbuatan sehingga seseorang layak dipercaya oleh sesama.',
        dailyExample:
          'Menepati janji kepada teman atau kelompok tugas dan mengerjakan tanggung jawab dengan jujur serta tepat waktu.',
      },
    } satisfies Record<VirtueId, VirtueCardText>,
  },

  // =========================================================================
  // Integrasi Alur Cerita 4 Wilayah, 4 NPC Kelompok & Pilihan Dilema Moral
  // =========================================================================
  story: {
    // TODO(review-matakin): Tinjau alur dialog Wilayah 1–4 terkait Guru Kongzi (hanya hadir
    // sebagai suara/siluet non-playable), Wu Chang, Liu Yi, dan refleksi sikap moral.
    moralUi: {
      badge: 'PERTANYAAN MORAL WU CHANG',
      chooseHint: 'Klik opsi atau tekan [1] / [2]  •  ↑/↓ & Enter untuk memilih',
      retryPrompt: 'Sikap kurang sesuai ajaran Wu Chang — renungkan dan pilih sikap yang tepat!',
      praiseContinueButton: 'Pahami & Lanjut [Spasi]',
      openModalDialogueHint: 'Spasi / Enter / Klik untuk buka Pertanyaan Moral',
    },
    dynamicProgress: {
      statusLine: (unlockedCount: number, total: number): string =>
        unlockedCount >= total
          ? `Luar biasa, Xiao Li! Seluruh ${unlockedCount}/${total} Lima Kebajikan Wu Chang dari arena mini-game telah lengkap!`
          : `Progres Wu Chang saat ini: ${unlockedCount}/${total}. Selesaikan mini-game di berbagai arena Pulau Si Ling untuk menyalakan seluruh Lima Kebajikan!`,
      dragonGateReadyLine:
        'Bergegaslah ke puncak Kuil-Akademi di Wilayah Qilin — Gerbang Naga kini terbuka dan Rival Natan sedang mengadang di sana!',
    },
    wilayah1IntroPrompt: '[Spasi / E] Dengarkan Master Eben & Rival Natan',
    wilayah1Intro: [
      {
        speakerKey: 'kongzi',
        speakerName: 'Suara Guru (Kongzi)',
        line: '“Selamat datang di Pulau Si Ling, Xiao Li. Turnamen Enam Seni (Liu Yi) bukan sekadar lomba adu cepat, melainkan jalan membina diri dan menyalakan Lima Kebajikan (Wu Chang): Ren, Yi, Li, Zhi, dan Xin.”',
      },
      {
        speakerKey: 'master_eben',
        speakerName: 'Master Eben — Penjaga Wilayah 1 (Seni Li)',
        line: 'Salam hormat, Xiao Li! Aku Master Eben, Penjaga Wilayah Awal dan pembimbing nilai Seni Ritual (Li). Bersama petuah Guru Kongzi, aku akan memandumu memahami aturan turnamen dan ajaran Wu Chang.',
      },
      {
        speakerKey: 'rival_natan',
        speakerName: 'Rival Natan — Penantang Ambisius',
        line: 'Hah! Wu Chang? Sopan santun dan kebajikan segala? Jangan buang waktuku, Master Eben! Gerbang Naga bisa kutembus cukup dengan ambisi kuat dan jalan pintas!',
      },
      {
        speakerKey: 'rival_natan',
        speakerName: 'Rival Natan — Penantang Ambisius',
        line: 'Lihat saja, Xiao Li! Aku pergi duluan ke puncak Gerbang Naga sementara kau sibuk belajar teori kuno itu!',
        triggerNatanExit: true,
      },
      {
        speakerKey: 'master_eben',
        speakerName: 'Master Eben — Penjaga Wilayah 1 (Seni Li)',
        line: 'Sungguh disayangkan sikap Rival Natan... Jangan terpengaruh olehnya, Xiao Li: jalan pintas tanpa budi pekerti tak akan pernah membuka Gerbang Naga.',
      },
    ] satisfies readonly Wilayah1IntroBeat[],

    masters: {
      master_eben: {
        nametag: 'Master Eben',
        speakerHeader: 'Master Eben — Penjaga Wilayah 1 (Seni Li)',
        interactPrompt: '[Spasi / E] Bicara dengan Master Eben',
        conversationLines: [
          'Sekali lagi, selamat datang di Wilayah Naga, Xiao Li! Sebagai pembimbing ajaran Tata Krama (Li) dan Dapat Dipercaya (Xin), biar kujelaskan misi utamamu di pulau ini.',
          'Guru Kongzi mengajarkan pembinaan diri (Xiushen), kesusilaan, dan kejujuran sebagai fondasi Junzi. Misimu adalah menyalakan 5 Kebajikan Wu Chang (Ren, Yi, Li, Zhi, Xin) lewat mini-game di tiap arena!',
          'Untuk langkah awal, seberangilah jembatan ke timur untuk menemui Wasit Xiezhi (Arena Memanah She), lalu lanjutkan ke Arena Seni Li di timur Wilayah Qilin dan wilayah lainnya!',
        ],
        reminderLine:
          'Tetaplah tekun membina diri (Xiushen), Xiao Li! Ingat, hanya budi pekerti dan kemenangan jujur di arena Enam Seni yang membuka Gerbang Naga.',
        arenaDirectionLine:
          'Temui Wasit Xiezhi di seberang jembatan Wilayah Naga (Seni Memanah She) dan Arena Seni Li di timur Wilayah Qilin untuk menyalakan kebajikan Wu Chang!',
        arenaAppreciationLine:
          'Apresiasi tinggi, Xiao Li! Kemenanganmu di arena turnamen membuktikan bahwa ketenangan hati dan tata krama selalu melampaui jalan pintas.',
      } satisfies StoryConversationMasterText,

      master_nanda: {
        nametag: 'Master Nanda',
        speakerHeader: 'Master Nanda — Penjaga Wilayah 2 (Yue & Yu)',
        interactPrompt: '[Spasi / E] Bicara dengan Master Nanda',
        conversationLines: [
          'Salam hangat di Wilayah Kura-kura, Xiao Li! Aku Master Nanda, penjaga nilai keharmonisan Seni Musik (Yue) dan kendali tenang Seni Kereta (Yu).',
          'Tadi Rival Natan melesat melewati pesisir rawa ini dengan tergesa-gesa tanpa peduli pada peserta lain. Dalam ajaran Khonghucu, ketenangan batin, Cinta Kasih (Ren), dan Kebijaksanaan (Zhi) jauh lebih mulia daripada ambisi semata.',
          'Untuk menyalakan kebajikan Wu Chang di jalur ini, taklukkan Tangga Gunung Tai di tebing barat, Lintasan Kereta Seni Yu di dermaga selatan, serta Paviliun Musik Seni Yue di tenggara Wilayah Burung Hong!',
        ],
        arenaDirectionLine:
          'Kunjungi Tangga Gunung Tai di barat, Lintasan Kereta Seni Yu di dermaga selatan Wilayah Kura-kura, dan Paviliun Musik Seni Yue di tenggara Wilayah Burung Hong!',
        arenaAppreciationLine:
          'Sungguh mengagumkan, Xiao Li! Keteguhanmu di arena Gunung Tai, Seni Yu, dan Seni Yue membuktikan bahwa harmoni batin melampaui ambisi tergesa.',
      } satisfies StoryConversationMasterText,

      master_ardo: {
        nametag: 'Master Ardo',
        speakerHeader: 'Master Ardo — Penjaga Wilayah 3 (Cuju)',
        interactPrompt: '[Spasi / E] Bicara dengan Master Ardo',
        conversationLines: [
          'Hei, Xiao Li! Selamat datang di Wilayah Burung Hong! Aku Master Ardo, Penjaga Wilayah Cuju.',
          'Baru saja aku memergoki Rival Natan mencoba bermain curang agar cepat lolos dari lapangan ini! Aku menegurnya, tetapi ia malah kabur menuju arah Gerbang Naga.',
          'Ingatlah, cahaya kebajikan Wu Chang hanya menyala lewat kemenangan jujur di arena mini-game—Lapangan Cuju ada tepat di selatan posisiku. Sebelum bertanding, mari renungkan 1 Pertanyaan Moral tentang keadilan dan sportivitas dariku!',
        ],
        arenaDirectionLine:
          'Datangilah langsung Lapangan Cuju tepat di sebelah selatan sini dan Paviliun Seni Yue di tenggara untuk menyalakan kebajikan Wu Chang lewat mini-game!',
        arenaAppreciationLine:
          'Kerja sama dan sportivitasmu di Lapangan Cuju sungguh patut diapresiasi, Xiao Li! Rival Natan tak akan sanggup menandingi permainan jujurmu.',
        moralTitle: 'Master Ardo — Pertanyaan Moral Keadilan & Sportivitas',
        moralSituation:
          'Dalam laga Cuju penentuan, bola sempat menyentuh tanganmu sebelum masuk gawang. Wasit tidak melihatnya dan hendak mengesahkan gol kemenangan timmu. Apa tindakanmu?',
        moralOptions: [
          {
            label:
              '1. Mengakui jujur kepada wasit bahwa bola menyentuh tangan, walau gol dibatalkan, demi keadilan dan sportivitas.',
            feedback:
              'Pujian Master Ardo: “Mantap, Xiao Li! Menegakkan kebenaran dan keadilan (Yi) meski merugikan diri sendiri membuktikan kamu kesatria sejati (Junzi)!”',
          },
          {
            label:
              '2. Diam saja agar timmu menang cepat, toh Rival Natan juga tadi mencoba bermain curang.',
            feedback:
              'Refleksi Master Ardo: “Kecurangan Rival Natan tidak pernah membenarkan kita ikut curang! Kebajikan Yi (Kebenaran/Keadilan) menuntut sportivitas yang lurus di segala situasi. Coba pilih sikap yang adil!”',
          },
        ],
        postMoralPraiseLines: [
          'Luar biasa, Xiao Li! Renunganmu tentang kejujuran dan sportivitas sungguh mencerminkan jiwa seorang Junzi — sangat kontras dengan sikap curang Rival Natan.',
          'Bawa semangat keadilan itu ke medan pertandingan sesungguhnya! Ingat, cahaya Lima Kebajikan Wu Chang hanya menyala ketika kamu menuntaskan mini-game di arena-arena Pulau Si Ling.',
        ],
      } satisfies StoryMoralMasterText,
    },

    rivalNatanGate: {
      nametag: 'Rival Natan',
      speakerHeader: 'Rival Natan — Penantang di Gerbang Naga',
      interactPrompt: '[Spasi / E] Hadapi Rival Natan',
      beforeFiveVirtuesLines: [
        'Sial! Kenapa Gerbang Naga ini tetap membeku dan menolak kubuka padahal aku sampai duluan?!',
        'Jangan menertawakanku, Xiao Li! Kumpulkan saja dulu 5/5 Wu Chang kalau kau benar-benar berani adu argumen denganku di depan Gerbang Naga!',
      ],
      confrontationLines: [
        'Berhenti di situ, Xiao Li! Jangan harap kau bisa melenggang masuk ke Gerbang Naga begitu saja!',
        'Gerbang ini menolak membukanya untukku hanya karena aku mengabaikan Wu Chang?! Omong kosong! Aku jauh lebih cepat dan ambisius darimu!',
        'Kalau kau merasa ajaran Khonghucu, Enam Seni, dan 5/5 Wu Chang itu sungguh berharga, buktikan lewat adu argumen 5 pertanyaan di Kuis Gerbang Naga sekarang juga!',
      ],
      acceptQuizLabel: 'Hadapi Kuis Gerbang Naga',
      declineQuizLabel: 'Siapkan Diri Dulu',
      afterQuizPassedLines: [
        'Hmph... Aku akui kau unggul dalam adu argumen ajaran Wu Chang, Xiao Li. Gerbang Naga memang hanya terbuka bagi hati yang teruji.',
        'Mau menguji kembali pemahamanmu di Kuis Gerbang Naga, atau langsung melangkah ke Gerbang Naga?',
      ],
      replayQuizLabel: 'Ulangi Kuis',
      enterGateAfterQuizLabel: 'Masuki Gerbang Naga',
    },
  },

  // =========================================================================
  // Kuis Gerbang Naga (5 Pertanyaan Pilihan Ganda — Adu Argumen vs Rival Natan)
  // =========================================================================
  dragonGateQuiz: {
    // TODO(review-matakin): Tinjau kelima pertanyaan pilihan ganda Kuis Gerbang Naga (Wu Chang,
    // Liu Yi / Enam Seni, Guru Kongzi abad ke-6 SM / Zaman Musim Semi & Gugur, Xiushen, dan Yi/Xin).
    sceneTitle: 'Kuis Gerbang Naga — Adu Argumen vs Rival Natan',
    xiaoLiTag: 'Xiao Li',
    natanTag: 'Rival Natan',
    questionCounter: (current: number, total: number): string =>
      `Pertanyaan ${current} / ${total}`,
    scoreBadge: (score: number, total: number): string =>
      `Benar: ${score}/${total}  (Lulus ≥ 3)`,
    controlsHint: 'Klik opsi atau tekan tombol angka [1]–[4]  •  ↑/↓ & Enter pilih',
    feedbackCorrectTitle: '✓ Jawaban Benar!',
    feedbackWrongTitle: '✕ Kurang Tepat',
    nextQuestionButton: 'Soal Berikutnya [Spasi]',
    seeResultButton: 'Lihat Hasil Ujian [Spasi]',
    retryQuizButton: 'Ulangi Ujian Kuis',
    backToIslandButton: 'Kembali ke Pulau',
    continueToGateButton: 'Hadapi Uji Tanding Kehormatan [Spasi]',
    failHeading: 'Ujian Kuis Belum Lulus!',
    failScoreLine: (score: number, total: number): string =>
      `Skor Akhir: ${score} / ${total} Benar  (Syarat lulus minimal 3 / ${total})`,
    failNatanMock:
      'Rival Natan: “Ha ha ha! Baru segitu saja pemahamanmu tentang Wu Chang dan Enam Seni, Xiao Li?! Kalau argumenmu masih goyah, jangan bermimpi membuka Gerbang Naga! Ulangi ujianmu!”',
    passHeading: 'Lulus Kuis Gerbang Naga!',
    passScoreLine: (score: number, total: number): string =>
      `Skor Akhir: ${score} / ${total} Benar  •  Bonus Bar Harmoni Awal: +${Math.min(15, score * 3)}%`,
    passNatanShockLines: [
      'Rival Natan: “Cih...! Jangan besar kepala dulu hanya karena menang adu argumen, Xiao Li!”',
      'Rival Natan: “Teori kebajikan di atas kertas itu mudah! Kalau memang layak melewati Gerbang Naga, buktikan langsung kendali dirimu di Uji Tanding Kehormatan!”',
    ],
    questions: {
      q1_wuchang: {
        prompt:
          'Rival Natan: “Kalau kau benar-benar paham Wu Chang, sebutkan makna lengkap Lima Kebajikan dalam ajaran Khonghucu!”',
        options: [
          '1. Kekuatan, Kecepatan, Kemenangan, Kekayaan, dan Ketenaran',
          '2. Ren (Cinta Kasih), Yi (Kebenaran), Li (Kesusilaan), Zhi (Kebijaksanaan), dan Xin (Dapat Dipercaya)',
          '3. Menang tanpa aturan, cepat tanpa latihan, dan berjuang seorang diri',
          '4. Lima gelar bangsawan pada masa kekaisaran Tiongkok kuno',
        ],
        correctFeedback:
          'Tepat! Wu Chang terdiri atas Ren (仁), Yi (義), Li (禮), Zhi (智), dan Xin (信) sebagai penuntun budi pekerti.',
        wrongFeedback:
          'Kurang tepat. Wu Chang adalah Lima Kebajikan: Ren (Cinta Kasih), Yi (Kebenaran), Li (Kesusilaan), Zhi (Kebijaksanaan), dan Xin (Dapat Dipercaya).',
      },
      q2_liuyi: {
        prompt:
          'Rival Natan: “Turnamen ini memperlombakan Enam Seni (Liu Yi). Memangnya apa tujuan sejati mempelajari Enam Seni klasik itu?”',
        options: [
          '1. Hanya untuk mengalahkan lawan dengan segala cara agar cepat terkenal',
          '2. Mengumpulkan harta sebanyak-banyaknya dari setiap negeri',
          '3. Membina keseimbangan batin, tata krama, keharmonisan, dan kecakapan diri yang utuh',
          '4. Menghindari kewajiban belajar dan mencari jalan pintas menuju Gerbang Naga',
        ],
        correctFeedback:
          'Benar! Enam Seni (Li, Yue, She, Yu, Kaligrafi, Berhitung) melatih budi pekerti, keharmonisan batin, dan keterampilan seimbang.',
        wrongFeedback:
          'Belum tepat. Tujuan Liu Yi (Enam Seni) adalah membina keseimbangan batin, tata krama, keharmonisan, dan kecakapan diri yang utuh.',
      },
      q3_kongzi_era: {
        prompt:
          'Rival Natan: “Ajaran ini berasal dari Guru Kongzi. Coba buktikan, pada era sejarah manakah Guru Kongzi hidup dan mengajar?”',
        options: [
          '1. Abad ke-6 SM pada Zaman Musim Semi dan Gugur (Chunqiu) di Tiongkok kuno',
          '2. Abad ke-19 M pada masa Revolusi Industri di Eropa',
          '3. Abad ke-15 M pada masa penjelajahan samudra modern',
          '4. Abad ke-20 M setelah era teknologi komputer berkembang',
        ],
        correctFeedback:
          'Tepat sekali! Guru Kongzi hidup sekitar abad ke-6 SM (551–479 SM) pada Zaman Musim Semi dan Gugur di Tiongkok kuno.',
        wrongFeedback:
          'Kurang tepat. Guru Kongzi hidup pada abad ke-6 SM di era Zaman Musim Semi dan Gugur (Chunqiu) Tiongkok kuno.',
      },
      q4_xiushen: {
        prompt:
          'Rival Natan: “Dalam ajaran pembinaan diri (Xiushen) di tradisi Khonghucu, dari manakah keharmonisan masyarakat harus dimulai?”',
        options: [
          '1. Menyalahkan orang lain setiap kali menghadapi kegagalan',
          '2. Menunggu orang lain berubah lebih dulu sebelum memperbaiki diri',
          '3. Mengabaikan tata krama demi mengejar ambisi pribadi',
          '4. Membina diri sendiri dengan jujur, memeriksa hati, dan menumbuhkan budi pekerti',
        ],
        correctFeedback:
          'Benar! Ajaran Xiushen (pembinaan diri) menegaskan bahwa harmoni keluarga dan masyarakat berawal dari memperbaiki diri sendiri.',
        wrongFeedback:
          'Kurang tepat. Pembinaan diri (Xiushen) mengajarkan bahwa harmoni berawal dari membina diri sendiri dengan jujur dan memeriksa hati.',
      },
      q5_yi_fairness: {
        prompt:
          'Rival Natan: “Terakhir! Jika ada peluang menang dengan cara curang saat wasit tak melihat, sikap apa yang mencerminkan Yi dan Xin?”',
        options: [
          '1. Memanfaatkannya diam-diam supaya cepat membuka Gerbang Naga',
          '2. Tetap bermain jujur dan sportif, karena kebenaran dan kepercayaan lebih mulia daripada kemenangan palsu',
          '3. Meniru kecurangan lawan agar pertandingan terasa impas',
          '4. Menyalahkan juri dan meninggalkan arena begitu saja',
        ],
        correctFeedback:
          'Sempurna! Kebajikan Yi (Kebenaran/Keadilan) dan Xin (Dapat Dipercaya) menjunjung kejujuran dan sportivitas di segala keadaan.',
        wrongFeedback:
          'Kurang tepat. Kebajikan Yi dan Xin menuntut kita tetap jujur dan sportif, bukan meraih kemenangan palsu lewat kecurangan.',
      },
    } satisfies Record<QuizQuestionId, QuizQuestionText>,
  },

  // =========================================================================
  // Final Boss 1v1: Uji Tanding Kehormatan (Wude & Lima Kebajikan Wu Chang)
  // =========================================================================
  bossDuel: {
    // TODO(review-matakin): Tinjau istilah Wude (Etika Bela Diri), Lima Kebajikan (Wu Chang:
    // Ren, Yi, Li, Zhi, Xin), pembinaan diri (Xiushen), konsep Junzi, serta petuah penutup
    // Guru Kongzi (hanya hadir sebagai suara/siluet non-playable) agar akurat dan penuh hormat.
    topBannerLabel: 'UJI TANDING KEHORMATAN',
    playerName: 'XIAO LI',
    playerSubtitle: 'Wude • Lima Kebajikan',
    bossName: 'RIVAL NATAN',
    bossSubtitlePhase1: 'Penantang Ambisius',
    bossSubtitlePhase2: 'Ambisi Memuncak!',
    harmonyBarLabel: 'BAR HARMONI WU CHANG',
    harmonyReadyBadge: '[SPASI] JURUS HARMONI SIAP!',
    harmonyQuizBonusToast: (score: number, percent: number): string =>
      `Bonus Kuis (${score}/5): Bar Harmoni +${percent}%`,
    controlsBar:
      '[A/D / ←→] Gerak • [W/↑] Lompat • [J] Kombo 3x • [K] Tebasan Yi • [L/S] Perisai Li • [Spasi] Jurus 100%',
    roundStartPre: 'FINAL ROUND',
    roundStartGo: 'FINAL ROUND — MULAI!',
    koBanner: 'K.O.',
    timeUpWinBanner: 'WAKTU HABIS — XIAO LI UNGGUL!',
    timeUpLoseBanner: 'WAKTU HABIS',
    comboCallout: (hits: number): string => `KOMBO ${hits} HIT!`,
    guardCallout: 'PERISAI LI! (-80% DMG)',
    heavyCallout: 'TEBASAN YI!',
    jumpCallout: 'LANGKAH ZHI',
    ultimateBanner: '✦ JURUS HARMONI LIMA KEBAJIKAN! ✦',
    ultimateSubtitle: '仁 Ren • 義 Yi • 禮 Li • 智 Zhi • 信 Xin',
    shadowDashWarning: '⚠ SHADOW DASH!',
    bossPhase2Callout: 'Rival Natan mulai serius!',
    bossCounterCallout: 'NATAN TANGKIS • BALAS!',
    bossEvadeCallout: 'NATAN MENGHINDAR!',
    bossHeavyBreakerCallout: 'HENTAKAN AMBISI!',
    controlsGuideModal: {
      heading: 'PANDUAN UJI TANDING KEHORMATAN',
      entries: [
        {
          keys: 'A / D atau Panah ← / →',
          action: 'Gerak Maju / Mundur',
        },
        {
          keys: 'W atau Panah ↑',
          action: 'Lompat (Langkah Zhi)',
        },
        {
          keys: 'J (ketuk 3x)',
          action: 'Serangan Cepat / 3-Hit Combo',
        },
        {
          keys: 'K',
          action: 'Serangan Berat (Tebasan Yi — efek knockback)',
        },
        {
          keys: 'Tahan L atau S',
          action: 'Tangkis (Perisai Li — tahan 80% damage & isi Bar Harmoni)',
        },
        {
          keys: 'Space',
          action: 'Jurus Harmoni Lima Kebajikan (saat Bar Harmoni 100%)',
        },
      ],
      tipText:
        'Tips: Saat Rival Natan berkilat merah (aba-aba Shadow Dash), segera tahan L/S untuk menangkis atau tekan W untuk melompat!',
      closeButton: 'Tutup & Mulai Duel',
      closeHint: 'Klik tombol atau tekan [Enter] / [Space] untuk memulai',
    },
    defeatModal: {
      heading: 'Uji Tanding Belum Berhasil',
      koReason:
        'Pertahanan Xiao Li terdesak oleh tekanan ambisi Rival Natan. Tenangkan napas dan atur tempo!',
      timeReason:
        'Waktu Uji Tanding habis sementara Rival Natan masih unggul HP. Tingkatkan ketepatan seranganmu!',
      tipText:
        'Tips Wude: Hindari spam [J] terus-menerus! Tangkis dengan [L]/[S] (Perisai Li, +10% Harmoni) atau lompat [W]/[↑] saat kilatan merah Shadow Dash, lalu balas dengan [K] Tebasan Yi & [Spasi] Jurus Harmoni!',
      rematchButton: 'Tanding Ulang Duel',
      rematchHint: 'Klik tombol atau tekan [Spasi] / [Enter] / [R] untuk langsung tanding ulang',
    },
    xiushenModal: {
      badge: '✦ KEPUTUSAN AKHIR (XIUSHEN) ✦',
      heading: 'Etika Bela Diri (Wude) Seorang Junzi',
      prompt:
        'Rival Natan berlutut terengah-engah di hadapan Gerbang Naga. Tanpa kebencian maupun kesombongan, bagaimana Xiao Li menutup Uji Tanding Kehormatan ini?',
      chooseHint: 'Klik pilihan atau tekan [1] / [2]  •  ↑/↓ & Enter untuk memilih',
      choices: [
        {
          id: 'invite_xiushen' as XiushenChoiceId,
          label: '1. Ulurkan tangan dan ajak Natan memulai pembinaan diri (Xiushen) bersama.',
        },
        {
          id: 'conquer_ego' as XiushenChoiceId,
          label: '2. Ingatkan bahwa kemenangan sejati adalah menaklukkan ego, lalu bantu ia berdiri.',
        },
      ],
    },
    resolution: {
      continueHint: 'Spasi / Enter / Klik untuk lanjut',
      finishToEndingHint: 'Spasi / Enter / Klik menuju Gerbang Naga ✦',
      xiaoLiByChoice: {
        invite_xiushen:
          '“Berdirilah, Natan. Uji tanding ini bukan untuk merendahkan siapa pun. Mari kita mulai pembinaan diri (Xiushen) bersama dengan hati tenang dan saling menghormati.”',
        conquer_ego:
          '“Pegang tanganku, Natan. Kemenangan sejati bukanlah mengalahkan orang lain, melainkan menaklukkan ego di dalam diri sendiri. Mari bangkit bersama.”',
      } satisfies Record<XiushenChoiceId, string>,
      xiaoLiSpeaker: 'Xiao Li — Pejuang Wu Chang',
      natanSpeaker: 'Rival Natan — Tersadar & Rendah Hati',
      natanLines: [
        '“...Hah... Kau benar-benar mengulurkan tangan setelah semua sikap sombongku, Xiao Li? Aku... benar-benar keliru selama ini.”',
        '“Maafkan kesombonganku, Xiao Li, dan maafkan aku, para Master. Kini aku paham: kekuatan tanpa Cinta Kasih (Ren), Kebenaran (Yi), Kesusilaan (Li), Kebijaksanaan (Zhi), dan Dapat Dipercaya (Xin) hanyalah ambisi kosong. Izinkan aku memulai pembinaan diri (Xiushen) bersama kalian!”',
      ],
      mastersAppreciation: [
        {
          speakerKey: 'master_eben' as const,
          speakerName: 'Master Eben — Penjaga Wilayah 1 (Seni Li)',
          line: '“Luar biasa, Xiao Li! Engkau bertanding dengan tata krama (Li) dan etika bela diri (Wude) yang luhur—tegas dalam prinsip, namun tetap lembut saat lawan telah tersadar.”',
        },
        {
          speakerKey: 'master_nanda' as const,
          speakerName: 'Master Nanda — Penjaga Wilayah 2 (Yue & Yu)',
          line: '“Sungguh menenteramkan melihat uji tanding ini! Ketenangan batinmu mengubah pertentangan menjadi harmoni, bahkan menyentuh hati Natan tanpa amarah sedikit pun.”',
        },
        {
          speakerKey: 'master_ardo' as const,
          speakerName: 'Master Ardo — Penjaga Wilayah 3 (Cuju)',
          line: '“Mantap sekali, Xiao Li! Tebasan Yi yang sportif dan keberanianmu mengulurkan tangan kepada Natan adalah wujud sportivitas sejati seorang Junzi. Selamat datang di jalan kebajikan, Natan!”',
        },
        {
          speakerKey: 'kongzi' as const,
          speakerName: 'Suara Guru (Kongzi)',
          line: '“Mengalahkan lawan dengan kekuatan belum tentu mulia; menaklukkan ego sendiri lalu membangkitkan kebaikan di hati sesama, itulah buah sejati Wude dan Lima Kebajikan (Wu Chang). Kini Gerbang Naga terbuka penuh kehormatan bagimu, Xiao Li.”',
        },
      ],
    },
  },
} as const;

export function formatMasterDynamicLines(params: {
  readonly masterId: StoryHeroMasterId;
  readonly unlockedCount: number;
  readonly totalVirtues: number;
  readonly hasWonRegionMiniGame: boolean;
  readonly includeConversationIntro?: boolean;
}): readonly string[] {
  const masterText = ID_TEXT.story.masters[params.masterId];
  const dyn = ID_TEXT.story.dynamicProgress;
  const lines: string[] = [];

  if (params.includeConversationIntro) {
    lines.push(...masterText.conversationLines);
  }

  lines.push(dyn.statusLine(params.unlockedCount, params.totalVirtues));

  lines.push(
    params.hasWonRegionMiniGame
      ? masterText.arenaAppreciationLine
      : masterText.arenaDirectionLine,
  );

  if (params.unlockedCount >= params.totalVirtues) {
    lines.push(dyn.dragonGateReadyLine);
  }

  return lines;
}
