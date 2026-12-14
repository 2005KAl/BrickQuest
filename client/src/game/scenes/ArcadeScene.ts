import Phaser from 'phaser'
import {
  BRICK_LAYOUT_COLUMNS,
  getLevelConfig,
  type LevelConfig,
} from '../levels'

export const ARCADE_SCENE_KEY = 'ArcadeScene'
export const LEVEL_WON_EVENT = 'level-won'
export const SCORE_UPDATED_EVENT = 'score-updated'
export const LIVES_UPDATED_EVENT = 'lives-updated'
export const MOVES_UPDATED_EVENT = 'moves-updated'
export const GAME_OVER_EVENT = 'game-over'

const BALL_RADIUS = 8
const WALL_INSET = 12
const BRICK_HIT_POINTS = 10
const BRICK_CLEAR_BONUS = 20
export const STARTING_LIVES = 3

interface BrickState {
  row: number
  column: number
  health: number
  healthLabel?: Phaser.GameObjects.Text
}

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
  private readonly levelConfig: LevelConfig
  private readonly brickStates = new WeakMap<
    Phaser.GameObjects.GameObject,
    BrickState
  >()
  private score = 0
  private livesRemaining = STARTING_LIVES
  private movesTaken = 0
  private hitBrickThisLaunch = false
  private hasCreatedBricks = false
  private hasWon = false
  private isGameOver = false

  constructor(level: number) {
    super({ key: ARCADE_SCENE_KEY })
    this.levelConfig = getLevelConfig(level)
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
    if (this.isGameOver) {
      return
    }

    if (this.isLaunched && this.ball.y > this.boardHeight + BALL_RADIUS) {
      this.handleBallLoss()
    }
  }

  private readonly handleResize = (gameSize: Phaser.Structs.Size) => {
    this.drawBoard(gameSize.width, gameSize.height)
  }

  private readonly handlePointerMove = (pointer: Phaser.Input.Pointer) => {
    if (!this.isLaunched && !this.isGameOver && !this.hasWon) {
      this.updateAim(pointer)
    }
  }

  private readonly handlePointerDown = (pointer: Phaser.Input.Pointer) => {
    if (this.isLaunched || this.isGameOver || this.hasWon) {
      return
    }

    this.updateAim(pointer)
    this.isLaunched = true
    this.hitBrickThisLaunch = false
    this.movesTaken += 1
    this.game.events.emit(MOVES_UPDATED_EVENT, this.movesTaken)
    this.trajectory.clear()
    this.ballBody.setVelocity(
      this.aimDirection.x * this.levelConfig.ballSpeed,
      this.aimDirection.y * this.levelConfig.ballSpeed,
    )
  }

  private readonly handleBrickHit = (_ball: unknown, brick: unknown) => {
    if (
      this.isGameOver ||
      this.hasWon ||
      !(brick instanceof Phaser.GameObjects.Rectangle) ||
      !brick.active
    ) {
      return
    }

    const state = this.brickStates.get(brick)
    if (!state) {
      return
    }

    this.hitBrickThisLaunch = true
    this.score += BRICK_HIT_POINTS
    state.health -= 1
    if (state.health === 0) {
      this.score += BRICK_CLEAR_BONUS
      state.healthLabel?.destroy()
      brick.destroy()
    } else {
      brick.setFillStyle(this.getBrickColor(state.health))
      if (state.healthLabel) {
        state.healthLabel.setText(String(state.health))
      }
    }
    this.game.events.emit(SCORE_UPDATED_EVENT, this.score)

    if (this.bricks.countActive(true) === 0 && !this.hasWon) {
      this.hasWon = true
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

    if (!this.hasCreatedBricks) {
      this.createBricks()
      this.hasCreatedBricks = true
    }
    this.positionBricks(width, height)

    if (!this.ballBrickCollider) {
      this.ballBrickCollider = this.physics.add.collider(
        this.ball,
        this.bricks,
        this.handleBrickHit,
        undefined,
        this,
      )
    }

    this.resetBall()
  }

  private createBricks() {
    this.levelConfig.layout.forEach((rowLayout, row) => {
      for (const [column, cell] of Array.from(rowLayout).entries()) {
        if (cell === '.') {
          continue
        }
        const health = Number(cell)

        const brick = this.add
          .rectangle(0, 0, 1, 1, this.getBrickColor(health))
          .setStrokeStyle(1, 0xffffff, 0.35)
        const state: BrickState = { row, column, health }
        if (health > 1) {
          state.healthLabel = this.add
            .text(0, 0, String(health), {
              color: '#ffffff',
              fontSize: '12px',
              fontStyle: 'bold',
            })
            .setOrigin(0.5)
        }
        this.brickStates.set(brick, state)
        this.bricks.add(brick)
      }
    })
  }

  private positionBricks(width: number, height: number) {
    const gap = width < 480 ? 5 : 8
    const sidePadding = Math.min(34, width * 0.08)
    const availableWidth = Math.max(100, width - sidePadding * 2)
    const brickWidth =
      (availableWidth - gap * (BRICK_LAYOUT_COLUMNS - 1)) /
      BRICK_LAYOUT_COLUMNS
    const brickHeight = Math.max(12, Math.min(22, height * 0.045))
    const firstX =
      (width -
        (BRICK_LAYOUT_COLUMNS * brickWidth +
          (BRICK_LAYOUT_COLUMNS - 1) * gap)) /
        2 +
      brickWidth / 2
    const firstY = Math.max(72, height * 0.18)

    for (const gameObject of this.bricks.getChildren()) {
      if (!(gameObject instanceof Phaser.GameObjects.Rectangle)) {
        continue
      }
      const state = this.brickStates.get(gameObject)
      if (!state) {
        continue
      }

      const x = firstX + state.column * (brickWidth + gap)
      const y = firstY + state.row * (brickHeight + gap)
      gameObject.setPosition(x, y).setSize(brickWidth, brickHeight)
      const body = gameObject.body
      if (body instanceof Phaser.Physics.Arcade.StaticBody) {
        body.updateFromGameObject()
      }
      state.healthLabel?.setPosition(x, y)
    }
  }

  private getBrickColor(health: number) {
    if (health >= 3) {
      return 0xdc456e
    }
    if (health === 2) {
      return 0xf59e0b
    }
    return 0x818cf8
  }

  private handleBallLoss() {
    if (!this.isLaunched || this.isGameOver || this.hasWon) {
      return
    }

    this.isLaunched = false
    this.ballBody.setVelocity(0, 0)
    if (!this.hitBrickThisLaunch) {
      this.livesRemaining = Math.max(0, this.livesRemaining - 1)
      this.game.events.emit(LIVES_UPDATED_EVENT, this.livesRemaining)
    }

    if (this.livesRemaining === 0) {
      this.isGameOver = true
      this.trajectory.clear()
      this.game.events.emit(GAME_OVER_EVENT, this.score)
      return
    }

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
