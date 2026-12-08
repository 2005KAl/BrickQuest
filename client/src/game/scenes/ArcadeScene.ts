import Phaser from 'phaser'

export const ARCADE_SCENE_KEY = 'ArcadeScene'
export const LEVEL_WON_EVENT = 'level-won'

const BRICK_COLORS = [
  0xe879f9, 0xa78bfa, 0x818cf8, 0x38bdf8, 0x67e8f9, 0xa3e635,
]
const BALL_RADIUS = 8
const BALL_SPEED = 430
const WALL_INSET = 12

export class ArcadeScene extends Phaser.Scene {
  private bricks!: Phaser.Physics.Arcade.StaticGroup
  private ball!: Phaser.GameObjects.Arc
  private ballBody!: Phaser.Physics.Arcade.Body
  private boardGraphics!: Phaser.GameObjects.Graphics
  private trajectory!: Phaser.GameObjects.Graphics
  private ballBrickCollider?: Phaser.Physics.Arcade.Collider
  private isLaunched = false
  private aimDirection = new Phaser.Math.Vector2(0, -1)
  private boardWidth = 0
  private boardHeight = 0

  constructor() {
    super({ key: ARCADE_SCENE_KEY })
  }

  create() {
    this.cameras.main.setBackgroundColor('#0b1020')
    this.bricks = this.physics.add.staticGroup()
    this.ball = this.add.circle(0, 0, BALL_RADIUS, 0xe0fbff)
    this.physics.add.existing(this.ball)
    this.ballBody = this.ball.body as Phaser.Physics.Arcade.Body
    this.ballBody.setCircle(BALL_RADIUS)
    this.ballBody.setBounce(1)
    this.ballBody.setCollideWorldBounds(true)
    this.ballBody.setAllowGravity(false)
    this.boardGraphics = this.add.graphics()
    this.trajectory = this.add.graphics()

    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this)
    this.input.on(Phaser.Input.Events.POINTER_MOVE, this.handlePointerMove, this)
    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanupScene, this)

    this.drawBoard(this.scale.width, this.scale.height)
  }

  update() {
    if (this.isLaunched && this.ball.y > this.boardHeight + BALL_RADIUS) {
      this.resetBall()
    }
  }

  private readonly handleResize = (gameSize: Phaser.Structs.Size) => {
    this.drawBoard(gameSize.width, gameSize.height)
  }

  private readonly handlePointerMove = (pointer: Phaser.Input.Pointer) => {
    if (!this.isLaunched) {
      this.updateAim(pointer)
    }
  }

  private readonly handlePointerDown = (pointer: Phaser.Input.Pointer) => {
    if (this.isLaunched) {
      return
    }

    this.updateAim(pointer)
    this.isLaunched = true
    this.trajectory.clear()
    this.ballBody.setVelocity(
      this.aimDirection.x * BALL_SPEED,
      this.aimDirection.y * BALL_SPEED,
    )
  }

  private readonly handleBrickHit = (
    _ball: unknown,
    brick: unknown,
  ) => {
    if (!(brick instanceof Phaser.GameObjects.GameObject)) {
      return
    }

    brick.destroy()

    if (this.bricks.countActive(true) === 0) {
      this.isLaunched = false
      this.ballBody.setVelocity(0, 0)
      this.trajectory.clear()
      this.game.events.emit(LEVEL_WON_EVENT)
    }
  }

  private drawBoard(width: number, height: number) {
    this.boardWidth = width
    this.boardHeight = height
    this.physics.world.setBounds(
      WALL_INSET,
      WALL_INSET,
      Math.max(1, width - WALL_INSET * 2),
      Math.max(1, height - WALL_INSET * 2),
    )
    this.physics.world.setBoundsCollision(true, true, true, false)

    this.boardGraphics.clear()
    this.boardGraphics.lineStyle(1, 0x26324e, 0.8)
    this.boardGraphics.strokeRect(
      9,
      9,
      Math.max(0, width - 18),
      Math.max(0, height - 18),
    )
    this.boardGraphics.fillStyle(0x8190ad, 1)
    this.boardGraphics.fillRect(width / 2 - 68, 27, 136, 2)

    this.bricks.clear(true, true)
    this.ballBrickCollider?.destroy()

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
        const brick = this.add
          .rectangle(x, y, brickWidth, brickHeight, color)
          .setStrokeStyle(1, 0xffffff, 0.25)
        this.bricks.add(brick)
      }
    }

    this.ballBrickCollider = this.physics.add.collider(
      this.ball,
      this.bricks,
      this.handleBrickHit,
      undefined,
      this,
    )

    this.resetBall()
  }

  private updateAim(pointer: Phaser.Input.Pointer) {
    const deltaX = pointer.x - this.ball.x
    const deltaY = Math.min(pointer.y - this.ball.y, -24)
    this.aimDirection.set(deltaX, deltaY).normalize()
    this.drawTrajectory()
  }

  private drawTrajectory() {
    this.trajectory.clear()
    this.trajectory.fillStyle(0xc4f1ff, 0.85)

    let x = this.ball.x
    let y = this.ball.y
    let directionX = this.aimDirection.x
    let directionY = this.aimDirection.y

    for (let index = 0; index < 90; index += 1) {
      x += directionX * 14
      y += directionY * 14

      if (x < WALL_INSET + BALL_RADIUS || x > this.boardWidth - WALL_INSET - BALL_RADIUS) {
        directionX *= -1
        x = Phaser.Math.Clamp(
          x,
          WALL_INSET + BALL_RADIUS,
          this.boardWidth - WALL_INSET - BALL_RADIUS,
        )
      }
      if (y < WALL_INSET + BALL_RADIUS) {
        directionY *= -1
        y = WALL_INSET + BALL_RADIUS
      }

      this.trajectory.fillCircle(x, y, 2)
      if (y > this.boardHeight - BALL_RADIUS) {
        break
      }
    }
  }

  private resetBall() {
    this.isLaunched = false
    this.ballBody.setVelocity(0, 0)
    this.ball.setPosition(this.boardWidth / 2, this.boardHeight - 42)
    this.aimDirection.set(0, -1)
    this.drawTrajectory()
  }

  private readonly cleanupScene = () => {
    this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this)
    this.input.off(Phaser.Input.Events.POINTER_MOVE, this.handlePointerMove, this)
    this.input.off(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this)
    this.ballBrickCollider?.destroy()
  }
}
