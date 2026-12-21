import mongoose from 'mongoose'

mongoose.connection.on('disconnected', () => {
  console.error('MongoDB connection was lost.')
})
mongoose.connection.on('reconnected', () => {
  console.log('MongoDB connection re-established.')
})
mongoose.connection.on('error', () => {
  console.error('MongoDB reported a connection error.')
})

export async function connectDatabase(uri: string): Promise<void> {
  if (!uri.trim()) {
    throw new Error('A MongoDB connection URI is required.')
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })
  console.log('MongoDB connection established.')
}

export function getDatabaseStatus() {
  switch (mongoose.connection.readyState) {
    case 1:
      return 'connected'
    case 2:
      return 'connecting'
    default:
      return 'disconnected'
  }
}
