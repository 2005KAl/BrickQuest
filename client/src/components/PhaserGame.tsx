import Phaser from 'phaser'
import { useEffect, useRef } from 'react'
import { createPhaserConfig } from '../game/phaserConfig'
import {
  ARCADE_SCENE_KEY,
  LEVEL_WON_EVENT,
  SCORE_UPDATED_EVENT,
} from '../game/scenes/ArcadeScene'

interface PhaserGameProps {
  paused: boolean
  level: number
  onLevelWon: (level: number) => void
  onScoreChange: (score: number) => void
}

export function PhaserGame({
  paused,
  level,
  onLevelWon,
  onScoreChange,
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
    game.events.on(LEVEL_WON_EVENT, handleLevelWon)
    game.events.on(SCORE_UPDATED_EVENT, handleScoreChange)

    return () => {
      game.events.off(LEVEL_WON_EVENT, handleLevelWon)
      game.events.off(SCORE_UPDATED_EVENT, handleScoreChange)
      if (gameRef.current === game) {
        gameRef.current = null
      }

      game.destroy(true)
    }
  }, [level, onLevelWon, onScoreChange])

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
