import * as Phaser from 'phaser';
import { spawnFloatingParticles } from './AvatarWorldRigs';

export interface VisualPocTelemetry {
  fps: number;
  lastWordEn: string;
  lastActionPt: string;
  drawerOpen: boolean;
  lampOn: boolean;
  windowOpen: boolean;
  kittenSleeping: boolean;
  discovered: string[];
}

export interface VisualPocBridge {
  avatarId: string;
  reducedMotion: boolean;
  onWordTrigger: (wordEn: string, sfx: 'meow' | 'pop' | 'drink' | 'happy', actionPt: string) => void;
  onTelemetry: (data: VisualPocTelemetry) => void;
}

export class VisualPocScene extends Phaser.Scene {
  private bridge: VisualPocBridge;
  private reducedMotion: boolean;

  private kittenContainer?: Phaser.GameObjects.Container;
  private kittenIdleImg?: Phaser.GameObjects.Image;
  private kittenSleepImg?: Phaser.GameObjects.Image;
  private kittenBlinkG?: Phaser.GameObjects.Graphics;
  private kittenBaseX = 590;
  private kittenBaseY = 585;
  private kittenSleeping = false;
  private sleepTimer?: Phaser.Time.TimerEvent;

  private explorerContainer?: Phaser.GameObjects.Container;
  private explorerImg?: Phaser.GameObjects.Image;
  private activeCharacter: 'kitten' | 'girl' = 'kitten';

  private lampGlow?: Phaser.GameObjects.Ellipse;
  private nightOverlay?: Phaser.GameObjects.Rectangle;
  private sunGlow?: Phaser.GameObjects.Polygon;
  private butterfly?: Phaser.GameObjects.Text;

  private wardrobeClosedImg?: Phaser.GameObjects.Image;
  private wardrobeOpenImg?: Phaser.GameObjects.Image;
  private drawerItems: Phaser.GameObjects.Container[] = [];

  private drawerOpen = false;
  private lampOn = true;
  private windowOpen = true;
  private discovered = new Set<string>(['layers', 'kitten-idle', 'explorer-idle']);
  private lastWordEn = 'bedroom';
  private lastActionPt = 'Quarto pronto! Toque ou arraste qualquer objeto.';
  private fpsTimer?: Phaser.Time.TimerEvent;
  private blinkTimer?: Phaser.Time.TimerEvent;

  constructor(bridge: VisualPocBridge) {
    super({ key: 'VisualPocScene' });
    this.bridge = bridge;
    this.reducedMotion = bridge.reducedMotion;
  }

  preload(): void {
    this.load.image('poc-shell', '/art/poc-w01a-shell.jpg');
    const sprites = [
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
    for (const s of sprites) {
      this.load.image(`spr-${s}`, `/art/poc-sprites/${s}.png`);
    }
  }

  create(): void {
    // Camada 0: Casca vazia (parede + piso sem móveis achatados)
    const bg = this.add.image(512, 384, 'poc-shell').setDisplaySize(1024, 768).setDepth(0);
    bg.setInteractive();
    bg.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.y >= 490) {
        if (this.activeCharacter === 'girl') {
          this.walkExplorerTo(pointer.x, pointer.y - 35);
          this.markDiscovered('explorer-anim', 'walk', 'pop', 'Exploradora caminhou pelo quarto');
        } else {
          this.walkKittenTo(pointer.x, pointer.y);
          this.markDiscovered('kitten-move', 'walk', 'pop', 'Gatinha caminhou pelo quarto');
        }
      }
    });

    // Camada 1: Tapete trançado & Janela ilustrada
    this.add.image(520, 625, 'spr-rug').setDepth(6);

    const windowImg = this.add.image(505, 195, 'spr-window').setDepth(8).setInteractive({ useHandCursor: true });
    this.sunGlow = this.add
      .polygon(
        505,
        365,
        [
          [-75, -95],
          [75, -95],
          [200, 195],
          [-200, 195],
        ],
        0xfff3b0,
        0.15
      )
      .setDepth(41);

    this.butterfly = this.add
      .text(495, 165, '🦋', { fontSize: '26px' })
      .setOrigin(0.5)
      .setDepth(42);
    if (!this.reducedMotion) {
      this.tweens.add({
        targets: this.butterfly,
        x: 535,
        y: 145,
        duration: 1800,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    windowImg.on('pointerdown', () => {
      this.windowOpen = !this.windowOpen;
      this.sunGlow?.setVisible(this.windowOpen);
      this.butterfly?.setVisible(this.windowOpen);
      windowImg.setAlpha(this.windowOpen ? 1 : 0.72);
      if (!this.reducedMotion) {
        this.tweens.add({ targets: windowImg, scaleX: 1.05, scaleY: 0.96, duration: 90, yoyo: true });
      }
      spawnFloatingParticles(this, 505, 195, 'star', this.reducedMotion);
      this.markDiscovered('lighting', 'window', 'pop', this.windowOpen ? 'Luz natural aberta na janela' : 'Modo entardecer na janela');
    });

    // Camada 2: Cama aconchegante + Mesa de cabeceira + Luminária estrela
    const bedImg = this.add.image(175, 495, 'spr-bed').setDepth(12).setInteractive({ useHandCursor: true });
    bedImg.on('pointerdown', () => {
      if (!this.reducedMotion) {
        this.tweens.add({ targets: bedImg, scaleY: 0.97, duration: 85, yoyo: true });
      }
      this.markDiscovered('layers', 'bed', 'pop', 'Cama pronta — arraste a gatinha para dormir!');
    });

    this.add.image(380, 505, 'spr-nightstand').setDepth(12);

    this.nightOverlay = this.add.rectangle(512, 384, 1024, 768, 0x24304d, 0.22).setDepth(39).setVisible(false);
    this.lampGlow = this.add.ellipse(380, 385, 240, 220, 0xfbe7b2, 0.28).setDepth(40).setVisible(true);
    const lampImg = this.add.image(380, 385, 'spr-lamp').setDepth(15).setInteractive({ useHandCursor: true });
    lampImg.on('pointerdown', () => {
      this.lampOn = !this.lampOn;
      this.lampGlow?.setVisible(this.lampOn);
      this.nightOverlay?.setVisible(!this.lampOn);
      lampImg.setAlpha(this.lampOn ? 1 : 0.78);
      if (!this.reducedMotion) {
        this.tweens.add({ targets: lampImg, scaleX: 1.1, scaleY: 0.92, duration: 90, yoyo: true });
      }
      spawnFloatingParticles(this, 380, 355, 'star', this.reducedMotion);
      this.markDiscovered('lighting', 'lamp', 'pop', this.lampOn ? 'Luminária estrela acesa!' : 'Luminária estrela apagada');
    });

    // Armário abre e fecha revelando livro & roupa
    this.wardrobeClosedImg = this.add
      .image(855, 425, 'spr-wardrobe-closed')
      .setDepth(12)
      .setInteractive({ useHandCursor: true });
    this.wardrobeOpenImg = this.add
      .image(855, 425, 'spr-wardrobe-open')
      .setDepth(12)
      .setVisible(false)
      .setInteractive({ useHandCursor: true });

    const toggleDrawer = () => {
      this.drawerOpen = !this.drawerOpen;
      this.wardrobeClosedImg?.setVisible(!this.drawerOpen);
      this.wardrobeOpenImg?.setVisible(this.drawerOpen);
      for (const item of this.drawerItems) {
        item.setVisible(this.drawerOpen);
        if (item.input) item.input.enabled = this.drawerOpen;
      }
      this.markDiscovered(
        'drawer',
        this.drawerOpen ? 'open' : 'drawer',
        'pop',
        this.drawerOpen ? 'Armário aberto! Pegue o livro e a roupinha' : 'Armário fechado'
      );
    };
    this.wardrobeClosedImg.on('pointerdown', toggleDrawer);
    this.wardrobeOpenImg.on('pointerdown', toggleDrawer);

    // Camada 3: Personagens ilustrados com animação viva (respirar, piscar, andar, pular, dormir)
    this.explorerContainer = this.add.container(475, 515).setDepth(18);
    const expShadow = this.add.ellipse(0, 112, 92, 22, 0x3c3433, 0.18);
    this.explorerImg = this.add.image(0, 0, 'spr-explorer-girl');
    this.explorerContainer.add([expShadow, this.explorerImg]);
    this.explorerContainer.setSize(115, 235).setInteractive({ useHandCursor: true, draggable: true });
    this.input.setDraggable(this.explorerContainer);

    if (!this.reducedMotion) {
      this.tweens.add({
        targets: this.explorerImg,
        scaleY: 1.028,
        scaleX: 0.99,
        duration: 1450,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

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
      this.markDiscovered('explorer-anim', 'walk', 'pop', 'Exploradora se moveu pelo quarto!');
    });
    this.explorerContainer.on('pointerup', () => {
      if (explorerDragged) return;
      this.activeCharacter = 'girl';
      spawnFloatingParticles(this, this.explorerContainer!.x, this.explorerContainer!.y - 110, 'star', this.reducedMotion);
      if (!this.reducedMotion && this.explorerImg) {
        this.tweens.add({ targets: this.explorerImg, y: -18, duration: 180, yoyo: true, ease: 'Quad.easeOut' });
      }
      this.markDiscovered('explorer-anim', 'hello', 'happy', 'Exploradora selecionada! Arraste ou toque no chão para andar.');
    });

    // Gatinha ilustrada (sentada + dormindo enrolada + piscar automático + arrastável)
    this.kittenContainer = this.add.container(this.kittenBaseX, this.kittenBaseY).setDepth(20);
    const kitShadow = this.add.ellipse(0, 76, 118, 26, 0x3c3433, 0.2);
    this.kittenIdleImg = this.add.image(0, 0, 'spr-kitten-idle');
    this.kittenSleepImg = this.add.image(0, 16, 'spr-kitten-sleep').setVisible(false);

    // Pálpebras suaves posicionadas sobre os olhos da gatinha para piscar natural
    this.kittenBlinkG = this.add.graphics();
    this.kittenBlinkG.fillStyle(0xf2ead7, 1);
    this.kittenBlinkG.fillEllipse(-21, -24, 24, 20);
    this.kittenBlinkG.fillEllipse(18, -24, 24, 20);
    this.kittenBlinkG.lineStyle(3, 0x4a3728, 1);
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

    if (!this.reducedMotion) {
      this.tweens.add({
        targets: this.kittenIdleImg,
        scaleY: 1.038,
        scaleX: 0.985,
        duration: 1300,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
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
      if (kx < 310 && ky > 370 && ky < 610) {
        this.sleepKittenAt(175, 470);
        this.markDiscovered('kitten-sleep', 'sleep', 'meow', 'Gatinha dormindo enroladinha na cama (Zzz)');
      } else {
        this.walkKittenTo(kx, Math.max(515, ky));
        this.markDiscovered('kitten-move', 'jump', 'meow', 'Gatinha pulou feliz pelo quarto!');
      }
    });
    this.kittenContainer.on('pointerup', () => {
      if (kittenDragged) return;
      this.activeCharacter = 'kitten';
      if (this.kittenSleeping) {
        this.wakeKitten(false);
        this.markDiscovered('kitten-sleep', 'cat', 'meow', 'Gatinha acordou com carinho!');
      } else {
        this.playKittenHappy('heart');
        this.markDiscovered('kitten-idle', 'cat', 'meow', 'Carinho na gatinha!');
      }
    });

    // Camada 4: Objetos ilustrados arrastáveis
    this.createSpriteProp(740, 620, 'ball', 'ball', 'spr-ball');
    this.createSpriteProp(695, 650, 'bowl', 'bowl', 'spr-bowl');
    this.createSpriteProp(430, 465, 'milk', 'milk', 'spr-milk');

    const book = this.createSpriteProp(830, 355, 'book', 'book', 'spr-book');
    const pillowShirt = this.createSpriteProp(885, 445, 'pillow', 'pillow', 'spr-pillow-shirt');
    book.setVisible(false);
    pillowShirt.setVisible(false);
    if (book.input) book.input.enabled = false;
    if (pillowShirt.input) pillowShirt.input.enabled = false;
    this.drawerItems.push(book, pillowShirt);

    this.fpsTimer = this.time.addEvent({
      delay: 450,
      loop: true,
      callback: () => this.emitTelemetry(),
    });
    this.emitTelemetry();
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

  private playKittenHappy(kind: 'heart' | 'star' | 'drop'): void {
    if (!this.kittenContainer) return;
    spawnFloatingParticles(this, this.kittenContainer.x, this.kittenContainer.y - 90, kind, this.reducedMotion);
    if (this.reducedMotion || !this.kittenIdleImg) return;
    this.tweens.add({
      targets: this.kittenIdleImg,
      scaleX: 1.14,
      scaleY: 0.88,
      duration: 100,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
    this.tweens.add({
      targets: this.kittenContainer,
      y: this.kittenBaseY - 28,
      duration: 190,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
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
      this.playKittenHappy('heart');
    }
  }

  private createSpriteProp(
    x: number,
    y: number,
    id: string,
    wordEn: string,
    textureKey: string
  ): Phaser.GameObjects.Container {
    const c = this.add.container(x, y).setDepth(28);
    const img = this.add.image(0, 0, textureKey);
    const label = this.add
      .text(0, Math.round(img.height / 2) + 10, wordEn, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#4A3728',
        backgroundColor: '#FFF8EEDD',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5);
    c.add([img, label]);
    c.setSize(Math.max(72, img.width), Math.max(72, img.height));
    c.setInteractive({ useHandCursor: true, draggable: true });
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

      if (id === 'milk' && nearKitten) {
        this.playKittenHappy('drop');
        this.markDiscovered('object-interaction', 'milk', 'drink', 'Gatinha bebeu leite!');
      } else if (id === 'ball') {
        this.walkKittenTo(c.x - 55, Math.max(520, c.y), () => this.playKittenHappy('star'));
        this.markDiscovered('object-interaction', 'ball', 'pop', 'Gatinha brincou com a bola!');
      } else if (
        id === 'pillow' &&
        this.explorerContainer &&
        Phaser.Math.Distance.Between(c.x, c.y, this.explorerContainer.x, this.explorerContainer.y) < 145
      ) {
        spawnFloatingParticles(this, this.explorerContainer.x, this.explorerContainer.y - 110, 'star', this.reducedMotion);
        this.markDiscovered('explorer-anim', 'shirt', 'happy', 'Exploradora experimentou a roupa!');
      } else {
        this.markDiscovered('drag', wordEn, 'pop', `Objeto ${wordEn} movido!`);
      }
    });
    c.on('pointerup', () => {
      if (moved) return;
      if (!this.reducedMotion) {
        this.tweens.add({ targets: c, scaleX: 1.16, scaleY: 0.88, duration: 90, yoyo: true });
      }
      if (id === 'milk' || id === 'bowl') {
        this.walkKittenTo(c.x - 55, Math.max(520, c.y), () => this.playKittenHappy('drop'));
        this.markDiscovered('object-interaction', wordEn, 'drink', `Gatinha veio até ${wordEn}!`);
      } else if (id === 'ball') {
        this.walkKittenTo(c.x - 55, Math.max(520, c.y), () => this.playKittenHappy('star'));
        this.markDiscovered('object-interaction', 'ball', 'pop', 'Gatinha pulou na bola!');
      } else {
        this.markDiscovered('audio', wordEn, 'pop', `Palavra: ${wordEn}`);
      }
    });

    return c;
  }

  private markDiscovered(
    criterion: string,
    wordEn: string,
    sfx: 'meow' | 'pop' | 'drink' | 'happy',
    actionPt: string
  ): void {
    this.discovered.add(criterion);
    this.discovered.add('audio');
    this.lastWordEn = wordEn;
    this.lastActionPt = actionPt;
    this.bridge.onWordTrigger(wordEn, sfx, actionPt);
    this.emitTelemetry();
  }

  private emitTelemetry(): void {
    const fps = Math.round(this.game.loop.actualFps || 60);
    if (fps >= 25) this.discovered.add('fps');
    this.bridge.onTelemetry({
      fps,
      lastWordEn: this.lastWordEn,
      lastActionPt: this.lastActionPt,
      drawerOpen: this.drawerOpen,
      lampOn: this.lampOn,
      windowOpen: this.windowOpen,
      kittenSleeping: this.kittenSleeping,
      discovered: Array.from(this.discovered),
    });
  }

  shutdown(): void {
    this.fpsTimer?.remove(false);
    this.blinkTimer?.remove(false);
    this.sleepTimer?.remove(false);
  }
}
