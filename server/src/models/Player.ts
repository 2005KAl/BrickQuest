import mongoose, { Schema } from 'mongoose'

const playerSchema = new Schema(
  {
    playerName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 60,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    externalAuthId: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
      maxlength: 200,
    },
  },
  { timestamps: true },
)

playerSchema.pre('validate', function () {
  if (!this.email && !this.externalAuthId) {
    this.invalidate(
      'externalAuthId',
      'An email or external authentication identifier is required.',
    )
  }
})

export const Player =
  mongoose.models.Player ?? mongoose.model('Player', playerSchema)
