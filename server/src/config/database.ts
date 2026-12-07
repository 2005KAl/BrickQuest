import mongoose from 'mongoose'

export async function connectDatabase(uri: string): Promise<void> {
  if (!uri.trim()) {
    throw new Error('A MongoDB connection URI is required.')
  }

  await mongoose.connect(uri)
}
