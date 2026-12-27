import { app } from './app.js'
import { connectDatabase } from './config/database.js'
import { config } from './config/env.js'

interface ErrorDetails {
  name?: unknown
  message?: unknown
  code?: unknown
  cause?: unknown
}

function isErrorDetails(value: unknown): value is ErrorDetails {
  return typeof value === 'object' && value !== null
}

function redactSensitiveText(value: unknown): string {
  let text = typeof value === 'string' ? value : String(value)
  if (config.jwtSecret) {
    text = text.split(config.jwtSecret).join('[redacted]')
  }
  return text
}

function describeError(error: unknown, depth = 0): Record<string, unknown> {
  if (!isErrorDetails(error)) {
    return {
      name: typeof error,
      message: redactSensitiveText(error),
    }
  }

  const summary: Record<string, unknown> = {
    name:
      typeof error.name === 'string'
        ? redactSensitiveText(error.name)
        : 'Error',
    message: redactSensitiveText(error.message ?? '[No error message]'),
  }

  if (typeof error.code === 'string' || typeof error.code === 'number') {
    summary.code = redactSensitiveText(error.code)
  }
  if (depth < 2 && error.cause !== undefined) {
    summary.cause = describeError(error.cause, depth + 1)
  }

  return summary
}

app.listen(config.port, () => {
  console.log(`API server listening on port ${config.port}`)
  void connectDatabase().then(
    () => console.log('SQLite database initialized and checked.'),
    (error: unknown) => {
      console.error(
        'SQLite database initialization failed.',
        JSON.stringify({ error: describeError(error) }),
      )
    },
  )
})
