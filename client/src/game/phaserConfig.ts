import Phaser from 'phaser'
import { ArcadeScene } from './scenes/ArcadeScene'

export function createPhaserConfig(
  parent: HTMLElement,
  level: number,
  reducedMotion: boolean,
): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#0b1020',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: 960,
      height: 540,
    },
    render: {
      antialias: true,
      roundPixels: true,
    },
    physics: {
      default: 'arcade',
      arcade: {
        debug: false,
        gravity: { x: 0, y: 0 },
      },
    },
    scene: [new ArcadeScene(level, reducedMotion)],
  }
}
