import * as Phaser from 'phaser';

export interface PocSceneBridge {
  reducedMotion: boolean;
  onSceneReady: (fpsEstimate: number) => void;
  onHotspotTap: (target: 'kitten' | 'water-bowl', latencyMs: number) => void;
}

export class PocScene extends Phaser.Scene {
  private bridge: PocSceneBridge;
  private kitten?: Phaser.GameObjects.Sprite;
  private statusText?: Phaser.GameObjects.Text;
  private bowlZone?: Phaser.GameObjects.Zone;
  private reducedMotion: boolean;
  private frameSamples = 0;
  private sampleStartMs = 0;

  constructor(bridge: PocSceneBridge) {
    super({ key: 'PocScene' });
    this.bridge = bridge;
    this.reducedMotion = bridge.reducedMotion;
  }

  preload(): void {
    this.load.image('room-poc', '/packs/poc-v1/backgrounds/room-poc.png');
    this.load.spritesheet('kitten-sheet', '/packs/poc-v1/sprites/kitten-sheet.png', {
      frameWidth: 128,
      frameHeight: 128,
    });
  }

  create(): void {
    this.add.image(512, 384, 'room-poc').setDisplaySize(1024, 768);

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

    this.kitten = this.add.sprite(420, 500, 'kitten-sheet', 0).setScale(1.6).setInteractive({ useHandCursor: true });
    this.applyMotionMode();

    this.kitten.on('pointerdown', () => {
      const start = performance.now();
      this.triggerHappyReaction();
      const elapsed = Math.max(0.1, performance.now() - start);
      this.bridge.onHotspotTap('kitten', Number(elapsed.toFixed(2)));
    });

    // Water bowl hotspot aligned with room-poc.png table bowl (725, 446)
    this.bowlZone = this.add.zone(725, 446, 110, 90).setInteractive({ useHandCursor: true });
    this.bowlZone.on('pointerdown', () => {
      const start = performance.now();
      this.triggerHappyReaction();
      const elapsed = Math.max(0.1, performance.now() - start);
      this.bridge.onHotspotTap('water-bowl', Number(elapsed.toFixed(2)));
    });

    this.statusText = this.add
      .text(512, 46, 'Tap the kitten or the water bowl', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '26px',
        color: '#3C3433',
        backgroundColor: '#FFF8EE',
        padding: { x: 18, y: 10 },
      })
      .setOrigin(0.5);

    this.sampleStartMs = performance.now();
    this.frameSamples = 0;
  }

  update(): void {
    if (this.sampleStartMs > 0 && this.frameSamples < 20) {
      this.frameSamples += 1;
      if (this.frameSamples === 20) {
        const dtSec = Math.max(0.01, (performance.now() - this.sampleStartMs) / 1000);
        const fps = Math.round(20 / dtSec);
        this.bridge.onSceneReady(fps);
      }
    }
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    this.applyMotionMode();
  }

  triggerHappyReaction(): void {
    if (!this.kitten) return;
    if (this.reducedMotion) {
      this.kitten.stop();
      this.kitten.setFrame(2);
    } else {
      this.kitten.play('kitten-happy');
      this.kitten.once('animationcomplete', () => {
        if (!this.reducedMotion) {
          this.kitten?.play('kitten-idle');
        }
      });
    }
    if (this.statusText) {
      this.statusText.setText('Water for the kitten!');
    }
  }

  private applyMotionMode(): void {
    if (!this.kitten) return;
    if (this.reducedMotion) {
      this.kitten.stop();
      this.kitten.setFrame(0);
    } else {
      this.kitten.play('kitten-idle');
    }
  }
}
