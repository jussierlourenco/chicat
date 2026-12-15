import * as Phaser from 'phaser';
import { bakeTexture, ExplorerRig, KittenRig, spawnFloatingParticles } from './AvatarWorldRigs';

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

const OUTLINE = 0x4a3728;

export class VisualPocScene extends Phaser.Scene {
  private bridge: VisualPocBridge;
  private reducedMotion: boolean;
  private kittenRig?: KittenRig;
  private explorerRig?: ExplorerRig;

  private lampGlow?: Phaser.GameObjects.Ellipse;
  private nightOverlay?: Phaser.GameObjects.Rectangle;
  private sunGlow?: Phaser.GameObjects.Polygon;
  private butterfly?: Phaser.GameObjects.Image;

  private windowClosedImg?: Phaser.GameObjects.Image;
  private windowOpenImg?: Phaser.GameObjects.Image;
  private drawerClosedImg?: Phaser.GameObjects.Image;
  private drawerOpenImg?: Phaser.GameObjects.Image;
  private drawerItems: Phaser.GameObjects.Container[] = [];

  private drawerOpen = false;
  private lampOn = true;
  private windowOpen = true;
  private discovered = new Set<string>(['layers', 'kitten-idle', 'explorer-idle']);
  private lastWordEn = 'bedroom';
  private lastActionPt = 'Quarto pronto! Toque ou arraste qualquer objeto.';
  private fpsTimer?: Phaser.Time.TimerEvent;

  constructor(bridge: VisualPocBridge) {
    super({ key: 'VisualPocScene' });
    this.bridge = bridge;
    this.reducedMotion = bridge.reducedMotion;
  }

  preload(): void {
    this.load.image('poc-shell', '/art/poc-w01a-shell.jpg');
  }

  create(): void {
    // Camada 0: Casca vazia (parede + piso sem móveis achatados)
    const bg = this.add.image(512, 384, 'poc-shell').setDisplaySize(1024, 768).setDepth(0);
    bg.setInteractive();
    bg.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.y >= 490) {
        this.kittenRig?.walkTo(pointer.x, pointer.y);
        this.markDiscovered('kitten-move', 'walk', 'pop', 'Gatinha caminhou pelo quarto');
      }
    });

    // Camada 1: Tapete & Janela com cortinas abre/fecha
    const rugKey = bakeTexture(this, 'poc-rug', 380, 120, (g, cx, cy) => {
      g.fillStyle(0xd5e9d4, 1);
      g.lineStyle(4, OUTLINE, 0.9);
      g.fillEllipse(cx, cy, 360, 100);
      g.strokeEllipse(cx, cy, 360, 100);
      g.lineStyle(3, 0xffffff, 0.7);
      g.strokeEllipse(cx, cy, 300, 74);
    });
    this.add.image(512, 625, rugKey).setDepth(6);

    const winClosedKey = bakeTexture(this, 'poc-win-closed', 210, 190, (g, cx, cy) => {
      g.fillStyle(0x9ecae8, 1);
      g.lineStyle(5, OUTLINE, 1);
      g.fillRoundedRect(cx - 90, cy - 80, 180, 160, 14);
      g.strokeRoundedRect(cx - 90, cy - 80, 180, 160, 14);
      g.fillStyle(0xf6d6c8, 1);
      g.fillRoundedRect(cx - 88, cy - 78, 86, 156, 8);
      g.strokeRoundedRect(cx - 88, cy - 78, 86, 156, 8);
      g.fillRoundedRect(cx + 2, cy - 78, 86, 156, 8);
      g.strokeRoundedRect(cx + 2, cy - 78, 86, 156, 8);
    });
    const winOpenKey = bakeTexture(this, 'poc-win-open', 210, 190, (g, cx, cy) => {
      g.fillStyle(0xb9e3f7, 1);
      g.lineStyle(5, OUTLINE, 1);
      g.fillRoundedRect(cx - 90, cy - 80, 180, 160, 14);
      g.strokeRoundedRect(cx - 90, cy - 80, 180, 160, 14);
      // Clouds
      g.fillStyle(0xffffff, 0.92);
      g.fillCircle(cx - 20, cy - 25, 18);
      g.fillCircle(cx + 2, cy - 28, 22);
      g.fillCircle(cx + 24, cy - 22, 16);
      // Window crossbars
      g.lineStyle(4, OUTLINE, 1);
      g.lineBetween(cx, cy - 80, cx, cy + 80);
      g.lineBetween(cx - 90, cy, cx + 90, cy);
      // Pulled curtains
      g.fillStyle(0xf6d6c8, 1);
      g.fillRoundedRect(cx - 96, cy - 84, 38, 168, 10);
      g.strokeRoundedRect(cx - 96, cy - 84, 38, 168, 10);
      g.fillRoundedRect(cx + 58, cy - 84, 38, 168, 10);
      g.strokeRoundedRect(cx + 58, cy - 84, 38, 168, 10);
    });

    this.windowClosedImg = this.add.image(505, 195, winClosedKey).setDepth(8).setVisible(false);
    this.windowOpenImg = this.add.image(505, 195, winOpenKey).setDepth(8).setInteractive({ useHandCursor: true });
    this.windowClosedImg.setInteractive({ useHandCursor: true });

    const toggleWindow = () => {
      this.windowOpen = !this.windowOpen;
      this.windowOpenImg?.setVisible(this.windowOpen);
      this.windowClosedImg?.setVisible(!this.windowOpen);
      this.sunGlow?.setVisible(this.windowOpen);
      this.butterfly?.setVisible(this.windowOpen);
      spawnFloatingParticles(this, 505, 195, 'star', this.reducedMotion);
      this.markDiscovered('lighting', 'window', 'pop', this.windowOpen ? 'Janela aberta com luz do dia' : 'Cortinas fechadas');
    };
    this.windowOpenImg.on('pointerdown', toggleWindow);
    this.windowClosedImg.on('pointerdown', toggleWindow);

    // Sunbeams & butterfly
    this.sunGlow = this.add.polygon(505, 365, [
      [-70, -90],
      [70, -90],
      [190, 190],
      [-190, 190],
    ], 0xfff3b0, 0.16).setDepth(41);

    const bflyKey = bakeTexture(this, 'poc-butterfly', 34, 28, (g, cx, cy) => {
      g.fillStyle(0xf3c65f, 1);
      g.lineStyle(2.5, OUTLINE, 1);
      g.fillEllipse(cx - 8, cy - 2, 14, 18);
      g.strokeEllipse(cx - 8, cy - 2, 14, 18);
      g.fillEllipse(cx + 8, cy - 2, 14, 18);
      g.strokeEllipse(cx + 8, cy - 2, 14, 18);
      g.fillStyle(OUTLINE, 1);
      g.fillRoundedRect(cx - 2, cy - 8, 4, 16, 2);
    });
    this.butterfly = this.add.image(490, 185, bflyKey).setDepth(42);
    if (!this.reducedMotion) {
      this.tweens.add({
        targets: this.butterfly,
        x: 535,
        y: 165,
        duration: 1800,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // Camada 2: Cama aconchegante (zona de sono da gatinha)
    const bedKey = bakeTexture(this, 'poc-bed', 290, 190, (g, cx, cy) => {
      g.fillStyle(0xb98b73, 1);
      g.lineStyle(4, OUTLINE, 1);
      // Headboard & footboard
      g.fillRoundedRect(cx - 132, cy - 75, 28, 145, 10);
      g.strokeRoundedRect(cx - 132, cy - 75, 28, 145, 10);
      g.fillRoundedRect(cx + 104, cy - 35, 24, 105, 10);
      g.strokeRoundedRect(cx + 104, cy - 35, 24, 105, 10);
      // Mattress
      g.fillStyle(0xfffaf2, 1);
      g.fillRoundedRect(cx - 110, cy - 18, 220, 62, 14);
      g.strokeRoundedRect(cx - 110, cy - 18, 220, 62, 14);
      // Peach pastel quilt
      g.fillStyle(0xf6c6b8, 1);
      g.fillRoundedRect(cx - 40, cy - 20, 152, 66, 16);
      g.strokeRoundedRect(cx - 40, cy - 20, 152, 66, 16);
    });
    const bedImg = this.add.image(185, 505, bedKey).setDepth(12).setInteractive({ useHandCursor: true });
    bedImg.on('pointerdown', () => {
      this.markDiscovered('layers', 'bed', 'pop', 'Cama pronta — arraste a gatinha para dormir!');
    });

    // Mesa de cabeceira + Luminária clicável
    const tableKey = bakeTexture(this, 'poc-nightstand', 120, 110, (g, cx, cy) => {
      g.fillStyle(0xd9b38c, 1);
      g.lineStyle(4, OUTLINE, 1);
      g.fillRoundedRect(cx - 48, cy - 40, 96, 80, 12);
      g.strokeRoundedRect(cx - 48, cy - 40, 96, 80, 12);
      g.fillStyle(0xfbe7b2, 1);
      g.fillCircle(cx, cy, 7);
      g.strokeCircle(cx, cy, 7);
    });
    this.add.image(385, 490, tableKey).setDepth(12);

    const lampKey = bakeTexture(this, 'poc-lamp', 84, 100, (g, cx, cy) => {
      g.fillStyle(0x895447, 1);
      g.lineStyle(3.5, OUTLINE, 1);
      g.fillRoundedRect(cx - 18, cy + 28, 36, 12, 6);
      g.strokeRoundedRect(cx - 18, cy + 28, 36, 12, 6);
      g.fillRect(cx - 5, cy + 2, 10, 28);
      g.fillStyle(0xfbe7b2, 1);
      g.fillTriangle(cx - 32, cy + 4, cx + 32, cy + 4, cx + 18, cy - 32);
      g.fillTriangle(cx - 32, cy + 4, cx + 18, cy - 32, cx - 18, cy - 32);
      g.strokeRoundedRect(cx - 26, cy - 32, 52, 36, 8);
    });
    this.nightOverlay = this.add.rectangle(512, 384, 1024, 768, 0x24304d, 0.22).setDepth(39).setVisible(false);
    this.lampGlow = this.add.ellipse(365, 395, 230, 210, 0xfbe7b2, 0.28).setDepth(40).setVisible(true);
    const lampImg = this.add.image(365, 385, lampKey).setDepth(15).setInteractive({ useHandCursor: true });
    lampImg.on('pointerdown', () => {
      this.lampOn = !this.lampOn;
      this.lampGlow?.setVisible(this.lampOn);
      this.nightOverlay?.setVisible(!this.lampOn);
      spawnFloatingParticles(this, 365, 360, 'star', this.reducedMotion);
      this.markDiscovered('lighting', 'lamp', 'pop', this.lampOn ? 'Luminária acesa' : 'Luminária apagada');
    });

    // Armário / Gaveteiro com gaveta abre e fecha revelando livro & camiseta
    const drawerClosedKey = bakeTexture(this, 'poc-drawer-closed', 210, 260, (g, cx, cy) => {
      g.fillStyle(0xf5e2c8, 1);
      g.lineStyle(4, OUTLINE, 1);
      g.fillRoundedRect(cx - 88, cy - 115, 176, 230, 16);
      g.strokeRoundedRect(cx - 88, cy - 115, 176, 230, 16);
      // Top cabinet door
      g.fillStyle(0xd7eaf4, 1);
      g.fillRoundedRect(cx - 72, cy - 96, 144, 110, 10);
      g.strokeRoundedRect(cx - 72, cy - 96, 144, 110, 10);
      // Bottom drawer
      g.fillStyle(0xf6d6c8, 1);
      g.fillRoundedRect(cx - 72, cy + 28, 144, 68, 10);
      g.strokeRoundedRect(cx - 72, cy + 28, 144, 68, 10);
      g.fillStyle(OUTLINE, 1);
      g.fillCircle(cx, cy - 42, 7);
      g.fillCircle(cx, cy + 62, 7);
    });
    const drawerOpenKey = bakeTexture(this, 'poc-drawer-open', 210, 260, (g, cx, cy) => {
      g.fillStyle(0xf5e2c8, 1);
      g.lineStyle(4, OUTLINE, 1);
      g.fillRoundedRect(cx - 88, cy - 115, 176, 230, 16);
      g.strokeRoundedRect(cx - 88, cy - 115, 176, 230, 16);
      // Open dark interior shelves
      g.fillStyle(0x7c6052, 1);
      g.fillRoundedRect(cx - 72, cy - 96, 144, 110, 8);
      g.fillRoundedRect(cx - 72, cy + 28, 144, 68, 8);
      // Swung door edge
      g.fillStyle(0xd7eaf4, 1);
      g.fillRoundedRect(cx + 68, cy - 96, 26, 110, 6);
      g.strokeRoundedRect(cx + 68, cy - 96, 26, 110, 6);
    });

    this.drawerClosedImg = this.add.image(855, 420, drawerClosedKey).setDepth(12).setInteractive({ useHandCursor: true });
    this.drawerOpenImg = this.add.image(855, 420, drawerOpenKey).setDepth(12).setVisible(false).setInteractive({ useHandCursor: true });

    const toggleDrawer = () => {
      this.drawerOpen = !this.drawerOpen;
      this.drawerClosedImg?.setVisible(!this.drawerOpen);
      this.drawerOpenImg?.setVisible(this.drawerOpen);
      for (const item of this.drawerItems) {
        item.setVisible(this.drawerOpen);
      }
      this.markDiscovered('drawer', this.drawerOpen ? 'open' : 'drawer', 'pop', this.drawerOpen ? 'Armário aberto! Pegue os itens dentro' : 'Armário fechado');
    };
    this.drawerClosedImg.on('pointerdown', toggleDrawer);
    this.drawerOpenImg.on('pointerdown', toggleDrawer);

    // Camada 3: Personagens articulados (Explorer + Gatinha arrastável!)
    this.explorerRig = new ExplorerRig(this, 470, 520, this.bridge.avatarId, this.reducedMotion);
    this.explorerRig.onTap(() => {
      this.explorerRig?.playCelebrate();
      this.markDiscovered('explorer-anim', 'hello', 'happy', 'Exploradora acenou!');
    });

    this.kittenRig = new KittenRig(this, 610, 580, this.reducedMotion);
    this.input.setDraggable(this.kittenRig.root);

    let kittenDragged = false;
    this.kittenRig.root.on('dragstart', () => {
      kittenDragged = false;
      this.kittenRig?.wakeUp(true);
      this.kittenRig?.root.setDepth(35);
    });
    this.kittenRig.root.on('drag', (_p: Phaser.Input.Pointer, dx: number, dy: number) => {
      kittenDragged = true;
      this.kittenRig?.root.setPosition(Phaser.Math.Clamp(dx, 90, 930), Phaser.Math.Clamp(dy, 250, 680));
    });
    this.kittenRig.root.on('dragend', () => {
      this.kittenRig?.root.setDepth(20);
      if (!kittenDragged || !this.kittenRig) return;
      const kx = this.kittenRig.root.x;
      const ky = this.kittenRig.root.y;
      if (kx < 320 && ky > 380 && ky < 600) {
        this.kittenRig.sleepAt(195, 485);
        this.markDiscovered('kitten-sleep', 'sleep', 'meow', 'Gatinha dormindo na cama (Zzz)');
      } else {
        this.kittenRig.walkTo(kx, Math.max(510, ky));
        this.markDiscovered('kitten-move', 'jump', 'meow', 'Gatinha pulou no quarto!');
      }
    });
    this.kittenRig.onTap(() => {
      if (kittenDragged) return;
      if (this.kittenRig?.isSleeping()) {
        this.kittenRig.wakeUp(false);
        this.markDiscovered('kitten-sleep', 'cat', 'meow', 'Gatinha acordou feliz!');
      } else {
        this.kittenRig?.playHappy('heart');
        this.markDiscovered('kitten-idle', 'cat', 'meow', 'Carinho na gatinha!');
      }
    });

    // Camada 4: Objetos arrastáveis livres + escondidos dentro do armário
    const pillow = this.createProp(145, 470, 'pillow', 'pillow', (g, cx, cy) => {
      g.fillStyle(0xfffaf2, 1);
      g.lineStyle(3.5, OUTLINE, 1);
      g.fillRoundedRect(cx - 28, cy - 18, 56, 36, 14);
      g.strokeRoundedRect(cx - 28, cy - 18, 56, 36, 14);
    });
    pillow.setDepth(27);

    this.createProp(735, 625, 'ball', 'ball', (g, cx, cy) => {
      g.fillStyle(0xf27d8b, 1);
      g.lineStyle(3.5, OUTLINE, 1);
      g.fillCircle(cx, cy, 24);
      g.strokeCircle(cx, cy, 24);
      g.fillStyle(0xf3c65f, 1);
      g.fillCircle(cx - 6, cy - 6, 8);
    });

    this.createProp(685, 645, 'bowl', 'bowl', (g, cx, cy) => {
      g.fillStyle(0xf6b8b8, 1);
      g.lineStyle(3.5, OUTLINE, 1);
      g.fillRoundedRect(cx - 32, cy - 10, 64, 26, 12);
      g.strokeRoundedRect(cx - 32, cy - 10, 64, 26, 12);
      g.fillStyle(0xfffaf2, 1);
      g.fillEllipse(cx, cy - 6, 50, 12);
    });

    this.createProp(435, 470, 'milk', 'milk', (g, cx, cy) => {
      g.fillStyle(0xe8f6fc, 1);
      g.lineStyle(3.5, OUTLINE, 1);
      g.fillRoundedRect(cx - 15, cy - 22, 30, 48, 8);
      g.strokeRoundedRect(cx - 15, cy - 22, 30, 48, 8);
      g.fillStyle(0xffffff, 1);
      g.fillRoundedRect(cx - 12, cy - 4, 24, 24, 5);
      g.fillStyle(0x9ecae8, 1);
      g.fillRoundedRect(cx - 10, cy - 30, 20, 10, 4);
      g.strokeRoundedRect(cx - 10, cy - 30, 20, 10, 4);
    });

    const book = this.createProp(825, 365, 'book', 'book', (g, cx, cy) => {
      g.fillStyle(0x9ecae8, 1);
      g.lineStyle(3.5, OUTLINE, 1);
      g.fillRoundedRect(cx - 22, cy - 24, 44, 48, 6);
      g.strokeRoundedRect(cx - 22, cy - 24, 44, 48, 6);
      g.fillStyle(0xf3c65f, 1);
      g.fillCircle(cx, cy, 8);
    });
    book.setVisible(false);

    const shirt = this.createProp(885, 475, 'shirt', 'shirt', (g, cx, cy) => {
      g.fillStyle(0xf6b8b8, 1);
      g.lineStyle(3.5, OUTLINE, 1);
      g.fillRoundedRect(cx - 22, cy - 18, 44, 40, 8);
      g.strokeRoundedRect(cx - 22, cy - 18, 44, 40, 8);
    });
    shirt.setVisible(false);
    this.drawerItems.push(book, shirt);

    // Telemetria FPS (critério 10)
    this.fpsTimer = this.time.addEvent({
      delay: 450,
      loop: true,
      callback: () => this.emitTelemetry(),
    });
    this.emitTelemetry();
  }

  private createProp(
    x: number,
    y: number,
    id: string,
    wordEn: string,
    drawFn: (g: Phaser.GameObjects.Graphics, cx: number, cy: number) => void
  ): Phaser.GameObjects.Container {
    const c = this.add.container(x, y).setDepth(28);
    const key = bakeTexture(this, `poc-prop-${id}`, 84, 84, drawFn);
    const img = this.add.image(0, 0, key);
    const label = this.add
      .text(0, 32, wordEn, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#4A3728',
        backgroundColor: '#FFF8EEDD',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5);
    c.add([img, label]);
    c.setSize(76, 76);
    c.setInteractive({ useHandCursor: true, draggable: true });
    this.input.setDraggable(c);

    let moved = false;
    c.on('dragstart', () => {
      moved = false;
      c.setDepth(35);
      if (!this.reducedMotion) {
        this.tweens.add({ targets: c, scaleX: 1.15, scaleY: 1.15, duration: 80 });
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
        this.kittenRig &&
        Phaser.Math.Distance.Between(c.x, c.y, this.kittenRig.root.x, this.kittenRig.root.y) < 140;

      if (id === 'milk' && nearKitten) {
        this.kittenRig?.playMoveAndAct(c.x, c.y);
        this.markDiscovered('object-interaction', 'milk', 'drink', 'Gatinha bebeu leite!');
      } else if (id === 'ball') {
        this.kittenRig?.walkTo(c.x - 50, Math.max(520, c.y), () => this.kittenRig?.playHappy('star'));
        this.markDiscovered('object-interaction', 'ball', 'pop', 'Gatinha brincou com a bola!');
      } else if (id === 'shirt' && this.explorerRig && Phaser.Math.Distance.Between(c.x, c.y, this.explorerRig.root.x, this.explorerRig.root.y) < 150) {
        this.explorerRig.playCelebrate();
        this.markDiscovered('explorer-anim', 'shirt', 'happy', 'Exploradora experimentou a roupa!');
      } else {
        this.markDiscovered('drag', wordEn, 'pop', `Objeto ${wordEn} movido!`);
      }
    });
    c.on('pointerup', () => {
      if (moved) return;
      if (!this.reducedMotion) {
        this.tweens.add({ targets: c, scaleX: 1.16, scaleY: 0.86, duration: 90, yoyo: true });
      }
      if (id === 'milk' || id === 'bowl') {
        this.kittenRig?.playMoveAndAct(c.x, c.y);
        this.markDiscovered('object-interaction', wordEn, 'drink', `Gatinha veio até ${wordEn}!`);
      } else if (id === 'ball') {
        this.kittenRig?.walkTo(c.x - 50, Math.max(520, c.y), () => this.kittenRig?.playHappy('star'));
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
      kittenSleeping: Boolean(this.kittenRig?.isSleeping()),
      discovered: Array.from(this.discovered),
    });
  }

  shutdown(): void {
    this.fpsTimer?.remove(false);
  }
}
