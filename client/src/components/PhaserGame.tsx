import Phaser from 'phaser'
import { useEffect, useRef } from 'react'
import { createPhaserConfig } from '../game/phaserConfig'
import {
  ACTIVE_POWER_UPS_UPDATED_EVENT,
  ARCADE_SCENE_KEY,
  COMBO_UPDATED_EVENT,
  GAME_OVER_EVENT,
  LEVEL_WON_EVENT,
  LIVES_UPDATED_EVENT,
  MOVES_UPDATED_EVENT,
  NOTIFICATION_EVENT,
  SCORE_UPDATED_EVENT,
  type ActivePowerUp,
  type ComboState,
  type GameNotification,
} from '../game/scenes/ArcadeScene'

interface PhaserGameProps {
  paused: boolean
  level: number
  restartToken: number
  reducedMotion: boolean
  onLevelWon: (level: number) => void
  onScoreChange: (score: number) => void
  onMovesChange: (movesPlayed: number) => void
  onLivesChange: (livesRemaining: number) => void
  onComboChange: (combo: ComboState) => void
  onActivePowerUpsChange: (powerUps: ActivePowerUp[]) => void
  onNotification: (notification: GameNotification) => void
  onGameOver: (finalScore: number) => void
}

export function PhaserGame({
  paused,
  level,
  restartToken,
  reducedMotion,
  onLevelWon,
  onScoreChange,
  onMovesChange,
  onLivesChange,
  onComboChange,
  onActivePowerUpsChange,
  onNotification,
  onGameOver,
}: PhaserGameProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const gameRef = useRef<Phaser.Game | null>(null)

  useEffect(() => {
    const parent = containerRef.current

    if (!parent || gameRef.current) {
      return
    }

    const game = new Phaser.Game(
      createPhaserConfig(parent, level, reducedMotion),
    )
    gameRef.current = game
    const handleLevelWon = () => onLevelWon(level)
    const handleScoreChange = (score: number) => onScoreChange(score)
    const handleMovesChange = (moves: number) => onMovesChange(moves)
    const handleLivesChange = (lives: number) => onLivesChange(lives)
    const handleComboChange = (combo: ComboState) => onComboChange(combo)
    const handleActivePowerUpsChange = (powerUps: ActivePowerUp[]) =>
      onActivePowerUpsChange(powerUps)
    const handleNotification = (notification: GameNotification) =>
      onNotification(notification)
    const handleGameOver = (finalScore: number) => onGameOver(finalScore)
    game.events.on(LEVEL_WON_EVENT, handleLevelWon)
    game.events.on(SCORE_UPDATED_EVENT, handleScoreChange)
    game.events.on(MOVES_UPDATED_EVENT, handleMovesChange)
    game.events.on(LIVES_UPDATED_EVENT, handleLivesChange)
    game.events.on(COMBO_UPDATED_EVENT, handleComboChange)
    game.events.on(
      ACTIVE_POWER_UPS_UPDATED_EVENT,
      handleActivePowerUpsChange,
    )
    game.events.on(NOTIFICATION_EVENT, handleNotification)
    game.events.on(GAME_OVER_EVENT, handleGameOver)

    return () => {
      game.events.off(LEVEL_WON_EVENT, handleLevelWon)
      game.events.off(SCORE_UPDATED_EVENT, handleScoreChange)
      game.events.off(MOVES_UPDATED_EVENT, handleMovesChange)
      game.events.off(LIVES_UPDATED_EVENT, handleLivesChange)
      game.events.off(COMBO_UPDATED_EVENT, handleComboChange)
      game.events.off(
        ACTIVE_POWER_UPS_UPDATED_EVENT,
        handleActivePowerUpsChange,
      )
      game.events.off(NOTIFICATION_EVENT, handleNotification)
      game.events.off(GAME_OVER_EVENT, handleGameOver)
      if (gameRef.current === game) {
        gameRef.current = null
      }

      game.destroy(true)
    }
  }, [
    level,
    restartToken,
    reducedMotion,
    onLevelWon,
    onScoreChange,
    onMovesChange,
    onLivesChange,
    onComboChange,
    onActivePowerUpsChange,
    onNotification,
    onGameOver,
  ])

  useEffect(() => {
    const game = gameRef.current

    if (!game) {
      return
    }

    if (paused) {
      game.scene.pause(ARCADE_SCENE_KEY)
    } else {
      game.scene.resume(ARCADE_SCENE_KEY)
    }
  }, [paused])

  return (
    <div
      aria-label="Phaser arcade game canvas"
      className="aspect-video min-h-[260px] w-full [&_canvas]:block [&_canvas]:h-full [&_canvas]:w-full"
      ref={containerRef}
      role="img"
    />
  )
}
