import Phaser from 'phaser'
import { useEffect, useRef } from 'react'
import { createPhaserConfig } from '../game/phaserConfig'
import {
  ARCADE_SCENE_KEY,
  GAME_OVER_EVENT,
  LEVEL_WON_EVENT,
  LIVES_UPDATED_EVENT,
  MOVES_UPDATED_EVENT,
  SCORE_UPDATED_EVENT,
} from '../game/scenes/ArcadeScene'

interface PhaserGameProps {
  paused: boolean
  level: number
  restartToken: number
  onLevelWon: (level: number) => void
  onScoreChange: (score: number) => void
  onLivesChange: (lives: number) => void
  onMovesChange: (moves: number) => void
  onGameOver: (finalScore: number) => void
}

export function PhaserGame({
  paused,
  level,
  restartToken,
  onLevelWon,
  onScoreChange,
  onLivesChange,
  onMovesChange,
  onGameOver,
}: PhaserGameProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const gameRef = useRef<Phaser.Game | null>(null)

  useEffect(() => {
    const parent = containerRef.current

    if (!parent || gameRef.current) {
      return
    }

    const game = new Phaser.Game(createPhaserConfig(parent, level))
    gameRef.current = game
    const handleLevelWon = () => onLevelWon(level)
    const handleScoreChange = (score: number) => onScoreChange(score)
    const handleLivesChange = (lives: number) => onLivesChange(lives)
    const handleMovesChange = (moves: number) => onMovesChange(moves)
    const handleGameOver = (finalScore: number) => onGameOver(finalScore)
    game.events.on(LEVEL_WON_EVENT, handleLevelWon)
    game.events.on(SCORE_UPDATED_EVENT, handleScoreChange)
    game.events.on(LIVES_UPDATED_EVENT, handleLivesChange)
    game.events.on(MOVES_UPDATED_EVENT, handleMovesChange)
    game.events.on(GAME_OVER_EVENT, handleGameOver)

    return () => {
      game.events.off(LEVEL_WON_EVENT, handleLevelWon)
      game.events.off(SCORE_UPDATED_EVENT, handleScoreChange)
      game.events.off(LIVES_UPDATED_EVENT, handleLivesChange)
      game.events.off(MOVES_UPDATED_EVENT, handleMovesChange)
      game.events.off(GAME_OVER_EVENT, handleGameOver)
      if (gameRef.current === game) {
        gameRef.current = null
      }

      game.destroy(true)
    }
  }, [
    level,
    restartToken,
    onLevelWon,
    onScoreChange,
    onLivesChange,
    onMovesChange,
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
