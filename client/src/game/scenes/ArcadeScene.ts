import Phaser from 'phaser'
import {
  BRICK_LAYOUT_COLUMNS,
  getLevelConfig,
  type LevelConfig,
} from '../levels'

export const ARCADE_SCENE_KEY = 'ArcadeScene'
export const LEVEL_WON_EVENT = 'level-won'
export const SCORE_UPDATED_EVENT = 'score-updated'
export const MOVES_UPDATED_EVENT = 'moves-updated'
export const LIVES_UPDATED_EVENT = 'lives-updated'
export const GAME_OVER_EVENT = 'game-over'
export const COMBO_UPDATED_EVENT = 'combo-updated'
export const ACTIVE_POWER_UPS_UPDATED_EVENT = 'active-power-ups-updated'
export const NOTIFICATION_EVENT = 'game-notification'

const BALL_RADIUS = 8
const WALL_INSET = 12
const BRICK_HIT_POINTS = 10
const BRICK_CLEAR_BONUS = 20
const POWER_UP_DROP_CHANCE = 0.16
const POWER_UP_DURATION_MS = 10_000
const SLOW_MOTION_DURATION_MS = 8_000
const SLOW_MOTION_FACTOR = 0.65
const MAX_COMBO_MULTIPLIER = 5
const MAX_ACTIVE_BALLS = 8
const STARTING_LIVES = 3
const PADDLE_WIDTH = 112
const PADDLE_HEIGHT = 14
const PADDLE_SPEED = 520
const PADDLE_BOTTOM_OFFSET = 34
const MAX_PADDLE_BOUNCE_ANGLE = Math.PI / 3
const MAX_PADDLE_FRAME_DELTA_MS = 50

export type PowerUpType =
  | 'multi-ball'
  | 'score-booster'
  | 'slow-motion'
  | 'extra-life'

export type TemporaryPowerUpType = 'score-booster' | 'slow-motion'

export interface ComboState {
  count: number
  multiplier: number
}

export interface ActivePowerUp {
  type: PowerUpType
  remainingMs: number | null
  ballCount?: number
}

export interface GameNotification {
  id: number
  message: string
  kind: 'combo' | 'power-up' | 'bonus'
}

interface BrickState {
  row: number
  column: number
  health: number
  healthLabel?: Phaser.GameObjects.Text
}

interface PowerUpDrop {
  object: Phaser.GameObjects.Arc
  label: Phaser.GameObjects.Text
  type: PowerUpType
}

interface TimedPowerUp {
  expiresAt: number
  timer: Phaser.Time.TimerEvent
}

interface BallTrail {
  points: Phaser.Math.Vector2[]
}

type BallLifecycle = 'READY' | 'IN_FLIGHT' | 'RESETTING' | 'GAME_OVER' | 'LEVEL_WON'

const POWER_UP_PRESENTATION: Record<
  PowerUpType,
  { color: number; label: string; name: string }
> = {
  'multi-ball': { color: 0x38bdf8, label: 'x3', name: 'Multi-Ball' },
  'score-booster': { color: 0xf472b6, label: '2x', name: 'Score Booster' },
  'slow-motion': { color: 0xa78bfa, label: 'S', name: 'Slow Motion' },
  'extra-life': { color: 0xa3e635, label: '+1', name: 'Extra Life' },
}

export const STARTING_LIVES_COUNT = STARTING_LIVES

export class ArcadeScene extends Phaser.Scene {
  private bricks!: Phaser.Physics.Arcade.StaticGroup
  private balls!: Phaser.Physics.Arcade.Group
  private powerUpGroup!: Phaser.Physics.Arcade.Group
  private ball!: Phaser.GameObjects.Arc
  private paddle!: Phaser.GameObjects.Rectangle
  private boardGraphics!: Phaser.GameObjects.Graphics
  private trajectory!: Phaser.GameObjects.Graphics
  private trailGraphics!: Phaser.GameObjects.Graphics
  private ballBrickCollider?: Phaser.Physics.Arcade.Collider
  private ballPaddleCollider?: Phaser.Physics.Arcade.Collider
  private ballPowerUpOverlap?: Phaser.Physics.Arcade.Collider
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys
  private ballLifecycle: BallLifecycle = 'READY'
  private aimDirection = new Phaser.Math.Vector2(0, -1)
  private boardWidth = 0
  private boardHeight = 0
  private readonly levelConfig: LevelConfig
  private readonly reducedMotion: boolean
  private readonly brickStates = new WeakMap<
    Phaser.GameObjects.GameObject,
    BrickState
  >()
  private readonly activeBalls = new Set<Phaser.GameObjects.Arc>()
  private readonly ballTrails = new Map<Phaser.GameObjects.Arc, BallTrail>()
  private readonly powerUpDrops = new Map<
    Phaser.GameObjects.Arc,
    PowerUpDrop
  >()
  private readonly timedPowerUps = new Map<
    TemporaryPowerUpType,
    TimedPowerUp
  >()
  private readonly transientTimers = new Set<Phaser.Time.TimerEvent>()
  private score = 0
  private livesRemaining = STARTING_LIVES
  private movesPlayed = 0
  private comboCount = 0
  private hasCreatedBricks = false
  private nextNotificationId = 0
  private lastPowerUpUiUpdate = 0

  constructor(level: number, reducedMotion = false) {
    super({ key: ARCADE_SCENE_KEY })
    this.levelConfig = getLevelConfig(level)
    this.reducedMotion = reducedMotion
  }

  create() {
    this.cameras.main.setBackgroundColor('#0b1020')
    this.bricks = this.physics.add.staticGroup()
    this.balls = this.physics.add.group()
    this.powerUpGroup = this.physics.add.group()
    this.boardGraphics = this.add.graphics().setDepth(0)
    this.trailGraphics = this.add.graphics().setDepth(1)
    this.trajectory = this.add.graphics().setDepth(2)
    this.paddle = this.add
      .rectangle(0, 0, PADDLE_WIDTH, PADDLE_HEIGHT, 0x38bdf8)
      .setStrokeStyle(2, 0xe0fbff, 0.9)
      .setDepth(4)
    this.physics.add.existing(this.paddle, true)
    this.ball = this.createBall(0, 0)
    this.cursors = this.input.keyboard?.createCursorKeys()

    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this)
    this.input.on(Phaser.Input.Events.POINTER_MOVE, this.handlePointerMove, this)
    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanupScene, this)

    this.drawBoard(this.scale.width, this.scale.height)
  }

  update(_time: number, delta: number) {
    if (this.ballLifecycle === 'GAME_OVER' || this.ballLifecycle === 'LEVEL_WON') {
      return
    }

    const paddleDirection =
      Number(this.cursors?.right.isDown) - Number(this.cursors?.left.isDown)
    if (paddleDirection !== 0) {
      const frameDelta = Math.min(delta, MAX_PADDLE_FRAME_DELTA_MS)
      this.movePaddleToX(
        this.paddle.x + paddleDirection * PADDLE_SPEED * (frameDelta / 1000),
      )
    }

    this.removeFallenBalls()
    this.removeMissedPowerUps()
    this.updateBallTrails()
    this.updatePowerUpLabels()
    this.updatePowerUpTimers()
  }

  private readonly handleResize = (gameSize: Phaser.Structs.Size) => {
    this.drawBoard(gameSize.width, gameSize.height)
  }

  private readonly handlePointerMove = (pointer: Phaser.Input.Pointer) => {
    if (this.ballLifecycle === 'READY') {
      this.updateAim(pointer)
    } else if (this.ballLifecycle === 'IN_FLIGHT') {
      this.movePaddleToX(pointer.x)
    }
  }

  private readonly handlePointerDown = (pointer: Phaser.Input.Pointer) => {
    if (this.ballLifecycle !== 'READY') {
      return
    }

    this.updateAim(pointer)
    this.ballLifecycle = 'IN_FLIGHT'
    this.trajectory.clear()
    this.ball.setVisible(true).setActive(true)
    const body = this.ball.body
    if (body instanceof Phaser.Physics.Arcade.Body) {
      body.enable = true
    }
    this.movesPlayed += 1
    this.game.events.emit(MOVES_UPDATED_EVENT, this.movesPlayed)
    this.setBallVelocity(this.ball, this.aimDirection)
  }

  private readonly handleBrickHit = (
    ballObject:
      | Phaser.Types.Physics.Arcade.GameObjectWithBody
      | Phaser.Physics.Arcade.Body
      | Phaser.Physics.Arcade.StaticBody
      | Phaser.Tilemaps.Tile,
    brickObject:
      | Phaser.Types.Physics.Arcade.GameObjectWithBody
      | Phaser.Physics.Arcade.Body
      | Phaser.Physics.Arcade.StaticBody
      | Phaser.Tilemaps.Tile,
  ) => {
    if (
      this.ballLifecycle === 'GAME_OVER' ||
      this.ballLifecycle === 'LEVEL_WON' ||
      !(ballObject instanceof Phaser.GameObjects.Arc) ||
      !(brickObject instanceof Phaser.GameObjects.Rectangle) ||
      !brickObject.active
    ) {
      return
    }

    const state = this.brickStates.get(brickObject)
    if (!state) {
      return
    }

    this.comboCount += 1
    const comboMultiplier = Math.min(
      MAX_COMBO_MULTIPLIER,
      Math.max(1, this.comboCount),
    )
    this.game.events.emit(COMBO_UPDATED_EVENT, {
      count: this.comboCount,
      multiplier: comboMultiplier,
    } satisfies ComboState)

    if (comboMultiplier > 1 && this.comboCount === comboMultiplier) {
      this.notify(`Combo x${comboMultiplier}!`, 'combo')
    }

    state.health -= 1
    const brickDestroyed = state.health === 0
    let pointsEarned = BRICK_HIT_POINTS

    if (brickDestroyed) {
      pointsEarned += BRICK_CLEAR_BONUS
      state.healthLabel?.destroy()
      this.createBrickBurst(
        brickObject,
        this.getBrickColor(state.health + 1),
      )
      const { x, y } = brickObject
      brickObject.destroy()
      this.spawnPowerUp(x, y)
    } else {
      brickObject.setFillStyle(this.getBrickColor(state.health))
      state.healthLabel?.setText(String(state.health))
    }

    const scoreMultiplier = this.isPowerUpActive('score-booster') ? 2 : 1
    pointsEarned *= comboMultiplier * scoreMultiplier
    this.score += pointsEarned
    this.game.events.emit(SCORE_UPDATED_EVENT, this.score)
    this.showScorePopup(ballObject.x, ballObject.y, pointsEarned)

    if (brickDestroyed && pointsEarned > BRICK_HIT_POINTS * comboMultiplier) {
      this.notify(
        `Brick cleared +${BRICK_CLEAR_BONUS * comboMultiplier * scoreMultiplier}`,
        'bonus',
      )
    }

    if (this.bricks.countActive(true) === 0) {
      this.handleLevelWon()
    }
  }

  private readonly handleBallPaddleHit = (
    ballObject:
      | Phaser.Types.Physics.Arcade.GameObjectWithBody
      | Phaser.Physics.Arcade.Body
      | Phaser.Physics.Arcade.StaticBody
      | Phaser.Tilemaps.Tile,
    paddleObject:
      | Phaser.Types.Physics.Arcade.GameObjectWithBody
      | Phaser.Physics.Arcade.Body
      | Phaser.Physics.Arcade.StaticBody
      | Phaser.Tilemaps.Tile,
  ) => {
    if (
      this.ballLifecycle !== 'IN_FLIGHT' ||
      !(ballObject instanceof Phaser.GameObjects.Arc) ||
      paddleObject !== this.paddle
    ) {
      return
    }

    const body = ballObject.body
    if (!(body instanceof Phaser.Physics.Arcade.Body)) {
      return
    }

    const hitPosition = Phaser.Math.Clamp(
      (ballObject.x - this.paddle.x) / (this.paddle.width / 2),
      -1,
      1,
    )
    const bounceAngle = hitPosition * MAX_PADDLE_BOUNCE_ANGLE
    const speed = Math.max(
      body.velocity.length(),
      this.levelConfig.ballSpeed * this.getBallSpeedFactor(),
    )
    const x = ballObject.x
    const y = this.paddle.y - PADDLE_HEIGHT / 2 - BALL_RADIUS - 1

    ballObject.setPosition(x, y)
    body.reset(x, y)
    body.setVelocity(
      Math.sin(bounceAngle) * speed,
      -Math.cos(bounceAngle) * speed,
    )
  }

  private readonly handlePowerUpCollected = (
    ballObject:
      | Phaser.Types.Physics.Arcade.GameObjectWithBody
      | Phaser.Physics.Arcade.Body
      | Phaser.Physics.Arcade.StaticBody
      | Phaser.Tilemaps.Tile,
    powerUpObject:
      | Phaser.Types.Physics.Arcade.GameObjectWithBody
      | Phaser.Physics.Arcade.Body
      | Phaser.Physics.Arcade.StaticBody
      | Phaser.Tilemaps.Tile,
  ) => {
    if (
      !(ballObject instanceof Phaser.GameObjects.Arc) ||
      !(powerUpObject instanceof Phaser.GameObjects.Arc)
    ) {
      return
    }

    const drop = this.powerUpDrops.get(powerUpObject)
    if (!drop || !drop.object.active) {
      return
    }

    const { x, y } = drop.object
    this.destroyPowerUpDrop(drop)
    this.createCollectionEffect(x, y, drop.type)
    this.activatePowerUp(drop.type, ballObject)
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
    this.paddle.setSize(
      Math.min(PADDLE_WIDTH, Math.max(1, width - WALL_INSET * 2)),
      PADDLE_HEIGHT,
    )
    const paddleX = this.paddle.x === 0 ? width / 2 : this.paddle.x
    this.positionPaddle(
      paddleX,
      Math.max(WALL_INSET + PADDLE_HEIGHT / 2, height - PADDLE_BOTTOM_OFFSET),
    )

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
        this.balls,
        this.bricks,
        this.handleBrickHit,
        undefined,
        this,
      )
      this.ballPaddleCollider = this.physics.add.collider(
        this.balls,
        this.paddle,
        this.handleBallPaddleHit,
        undefined,
        this,
      )
      this.ballPowerUpOverlap = this.physics.add.overlap(
        this.balls,
        this.powerUpGroup,
        this.handlePowerUpCollected,
        undefined,
        this,
      )
    }

    if (this.ballLifecycle === 'READY') {
      this.resetBall()
    }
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
          .setDepth(3)
          .setStrokeStyle(1, 0xffffff, 0.35)
        const state: BrickState = { row, column, health }
        if (health > 1) {
          state.healthLabel = this.add
            .text(0, 0, String(health), {
              color: '#ffffff',
              fontSize: '12px',
              fontStyle: 'bold',
            })
            .setDepth(4)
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

  private createBall(x: number, y: number) {
    const ball = this.add.circle(x, y, BALL_RADIUS, 0xe0fbff).setDepth(5)
    this.physics.add.existing(ball)
    const body = ball.body
    if (!(body instanceof Phaser.Physics.Arcade.Body)) {
      throw new Error('Arcade physics did not create a ball body.')
    }
    this.balls.add(ball)
    body.setCircle(BALL_RADIUS)
    body.setBounce(1)
    body.setCollideWorldBounds(true)
    body.setAllowGravity(false)
    body.setMaxVelocity(this.levelConfig.ballSpeed * 1.5)
    this.activeBalls.add(ball)
    this.ballTrails.set(ball, { points: [] })
    return ball
  }

  private setBallVelocity(
    ball: Phaser.GameObjects.Arc,
    direction: Phaser.Math.Vector2,
  ) {
    const body = ball.body
    if (!(body instanceof Phaser.Physics.Arcade.Body)) {
      return
    }
    const speed = this.levelConfig.ballSpeed * this.getBallSpeedFactor()
    body.setVelocity(direction.x * speed, direction.y * speed)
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

  private removeFallenBalls() {
    if (this.ballLifecycle !== 'IN_FLIGHT') {
      return
    }

    for (const ball of this.activeBalls) {
      if (ball.y > this.boardHeight + BALL_RADIUS) {
        this.resetCombo()
        this.removeBall(ball)
      }
    }

    if (this.activeBalls.size === 0) {
      this.handleBallGroupLost()
    }
  }

  private removeBall(ball: Phaser.GameObjects.Arc) {
    this.activeBalls.delete(ball)
    this.ballTrails.delete(ball)
    if (ball === this.ball) {
      const body = ball.body
      if (body instanceof Phaser.Physics.Arcade.Body) {
        body.setVelocity(0, 0)
        body.enable = false
      }
      ball.setVisible(false).setActive(false)
    } else {
      this.balls.remove(ball, false, false)
      ball.destroy()
    }
    this.publishActivePowerUps()
  }

  private handleBallGroupLost() {
    if (this.ballLifecycle !== 'IN_FLIGHT') {
      return
    }

    this.ballLifecycle = 'RESETTING'
    this.livesRemaining = Math.max(0, this.livesRemaining - 1)
    this.game.events.emit(LIVES_UPDATED_EVENT, this.livesRemaining)

    if (this.livesRemaining === 0) {
      this.resetBall()
      this.ballLifecycle = 'GAME_OVER'
      this.trajectory.clear()
      this.clearTemporaryPowerUps()
      this.clearPowerUpDrops()
      this.game.events.emit(GAME_OVER_EVENT, this.score)
      return
    }

    this.resetBall()
  }

  private handleLevelWon() {
    this.ballLifecycle = 'LEVEL_WON'
    this.trajectory.clear()
    for (const ball of [...this.activeBalls]) {
      this.removeBall(ball)
    }
    this.clearTemporaryPowerUps()
    this.clearPowerUpDrops()
    if (!this.reducedMotion) {
      this.cameras.main.flash(220, 251, 191, 36, false)
    }
    this.game.events.emit(LEVEL_WON_EVENT)
  }

  private resetBall() {
    this.ballLifecycle = 'RESETTING'
    for (const activeBall of [...this.activeBalls]) {
      if (activeBall !== this.ball) {
        this.removeBall(activeBall)
      }
    }

    const x = this.paddle.x
    const y = this.paddle.y - PADDLE_HEIGHT / 2 - BALL_RADIUS - 2
    const body = this.ball.body
    if (!(body instanceof Phaser.Physics.Arcade.Body)) {
      throw new Error('Primary ball lost its Arcade physics body.')
    }
    body.setVelocity(0, 0)
    body.enable = false
    this.ball.setPosition(x, y).setVisible(true).setActive(true)
    body.reset(x, y)
    body.enable = false
    this.activeBalls.add(this.ball)
    this.ballTrails.set(this.ball, { points: [] })
    this.aimDirection.set(0, -1)
    this.ballLifecycle = 'READY'
    this.drawTrajectory()
    this.publishActivePowerUps()
  }

  private positionPaddle(x: number, y: number) {
    const halfWidth = this.paddle.width / 2
    const minX = WALL_INSET + halfWidth
    const maxX = this.boardWidth - WALL_INSET - halfWidth
    const clampedX =
      minX <= maxX
        ? Phaser.Math.Clamp(x, minX, maxX)
        : this.boardWidth / 2

    this.paddle.setPosition(clampedX, y)
    const body = this.paddle.body
    if (body instanceof Phaser.Physics.Arcade.StaticBody) {
      body.updateFromGameObject()
    }

    if (this.ballLifecycle === 'READY') {
      this.positionReadyBall()
    }
  }

  private movePaddleToX(x: number) {
    this.positionPaddle(x, this.paddle.y)
  }

  private positionReadyBall() {
    if (this.ballLifecycle !== 'READY') {
      return
    }

    const x = this.paddle.x
    const y = this.paddle.y - PADDLE_HEIGHT / 2 - BALL_RADIUS - 2
    const body = this.ball.body
    this.ball.setPosition(x, y)
    if (body instanceof Phaser.Physics.Arcade.Body) {
      body.reset(x, y)
      body.setVelocity(0, 0)
      body.enable = false
    }
    this.drawTrajectory()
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

      if (
        x < WALL_INSET + BALL_RADIUS ||
        x > this.boardWidth - WALL_INSET - BALL_RADIUS
      ) {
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

  private spawnPowerUp(x: number, y: number) {
    if (Math.random() >= POWER_UP_DROP_CHANCE) {
      return
    }

    const types = Object.keys(POWER_UP_PRESENTATION) as PowerUpType[]
    const type = Phaser.Utils.Array.GetRandom(types)
    const presentation = POWER_UP_PRESENTATION[type]
    const object = this.add
      .circle(x, y, 12, presentation.color)
      .setStrokeStyle(2, 0xffffff, 0.8)
      .setDepth(6)
    this.physics.add.existing(object)
    const body = object.body
    if (!(body instanceof Phaser.Physics.Arcade.Body)) {
      object.destroy()
      throw new Error('Arcade physics did not create a power-up body.')
    }
    body.setCircle(12)
    body.setAllowGravity(false)
    body.setVelocityY(90)

    const label = this.add
      .text(x, y, presentation.label, {
        color: '#101426',
        fontSize: '10px',
        fontStyle: 'bold',
      })
      .setDepth(7)
      .setOrigin(0.5)

    const drop = { object, label, type }
    this.powerUpDrops.set(object, drop)
    this.powerUpGroup.add(object)
  }

  private removeMissedPowerUps() {
    for (const drop of this.powerUpDrops.values()) {
      if (drop.object.y > this.boardHeight + 20) {
        this.destroyPowerUpDrop(drop)
      }
    }
  }

  private destroyPowerUpDrop(drop: PowerUpDrop) {
    this.powerUpDrops.delete(drop.object)
    this.powerUpGroup.remove(drop.object, false, false)
    drop.label.destroy()
    drop.object.destroy()
  }

  private activatePowerUp(type: PowerUpType, sourceBall: Phaser.GameObjects.Arc) {
    switch (type) {
      case 'multi-ball':
        this.activateMultiBall(sourceBall)
        this.notify('Multi-Ball activated!', 'power-up')
        break
      case 'score-booster':
        this.activateTimedPowerUp(type, POWER_UP_DURATION_MS)
        this.notify('Score Booster active · 2x points', 'power-up')
        break
      case 'slow-motion':
        this.activateTimedPowerUp(type, SLOW_MOTION_DURATION_MS)
        this.applyBallSpeedFactor()
        this.notify('Slow Motion active', 'power-up')
        break
      case 'extra-life':
        this.livesRemaining += 1
        this.game.events.emit(LIVES_UPDATED_EVENT, this.livesRemaining)
        this.notify('Extra life +1', 'power-up')
        break
    }
    this.publishActivePowerUps()
  }

  private activateMultiBall(sourceBall: Phaser.GameObjects.Arc) {
    const body = sourceBall.body
    if (
      !(body instanceof Phaser.Physics.Arcade.Body) ||
      this.activeBalls.size >= MAX_ACTIVE_BALLS
    ) {
      return
    }

    const velocity = body.velocity.clone()
    const direction = velocity.length() > 0
      ? velocity.normalize()
      : new Phaser.Math.Vector2(0, -1)
    const speed = Math.max(
      this.levelConfig.ballSpeed * this.getBallSpeedFactor(),
      velocity.length(),
    )
    const available = Math.min(2, MAX_ACTIVE_BALLS - this.activeBalls.size)

    for (let index = 0; index < available; index += 1) {
      const angle = index === 0 ? -0.42 : 0.42
      const splitDirection = direction.clone().rotate(angle)
      const ball = this.createBall(sourceBall.x, sourceBall.y)
      const ballBody = ball.body
      if (ballBody instanceof Phaser.Physics.Arcade.Body) {
        ballBody.setVelocity(splitDirection.x * speed, splitDirection.y * speed)
      }
    }
  }

  private activateTimedPowerUp(
    type: TemporaryPowerUpType,
    duration: number,
  ) {
    const previous = this.timedPowerUps.get(type)
    previous?.timer.remove(false)

    const timer = this.time.delayedCall(duration, () => {
      this.timedPowerUps.delete(type)
      if (type === 'slow-motion') {
        this.applyBallSpeedFactor()
      }
      this.notify(`${POWER_UP_PRESENTATION[type].name} expired`, 'power-up')
      this.publishActivePowerUps()
    })
    this.timedPowerUps.set(type, {
      expiresAt: this.time.now + duration,
      timer,
    })
    this.publishActivePowerUps()
  }

  private isPowerUpActive(type: TemporaryPowerUpType) {
    return this.timedPowerUps.has(type)
  }

  private getBallSpeedFactor() {
    return this.isPowerUpActive('slow-motion') ? SLOW_MOTION_FACTOR : 1
  }

  private applyBallSpeedFactor() {
    const targetSpeed = this.levelConfig.ballSpeed * this.getBallSpeedFactor()
    for (const ball of this.activeBalls) {
      const body = ball.body
      if (!(body instanceof Phaser.Physics.Arcade.Body)) {
        continue
      }
      const velocity = body.velocity.clone()
      if (velocity.length() > 0) {
        velocity.normalize().scale(targetSpeed)
        body.setVelocity(velocity.x, velocity.y)
      }
    }
  }

  private updatePowerUpTimers() {
    if (this.time.now - this.lastPowerUpUiUpdate < 400) {
      return
    }
    this.lastPowerUpUiUpdate = this.time.now
    if (
      this.isPowerUpActive('score-booster') ||
      this.isPowerUpActive('slow-motion')
    ) {
      this.publishActivePowerUps()
    }
  }

  private publishActivePowerUps() {
    const active: ActivePowerUp[] = []
    for (const type of ['score-booster', 'slow-motion'] as const) {
      const powerUp = this.timedPowerUps.get(type)
      if (powerUp) {
        active.push({
          type,
          remainingMs: Math.max(0, powerUp.expiresAt - this.time.now),
        })
      }
    }
    if (this.activeBalls.size > 1) {
      active.push({
        type: 'multi-ball',
        remainingMs: null,
        ballCount: this.activeBalls.size,
      })
    }
    this.game.events.emit(ACTIVE_POWER_UPS_UPDATED_EVENT, active)
  }

  private clearTemporaryPowerUps() {
    for (const { timer } of this.timedPowerUps.values()) {
      timer.remove(false)
    }
    this.timedPowerUps.clear()
    this.publishActivePowerUps()
  }

  private clearPowerUpDrops() {
    for (const drop of [...this.powerUpDrops.values()]) {
      this.destroyPowerUpDrop(drop)
    }
  }

  private updatePowerUpLabels() {
    for (const drop of this.powerUpDrops.values()) {
      drop.label.setPosition(drop.object.x, drop.object.y)
    }
  }

  private updateBallTrails() {
    this.trailGraphics.clear()
    if (this.reducedMotion) {
      return
    }

    for (const [ball, trail] of this.ballTrails) {
      const body = ball.body
      if (
        !(body instanceof Phaser.Physics.Arcade.Body) ||
        body.velocity.length() < 5
      ) {
        trail.points.length = 0
        continue
      }

      trail.points.push(new Phaser.Math.Vector2(ball.x, ball.y))
      if (trail.points.length > 7) {
        trail.points.shift()
      }
      trail.points.forEach((point, index) => {
        const progress = (index + 1) / trail.points.length
        this.trailGraphics.fillStyle(0xc4f1ff, progress * 0.28)
        this.trailGraphics.fillCircle(point.x, point.y, 2 + progress * 2)
      })
    }
  }

  private resetCombo() {
    if (this.comboCount === 0) {
      return
    }
    this.comboCount = 0
    this.game.events.emit(COMBO_UPDATED_EVENT, {
      count: 0,
      multiplier: 1,
    } satisfies ComboState)
  }

  private createBrickBurst(brick: Phaser.GameObjects.Rectangle, color: number) {
    if (this.reducedMotion) {
      return
    }

    const count = 8
    for (let index = 0; index < count; index += 1) {
      const angle = (Math.PI * 2 * index) / count
      const particle = this.add
        .circle(brick.x, brick.y, Phaser.Math.Between(2, 4), color)
        .setDepth(8)
      this.tweens.add({
        targets: particle,
        x: brick.x + Math.cos(angle) * Phaser.Math.Between(18, 30),
        y: brick.y + Math.sin(angle) * Phaser.Math.Between(18, 30),
        alpha: 0,
        scale: 0.2,
        duration: 300,
        ease: 'Cubic.Out',
        onComplete: () => particle.destroy(),
      })
    }
    const burst = this.add
      .circle(brick.x, brick.y, 4, color, 0)
      .setStrokeStyle(2, color, 0.9)
      .setDepth(7)
    this.tweens.add({
      targets: burst,
      scale: 5,
      alpha: 0,
      duration: 260,
      ease: 'Cubic.Out',
      onComplete: () => burst.destroy(),
    })
    this.cameras.main.shake(90, 0.002)
  }

  private showScorePopup(x: number, y: number, points: number) {
    const popup = this.add
      .text(x, y - 10, `+${points}`, {
        color: '#fef08a',
        fontSize: '14px',
        fontStyle: 'bold',
        stroke: '#111827',
        strokeThickness: 3,
      })
      .setDepth(10)
      .setOrigin(0.5)

    if (this.reducedMotion) {
      this.scheduleObjectDestroy(popup, 500)
      return
    }

    this.tweens.add({
      targets: popup,
      y: y - 42,
      alpha: 0,
      duration: 650,
      ease: 'Cubic.Out',
      onComplete: () => popup.destroy(),
    })
  }

  private createCollectionEffect(x: number, y: number, type: PowerUpType) {
    const color = POWER_UP_PRESENTATION[type].color
    const effect = this.add
      .circle(x, y, 5, color, 0)
      .setStrokeStyle(3, color, 0.9)
      .setDepth(9)
    if (this.reducedMotion) {
      this.scheduleObjectDestroy(effect, 250)
      return
    }
    this.tweens.add({
      targets: effect,
      scale: 4,
      alpha: 0,
      duration: 280,
      ease: 'Cubic.Out',
      onComplete: () => effect.destroy(),
    })
  }

  private scheduleObjectDestroy(
    object: Phaser.GameObjects.GameObject,
    delay: number,
  ) {
    let timer: Phaser.Time.TimerEvent
    timer = this.time.delayedCall(delay, () => {
      this.transientTimers.delete(timer)
      object.destroy()
    })
    this.transientTimers.add(timer)
  }

  private notify(message: string, kind: GameNotification['kind']) {
    this.game.events.emit(NOTIFICATION_EVENT, {
      id: this.nextNotificationId,
      message,
      kind,
    } satisfies GameNotification)
    this.nextNotificationId += 1
  }

  private readonly cleanupScene = () => {
    this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this)
    this.input.off(Phaser.Input.Events.POINTER_MOVE, this.handlePointerMove, this)
    this.input.off(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this)
    this.ballBrickCollider?.destroy()
    this.ballPaddleCollider?.destroy()
    this.ballPowerUpOverlap?.destroy()
    this.clearTemporaryPowerUps()
    this.clearPowerUpDrops()
    for (const timer of this.transientTimers) {
      timer.remove(false)
    }
    this.transientTimers.clear()
    this.tweens.killAll()
  }
}
