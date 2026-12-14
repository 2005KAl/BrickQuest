export interface LevelConfig {
  level: number
  layout: readonly string[]
  ballSpeed: number
}

export const BRICK_LAYOUT_COLUMNS = 8

const LEVEL_CONFIGS: readonly LevelConfig[] = [
  { level: 1, layout: ['...11...', '...11...', '...11...'], ballSpeed: 430 },
  { level: 2, layout: ['..1111..', '..1111..'], ballSpeed: 434 },
  { level: 3, layout: ['..1111..', '.111111.', '...11...'], ballSpeed: 438 },
  {
    level: 4,
    layout: ['.111111.', '..1111..', '...11...', '...11...'],
    ballSpeed: 442,
  },
  { level: 5, layout: ['111..111', '.111111.', '..1111..'], ballSpeed: 446 },
  { level: 6, layout: ['111..111', '.111111.', '111..111'], ballSpeed: 450 },
  {
    level: 7,
    layout: ['11111111', '.111111.', '11....11', '.111111.'],
    ballSpeed: 454,
  },
  {
    level: 8,
    layout: ['11111111', '.222222.', '11111111', '..1111..'],
    ballSpeed: 458,
  },
  {
    level: 9,
    layout: ['11111111', '.122221.', '11111111', '..2222..', '...11...'],
    ballSpeed: 462,
  },
  {
    level: 10,
    layout: ['11111111', '12222221', '11111111', '.122221.'],
    ballSpeed: 466,
  },
  {
    level: 11,
    layout: ['11111111', '12222221', '11111111', '12222221', '..2222..'],
    ballSpeed: 470,
  },
  {
    level: 12,
    layout: [
      '11111111',
      '12222221',
      '11111111',
      '12233321',
      '11111111',
      '.122221.',
    ],
    ballSpeed: 474,
  },
]

export const LEVEL_COUNT = LEVEL_CONFIGS.length
export const LEVELS = LEVEL_CONFIGS.map(({ level }) => level)

export function getLevelConfig(level: number): LevelConfig {
  const config = LEVEL_CONFIGS.find((entry) => entry.level === level)

  if (!config) {
    throw new RangeError(`No configuration exists for level ${level}.`)
  }

  return config
}
