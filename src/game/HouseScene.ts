import * as Phaser from 'phaser';
import { bakeTexture, ExplorerRig, KittenRig, spawnFloatingParticles } from './AvatarWorldRigs';

export type HouseSceneKey = 'S01' | 'S02' | 'S03' | 'S04' | 'S05';

export interface HouseSceneBridge {
  packVersion: string;
  sceneId: HouseSceneKey;
  avatarId?: string;
  reducedMotion: boolean;
  bannerText: string;
  onHotspotTap: (target: 'kitten' | 'water-bowl' | 'table' | 'window') => void;
}

const SCENE_BG_FILES: Record<HouseSceneKey, string> = {
  S01: 'room-s01-bedroom.png',
  S02: 'room-s02-living.png',
  S03: 'room-s03-kitchen.png',
  S04: 'room-s04-bathroom.png',
  S05: 'room-s05-garden.png',
};

const OUTLINE = 0x4a3728;

export class HouseScene extends Phaser.Scene {
  private bridge: HouseSceneBridge;
  private bgImage?: Phaser.GameObjects.Image;
  private kittenRig?: KittenRig;
  private explorerRig?: ExplorerRig;
  private bannerBg?: Phaser.GameObjects.Graphics;
  private bannerLabel?: Phaser.GameObjects.Text;
  private reducedMotion: boolean;
  private activeSceneId: HouseSceneKey;
  private interactiveProps: Phaser.GameObjects.Container[] = [];
  private sunGlow?: Phaser.GameObjects.Ellipse;

  constructor(bridge: HouseSceneBridge) {
    super({ key: 'HouseScene' });
    this.bridge = bridge;
    this.reducedMotion = bridge.reducedMotion;
    this.activeSceneId = bridge.sceneId;
  }

  preload(): void {
    const ver = this.bridge.packVersion || 'v1';
    for (const [sid, file] of Object.entries(SCENE_BG_FILES)) {
      this.load.image(`bg-${sid}`, `/packs/${ver}/backgrounds/${file}`);
    }
  }

  create(): void {
    this.bgImage = this.add.image(512, 384, `bg-${this.activeSceneId}`).setDisplaySize(1024, 768);

    // Subtle warm sunbeam overlay on window area
    this.sunGlow = this.add.ellipse(270, 260, 240, 220, 0xfff3b0, 0.14).setDepth(5);

    // Modular Avatar World-style characters standing in the room
    this.explorerRig = new ExplorerRig(
      this,
      245,
      540,
      this.bridge.avatarId ?? 'kitten-sage',
      this.reducedMotion
    );
    this.explorerRig.onTap(() => {
      this.explorerRig?.playCelebrate();
      this.kittenRig?.playHappy('heart');
      this.bridge.onHotspotTap('kitten');
    });

    this.kittenRig = new KittenRig(this, 445, 565, this.reducedMotion);
    this.kittenRig.onTap(() => {
      this.kittenRig?.playHappy('heart');
      this.bridge.onHotspotTap('kitten');
    });

    // Interactive window zone
    const windowZone = this.add.zone(245, 205, 240, 180).setInteractive({ useHandCursor: true });
    windowZone.on('pointerdown', () => {
      if (this.sunGlow) {
        this.sunGlow.setAlpha(this.sunGlow.alpha > 0.2 ? 0.12 : 0.28);
      }
      spawnFloatingParticles(this, 245, 210, 'star', this.reducedMotion);
      this.bridge.onHotspotTap('window');
    });

    // Interactive table zone
    const tableZone = this.add.zone(745, 515, 230, 120).setInteractive({ useHandCursor: true });
    tableZone.on('pointerdown', () => {
      this.bridge.onHotspotTap('table');
    });

    // Draggable & tappable dollhouse props (Avatar World tactile play)
    this.rebuildPropsForScene(this.activeSceneId);

    // Storybook pill banner at the top
    this.bannerBg = this.add.graphics().setDepth(35);
    this.bannerLabel = this.add
      .text(512, 42, this.bridge.bannerText, {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '23px',
        fontStyle: 'bold',
        color: '#3C3433',
      })
      .setOrigin(0.5)
      .setDepth(36);
    this.redrawBanner();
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

  private rebuildPropsForScene(sceneId: HouseSceneKey): void {
    for (const p of this.interactiveProps) p.destroy();
    this.interactiveProps = [];

    // Cute interactive bowl (always in Kitchen/Living or near kitten)
    const bowl = this.createDraggableProp(
      680,
      625,
      'water-bowl',
      (g) => {
        g.fillStyle(0xf6b8b8, 1);
        g.lineStyle(4, OUTLINE, 1);
        g.fillRoundedRect(-38, -14, 76, 32, 14);
        g.strokeRoundedRect(-38, -14, 76, 32, 14);
        g.fillStyle(0x8bd3f0, 0.95);
        g.fillEllipse(0, -10, 62, 14);
        g.strokeEllipse(0, -10, 62, 14);
      },
      'bowl'
    );
    this.interactiveProps.push(bowl);

    if (sceneId === 'S03') {
      // Water / milk bottle on table (draggable to bowl or kitten!)
      const bottle = this.createDraggableProp(
        760,
        455,
        'water-bowl',
        (g) => {
          g.fillStyle(0xe8f6fc, 1);
          g.lineStyle(3.5, OUTLINE, 1);
          g.fillRoundedRect(-16, -24, 32, 52, 10);
          g.strokeRoundedRect(-16, -24, 32, 52, 10);
          g.fillStyle(0x7cc7ea, 1);
          g.fillRoundedRect(-12, -2, 24, 26, 6);
          g.fillStyle(0xf28593, 1);
          g.fillRoundedRect(-10, -34, 20, 12, 4);
          g.strokeRoundedRect(-10, -34, 20, 12, 4);
        },
        'water'
      );
      const apple = this.createDraggableProp(
        845,
        465,
        'table',
        (g) => {
          g.fillStyle(0xef6c6c, 1);
          g.lineStyle(3.5, OUTLINE, 1);
          g.fillCircle(0, 4, 20);
          g.strokeCircle(0, 4, 20);
          g.fillStyle(0x7ac77c, 1);
          g.fillEllipse(8, -16, 16, 8);
          g.strokeEllipse(8, -16, 16, 8);
        },
        'apple'
      );
      this.interactiveProps.push(bottle, apple);
    } else if (sceneId === 'S01' || sceneId === 'S05') {
      // Bouncy ball prop
      const ball = this.createDraggableProp(
        760,
        610,
        'table',
        (g) => {
          g.fillStyle(0xf27d8b, 1);
          g.lineStyle(4, OUTLINE, 1);
          g.fillCircle(0, 0, 26);
          g.strokeCircle(0, 0, 26);
          g.fillStyle(0xf3c65f, 1);
          g.fillCircle(-6, -6, 9);
        },
        'ball'
      );
      this.interactiveProps.push(ball);
    }
  }

  private createDraggableProp(
    startX: number,
    startY: number,
    hotspot: 'kitten' | 'water-bowl' | 'table' | 'window',
    drawFn: (g: Phaser.GameObjects.Graphics) => void,
    labelHint: string
  ): Phaser.GameObjects.Container {
    const container = this.add.container(startX, startY).setDepth(25);
    const key = bakeTexture(this, `cr01-prop-${labelHint}`, 96, 96, (g, cx, cy) => {
      g.save();
      g.translateCanvas(cx, cy);
      drawFn(g);
      g.restore();
    });
    const img = this.add.image(0, 0, key);
    const tag = this.add
      .text(0, 34, labelHint, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#4A3728',
        backgroundColor: '#FFF8EECC',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5);
    container.add([img, tag]);
    container.setSize(80, 80);
    container.setInteractive({ useHandCursor: true, draggable: true });
    this.input.setDraggable(container);

    let dragged = false;
    container.on('dragstart', () => {
      dragged = false;
      container.setDepth(32);
      if (!this.reducedMotion) {
        this.tweens.add({ targets: container, scaleX: 1.15, scaleY: 1.15, duration: 90 });
      }
    });

    container.on('drag', (_pointer: Phaser.Input.Pointer, dragX: number, dragY: number) => {
      if (Math.hypot(dragX - startX, dragY - startY) > 10) dragged = true;
      container.x = Phaser.Math.Clamp(dragX, 70, 954);
      container.y = Phaser.Math.Clamp(dragY, 120, 710);
    });

    container.on('dragend', () => {
      container.setDepth(25);
      container.setScale(1);
      const nearKitten =
        this.kittenRig &&
        Phaser.Math.Distance.Between(container.x, container.y, this.kittenRig.root.x, this.kittenRig.root.y) < 150;

      if (dragged && nearKitten) {
        this.kittenRig?.playMoveAndAct(container.x, container.y);
        this.explorerRig?.playCelebrate();
        this.bridge.onHotspotTap(hotspot);
      }
      if (!this.reducedMotion) {
        this.tweens.add({
          targets: container,
          x: startX,
          y: startY,
          duration: 280,
          ease: 'Back.easeOut',
        });
      } else {
        container.setPosition(startX, startY);
      }
    });

    container.on('pointerup', () => {
      if (dragged) return;
      if (!this.reducedMotion) {
        this.tweens.add({
          targets: container,
          scaleX: 1.18,
          scaleY: 0.86,
          duration: 95,
          yoyo: true,
        });
      }
      this.kittenRig?.playMoveAndAct(container.x, container.y);
      this.bridge.onHotspotTap(hotspot);
    });

    return container;
  }

  syncView(sceneId: HouseSceneKey, bannerText: string, reducedMotion: boolean): void {
    const motionChanged = this.reducedMotion !== reducedMotion;
    this.reducedMotion = reducedMotion;
    if (this.activeSceneId !== sceneId) {
      this.activeSceneId = sceneId;
      if (this.bgImage && this.textures.exists(`bg-${sceneId}`)) {
        this.bgImage.setTexture(`bg-${sceneId}`).setDisplaySize(1024, 768);
      }
      this.rebuildPropsForScene(sceneId);
    }
    if (this.bannerLabel && this.bannerLabel.text !== bannerText) {
      this.bannerLabel.setText(bannerText);
      this.redrawBanner();
    }
    if (motionChanged) {
      this.kittenRig?.setReducedMotion(reducedMotion);
      this.explorerRig?.setReducedMotion(reducedMotion);
    }
  }

  playHappy(): void {
    this.kittenRig?.playHappy('star');
    this.explorerRig?.playCelebrate();
  }
}
