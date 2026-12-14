import * as Phaser from 'phaser';

export type HouseSceneKey = 'S01' | 'S02' | 'S03' | 'S04' | 'S05';

export interface HouseSceneBridge {
  packVersion: string;
  sceneId: HouseSceneKey;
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

export class HouseScene extends Phaser.Scene {
  private bridge: HouseSceneBridge;
  private bgImage?: Phaser.GameObjects.Image;
  private kitten?: Phaser.GameObjects.Sprite;
  private bannerLabel?: Phaser.GameObjects.Text;
  private reducedMotion: boolean;
  private activeSceneId: HouseSceneKey;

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
    this.load.spritesheet('kitten-sheet', `/packs/${ver}/sprites/kitten-sheet.png`, {
      frameWidth: 128,
      frameHeight: 128,
    });
  }

  create(): void {
    this.bgImage = this.add.image(512, 384, `bg-${this.activeSceneId}`).setDisplaySize(1024, 768);

    if (!this.anims.exists('kitten-idle')) {
      this.anims.create({
        key: 'kitten-idle',
        frames: this.anims.generateFrameNumbers('kitten-sheet', { start: 0, end: 1 }),
        frameRate: 2.5,
        repeat: -1,
      });
    }
    if (!this.anims.exists('kitten-happy')) {
      this.anims.create({
        key: 'kitten-happy',
        frames: this.anims.generateFrameNumbers('kitten-sheet', { start: 2, end: 3 }),
        frameRate: 4,
        repeat: 2,
      });
    }

    this.kitten = this.add
      .sprite(420, 500, 'kitten-sheet', 0)
      .setScale(1.6)
      .setInteractive({ useHandCursor: true });

    this.kitten.on('pointerdown', () => {
      this.playHappy();
      this.bridge.onHotspotTap('kitten');
    });

    const windowZone = this.add.zone(245, 205, 240, 180).setInteractive({ useHandCursor: true });
    windowZone.on('pointerdown', () => this.bridge.onHotspotTap('window'));

    const bowlZone = this.add.zone(725, 420, 110, 90).setInteractive({ useHandCursor: true });
    bowlZone.on('pointerdown', () => this.bridge.onHotspotTap('water-bowl'));

    const tableZone = this.add.zone(725, 500, 220, 110).setInteractive({ useHandCursor: true });
    tableZone.on('pointerdown', () => this.bridge.onHotspotTap('table'));

    this.bannerLabel = this.add
      .text(512, 46, this.bridge.bannerText, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '25px',
        color: '#3C3433',
        backgroundColor: '#FFF8EE',
        padding: { x: 18, y: 10 },
      })
      .setOrigin(0.5);

    this.applyMotionMode();
  }

  syncView(sceneId: HouseSceneKey, bannerText: string, reducedMotion: boolean): void {
    this.reducedMotion = reducedMotion;
    if (this.activeSceneId !== sceneId) {
      this.activeSceneId = sceneId;
      if (this.bgImage && this.textures.exists(`bg-${sceneId}`)) {
        this.bgImage.setTexture(`bg-${sceneId}`).setDisplaySize(1024, 768);
      }
    }
    if (this.bannerLabel) {
      this.bannerLabel.setText(bannerText);
    }
    this.applyMotionMode();
  }

  playHappy(): void {
    if (!this.kitten) return;
    if (this.reducedMotion) {
      this.kitten.stop();
      this.kitten.setFrame(2);
      return;
    }
    this.kitten.play('kitten-happy');
    this.kitten.once('animationcomplete', () => {
      if (!this.reducedMotion) {
        this.kitten?.play('kitten-idle');
      }
    });
  }

  private applyMotionMode(): void {
    if (!this.kitten) return;
    if (this.reducedMotion) {
      this.kitten.stop();
      this.kitten.setFrame(0);
    } else if (this.kitten.anims.currentAnim?.key !== 'kitten-idle') {
      this.kitten.play('kitten-idle');
    }
  }
}
