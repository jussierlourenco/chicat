import * as Phaser from 'phaser';

export interface M09SceneBridge {
  packVersion: string;
  reducedMotion: boolean;
  stepIndex: number;
  onHotspotTap: (target: 'kitten' | 'water-bowl' | 'table') => void;
}

export class M09Scene extends Phaser.Scene {
  private bridge: M09SceneBridge;
  private kitten?: Phaser.GameObjects.Sprite;
  private bannerText?: Phaser.GameObjects.Text;
  private bowlHighlight?: Phaser.GameObjects.Arc;
  private reducedMotion: boolean;

  constructor(bridge: M09SceneBridge) {
    super({ key: 'M09Scene' });
    this.bridge = bridge;
    this.reducedMotion = bridge.reducedMotion;
  }

  preload(): void {
    const ver = this.bridge.packVersion || 'v1';
    this.load.image('kitchen-bg', `/packs/${ver}/backgrounds/room-poc.png`);
    this.load.spritesheet('kitten-sheet', `/packs/${ver}/sprites/kitten-sheet.png`, {
      frameWidth: 128,
      frameHeight: 128,
    });
  }

  create(): void {
    this.add.image(512, 384, 'kitchen-bg').setDisplaySize(1024, 768);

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

    this.bowlHighlight = this.add.circle(725, 446, 36, 0xebc56d, 0.25).setStrokeStyle(3, 0x895447, 0.8);

    const bowlZone = this.add.zone(725, 446, 110, 90).setInteractive({ useHandCursor: true });
    bowlZone.on('pointerdown', () => {
      this.bridge.onHotspotTap('water-bowl');
    });

    const tableZone = this.add.zone(725, 510, 210, 110).setInteractive({ useHandCursor: true });
    tableZone.on('pointerdown', () => {
      this.bridge.onHotspotTap('table');
    });

    this.bannerText = this.add
      .text(512, 46, this.labelForStep(this.bridge.stepIndex), {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '26px',
        color: '#3C3433',
        backgroundColor: '#FFF8EE',
        padding: { x: 18, y: 10 },
      })
      .setOrigin(0.5);

    this.applyMotionMode();
    this.syncStepVisual(this.bridge.stepIndex);
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    this.applyMotionMode();
  }

  syncStepVisual(stepIndex: number): void {
    if (this.bannerText) {
      this.bannerText.setText(this.labelForStep(stepIndex));
    }
    if (this.bowlHighlight) {
      this.bowlHighlight.setVisible(stepIndex < 3);
    }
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
    } else {
      this.kitten.play('kitten-idle');
    }
  }

  private labelForStep(stepIndex: number): string {
    if (stepIndex === 0) return 'Give the kitten some water.';
    if (stepIndex === 1) return 'Find the bowl.';
    if (stepIndex === 2) return 'Put the bowl on the table.';
    return 'The kitten drank water! Happy kitten!';
  }
}
