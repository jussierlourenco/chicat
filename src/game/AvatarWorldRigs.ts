import * as Phaser from 'phaser';

export type KittenExpression = 'idle' | 'happy' | 'thirsty';

const OUTLINE = 0x4a3728;

export function bakeTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  drawFn: (g: Phaser.GameObjects.Graphics, cx: number, cy: number) => void
): string {
  if (scene.textures.exists(key)) return key;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  drawFn(g, width / 2, height / 2);
  g.generateTexture(key, width, height);
  g.destroy();
  return key;
}

export function spawnFloatingParticles(
  scene: Phaser.Scene,
  x: number,
  y: number,
  kind: 'heart' | 'star' | 'drop',
  reducedMotion: boolean
): void {
  const key = bakeTexture(scene, `cr01-particle-${kind}`, 32, 32, (g, cx, cy) => {
    const color = kind === 'heart' ? 0xf27d8b : kind === 'star' ? 0xf3c65f : 0x6ec3e6;
    g.fillStyle(color, 1);
    g.lineStyle(2, OUTLINE, 0.9);
    if (kind === 'heart') {
      g.fillCircle(cx - 5, cy - 3, 6);
      g.fillCircle(cx + 5, cy - 3, 6);
      g.fillTriangle(cx - 11, cy - 1, cx + 11, cy - 1, cx, cy + 11);
    } else if (kind === 'star') {
      g.fillCircle(cx, cy, 7);
      g.fillTriangle(cx, cy - 13, cx - 4, cy - 3, cx + 4, cy - 3);
      g.fillTriangle(cx, cy + 13, cx - 4, cy + 3, cx + 4, cy + 3);
      g.fillTriangle(cx - 13, cy, cx - 3, cy - 4, cx - 3, cy + 4);
      g.fillTriangle(cx + 13, cy, cx + 3, cy - 4, cx + 3, cy + 4);
    } else {
      g.fillCircle(cx, cy + 3, 6);
      g.fillTriangle(cx - 6, cy + 2, cx + 6, cy + 2, cx, cy - 10);
    }
  });

  const count = reducedMotion ? 2 : 5;
  for (let i = 0; i < count; i += 1) {
    const ox = x + (i - (count - 1) / 2) * 26;
    const oy = y - 10 - (i % 2) * 14;
    const img = scene.add.image(ox, oy, key).setDepth(40);

    if (reducedMotion) {
      scene.time.delayedCall(650, () => img.destroy());
    } else {
      scene.tweens.add({
        targets: img,
        y: oy - 55 - i * 8,
        alpha: 0,
        scaleX: 1.25,
        scaleY: 1.25,
        duration: 850 + i * 70,
        ease: 'Cubic.easeOut',
        onComplete: () => img.destroy(),
      });
    }
  }
}

/**
 * Modular 2D Avatar World-style rig for the original cozy tabby kitten.
 * Uses baked GPU textures per part for 60fps performance on iPadOS & CI WebGL.
 */
export class KittenRig {
  readonly root: Phaser.GameObjects.Container;
  private bodyGroup: Phaser.GameObjects.Container;
  private headGroup: Phaser.GameObjects.Container;
  private tailImg: Phaser.GameObjects.Image;
  private openEyes: Phaser.GameObjects.Image;
  private closedEyes: Phaser.GameObjects.Image;
  private happyMouth: Phaser.GameObjects.Image;
  private idleMouth: Phaser.GameObjects.Image;
  private shadow: Phaser.GameObjects.Ellipse;
  private scene: Phaser.Scene;
  private baseX: number;
  private baseY: number;
  private reducedMotion: boolean;
  private idleTweens: Phaser.Tweens.Tween[] = [];
  private blinkTimer?: Phaser.Time.TimerEvent;
  private expression: KittenExpression = 'idle';

  constructor(scene: Phaser.Scene, x: number, y: number, reducedMotion: boolean) {
    this.scene = scene;
    this.baseX = x;
    this.baseY = y;
    this.reducedMotion = reducedMotion;

    this.root = scene.add.container(x, y).setDepth(20);
    this.shadow = scene.add.ellipse(0, 62, 110, 26, 0x3c3433, 0.22);
    this.root.add(this.shadow);

    const tailKey = bakeTexture(scene, 'cr01-kitten-tail', 90, 90, (g, cx, cy) => {
      g.lineStyle(18, 0xfaf0df, 1);
      g.beginPath();
      g.moveTo(cx - 20, cy + 24);
      g.lineTo(cx + 8, cy + 2);
      g.lineTo(cx + 16, cy - 24);
      g.strokePath();
      g.lineStyle(4, OUTLINE, 1);
      g.strokeCircle(cx + 16, cy - 24, 8);
      g.fillStyle(0xb9b0a6, 1);
      g.fillEllipse(cx, cy + 8, 12, 8);
      g.fillEllipse(cx + 11, cy - 10, 12, 8);
    });
    this.tailImg = scene.add.image(60, 4, tailKey);
    this.root.add(this.tailImg);

    const bodyKey = bakeTexture(scene, 'cr01-kitten-body', 120, 110, (g, cx, cy) => {
      g.fillStyle(0xfff4e0, 1);
      g.lineStyle(4, OUTLINE, 1);
      g.fillRoundedRect(cx - 42, cy - 26, 84, 68, 34);
      g.strokeRoundedRect(cx - 42, cy - 26, 84, 68, 34);
      g.fillStyle(0xffffff, 0.85);
      g.fillEllipse(cx, cy + 10, 44, 38);
      g.fillStyle(0xfff4e0, 1);
      g.fillEllipse(cx - 24, cy + 36, 24, 16);
      g.strokeEllipse(cx - 24, cy + 36, 24, 16);
      g.fillEllipse(cx + 24, cy + 36, 24, 16);
      g.strokeEllipse(cx + 24, cy + 36, 24, 16);
      g.fillStyle(0xaed8b2, 1);
      g.fillRoundedRect(cx - 36, cy - 30, 72, 18, 9);
      g.strokeRoundedRect(cx - 36, cy - 30, 72, 18, 9);
      g.fillRoundedRect(cx + 10, cy - 20, 16, 26, 6);
      g.strokeRoundedRect(cx + 10, cy - 20, 16, 26, 6);
    });
    this.bodyGroup = scene.add.container(0, 0);
    this.bodyGroup.add(scene.add.image(0, 18, bodyKey));

    const headKey = bakeTexture(scene, 'cr01-kitten-head', 130, 130, (g, cx, cy) => {
      g.fillStyle(0xfff4e0, 1);
      g.lineStyle(4, OUTLINE, 1);
      g.fillTriangle(cx - 44, cy - 4, cx - 38, cy - 46, cx - 10, cy - 20);
      g.strokeTriangle(cx - 44, cy - 4, cx - 38, cy - 46, cx - 10, cy - 20);
      g.fillTriangle(cx + 44, cy - 4, cx + 38, cy - 46, cx + 10, cy - 20);
      g.strokeTriangle(cx + 44, cy - 4, cx + 38, cy - 46, cx + 10, cy - 20);
      g.fillStyle(0xf7b9b5, 1);
      g.fillTriangle(cx - 38, cy - 10, cx - 34, cy - 36, cx - 16, cy - 20);
      g.fillTriangle(cx + 38, cy - 10, cx + 34, cy - 36, cx + 16, cy - 20);
      g.fillStyle(0xfff4e0, 1);
      g.fillEllipse(cx, cy + 14, 102, 84);
      g.strokeEllipse(cx, cy + 14, 102, 84);
      g.fillStyle(0xb9b0a6, 0.9);
      g.fillRoundedRect(cx - 5, cy - 26, 10, 18, 5);
      g.fillRoundedRect(cx - 20, cy - 23, 8, 14, 4);
      g.fillRoundedRect(cx + 12, cy - 23, 8, 14, 4);
      g.fillRoundedRect(cx - 47, cy + 14, 14, 6, 3);
      g.fillRoundedRect(cx + 33, cy + 14, 14, 6, 3);
      g.fillStyle(0xf7a8aa, 0.72);
      g.fillEllipse(cx - 29, cy + 26, 16, 10);
      g.fillEllipse(cx + 29, cy + 26, 16, 10);
      g.fillStyle(0xf28593, 1);
      g.fillTriangle(cx - 4, cy + 19, cx + 4, cy + 19, cx, cy + 24);
    });
    this.headGroup = scene.add.container(0, -48);
    this.headGroup.add(scene.add.image(0, -14, headKey));

    const openEyesKey = bakeTexture(scene, 'cr01-kitten-eyes-open', 80, 30, (g, cx, cy) => {
      g.fillStyle(OUTLINE, 1);
      g.fillCircle(cx - 21, cy, 9.5);
      g.fillCircle(cx + 21, cy, 9.5);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(cx - 24, cy - 3, 3.8);
      g.fillCircle(cx + 18, cy - 3, 3.8);
      g.fillCircle(cx - 18, cy + 3, 1.8);
      g.fillCircle(cx + 24, cy + 3, 1.8);
    });
    this.openEyes = scene.add.image(0, -4, openEyesKey);

    const closedEyesKey = bakeTexture(scene, 'cr01-kitten-eyes-closed', 80, 30, (g, cx, cy) => {
      g.lineStyle(4, OUTLINE, 1);
      g.beginPath();
      g.arc(cx - 21, cy, 9, Math.PI, Math.PI * 2, false);
      g.strokePath();
      g.beginPath();
      g.arc(cx + 21, cy, 9, Math.PI, Math.PI * 2, false);
      g.strokePath();
    });
    this.closedEyes = scene.add.image(0, -4, closedEyesKey).setVisible(false);

    const idleMouthKey = bakeTexture(scene, 'cr01-kitten-mouth-idle', 36, 24, (g, cx, cy) => {
      g.lineStyle(3, OUTLINE, 1);
      g.beginPath();
      g.arc(cx - 4, cy, 4, 0, Math.PI, false);
      g.strokePath();
      g.beginPath();
      g.arc(cx + 4, cy, 4, 0, Math.PI, false);
      g.strokePath();
    });
    this.idleMouth = scene.add.image(0, 12, idleMouthKey);

    const happyMouthKey = bakeTexture(scene, 'cr01-kitten-mouth-happy', 28, 28, (g, cx, cy) => {
      g.fillStyle(0xf28593, 1);
      g.lineStyle(3, OUTLINE, 1);
      g.fillCircle(cx, cy, 7);
      g.strokeCircle(cx, cy, 7);
    });
    this.happyMouth = scene.add.image(0, 15, happyMouthKey).setVisible(false);

    this.headGroup.add([this.openEyes, this.closedEyes, this.idleMouth, this.happyMouth]);
    this.bodyGroup.add(this.headGroup);
    this.root.add(this.bodyGroup);

    this.root.setSize(120, 160);
    this.root.setInteractive({ useHandCursor: true });

    this.setReducedMotion(reducedMotion);
  }

  onTap(cb: () => void): void {
    this.root.on('pointerdown', cb);
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    for (const tw of this.idleTweens) tw.stop();
    this.idleTweens = [];
    this.blinkTimer?.remove(false);
    this.blinkTimer = undefined;

    this.bodyGroup.setScale(1, 1);
    this.tailImg.setAngle(0);

    if (reduced) return;

    this.idleTweens.push(
      this.scene.tweens.add({
        targets: this.bodyGroup,
        scaleY: 1.04,
        scaleX: 0.98,
        duration: 1350,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      }),
      this.scene.tweens.add({
        targets: this.tailImg,
        angle: 12,
        duration: 950,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      })
    );

    this.blinkTimer = this.scene.time.addEvent({
      delay: 3100,
      loop: true,
      callback: () => {
        if (this.expression !== 'idle') return;
        this.openEyes.setVisible(false);
        this.closedEyes.setVisible(true);
        this.scene.time.delayedCall(140, () => {
          if (this.expression === 'idle') {
            this.openEyes.setVisible(true);
            this.closedEyes.setVisible(false);
          }
        });
      },
    });
  }

  setExpression(expr: KittenExpression): void {
    this.expression = expr;
    if (expr === 'happy') {
      this.openEyes.setVisible(false);
      this.closedEyes.setVisible(true);
      this.idleMouth.setVisible(false);
      this.happyMouth.setVisible(true);
    } else {
      this.openEyes.setVisible(true);
      this.closedEyes.setVisible(false);
      this.idleMouth.setVisible(true);
      this.happyMouth.setVisible(false);
    }
  }

  playHappy(particle: 'heart' | 'star' = 'heart'): void {
    this.setExpression('happy');
    spawnFloatingParticles(this.scene, this.root.x, this.root.y - 95, particle, this.reducedMotion);

    if (this.reducedMotion) {
      this.scene.time.delayedCall(800, () => this.setExpression('idle'));
      return;
    }

    this.scene.tweens.add({
      targets: this.bodyGroup,
      scaleX: 1.14,
      scaleY: 0.86,
      duration: 110,
      yoyo: true,
      ease: 'Quad.easeOut',
    });

    this.scene.tweens.add({
      targets: this.root,
      y: this.baseY - 34,
      duration: 210,
      yoyo: true,
      repeat: 1,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.root.y = this.baseY;
        this.setExpression('idle');
      },
    });
  }

  private sleeping = false;
  private sleepTimer?: Phaser.Time.TimerEvent;

  isSleeping(): boolean {
    return this.sleeping;
  }

  walkTo(targetX: number, targetY: number, onDone?: () => void): void {
    this.wakeUp(true);
    const nx = Phaser.Math.Clamp(targetX, 110, 914);
    const ny = Phaser.Math.Clamp(targetY, 470, 665);
    this.baseX = nx;
    this.baseY = ny;
    if (this.reducedMotion) {
      this.root.setPosition(nx, ny);
      onDone?.();
      return;
    }
    const dist = Phaser.Math.Distance.Between(this.root.x, this.root.y, nx, ny);
    const dur = Math.max(220, Math.min(700, Math.round(dist * 1.1)));
    this.scene.tweens.add({
      targets: this.root,
      x: nx,
      y: ny,
      duration: dur,
      ease: 'Sine.easeInOut',
      onComplete: () => onDone?.(),
    });
    this.scene.tweens.add({
      targets: this.bodyGroup,
      y: -10,
      duration: 120,
      yoyo: true,
      repeat: Math.max(1, Math.floor(dur / 240)),
      ease: 'Sine.easeInOut',
      onComplete: () => {
        this.bodyGroup.y = 0;
      },
    });
  }

  sleepAt(bedX: number, bedY: number): void {
    this.sleeping = true;
    this.sleepTimer?.remove(false);
    this.baseX = bedX;
    this.baseY = bedY;
    this.openEyes.setVisible(false);
    this.closedEyes.setVisible(true);
    this.idleMouth.setVisible(true);
    this.happyMouth.setVisible(false);
    this.bodyGroup.setScale(1.06, 0.86);

    if (this.reducedMotion) {
      this.root.setPosition(bedX, bedY);
      return;
    }

    this.scene.tweens.add({
      targets: this.root,
      x: bedX,
      y: bedY,
      duration: 380,
      ease: 'Sine.easeInOut',
    });

    const emitZzz = () => {
      if (!this.sleeping) return;
      const zzz = this.scene.add
        .text(this.root.x + 28, this.root.y - 82, 'Zzz', {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '20px',
          fontStyle: 'bold',
          color: '#245B91',
        })
        .setDepth(45);
      this.scene.tweens.add({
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
    this.sleepTimer = this.scene.time.addEvent({
      delay: 1800,
      loop: true,
      callback: emitZzz,
    });
  }

  wakeUp(silent = false): void {
    if (!this.sleeping) return;
    this.sleeping = false;
    this.sleepTimer?.remove(false);
    this.sleepTimer = undefined;
    this.bodyGroup.setScale(1, 1);
    this.setExpression('idle');
    if (!silent) {
      this.playHappy('heart');
    }
  }

  playMoveAndAct(targetX: number, targetY: number): void {
    this.wakeUp(true);
    if (this.reducedMotion) {
      this.playHappy('star');
      return;
    }
    this.setExpression('happy');
    this.scene.tweens.add({
      targets: this.root,
      x: Phaser.Math.Clamp(targetX - 70, 160, 860),
      y: Phaser.Math.Clamp(targetY + 20, 440, 560),
      duration: 340,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        spawnFloatingParticles(this.scene, this.root.x, this.root.y - 80, 'drop', false);
        this.scene.tweens.add({
          targets: this.root,
          x: this.baseX,
          y: this.baseY,
          duration: 380,
          delay: 280,
          ease: 'Sine.easeInOut',
          onComplete: () => this.setExpression('idle'),
        });
      },
    });
  }
}

/**
 * Modular 2D Avatar World-style rig for the child's explorer avatar.
 */
export class ExplorerRig {
  readonly root: Phaser.GameObjects.Container;
  private bodyGroup: Phaser.GameObjects.Container;
  private armRight: Phaser.GameObjects.Image;
  private openEyes: Phaser.GameObjects.Image;
  private closedEyes: Phaser.GameObjects.Image;
  private scene: Phaser.Scene;
  private baseY: number;
  private reducedMotion: boolean;
  private idleTween?: Phaser.Tweens.Tween;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    avatarId: string,
    reducedMotion: boolean
  ) {
    this.scene = scene;
    this.baseY = y;
    this.reducedMotion = reducedMotion;

    const dressColor =
      avatarId === 'explorer-sky' ? 0x9ecae8 : avatarId === 'star-peach' ? 0xf5b89e : 0xb3d9b5;

    this.root = scene.add.container(x, y).setDepth(18);
    this.root.add(scene.add.ellipse(0, 78, 92, 22, 0x3c3433, 0.2));

    this.bodyGroup = scene.add.container(0, 0);

    const bodyKey = bakeTexture(scene, `cr01-explorer-${avatarId}`, 120, 200, (g, cx, cy) => {
      g.fillStyle(0xfbd6be, 1);
      g.lineStyle(4, OUTLINE, 1);
      g.fillRoundedRect(cx - 20, cy + 44, 14, 28, 6);
      g.strokeRoundedRect(cx - 20, cy + 44, 14, 28, 6);
      g.fillRoundedRect(cx + 6, cy + 44, 14, 28, 6);
      g.strokeRoundedRect(cx + 6, cy + 44, 14, 28, 6);
      g.fillStyle(0x895447, 1);
      g.fillEllipse(cx - 13, cy + 72, 20, 12);
      g.strokeEllipse(cx - 13, cy + 72, 20, 12);
      g.fillEllipse(cx + 13, cy + 72, 20, 12);
      g.strokeEllipse(cx + 13, cy + 72, 20, 12);
      g.fillStyle(dressColor, 1);
      g.fillRoundedRect(cx - 30, cy - 14, 60, 62, 18);
      g.strokeRoundedRect(cx - 30, cy - 14, 60, 62, 18);
      g.fillStyle(0xffffff, 0.9);
      g.fillTriangle(cx - 14, cy - 14, cx + 14, cy - 14, cx, cy - 2);
      g.fillStyle(0xfbd6be, 1);
      g.fillRoundedRect(cx - 42, cy - 6, 14, 34, 7);
      g.strokeRoundedRect(cx - 42, cy - 6, 14, 34, 7);
      g.fillStyle(0x6b4436, 1);
      g.fillCircle(cx, cy - 56, 46);
      g.strokeCircle(cx, cy - 56, 46);
      g.fillStyle(0xfbd6be, 1);
      g.fillCircle(cx, cy - 52, 38);
      g.strokeCircle(cx, cy - 52, 38);
      g.fillStyle(0x6b4436, 1);
      g.fillEllipse(cx - 14, cy - 80, 36, 22);
      g.fillEllipse(cx + 16, cy - 79, 32, 20);
      g.fillStyle(0xf3c65f, 1);
      g.fillRoundedRect(cx + 18, cy - 74, 16, 8, 4);
      g.fillStyle(0xf7a8aa, 0.7);
      g.fillEllipse(cx - 22, cy - 42, 12, 8);
      g.fillEllipse(cx + 22, cy - 42, 12, 8);
      g.lineStyle(3, OUTLINE, 1);
      g.beginPath();
      g.arc(cx, cy - 40, 8, 0.15, Math.PI - 0.15, false);
      g.strokePath();
    });
    this.bodyGroup.add(scene.add.image(0, 0, bodyKey));

    const armKey = bakeTexture(scene, 'cr01-explorer-arm', 24, 46, (g, cx, cy) => {
      g.fillStyle(0xfbd6be, 1);
      g.lineStyle(4, OUTLINE, 1);
      g.fillRoundedRect(cx - 7, cy - 17, 14, 34, 7);
      g.strokeRoundedRect(cx - 7, cy - 17, 14, 34, 7);
    });
    this.armRight = scene.add.image(33, 12, armKey);
    this.bodyGroup.add(this.armRight);

    const openKey = bakeTexture(scene, 'cr01-exp-eyes-open', 60, 24, (g, cx, cy) => {
      g.fillStyle(OUTLINE, 1);
      g.fillCircle(cx - 14, cy, 6);
      g.fillCircle(cx + 14, cy, 6);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(cx - 16, cy - 2, 2.3);
      g.fillCircle(cx + 12, cy - 2, 2.3);
    });
    this.openEyes = scene.add.image(0, -52, openKey);

    const closedKey = bakeTexture(scene, 'cr01-exp-eyes-closed', 60, 24, (g, cx, cy) => {
      g.lineStyle(3.5, OUTLINE, 1);
      g.beginPath();
      g.arc(cx - 14, cy, 6, Math.PI, Math.PI * 2, false);
      g.strokePath();
      g.beginPath();
      g.arc(cx + 14, cy, 6, Math.PI, Math.PI * 2, false);
      g.strokePath();
    });
    this.closedEyes = scene.add.image(0, -52, closedKey).setVisible(false);

    this.bodyGroup.add([this.openEyes, this.closedEyes]);
    this.root.add(this.bodyGroup);

    this.root.setSize(100, 180);
    this.root.setInteractive({ useHandCursor: true });

    this.setReducedMotion(reducedMotion);
  }

  onTap(cb: () => void): void {
    this.root.on('pointerdown', cb);
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    this.idleTween?.stop();
    this.idleTween = undefined;
    this.bodyGroup.setScale(1, 1);
    if (reduced) return;
    this.idleTween = this.scene.tweens.add({
      targets: this.bodyGroup,
      scaleY: 1.03,
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  playCelebrate(): void {
    this.openEyes.setVisible(false);
    this.closedEyes.setVisible(true);
    spawnFloatingParticles(this.scene, this.root.x, this.root.y - 110, 'star', this.reducedMotion);

    if (this.reducedMotion) {
      this.scene.time.delayedCall(750, () => {
        this.openEyes.setVisible(true);
        this.closedEyes.setVisible(false);
      });
      return;
    }

    this.scene.tweens.add({
      targets: this.armRight,
      angle: -110,
      duration: 180,
      yoyo: true,
      repeat: 2,
      ease: 'Sine.easeInOut',
    });

    this.scene.tweens.add({
      targets: this.root,
      y: this.baseY - 22,
      duration: 200,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.root.y = this.baseY;
        this.openEyes.setVisible(true);
        this.closedEyes.setVisible(false);
      },
    });
  }

  walkTo(targetX: number, targetY: number): void {
    const nx = Phaser.Math.Clamp(targetX, 110, 914);
    const ny = Phaser.Math.Clamp(targetY, 470, 620);
    this.baseY = ny;
    if (this.reducedMotion) {
      this.root.setPosition(nx, ny);
      return;
    }
    const dist = Phaser.Math.Distance.Between(this.root.x, this.root.y, nx, ny);
    const dur = Math.max(250, Math.min(720, Math.round(dist * 1.1)));
    this.scene.tweens.add({
      targets: this.root,
      x: nx,
      y: ny,
      duration: dur,
      ease: 'Sine.easeInOut',
    });
  }
}
