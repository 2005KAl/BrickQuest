import Phaser from 'phaser'

export const ARCADE_SCENE_KEY = 'ArcadeScene'

const BRICK_COLORS = [
  0xe879f9, 0xa78bfa, 0x818cf8, 0x38bdf8, 0x67e8f9, 0xa3e635,
]

export class ArcadeScene extends Phaser.Scene {
  constructor() {
    super({ key: ARCADE_SCENE_KEY })
  }

  create() {
    this.drawBoard(this.scale.width, this.scale.height)
    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this)
    })
  }

  private readonly handleResize = (gameSize: Phaser.Structs.Size) => {
    this.drawBoard(gameSize.width, gameSize.height)
  }

  private drawBoard(width: number, height: number) {
    this.children.removeAll(true)
    this.cameras.main.setBackgroundColor('#0b1020')

    this.add
      .rectangle(width / 2, height / 2, Math.max(0, width - 18), Math.max(0, height - 18), 0x0b1020)
      .setStrokeStyle(1, 0x26324e, 0.8)

    this.add
      .text(width / 2, 28, 'ARCADE FIELD  /  PREVIEW BUILD', {
        color: '#8190ad',
        fontFamily: 'Arial, sans-serif',
        fontSize: '10px',
        fontStyle: 'bold',
        letterSpacing: 2,
      })
      .setOrigin(0.5)

    const columns = width < 480 ? 4 : 6
    const rows = 3
    const gap = 8
    const sidePadding = Math.min(34, width * 0.08)
    const availableWidth = Math.max(100, width - sidePadding * 2)
    const brickWidth = (availableWidth - gap * (columns - 1)) / columns
    const brickHeight = Math.max(14, Math.min(22, height * 0.045))
    const gridWidth = columns * brickWidth + (columns - 1) * gap
    const firstX = (width - gridWidth) / 2 + brickWidth / 2
    const firstY = Math.max(72, height * 0.18)

    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const x = firstX + column * (brickWidth + gap)
        const y = firstY + row * (brickHeight + gap)
        const color = BRICK_COLORS[(row + column) % BRICK_COLORS.length]

        this.add
          .rectangle(x, y, brickWidth, brickHeight, color)
          .setStrokeStyle(1, 0xffffff, 0.2)
      }
    }

    const ballY = Math.min(
      height - 38,
      Math.max(height * 0.74, firstY + rows * (brickHeight + gap) + 32),
    )
    this.add.circle(width / 2, ballY, 19, 0x22d3ee, 0.12)
    this.add.circle(width / 2, ballY, 8, 0xe0fbff)
  }
}
