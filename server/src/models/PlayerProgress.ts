import mongoose, { Schema } from 'mongoose'

const playerProgressSchema = new Schema(
  {
    player: {
      type: Schema.Types.ObjectId,
      ref: 'Player',
      required: true,
      unique: true,
    },
    highestUnlockedLevel: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
      default: 1,
      validate: Number.isInteger,
    },
    completedLevels: {
      type: [{ type: Number, min: 1, max: 12, validate: Number.isInteger }],
      default: [],
    },
    totalScore: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
      validate: Number.isInteger,
    },
    totalGamesPlayed: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
      validate: Number.isInteger,
    },
  },
  { timestamps: true },
)

export const PlayerProgress =
  mongoose.models.PlayerProgress ??
  mongoose.model('PlayerProgress', playerProgressSchema)
