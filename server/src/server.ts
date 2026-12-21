import { app } from './app.js'
import { connectDatabase } from './config/database.js'
import { config } from './config/env.js'

app.listen(config.port, () => {
  console.log(`API server listening on port ${config.port}`)

  if (!config.mongoUri) {
    console.error('MongoDB is not configured; persistence is unavailable.')
    return
  }

  void connectDatabase(config.mongoUri).catch(() => {
    console.error(
      'MongoDB connection failed; check MONGODB_URI and database availability.',
    )
  })
})
