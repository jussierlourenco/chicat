import * as Phaser from 'phaser';
import { spawnFloatingParticles } from './AvatarWorldRigs';

export interface DecorItemSpec {
  rewardId: string;
  textureKey: string;
  spritePath: string;
  wordEn: string;
  targetHeight: number;
  defaultX: number;
  defaultY: number;
}

export const DECOR_CATALOG: Record<string, DecorItemSpec> = {
  'sticker-M01': { rewardId: 'sticker-M01', textureKey: 'dec-pillow', spritePath: '/art/poc-sprites/pillow-shirt.png', wordEn: 'pillow', targetHeight: 74, defaultX: 315, defaultY: 470 },
  'sticker-M02': { rewardId: 'sticker-M02', textureKey: 'dec-ball', spritePath: '/art/poc-sprites/ball.png', wordEn: 'ball', targetHeight: 68, defaultX: 460, defaultY: 625 },
  'sticker-M03': { rewardId: 'sticker-M03', textureKey: 'dec-book', spritePath: '/art/poc-sprites/book.png', wordEn: 'book', targetHeight: 68, defaultX: 760, defaultY: 560 },
  'sticker-M04': { rewardId: 'sticker-M04', textureKey: 'dec-ball', spritePath: '/art/poc-sprites/ball.png', wordEn: 'toy', targetHeight: 68, defaultX: 520, defaultY: 650 },
  'sticker-M05': { rewardId: 'sticker-M05', textureKey: 'dec-sofa', spritePath: '/art/rooms/s02-sofa.png', wordEn: 'sofa', targetHeight: 155, defaultX: 740, defaultY: 495 },
  'sticker-M06': { rewardId: 'sticker-M06', textureKey: 'dec-sun', spritePath: '/art/rooms/s05-bush-sun.png', wordEn: 'sun', targetHeight: 110, defaultX: 220, defaultY: 210 },
  'sticker-M07': { rewardId: 'sticker-M07', textureKey: 'dec-box', spritePath: '/art/rooms/s02-table-box.png', wordEn: 'box', targetHeight: 95, defaultX: 640, defaultY: 610 },
  'sticker-M08': { rewardId: 'sticker-M08', textureKey: 'dec-bookshelf', spritePath: '/art/rooms/s02-bookshelf.png', wordEn: 'bookshelf', targetHeight: 185, defaultX: 880, defaultY: 410 },
  'sticker-M09': { rewardId: 'sticker-M09', textureKey: 'dec-bowl', spritePath: '/art/poc-sprites/bowl.png', wordEn: 'bowl', targetHeight: 60, defaultX: 665, defaultY: 650 },
  'sticker-M10': { rewardId: 'sticker-M10', textureKey: 'dec-apple', spritePath: '/art/rooms/s03-apple.png', wordEn: 'apple', targetHeight: 58, defaultX: 385, defaultY: 595 },
  'sticker-M11': { rewardId: 'sticker-M11', textureKey: 'dec-table', spritePath: '/art/rooms/s03-table.png', wordEn: 'table', targetHeight: 120, defaultX: 410, defaultY: 620 },
  'sticker-M12': { rewardId: 'sticker-M12', textureKey: 'dec-bread', spritePath: '/art/rooms/s03-bread.png', wordEn: 'bread', targetHeight: 60, defaultX: 435, defaultY: 585 },
  'sticker-M13': { rewardId: 'sticker-M13', textureKey: 'dec-soap', spritePath: '/art/rooms/s04-soap-towel.png', wordEn: 'soap', targetHeight: 74, defaultX: 270, defaultY: 600 },
  'sticker-M14': { rewardId: 'sticker-M14', textureKey: 'dec-brush', spritePath: '/art/rooms/s04-brushes.png', wordEn: 'brush', targetHeight: 68, defaultX: 320, defaultY: 635 },
  'sticker-M15': { rewardId: 'sticker-M15', textureKey: 'dec-milk', spritePath: '/art/poc-sprites/milk.png', wordEn: 'milk', targetHeight: 68, defaultX: 615, defaultY: 645 },
  'sticker-M16': { rewardId: 'sticker-M16', textureKey: 'dec-bath', spritePath: '/art/rooms/s04-bathtub.png', wordEn: 'bath', targetHeight: 135, defaultX: 180, defaultY: 540 },
  'sticker-M17': { rewardId: 'sticker-M17', textureKey: 'dec-tree', spritePath: '/art/rooms/s05-tree.png', wordEn: 'plant', targetHeight: 180, defaultX: 140, defaultY: 430 },
  'sticker-M18': { rewardId: 'sticker-M18', textureKey: 'dec-bfly', spritePath: '/art/rooms/s05-bird-bfly.png', wordEn: 'butterfly', targetHeight: 75, defaultX: 290, defaultY: 260 },
  'sticker-M19': { rewardId: 'sticker-M19', textureKey: 'dec-lamp2', spritePath: '/art/rooms/s02-lamp.png', wordEn: 'lamp', targetHeight: 130, defaultX: 820, defaultY: 515 },
  'sticker-M20': { rewardId: 'sticker-M20', textureKey: 'dec-bench', spritePath: '/art/rooms/s05-bench.png', wordEn: 'bench', targetHeight: 120, defaultX: 510, defaultY: 520 },
};

export interface DecorSceneBridge {
  equippedIds: string[];
  avatarId: string;
  reducedMotion: boolean;
  onSpeakWord?: (word: string, kind: 'prop' | 'kitten' | 'girl') => void;
}

const POS_STORAGE_KEY = 'chicat-decor-positions-v1';

function loadSavedPositions(): Record<string, { x: number; y: number }> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(POS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, { x: number; y: number }>) : {};
  } catch {
    return {};
  }
}

function savePosition(rewardId: string, x: number, y: number): void {
  if (typeof window === 'undefined') return;
  try {
    const cur = loadSavedPositions();
    cur[rewardId] = { x: Math.round(x), y: Math.round(y) };
    window.localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(cur));
  } catch {
    // Ignore storage quota errors
  }
}

function avatarTint(avatarId: string): number {
  if (avatarId === 'explorer-sky') return 0xd9ecff;
  if (avatarId === 'star-peach') return 0xffe6cc;
  return 0xffffff;
}

export class DecorScene extends Phaser.Scene {
  private bridge: DecorSceneBridge;
  private equippedIds: string[];
  private avatarId: string;
  private reducedMotion: boolean;

  private propSprites = new Map<string, Phaser.GameObjects.Image>();
  private explorerImg?: Phaser.GameObjects.Image;
  private explorerContainer?: Phaser.GameObjects.Container;
  private kittenContainer?: Phaser.GameObjects.Container;
  private kittenIdleImg?: Phaser.GameObjects.Image;
  private kittenSleepImg?: Phaser.GameObjects.Image;
  private lampGlow?: Phaser.GameObjects.Ellipse;
  private nightOverlay?: Phaser.GameObjects.Rectangle;
  private wardrobeClosed?: Phaser.GameObjects.Image;
  private wardrobeOpen?: Phaser.GameObjects.Image;
  private speechLabel?: Phaser.GameObjects.Text;
  private speechBg?: Phaser.GameObjects.Graphics;
  private lampOn = true;
  private wardrobeIsOpen = false;
  private kittenSleeping = false;
  private sleepTimer?: Phaser.Time.TimerEvent;

  constructor(bridge: DecorSceneBridge) {
    super({ key: 'DecorScene' });
    this.bridge = bridge;
    this.equippedIds = [...bridge.equippedIds];
    this.avatarId = bridge.avatarId;
    this.reducedMotion = bridge.reducedMotion;
  }

  preload(): void {
    this.load.image('decor-shell', '/art/rooms/shell-s01.jpg');
    const baseSprites = [
      'bed',
      'rug',
      'window',
      'lamp',
      'wardrobe-closed',
      'wardrobe-open',
      'kitten-idle',
      'kitten-sleep',
      'explorer-girl',
    ];
    for (const name of baseSprites) {
      this.load.image(`base-${name}`, `/art/poc-sprites/${name}.png`);
    }
    const loadedKeys = new Set<string>();
    for (const spec of Object.values(DECOR_CATALOG)) {
      if (!loadedKeys.has(spec.textureKey)) {
        loadedKeys.add(spec.textureKey);
        this.load.image(spec.textureKey, spec.spritePath);
      }
    }
  }

  create(): void {
    // Layer 0: Room Shell
    const bg = this.add.image(512, 384, 'decor-shell').setDisplaySize(1024, 768).setDepth(0);
    bg.setInteractive();
    bg.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.y > 460 && pointer.y < 710) {
        this.walkExplorerTo(pointer.x, pointer.y);
      }
    });

    // Layer 1: Window, Rug, Lamp, Wardrobe
    this.placeBaseSprite('base-window', 512, 195, 210, 4);
    this.placeBaseSprite('base-rug', 512, 625, 195, 5);
    const bed = this.placeBaseSprite('base-bed', 225, 495, 220, 12);
    bed.setInteractive({ useHandCursor: true });
    bed.on('pointerdown', () => this.showSpeech('Cozy bed! Drag the kitty here to nap.', 'prop'));

    this.wardrobeClosed = this.placeBaseSprite('base-wardrobe-closed', 865, 395, 250, 12);
    this.wardrobeOpen = this.placeBaseSprite('base-wardrobe-open', 865, 395, 250, 12);
    this.wardrobeOpen.setVisible(false);

    const toggleWardrobe = () => {
      this.wardrobeIsOpen = !this.wardrobeIsOpen;
      this.wardrobeClosed?.setVisible(!this.wardrobeIsOpen);
      this.wardrobeOpen?.setVisible(this.wardrobeIsOpen);
      this.showSpeech(this.wardrobeIsOpen ? 'Wardrobe open! Time to dress up!' : 'Wardrobe closed!', 'prop');
    };
    this.wardrobeClosed.setInteractive({ useHandCursor: true }).on('pointerdown', toggleWardrobe);
    this.wardrobeOpen.setInteractive({ useHandCursor: true }).on('pointerdown', toggleWardrobe);

    const lamp = this.placeBaseSprite('base-lamp', 110, 390, 120, 14);
    this.lampGlow = this.add.ellipse(110, 345, 220, 160, 0xffe49e, 0.25).setDepth(13);
    this.nightOverlay = this.add.rectangle(512, 384, 1024, 768, 0x1b1a3a, 0).setDepth(90);
    lamp.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
      this.lampOn = !this.lampOn;
      this.lampGlow?.setAlpha(this.lampOn ? 0.25 : 0);
      this.nightOverlay?.setAlpha(this.lampOn ? 0 : 0.22);
      this.showSpeech(this.lampOn ? 'Lamp on!' : 'Night mode!', 'prop');
    });

    // Layer 4: Explorer & Kitten
    this.explorerContainer = this.add.container(385, 535).setDepth(50);
    this.explorerImg = this.add.image(0, 0, 'base-explorer-girl');
    this.scaleToHeight(this.explorerImg, 210);
    this.explorerImg.setTint(avatarTint(this.avatarId));
    this.explorerContainer.add(this.explorerImg);
    this.explorerContainer.setSize(120, 210);
    this.explorerContainer.setInteractive({ draggable: true, useHandCursor: true });
    this.input.setDraggable(this.explorerContainer);
    this.explorerContainer.on('drag', (_p: Phaser.Input.Pointer, dx: number, dy: number) => {
      this.explorerContainer?.setPosition(Phaser.Math.Clamp(dx, 90, 930), Phaser.Math.Clamp(dy, 360, 690));
    });
    this.explorerContainer.on('pointerdown', () => {
      this.showSpeech('Hello! Let us decorate!', 'girl');
    });

    this.kittenContainer = this.add.container(585, 595).setDepth(55);
    this.kittenIdleImg = this.add.image(0, 0, 'base-kitten-idle');
    this.scaleToHeight(this.kittenIdleImg, 130);
    this.kittenSleepImg = this.add.image(0, 0, 'base-kitten-sleep');
    this.scaleToHeight(this.kittenSleepImg, 115);
    this.kittenSleepImg.setVisible(false);
    this.kittenContainer.add([this.kittenIdleImg, this.kittenSleepImg]);
    this.kittenContainer.setSize(120, 120);
    this.kittenContainer.setInteractive({ draggable: true, useHandCursor: true });
    this.input.setDraggable(this.kittenContainer);
    this.kittenContainer.on('drag', (_p: Phaser.Input.Pointer, dx: number, dy: number) => {
      if (this.kittenSleeping) this.wakeKitten();
      this.kittenContainer?.setPosition(Phaser.Math.Clamp(dx, 80, 940), Phaser.Math.Clamp(dy, 370, 690));
    });
    this.kittenContainer.on('dragend', () => {
      if (!this.kittenContainer) return;
      if (this.kittenContainer.x < 335 && this.kittenContainer.y > 410 && this.kittenContainer.y < 590) {
        this.sleepKitten();
      }
    });
    this.kittenContainer.on('pointerdown', () => {
      if (this.kittenSleeping) {
        this.wakeKitten();
      } else {
        spawnFloatingParticles(this, this.kittenContainer!.x, this.kittenContainer!.y - 50, 'heart', this.reducedMotion);
        this.showSpeech('Purr! Meow!', 'kitten');
      }
    });

    if (!this.reducedMotion) {
      this.tweens.add({
        targets: [this.explorerImg, this.kittenIdleImg],
        scaleY: '*=1.025',
        duration: 1500,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // Speech bubble banner
    this.speechBg = this.add.graphics().setDepth(95);
    this.speechLabel = this.add
      .text(512, 46, 'Toque nos móveis ou arraste suas figurinhas equipadas!', {
        fontFamily: 'Nunito, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#3C3433',
      })
      .setOrigin(0.5)
      .setDepth(96);
    this.redrawBanner();

    this.syncEquipped(this.equippedIds, this.avatarId, this.reducedMotion);
  }

  public syncEquipped(equippedIds: string[], avatarId: string, reducedMotion: boolean): void {
    this.equippedIds = [...equippedIds];
    this.avatarId = avatarId;
    this.reducedMotion = reducedMotion;

    if (this.explorerImg) {
      this.explorerImg.setTint(avatarTint(avatarId));
    }

    const activeSet = new Set(equippedIds);
    // Remove props no longer equipped
    for (const [id, sprite] of this.propSprites.entries()) {
      if (!activeSet.has(id)) {
        sprite.destroy();
        this.propSprites.delete(id);
      }
    }

    const saved = loadSavedPositions();
    for (const id of equippedIds) {
      if (this.propSprites.has(id)) continue;
      const spec = DECOR_CATALOG[id];
      if (!spec || !this.textures.exists(spec.textureKey)) continue;
      const pos = saved[id] ?? { x: spec.defaultX, y: spec.defaultY };
      const img = this.add.image(pos.x, pos.y, spec.textureKey).setDepth(35);
      this.scaleToHeight(img, spec.targetHeight);
      img.setInteractive({ draggable: true, useHandCursor: true });
      this.input.setDraggable(img);
      img.on('pointerdown', () => {
        spawnFloatingParticles(this, img.x, img.y - 24, 'star', this.reducedMotion);
        this.showSpeech(`★ ${spec.wordEn}!`, 'prop', spec.wordEn);
      });
      img.on('drag', (_p: Phaser.Input.Pointer, dx: number, dy: number) => {
        img.setPosition(Phaser.Math.Clamp(dx, 60, 964), Phaser.Math.Clamp(dy, 120, 710));
      });
      img.on('dragend', () => {
        savePosition(id, img.x, img.y);
      });
      this.propSprites.set(id, img);
    }
  }

  private placeBaseSprite(key: string, x: number, y: number, targetH: number, depth: number): Phaser.GameObjects.Image {
    const img = this.add.image(x, y, key).setDepth(depth);
    this.scaleToHeight(img, targetH);
    return img;
  }

  private scaleToHeight(img: Phaser.GameObjects.Image, targetH: number): void {
    if (img.height > 0) {
      const s = targetH / img.height;
      img.setScale(s);
    }
  }

  private walkExplorerTo(x: number, y: number): void {
    if (!this.explorerContainer) return;
    const clampedX = Phaser.Math.Clamp(x, 90, 930);
    const clampedY = Phaser.Math.Clamp(y, 460, 690);
    if (this.reducedMotion) {
      this.explorerContainer.setPosition(clampedX, clampedY);
      return;
    }
    this.tweens.killTweensOf(this.explorerContainer);
    this.tweens.add({
      targets: this.explorerContainer,
      x: clampedX,
      y: clampedY,
      duration: 520,
      ease: 'Sine.easeInOut',
    });
  }

  private sleepKitten(): void {
    this.kittenSleeping = true;
    this.kittenIdleImg?.setVisible(false);
    this.kittenSleepImg?.setVisible(true);
    this.showSpeech('Zzz... Good night, kitty!', 'kitten');
    this.sleepTimer?.destroy();
    this.sleepTimer = this.time.addEvent({
      delay: 1400,
      loop: true,
      callback: () => {
        if (this.kittenSleeping && this.kittenContainer) {
          spawnFloatingParticles(this, this.kittenContainer.x + 20, this.kittenContainer.y - 36, 'star', this.reducedMotion);
        }
      },
    });
  }

  private wakeKitten(): void {
    this.kittenSleeping = false;
    this.sleepTimer?.destroy();
    this.kittenSleepImg?.setVisible(false);
    this.kittenIdleImg?.setVisible(true);
    this.showSpeech('Meow! Wide awake!', 'kitten');
  }

  private showSpeech(text: string, kind: 'prop' | 'kitten' | 'girl', speakWord?: string): void {
    if (this.speechLabel) {
      this.speechLabel.setText(text);
      this.redrawBanner();
    }
    if (speakWord) {
      this.bridge.onSpeakWord?.(speakWord, kind);
    }
  }

  private redrawBanner(): void {
    if (!this.speechBg || !this.speechLabel) return;
    this.speechBg.clear();
    const w = Math.min(820, Math.max(360, this.speechLabel.width + 48));
    this.speechBg.fillStyle(0xfff8ee, 0.92);
    this.speechBg.lineStyle(3, 0x895447, 0.45);
    this.speechBg.fillRoundedRect(512 - w / 2, 22, w, 48, 20);
    this.speechBg.strokeRoundedRect(512 - w / 2, 22, w, 48, 20);
  }
}
