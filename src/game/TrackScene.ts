import Phaser from 'phaser';

export interface TrackSnapshot {
  playerProgress: number;
  opponentProgress: number[];
  carColor: string;
  elapsedSeconds: number;
  nitro: boolean;
  finished: boolean;
  reducedMotion: boolean;
}

const COLORS = {
  road: 0x101a29,
  roadEdge: 0x26364a,
  lane: 0x53647a,
  cyan: 0x36d9ff,
  orange: 0xff8b4a,
  purple: 0x9b8cff,
};

function hexToNumber(hex: string): number {
  return Number.parseInt(hex.replace('#', ''), 16);
}

export class TrackScene extends Phaser.Scene {
  private graphics!: Phaser.GameObjects.Graphics;
  private snapshot: TrackSnapshot = {
    playerProgress: 0,
    opponentProgress: [0, 0, 0],
    carColor: '#31d8ff',
    elapsedSeconds: 0,
    nitro: false,
    finished: false,
    reducedMotion: false,
  };

  constructor() {
    super({ key: 'TrackScene' });
  }

  setSnapshot(snapshot: Partial<TrackSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...snapshot };
  }

  create(): void {
    this.graphics = this.add.graphics();
  }

  update(): void {
    if (!this.graphics) return;
    const g = this.graphics;
    const width = this.scale.width || 900;
    const height = this.scale.height || 310;
    g.clear();

    // Distant city and low-contrast track ambience.
    g.fillStyle(0x101d30, 0.38);
    g.fillRect(0, 0, width, height);
    for (let i = 0; i < 24; i += 1) {
      const x = (i * 71) % width;
      const buildingHeight = 20 + ((i * 37) % 52);
      g.fillStyle(i % 3 === 0 ? 0x1d3150 : 0x17263d, 0.5);
      g.fillRect(x, 4, 30 + (i % 3) * 9, buildingHeight);
      g.fillStyle(0x42c5ec, 0.23);
      for (let row = 0; row < 3; row += 1) g.fillRect(x + 7, 13 + row * 10, 3, 3);
    }

    // Main highway.
    g.fillStyle(COLORS.roadEdge, 1);
    g.fillRoundedRect(18, 49, width - 36, height - 66, 22);
    g.fillStyle(COLORS.road, 1);
    g.fillRoundedRect(26, 57, width - 52, height - 82, 17);

    // Lane separators and animated road dashes.
    g.lineStyle(1, COLORS.lane, 0.34);
    for (let lane = 1; lane <= 3; lane += 1) {
      const y = 57 + lane * ((height - 82) / 4);
      g.beginPath();
      g.moveTo(35, y);
      g.lineTo(width - 35, y);
      g.strokePath();
    }
    const offset = this.snapshot.reducedMotion ? 0 : (this.snapshot.elapsedSeconds * 56) % 58;
    for (let x = -60 + offset; x < width; x += 58) {
      g.fillStyle(0x95a8c4, 0.32);
      g.fillRoundedRect(x, height - 28, 26, 3, 2);
    }
    g.fillStyle(0x31d8ff, 0.25);
    g.fillRoundedRect(31, 55, width - 62, 2, 1);

    const maxX = width - 105;
    const minX = 70;
    const playerX = minX + Math.min(1, this.snapshot.playerProgress / 100) * (maxX - minX);
    const opponentY = [height * 0.28, height * 0.44, height * 0.60];
    const opponentColors = [COLORS.orange, COLORS.purple, 0x9fb2c9];
    this.snapshot.opponentProgress.forEach((progress, index) => {
      const x = minX + Math.min(1, progress / 100) * (maxX - minX);
      this.drawCar(x, opponentY[index] ?? height * 0.28, opponentColors[index] ?? 0xffffff, false, 0.82);
    });
    const playerY = height * 0.78;
    if (this.snapshot.nitro) {
      g.fillStyle(0x36d9ff, 0.32);
      g.fillRoundedRect(playerX - 38, playerY - 7, 43, 14, 7);
      g.fillStyle(0x8df0ff, 0.8);
      g.fillRoundedRect(playerX - 55, playerY - 3, 35, 6, 3);
    }
    this.drawCar(playerX, playerY, hexToNumber(this.snapshot.carColor), true, 1);

    // Finish gate.
    const finishX = maxX + 20;
    g.fillStyle(0xffffff, 0.9);
    g.fillRect(finishX, 58, 5, height - 83);
    for (let y = 60; y < height - 25; y += 13) {
      g.fillStyle((Math.floor(y / 13) % 2) ? 0x111827 : 0xffffff, 1);
      g.fillRect(finishX - 2, y, 9, 7);
    }
    if (this.snapshot.finished) {
      g.fillStyle(0x36d9ff, 0.08);
      g.fillRoundedRect(25, 55, width - 50, height - 80, 16);
    }
  }

  private drawCar(x: number, y: number, color: number, player: boolean, scale: number): void {
    const g = this.graphics;
    const w = 59 * scale;
    const h = 28 * scale;
    g.fillStyle(0x02060b, 0.7);
    g.fillRoundedRect(x - w / 2 + 2, y - h / 2 + 3, w, h, 8);
    // Wheels.
    g.fillStyle(0x05080d, 1);
    g.fillRoundedRect(x - w * 0.31, y - h * 0.63, w * 0.2, h * 0.35, 3);
    g.fillRoundedRect(x - w * 0.31, y + h * 0.29, w * 0.2, h * 0.35, 3);
    g.fillRoundedRect(x + w * 0.12, y - h * 0.63, w * 0.2, h * 0.35, 3);
    g.fillRoundedRect(x + w * 0.12, y + h * 0.29, w * 0.2, h * 0.35, 3);
    g.fillStyle(color, 1);
    g.fillRoundedRect(x - w / 2, y - h / 2, w, h, 8);
    g.fillStyle(0xdceaf5, player ? 0.78 : 0.45);
    g.fillRoundedRect(x - w * 0.03, y - h * 0.38, w * 0.31, h * 0.76, 5);
    g.fillStyle(0x07111d, 0.92);
    g.fillRoundedRect(x - w * 0.01, y - h * 0.29, w * 0.21, h * 0.58, 4);
    g.fillStyle(player ? 0xc8f8ff : 0xffe7c7, 0.9);
    g.fillRoundedRect(x + w * 0.38, y - h * 0.31, w * 0.1, h * 0.2, 2);
    g.fillRoundedRect(x + w * 0.38, y + h * 0.11, w * 0.1, h * 0.2, 2);
    if (player) {
      g.lineStyle(2, 0xe7fbff, 0.8);
      g.strokeRoundedRect(x - w / 2 - 1, y - h / 2 - 1, w + 2, h + 2, 9);
    }
  }
}
