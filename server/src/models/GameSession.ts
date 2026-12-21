import { randomUUID } from 'node:crypto'
import mongoose, { Schema } from 'mongoose'

export const GAME_SESSION_STATUSES = [
  'active',
  'completed',
  'game_over',
] as const

const gameSessionSchema = new Schema(
  {
    sessionId: {
      type: String,
      required: true,
      unique: true,
      default: randomUUID,
    },
    player: {
      type: Schema.Types.ObjectId,
      ref: 'Player',
      required: true,
      index: true,
    },
    levelNumber: { type: Number, required: true, min: 1, max: 12, validate: Number.isInteger },
    score: { type: Number, required: true, min: 0, default: 0, validate: Number.isInteger },
    movesPlayed: { type: Number, required: true, min: 0, default: 0, validate: Number.isInteger },
    livesRemaining: { type: Number, required: true, min: 0, default: 3, validate: Number.isInteger },
    comboCount: { type: Number, min: 0, default: 0, validate: Number.isInteger },
    comboMultiplier: { type: Number, min: 1, max: 5, default: 1 },
    status: {
      type: String,
      enum: GAME_SESSION_STATUSES,
      required: true,
      default: 'active',
    },
    maxComboMultiplier: { type: Number, min: 1, max: 5, default: 1 },
    startedAt: { type: Date, required: true, default: Date.now },
    endedAt: { type: Date },
  },
  { timestamps: true },
)

gameSessionSchema.index({ player: 1, startedAt: -1 })
gameSessionSchema.index({ player: 1, status: 1, startedAt: -1 })

export const GameSession =
  mongoose.models.GameSession ??
  mongoose.model('GameSession', gameSessionSchema)
