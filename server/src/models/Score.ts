import mongoose, { Schema } from 'mongoose'

const scoreSchema = new Schema(
  {
    player: {
      type: Schema.Types.ObjectId,
      ref: 'Player',
      required: true,
      index: true,
    },
    sessionId: {
      type: String,
      required: true,
      unique: true,
    },
    levelNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
      validate: Number.isInteger,
    },
    score: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isInteger,
    },
    comboCount: { type: Number, min: 0, default: 0, validate: Number.isInteger },
    comboMultiplier: { type: Number, min: 1, max: 5, default: 1 },
    achievedAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true },
)

scoreSchema.index({ player: 1, achievedAt: -1 })
scoreSchema.index({ levelNumber: 1, score: -1 })

export const Score =
  mongoose.models.Score ?? mongoose.model('Score', scoreSchema)
