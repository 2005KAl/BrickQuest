import express from 'express'
import { healthRoutes } from './routes/healthRoutes.js'

export const app = express()

app.use(express.json())
app.use('/api', healthRoutes)
