import Phaser from 'phaser'
import { ArcadeScene } from './scenes/ArcadeScene'

export function createPhaserConfig(
  parent: HTMLElement,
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
    scene: [ArcadeScene],
  }
}
