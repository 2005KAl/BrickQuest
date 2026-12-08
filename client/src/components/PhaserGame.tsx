import Phaser from 'phaser'
import { useEffect, useRef } from 'react'
import { createPhaserConfig } from '../game/phaserConfig'
import {
  ARCADE_SCENE_KEY,
  LEVEL_WON_EVENT,
} from '../game/scenes/ArcadeScene'

interface PhaserGameProps {
  paused: boolean
  level: number
  onLevelWon: (level: number) => void
}

export function PhaserGame({ paused, level, onLevelWon }: PhaserGameProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const gameRef = useRef<Phaser.Game | null>(null)

  useEffect(() => {
    const parent = containerRef.current

    if (!parent || gameRef.current) {
      return
    }

    const game = new Phaser.Game(createPhaserConfig(parent))
    gameRef.current = game
    const handleLevelWon = () => onLevelWon(level)
    game.events.on(LEVEL_WON_EVENT, handleLevelWon)

    return () => {
      game.events.off(LEVEL_WON_EVENT, handleLevelWon)
      if (gameRef.current === game) {
        gameRef.current = null
      }

      game.destroy(true)
    }
  }, [level, onLevelWon])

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
