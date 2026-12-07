import type { MiniGameId } from '../minigames/types.js';

// TODO(review-matakin): Tinjau keakuratan istilah, aksara Hanzi, dan pemetaan warna
// untuk Lima Kebajikan (Wu Chang: Ren, Yi, Li, Zhi, Xin) dalam tradisi Khong Hu Cu.
export type VirtueId = 'ren' | 'yi' | 'li' | 'zhi' | 'xin';

export interface VirtueDefinition {
  readonly id: VirtueId;
  readonly hanzi: string;
  readonly colorHex: string;
  readonly colorNumber: number;
  readonly glowHex: string;
}

export const VIRTUE_ORDER: readonly VirtueId[] = ['ren', 'yi', 'li', 'zhi', 'xin'];

// TODO(review-matakin): Tinjau pemetaan kemenangan mini-game She (Memanah) di Wilayah Naga
// terhadap kebajikan Ren (Cinta Kasih), merujuk perumpamaan pemanah dalam kitab Mengzi.
export const SHE_VIRTUE_REWARD: VirtueId = 'ren';

// TODO(review-matakin): Tinjau pemetaan kemenangan mini-game Li (Ritual & Etiket) di Wilayah Qilin
// terhadap kebajikan Li (Kesusilaan / Tata Krama).
export const LI_VIRTUE_REWARD: VirtueId = 'li';

// TODO(review-matakin): Tinjau pemetaan kemenangan mini-game Mendaki Gunung Tai di Wilayah Kura-kura
// terhadap kebajikan Zhi (Kebijaksanaan), merujuk keluasan wawasan dari puncak Gunung Tai dan
// korespondensi simbolik Kura-kura/Air dalam tradisi klasik.
export const MOUNT_TAI_VIRTUE_REWARD: VirtueId = 'zhi';

// TODO(review-matakin): Tinjau pemetaan kemenangan mini-game Seni Yu (Balap Kereta) di Wilayah Kura-kura
// terhadap kebajikan Yi (Kebenaran), merujuk kisah kusir klasik dalam Mengzi yang menempuh lintasan
// dengan adil, lurus, dan penuh kendali.
export const YU_VIRTUE_REWARD: VirtueId = 'yi';

// TODO(review-matakin): Tinjau pemetaan kemenangan mini-game Seni Yue (Musik Guqin & Lonceng Perunggu)
// di Wilayah Burung Hong terhadap kebajikan Xin (Dapat Dipercaya), merujuk ketulusan hati dan
// keselarasan menepati irama bersama dalam ajaran musik klasik (Yueji).
export const YUE_VIRTUE_REWARD: VirtueId = 'xin';

// TODO(review-matakin): Tinjau pemetaan kemenangan mini-game Pengembaraan Kongzi di Wilayah Qilin
// terhadap kebajikan Zhi (Kebijaksanaan), merujuk ketekunan belajar, keseimbangan diri, dan
// keluasan wawasan sepanjang pengembaraan antarnegeri (dengan Xiao Li sebagai pelari dan Kongzi
// hanya hadir sebagai suara narasi/siluet guru).
export const JOURNEY_VIRTUE_REWARD: VirtueId = 'zhi';

// TODO(review-matakin): Tinjau pemetaan kemenangan mini-game Cuju (sepak bola kuno format tim)
// di Wilayah Burung Hong terhadap kebajikan Ren (Cinta Kasih), merujuk semangat persaudaraan,
// kepedulian pada rekan setim, dan sportivitas bersama.
export const CUJU_VIRTUE_REWARD: VirtueId = 'ren';

// Pemetaan resmi seluruh 7 cabang inti menuju kelima kebajikan Wu Chang (5/5 penuh).
export const CORE_MINIGAME_VIRTUE_MAP: Readonly<Record<MiniGameId, VirtueId>> = {
  she_archery: SHE_VIRTUE_REWARD,
  li_ritual: LI_VIRTUE_REWARD,
  mount_tai_climb: MOUNT_TAI_VIRTUE_REWARD,
  yu_chariot: YU_VIRTUE_REWARD,
  yue_music: YUE_VIRTUE_REWARD,
  journey_run: JOURNEY_VIRTUE_REWARD,
  cuju_ball: CUJU_VIRTUE_REWARD,
};

export const VIRTUE_DEFINITIONS: Record<VirtueId, VirtueDefinition> = {
  ren: {
    id: 'ren',
    hanzi: '仁',
    colorHex: '#35d49a',
    colorNumber: 0x35d49a,
    glowHex: '#a6ffdc',
  },
  yi: {
    id: 'yi',
    hanzi: '義',
    colorHex: '#f4c95d',
    colorNumber: 0xf4c95d,
    glowHex: '#fff0b3',
  },
  li: {
    id: 'li',
    hanzi: '禮',
    colorHex: '#ee6c6c',
    colorNumber: 0xee6c6c,
    glowHex: '#ffb3b3',
  },
  zhi: {
    id: 'zhi',
    hanzi: '智',
    colorHex: '#63b3ed',
    colorNumber: 0x63b3ed,
    glowHex: '#bee3f8',
  },
  xin: {
    id: 'xin',
    hanzi: '信',
    colorHex: '#c084fc',
    colorNumber: 0xc084fc,
    glowHex: '#e9d5ff',
  },
};
