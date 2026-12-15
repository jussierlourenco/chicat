import * as Phaser from 'phaser';
import { spawnFloatingParticles } from './AvatarWorldRigs';

export type HouseSceneKey = 'S01' | 'S02' | 'S03' | 'S04' | 'S05';

export interface HouseSceneBridge {
  packVersion: string;
  sceneId: HouseSceneKey;
  avatarId?: string;
  reducedMotion: boolean;
  bannerText: string;
  onHotspotTap: (target: 'kitten' | 'water-bowl' | 'table' | 'window') => void;
}

const OUTLINE = 0x4a3728;

export class HouseScene extends Phaser.Scene {
  private bridge: HouseSceneBridge;
  private bgImage?: Phaser.GameObjects.Image;

  private kittenContainer?: Phaser.GameObjects.Container;
  private kittenIdleImg?: Phaser.GameObjects.Image;
  private kittenSleepImg?: Phaser.GameObjects.Image;
  private kittenBlinkG?: Phaser.GameObjects.Graphics;
  private kittenBaseX = 580;
  private kittenBaseY = 585;
  private kittenSleeping = false;
  private sleepTimer?: Phaser.Time.TimerEvent;
  private blinkTimer?: Phaser.Time.TimerEvent;

  private explorerContainer?: Phaser.GameObjects.Container;
  private explorerImg?: Phaser.GameObjects.Image;
  private activeCharacter: 'kitten' | 'girl' = 'kitten';

  private bannerBg?: Phaser.GameObjects.Graphics;
  private bannerLabel?: Phaser.GameObjects.Text;
  private reducedMotion: boolean;
  private activeSceneId: HouseSceneKey;

  private roomObjects: Phaser.GameObjects.GameObject[] = [];
  private idleTweens: Phaser.Tweens.Tween[] = [];
  private lampGlow?: Phaser.GameObjects.Ellipse;
  private nightOverlay?: Phaser.GameObjects.Rectangle;

  constructor(bridge: HouseSceneBridge) {
    super({ key: 'HouseScene' });
    this.bridge = bridge;
    this.reducedMotion = bridge.reducedMotion;
    this.activeSceneId = bridge.sceneId;
  }

  preload(): void {
    const shells: HouseSceneKey[] = ['S01', 'S02', 'S03', 'S04', 'S05'];
    for (const sid of shells) {
      this.load.image(`shell-${sid}`, `/art/rooms/shell-${sid.toLowerCase()}.jpg`);
    }

    const sharedSprites = [
      'bed',
      'nightstand',
      'lamp',
      'rug',
      'wardrobe-closed',
      'wardrobe-open',
      'kitten-idle',
      'kitten-sleep',
      'explorer-girl',
      'window',
      'ball',
      'milk',
      'bowl',
      'book',
      'pillow-shirt',
    ];
    for (const s of sharedSprites) {
      this.load.image(`spr-${s}`, `/art/poc-sprites/${s}.png`);
    }

    const roomSprites = [
      's02-sofa',
      's02-table-box',
      's02-bookshelf',
      's02-lamp',
      's03-fridge-closed',
      's03-fridge-open',
      's03-table',
      's03-apple',
      's03-banana',
      's03-bread',
      's03-juice',
      's04-bathtub',
      's04-sink',
      's04-soap-towel',
      's04-brushes',
      's05-tree',
      's05-bench',
      's05-bush-sun',
      's05-bird-bfly',
    ];
    for (const s of roomSprites) {
      this.load.image(`spr-${s}`, `/art/rooms/${s}.png`);
    }
  }

  create(): void {
    // Camada 0: Casca vazia do cômodo
    this.bgImage = this.add
      .image(512, 384, `shell-${this.activeSceneId}`)
      .setDisplaySize(1024, 768)
      .setDepth(0)
      .setInteractive();

    this.bgImage.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.y >= 490) {
        if (this.activeCharacter === 'girl') {
          this.walkExplorerTo(pointer.x, pointer.y - 35);
        } else {
          this.walkKittenTo(pointer.x, pointer.y);
        }
      }
    });

    this.nightOverlay = this.add
      .rectangle(512, 384, 1024, 768, 0x24304d, 0.2)
      .setDepth(39)
      .setVisible(false);

    // Camada 3: Personagens ilustrados articulados (Exploradora + Gatinha)
    this.createCharacters();

    // Camadas 1, 2, 4: Móveis e props ilustrados do cômodo ativo
    this.rebuildRoomLayer(this.activeSceneId);

    // Banner de instrução no topo
    this.bannerBg = this.add.graphics().setDepth(45);
    this.bannerLabel = this.add
      .text(512, 42, this.bridge.bannerText, {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#3C3433',
      })
      .setOrigin(0.5)
      .setDepth(46);
    this.redrawBanner();
    this.applyMotionMode();
  }

  private createCharacters(): void {
    this.explorerContainer = this.add.container(440, 520).setDepth(18);
    const expShadow = this.add.ellipse(0, 112, 92, 22, 0x3c3433, 0.18);
    this.explorerImg = this.add.image(0, 0, 'spr-explorer-girl');
    this.explorerContainer.add([expShadow, this.explorerImg]);
    this.explorerContainer.setSize(115, 235).setInteractive({ useHandCursor: true, draggable: true });
    this.input.setDraggable(this.explorerContainer);

    let explorerDragged = false;
    this.explorerContainer.on('dragstart', () => {
      explorerDragged = false;
      this.activeCharacter = 'girl';
      this.explorerContainer?.setDepth(35);
    });
    this.explorerContainer.on('drag', (_p: Phaser.Input.Pointer, dx: number, dy: number) => {
      explorerDragged = true;
      this.explorerContainer?.setPosition(Phaser.Math.Clamp(dx, 90, 930), Phaser.Math.Clamp(dy, 230, 625));
    });
    this.explorerContainer.on('dragend', () => {
      this.explorerContainer?.setDepth(18);
      if (!explorerDragged || !this.explorerContainer) return;
      this.walkExplorerTo(this.explorerContainer.x, Math.max(465, this.explorerContainer.y));
    });
    this.explorerContainer.on('pointerup', () => {
      if (explorerDragged) return;
      this.activeCharacter = 'girl';
      spawnFloatingParticles(this, this.explorerContainer!.x, this.explorerContainer!.y - 110, 'star', this.reducedMotion);
      if (!this.reducedMotion && this.explorerImg) {
        this.tweens.add({ targets: this.explorerImg, y: -18, duration: 180, yoyo: true, ease: 'Quad.easeOut' });
      }
      this.bridge.onHotspotTap('kitten');
    });

    this.kittenContainer = this.add.container(this.kittenBaseX, this.kittenBaseY).setDepth(20);
    const kitShadow = this.add.ellipse(0, 76, 118, 26, 0x3c3433, 0.2);
    this.kittenIdleImg = this.add.image(0, 0, 'spr-kitten-idle');
    this.kittenSleepImg = this.add.image(0, 16, 'spr-kitten-sleep').setVisible(false);

    this.kittenBlinkG = this.add.graphics();
    this.kittenBlinkG.fillStyle(0xf2ead7, 1);
    this.kittenBlinkG.fillEllipse(-21, -24, 24, 20);
    this.kittenBlinkG.fillEllipse(18, -24, 24, 20);
    this.kittenBlinkG.lineStyle(3, OUTLINE, 1);
    this.kittenBlinkG.beginPath();
    this.kittenBlinkG.arc(-21, -22, 9, Math.PI, Math.PI * 2, false);
    this.kittenBlinkG.strokePath();
    this.kittenBlinkG.beginPath();
    this.kittenBlinkG.arc(18, -22, 9, Math.PI, Math.PI * 2, false);
    this.kittenBlinkG.strokePath();
    this.kittenBlinkG.setVisible(false);

    this.kittenContainer.add([kitShadow, this.kittenIdleImg, this.kittenSleepImg, this.kittenBlinkG]);
    this.kittenContainer.setSize(145, 165).setInteractive({ useHandCursor: true, draggable: true });
    this.input.setDraggable(this.kittenContainer);

    let kittenDragged = false;
    this.kittenContainer.on('dragstart', () => {
      kittenDragged = false;
      this.activeCharacter = 'kitten';
      this.wakeKitten(true);
      this.kittenContainer?.setDepth(35);
    });
    this.kittenContainer.on('drag', (_p: Phaser.Input.Pointer, dx: number, dy: number) => {
      kittenDragged = true;
      this.kittenContainer?.setPosition(Phaser.Math.Clamp(dx, 90, 930), Phaser.Math.Clamp(dy, 250, 680));
    });
    this.kittenContainer.on('dragend', () => {
      this.kittenContainer?.setDepth(20);
      if (!kittenDragged || !this.kittenContainer) return;
      const kx = this.kittenContainer.x;
      const ky = this.kittenContainer.y;
      if ((this.activeSceneId === 'S01' || this.activeSceneId === 'S02') && kx < 310 && ky > 370 && ky < 610) {
        this.sleepKittenAt(185, 480);
      } else {
        this.walkKittenTo(kx, Math.max(515, ky));
      }
    });
    this.kittenContainer.on('pointerup', () => {
      if (kittenDragged) return;
      this.activeCharacter = 'kitten';
      if (this.kittenSleeping) {
        this.wakeKitten(false);
      } else {
        this.playHappy();
      }
      this.bridge.onHotspotTap('kitten');
    });
  }

  private rebuildRoomLayer(sceneId: HouseSceneKey): void {
    for (const obj of this.roomObjects) {
      obj.destroy();
    }
    this.roomObjects = [];
    this.lampGlow = undefined;
    this.nightOverlay?.setVisible(false);
    this.wakeKitten(true);

    if (sceneId === 'S01') {
      this.buildBedroomLayer();
    } else if (sceneId === 'S02') {
      this.buildLivingLayer();
    } else if (sceneId === 'S03') {
      this.buildKitchenLayer();
    } else if (sceneId === 'S04') {
      this.buildBathroomLayer();
    } else {
      this.buildGardenLayer();
    }
  }

  private addRoomImg(
    x: number,
    y: number,
    key: string,
    depth: number,
    hotspot?: 'kitten' | 'water-bowl' | 'table' | 'window'
  ): Phaser.GameObjects.Image {
    const img = this.add.image(x, y, key).setDepth(depth);
    this.roomObjects.push(img);
    if (hotspot) {
      img.setInteractive({ useHandCursor: true });
      img.on('pointerdown', () => {
        if (!this.reducedMotion) {
          this.tweens.add({ targets: img, scaleX: 1.06, scaleY: 0.95, duration: 85, yoyo: true });
        }
        this.bridge.onHotspotTap(hotspot);
      });
    }
    return img;
  }

  private addDraggableProp(
    x: number,
    y: number,
    key: string,
    hotspot: 'kitten' | 'water-bowl' | 'table' | 'window',
    visible = true
  ): Phaser.GameObjects.Container {
    const c = this.add.container(x, y).setDepth(28).setVisible(visible);
    const img = this.add.image(0, 0, key);
    c.add(img);
    c.setSize(Math.max(70, img.width), Math.max(70, img.height));
    c.setInteractive({ useHandCursor: true, draggable: true });
    if (!visible && c.input) c.input.enabled = false;
    this.input.setDraggable(c);

    let moved = false;
    c.on('dragstart', () => {
      moved = false;
      c.setDepth(35);
      if (!this.reducedMotion) {
        this.tweens.add({ targets: c, scaleX: 1.14, scaleY: 1.14, duration: 80 });
      }
    });
    c.on('drag', (_p: Phaser.Input.Pointer, dx: number, dy: number) => {
      if (Math.hypot(dx - x, dy - y) > 10) moved = true;
      c.setPosition(Phaser.Math.Clamp(dx, 60, 964), Phaser.Math.Clamp(dy, 100, 710));
    });
    c.on('dragend', () => {
      c.setDepth(28);
      c.setScale(1);
      if (!moved) return;
      const nearKitten =
        this.kittenContainer &&
        Phaser.Math.Distance.Between(c.x, c.y, this.kittenContainer.x, this.kittenContainer.y) < 145;
      if (nearKitten) {
        this.playHappy();
      }
      this.bridge.onHotspotTap(hotspot);
    });
    c.on('pointerup', () => {
      if (moved) return;
      if (!this.reducedMotion) {
        this.tweens.add({ targets: c, scaleX: 1.15, scaleY: 0.88, duration: 90, yoyo: true });
      }
      this.walkKittenTo(c.x - 55, Math.max(520, c.y), () => this.playHappy());
      this.bridge.onHotspotTap(hotspot);
    });

    this.roomObjects.push(c);
    return c;
  }

  private addLampToggle(x: number, y: number, key: string): void {
    let on = true;
    this.lampGlow = this.add.ellipse(x, y, 240, 220, 0xfbe7b2, 0.25).setDepth(40);
    this.roomObjects.push(this.lampGlow);
    const lamp = this.add.image(x, y, key).setDepth(15).setInteractive({ useHandCursor: true });
    lamp.on('pointerdown', () => {
      on = !on;
      this.lampGlow?.setVisible(on);
      this.nightOverlay?.setVisible(!on);
      lamp.setAlpha(on ? 1 : 0.78);
      spawnFloatingParticles(this, x, y - 30, 'star', this.reducedMotion);
      this.bridge.onHotspotTap('window');
    });
    this.roomObjects.push(lamp);
  }

  private addToggleContainer(
    x: number,
    y: number,
    closedKey: string,
    openKey: string,
    hiddenItems: Phaser.GameObjects.Container[]
  ): void {
    let open = false;
    const closedImg = this.add.image(x, y, closedKey).setDepth(12).setInteractive({ useHandCursor: true });
    const openImg = this.add
      .image(x, y, openKey)
      .setDepth(12)
      .setVisible(false)
      .setInteractive({ useHandCursor: true });

    const toggle = () => {
      open = !open;
      closedImg.setVisible(!open);
      openImg.setVisible(open);
      for (const item of hiddenItems) {
        item.setVisible(open);
        if (item.input) item.input.enabled = open;
      }
      this.bridge.onHotspotTap('table');
    };
    closedImg.on('pointerdown', toggle);
    openImg.on('pointerdown', toggle);
    this.roomObjects.push(closedImg, openImg);
  }

  private buildBedroomLayer(): void {
    this.addRoomImg(520, 625, 'spr-rug', 6);
    this.addRoomImg(505, 195, 'spr-window', 8, 'window');
    this.addRoomImg(175, 495, 'spr-bed', 12, 'table');
    this.addRoomImg(380, 505, 'spr-nightstand', 12);
    this.addLampToggle(380, 385, 'spr-lamp');

    const book = this.addDraggableProp(830, 355, 'spr-book', 'table', false);
    const pillow = this.addDraggableProp(885, 445, 'spr-pillow-shirt', 'table', false);
    this.addToggleContainer(855, 425, 'spr-wardrobe-closed', 'spr-wardrobe-open', [book, pillow]);
    this.addDraggableProp(740, 625, 'spr-ball', 'kitten');
  }

  private buildLivingLayer(): void {
    this.addRoomImg(520, 625, 'spr-rug', 6);
    this.addRoomImg(505, 195, 'spr-window', 8, 'window');
    this.addRoomImg(215, 485, 'spr-s02-sofa', 12, 'table');
    this.addRoomImg(620, 540, 'spr-s02-table-box', 12, 'table');
    this.addRoomImg(860, 415, 'spr-s02-bookshelf', 12, 'table');
    this.addLampToggle(755, 395, 'spr-s02-lamp');
    this.addDraggableProp(745, 635, 'spr-ball', 'kitten');
  }

  private buildKitchenLayer(): void {
    this.addRoomImg(490, 195, 'spr-window', 8, 'window');
    this.addRoomImg(750, 520, 'spr-s03-table', 12, 'table');

    const apple = this.addDraggableProp(165, 345, 'spr-s03-apple', 'table', false);
    const banana = this.addDraggableProp(225, 345, 'spr-s03-banana', 'table', false);
    const bread = this.addDraggableProp(165, 425, 'spr-s03-bread', 'table', false);
    const juice = this.addDraggableProp(225, 425, 'spr-s03-juice', 'water-bowl', false);
    this.addToggleContainer(195, 410, 'spr-s03-fridge-closed', 'spr-s03-fridge-open', [
      apple,
      banana,
      bread,
      juice,
    ]);

    this.addDraggableProp(700, 625, 'spr-bowl', 'water-bowl');
    this.addDraggableProp(760, 445, 'spr-milk', 'water-bowl');
  }

  private buildBathroomLayer(): void {
    this.addRoomImg(505, 195, 'spr-window', 8, 'window');
    this.addRoomImg(220, 495, 'spr-s04-bathtub', 12, 'water-bowl');
    this.addRoomImg(795, 415, 'spr-s04-sink', 12, 'table');
    this.addDraggableProp(410, 615, 'spr-s04-soap-towel', 'water-bowl');
    this.addDraggableProp(800, 445, 'spr-s04-brushes', 'table');
  }

  private buildGardenLayer(): void {
    this.addRoomImg(830, 355, 'spr-s05-tree', 10, 'window');
    this.addRoomImg(220, 485, 'spr-s05-bench', 12, 'table');
    this.addRoomImg(500, 390, 'spr-s05-bush-sun', 10, 'window');
    this.addDraggableProp(665, 340, 'spr-s05-bird-bfly', 'kitten');
    this.addDraggableProp(735, 625, 'spr-ball', 'kitten');
  }

  private redrawBanner(): void {
    if (!this.bannerBg || !this.bannerLabel) return;
    const width = Math.min(940, Math.max(360, this.bannerLabel.width + 52));
    this.bannerBg.clear();
    this.bannerBg.fillStyle(0xfffaf2, 0.94);
    this.bannerBg.lineStyle(3, OUTLINE, 0.85);
    this.bannerBg.fillRoundedRect(512 - width / 2, 16, width, 52, 24);
    this.bannerBg.strokeRoundedRect(512 - width / 2, 16, width, 52, 24);
  }

  syncView(sceneId: HouseSceneKey, bannerText: string, reducedMotion: boolean): void {
    const motionChanged = this.reducedMotion !== reducedMotion;
    this.reducedMotion = reducedMotion;
    if (this.activeSceneId !== sceneId) {
      this.activeSceneId = sceneId;
      if (this.bgImage && this.textures.exists(`shell-${sceneId}`)) {
        this.bgImage.setTexture(`shell-${sceneId}`).setDisplaySize(1024, 768);
      }
      this.rebuildRoomLayer(sceneId);
    }
    if (this.bannerLabel && this.bannerLabel.text !== bannerText) {
      this.bannerLabel.setText(bannerText);
      this.redrawBanner();
    }
    if (motionChanged) {
      this.applyMotionMode();
    }
  }

  private applyMotionMode(): void {
    for (const tw of this.idleTweens) tw.stop();
    this.idleTweens = [];
    this.blinkTimer?.remove(false);
    this.blinkTimer = undefined;

    if (this.explorerImg) this.explorerImg.setScale(1);
    if (this.kittenIdleImg) this.kittenIdleImg.setScale(1);

    if (this.reducedMotion) return;

    if (this.explorerImg) {
      this.idleTweens.push(
        this.tweens.add({
          targets: this.explorerImg,
          scaleY: 1.028,
          scaleX: 0.99,
          duration: 1450,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        })
      );
    }
    if (this.kittenIdleImg) {
      this.idleTweens.push(
        this.tweens.add({
          targets: this.kittenIdleImg,
          scaleY: 1.038,
          scaleX: 0.985,
          duration: 1300,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        })
      );
      this.blinkTimer = this.time.addEvent({
        delay: 3200,
        loop: true,
        callback: () => {
          if (this.kittenSleeping || !this.kittenBlinkG) return;
          this.kittenBlinkG.setVisible(true);
          this.time.delayedCall(150, () => {
            if (!this.kittenSleeping) this.kittenBlinkG?.setVisible(false);
          });
        },
      });
    }
  }

  private walkExplorerTo(targetX: number, targetY: number): void {
    if (!this.explorerContainer) return;
    const nx = Phaser.Math.Clamp(targetX, 110, 914);
    const ny = Phaser.Math.Clamp(targetY, 465, 625);
    if (this.reducedMotion) {
      this.explorerContainer.setPosition(nx, ny);
      return;
    }
    const dist = Phaser.Math.Distance.Between(this.explorerContainer.x, this.explorerContainer.y, nx, ny);
    const dur = Math.max(240, Math.min(680, Math.round(dist * 1.1)));
    this.tweens.add({
      targets: this.explorerContainer,
      x: nx,
      y: ny,
      duration: dur,
      ease: 'Sine.easeInOut',
    });
    if (this.explorerImg) {
      this.tweens.add({
        targets: this.explorerImg,
        y: -12,
        duration: 135,
        yoyo: true,
        repeat: Math.max(1, Math.floor(dur / 270)),
        ease: 'Sine.easeInOut',
        onComplete: () => {
          if (this.explorerImg) this.explorerImg.y = 0;
        },
      });
    }
  }

  private walkKittenTo(targetX: number, targetY: number, onDone?: () => void): void {
    this.wakeKitten(true);
    if (!this.kittenContainer) return;
    const nx = Phaser.Math.Clamp(targetX, 110, 914);
    const ny = Phaser.Math.Clamp(targetY, 475, 660);
    this.kittenBaseX = nx;
    this.kittenBaseY = ny;
    if (this.reducedMotion) {
      this.kittenContainer.setPosition(nx, ny);
      onDone?.();
      return;
    }
    const dist = Phaser.Math.Distance.Between(this.kittenContainer.x, this.kittenContainer.y, nx, ny);
    const dur = Math.max(240, Math.min(680, Math.round(dist * 1.1)));
    this.tweens.add({
      targets: this.kittenContainer,
      x: nx,
      y: ny,
      duration: dur,
      ease: 'Sine.easeInOut',
      onComplete: () => onDone?.(),
    });
    if (this.kittenIdleImg) {
      this.tweens.add({
        targets: this.kittenIdleImg,
        y: -14,
        duration: 130,
        yoyo: true,
        repeat: Math.max(1, Math.floor(dur / 260)),
        ease: 'Sine.easeInOut',
        onComplete: () => {
          if (this.kittenIdleImg) this.kittenIdleImg.y = 0;
        },
      });
    }
  }

  private sleepKittenAt(bedX: number, bedY: number): void {
    this.kittenSleeping = true;
    this.sleepTimer?.remove(false);
    this.kittenBaseX = bedX;
    this.kittenBaseY = bedY;
    this.kittenIdleImg?.setVisible(false);
    this.kittenBlinkG?.setVisible(false);
    this.kittenSleepImg?.setVisible(true);

    if (this.reducedMotion) {
      this.kittenContainer?.setPosition(bedX, bedY);
      return;
    }

    this.tweens.add({
      targets: this.kittenContainer,
      x: bedX,
      y: bedY,
      duration: 360,
      ease: 'Sine.easeInOut',
    });

    const emitZzz = () => {
      if (!this.kittenSleeping || !this.kittenContainer) return;
      const zzz = this.add
        .text(this.kittenContainer.x + 36, this.kittenContainer.y - 54, 'Zzz', {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '22px',
          fontStyle: 'bold',
          color: '#245B91',
        })
        .setDepth(45);
      this.tweens.add({
        targets: zzz,
        y: zzz.y - 44,
        x: zzz.x + 14,
        alpha: 0,
        duration: 1300,
        ease: 'Cubic.easeOut',
        onComplete: () => zzz.destroy(),
      });
    };
    emitZzz();
    this.sleepTimer = this.time.addEvent({
      delay: 1800,
      loop: true,
      callback: emitZzz,
    });
  }

  private wakeKitten(silent: boolean): void {
    if (!this.kittenSleeping) return;
    this.kittenSleeping = false;
    this.sleepTimer?.remove(false);
    this.sleepTimer = undefined;
    this.kittenSleepImg?.setVisible(false);
    this.kittenIdleImg?.setVisible(true);
    if (!silent) {
      this.playHappy();
    }
  }

  playHappy(): void {
    if (this.kittenContainer) {
      spawnFloatingParticles(
        this,
        this.kittenContainer.x,
        this.kittenContainer.y - 90,
        'heart',
        this.reducedMotion
      );
      if (!this.reducedMotion && this.kittenIdleImg) {
        this.tweens.add({
          targets: this.kittenIdleImg,
          scaleX: 1.14,
          scaleY: 0.88,
          duration: 100,
          yoyo: true,
          ease: 'Quad.easeOut',
        });
      }
    }
    if (this.explorerContainer) {
      spawnFloatingParticles(
        this,
        this.explorerContainer.x,
        this.explorerContainer.y - 110,
        'star',
        this.reducedMotion
      );
    }
  }
}
