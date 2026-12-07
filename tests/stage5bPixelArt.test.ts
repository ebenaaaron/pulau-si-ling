import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AudioPreferencesStore } from '../src/game/audioPreferences.js';
import { createMemoryStorage } from '../src/game/progressStore.js';
import {
  ANIM_KEYS,
  SHEET_KEYS,
  SPRITE_ANIMATION_SPECS,
  TEXTURE_KEYS,
} from '../src/game/textures/textureKeys.js';
import { ID_TEXT } from '../src/i18n/id.js';

describe('Stage 5B — 16-bit Pixel Art Asset Registry & Animations', () => {
  it('has unique, non-empty keys across TEXTURE_KEYS, SHEET_KEYS, and ANIM_KEYS', () => {
    const textureValues = Object.values(TEXTURE_KEYS);
    const sheetValues = Object.values(SHEET_KEYS);
    const animValues = Object.values(ANIM_KEYS);

    assert.ok(textureValues.length >= 110, 'Expected full 16-bit texture catalog');
    assert.ok(sheetValues.length >= 18, 'Expected animated spritesheets');
    assert.ok(animValues.length >= 30, 'Expected directional & idle/walk animation catalog');

    assert.equal(
      new Set(textureValues).size,
      textureValues.length,
      'Duplicate keys in TEXTURE_KEYS',
    );
    assert.equal(
      new Set(sheetValues).size,
      sheetValues.length,
      'Duplicate keys in SHEET_KEYS',
    );
    assert.equal(
      new Set(animValues).size,
      animValues.length,
      'Duplicate keys in ANIM_KEYS',
    );

    // Ensure texture keys and spritesheet keys never collide in Phaser TextureManager
    const combinedTexAndSheet = [...textureValues, ...sheetValues];
    assert.equal(
      new Set(combinedTexAndSheet).size,
      combinedTexAndSheet.length,
      'Collision between TEXTURE_KEYS and SHEET_KEYS',
    );
  });

  it('registers valid frame specs for every ANIM_KEY and covers Xiao Li (Koi & Dragon), 4 Mythical NPCs, residents, Elder Koi, collectibles, Dragon Gate, and mini-games', () => {
    const sheetSet = new Set<string>(Object.values(SHEET_KEYS));
    const animKeys = new Set<string>(Object.values(ANIM_KEYS));
    const specKeys = new Set<string>();

    for (const spec of SPRITE_ANIMATION_SPECS) {
      assert.ok(animKeys.has(spec.key), `Unknown animation key in spec: ${spec.key}`);
      assert.ok(sheetSet.has(spec.sheetKey), `Unknown spritesheet key: ${spec.sheetKey}`);
      assert.ok(spec.startFrame >= 0, `Invalid startFrame for ${spec.key}`);
      assert.ok(
        spec.endFrame >= spec.startFrame + 1,
        `Animation ${spec.key} must have at least 2 frames`,
      );
      assert.ok(spec.frameRate > 0, `Invalid frameRate for ${spec.key}`);
      specKeys.add(spec.key);
    }

    assert.equal(
      specKeys.size,
      animKeys.size,
      'Every ANIM_KEY must have a corresponding entry in SPRITE_ANIMATION_SPECS',
    );

    // Verify 4-frame animated water tiles exist for Naga river & Gui marsh
    assert.ok(
      TEXTURE_KEYS.WATER_0 &&
        TEXTURE_KEYS.WATER_1 &&
        TEXTURE_KEYS.WATER_2 &&
        TEXTURE_KEYS.WATER_3,
    );
    assert.ok(
      TEXTURE_KEYS.GUI_WATER_0 &&
        TEXTURE_KEYS.GUI_WATER_1 &&
        TEXTURE_KEYS.GUI_WATER_2 &&
        TEXTURE_KEYS.GUI_WATER_3,
    );

    // Verify high-contrast Wu Chang Virtue Medallions exist for locked + all 5 virtues
    assert.ok(TEXTURE_KEYS.UI_VIRTUE_LOCKED);
    assert.ok(TEXTURE_KEYS.UI_VIRTUE_REN);
    assert.ok(TEXTURE_KEYS.UI_VIRTUE_YI);
    assert.ok(TEXTURE_KEYS.UI_VIRTUE_LI);
    assert.ok(TEXTURE_KEYS.UI_VIRTUE_ZHI);
    assert.ok(TEXTURE_KEYS.UI_VIRTUE_XIN);

    // Verify dedicated 16-bit mini-game sprites exist across all 9 mini-games
    assert.ok(TEXTURE_KEYS.MG_SHE_TARGET_BOARD);
    assert.ok(TEXTURE_KEYS.MG_SHE_BOW_READY);
    assert.ok(TEXTURE_KEYS.MG_LI_PODIUM_ARCH);
    assert.ok(TEXTURE_KEYS.MG_TAI_CLIFF_TILE);
    assert.ok(TEXTURE_KEYS.MG_TAI_STAIR_TILE);
    assert.ok(TEXTURE_KEYS.MG_TAI_SUMMIT_ARCH);
    assert.ok(TEXTURE_KEYS.MG_YUE_GUQIN_STAGE);
    assert.ok(TEXTURE_KEYS.MG_YUE_BELL_STAGE);
    assert.ok(TEXTURE_KEYS.MG_JOURNEY_FINISH_ARCH);
    assert.ok(TEXTURE_KEYS.MG_CUJU_GOAL_LEFT);
    assert.ok(TEXTURE_KEYS.MG_CUJU_GOAL_RIGHT);
    assert.ok(TEXTURE_KEYS.MG_CALLIGRAPHY_BRUSH);
    assert.ok(TEXTURE_KEYS.MG_CALLIGRAPHY_INKSTONE);
    assert.ok(TEXTURE_KEYS.MG_CALLIGRAPHY_SEAL);
    assert.ok(TEXTURE_KEYS.MG_MATH_BEAD_HEAVEN_ACTIVE);
    assert.ok(TEXTURE_KEYS.MG_MATH_BEAD_EARTH_ACTIVE);
  });

  it('enforces pixelArt, antialias: false, and roundPixels: true in Phaser config', () => {
    const mainSource = readFileSync('src/main.ts', 'utf8');
    assert.ok(/pixelArt:\s*true/.test(mainSource), 'pixelArt: true required in main.ts');
    assert.ok(/antialias:\s*false/.test(mainSource), 'antialias: false required in main.ts');
    assert.ok(/roundPixels:\s*true/.test(mainSource), 'roundPixels: true required in main.ts');
  });
});

describe('Stage 5B — Audio Volume Preferences & Menu i18n', () => {
  it('persists and clamps BGM & SFX volumes alongside mute preference', () => {
    const storage = createMemoryStorage();
    const store1 = new AudioPreferencesStore(storage);

    assert.equal(store1.isMuted(), false);
    assert.ok(store1.getBgmVolume() > 0 && store1.getBgmVolume() <= 1);
    assert.ok(store1.getSfxVolume() > 0 && store1.getSfxVolume() <= 1);

    assert.equal(store1.setBgmVolume(0.45).bgmVolume, 0.45);
    assert.equal(store1.setSfxVolume(1.5).sfxVolume, 1);
    assert.equal(store1.setBgmVolume(-0.2).bgmVolume, 0);
    assert.equal(store1.setBgmVolume(0.6).bgmVolume, 0.6);
    assert.equal(store1.setSfxVolume(0.8).sfxVolume, 0.8);
    store1.setMuted(true);

    const store2 = new AudioPreferencesStore(storage);
    assert.equal(store2.isMuted(), true);
    assert.equal(store2.getBgmVolume(), 0.6);
    assert.equal(store2.getSfxVolume(), 0.8);
  });

  it('provides Indonesian strings for Title Screen Audio Settings, Reset Progres modal, and Dragon speaker', () => {
    assert.ok(ID_TEXT.menu.audioSettingsButton.trim().length > 0);
    assert.ok(ID_TEXT.menu.audioSettingsTitle.trim().length > 0);
    assert.ok(ID_TEXT.menu.audioBgmLabel.trim().length > 0);
    assert.ok(ID_TEXT.menu.audioSfxLabel.trim().length > 0);
    assert.ok(ID_TEXT.menu.resetProgressButton.trim().length > 0);
    assert.ok(ID_TEXT.menu.resetConfirmTitle.trim().length > 0);
    assert.ok(ID_TEXT.menu.resetConfirmBody.trim().length > 0);
    assert.ok(ID_TEXT.menu.resetConfirmYes.trim().length > 0);
    assert.ok(ID_TEXT.menu.resetConfirmCancel.trim().length > 0);
    assert.ok(ID_TEXT.dragonGate.ending.dragonSpeakerName.trim().length > 0);
  });
});
