import { existsSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import { config as loadDotenv, parse } from 'dotenv'

loadDotenv({ quiet: true })

const workspaceServerEnv = resolve(process.cwd(), '..', '..', 'server', '.env')
if (existsSync(workspaceServerEnv)) {
  const workspaceConfig = parse(readFileSync(workspaceServerEnv))
  for (const key of [
    'PORT',
    'DATA_DIR',
    'JWT_SECRET',
    'JWT_EXPIRES_IN_SECONDS',
    'CLIENT_ORIGIN',
    'NODE_ENV',
  ]) {
    if (!process.env[key]?.trim() && workspaceConfig[key]?.trim()) {
      process.env[key] = workspaceConfig[key]
    }
  }
}

export function resolveDataDirectory(
  configuredDataDirectory: string | undefined,
  environment: string,
  workingDirectory = process.cwd(),
  temporaryDirectory = tmpdir(),
): string {
  const configuredDirectory = configuredDataDirectory?.trim()
  if (
    environment === 'production' &&
    (!configuredDirectory || !isAbsolute(configuredDirectory))
  ) {
    throw new Error(
      'DATA_DIR must be an absolute path on a persistent mounted directory in production.',
    )
  }

  const dataDirectory = resolve(configuredDirectory || 'data')
  const renderFreeTemporaryDirectory = resolve('/tmp/brickquest')
  if (
    environment === 'production' &&
    (isWithinDirectory(workingDirectory, dataDirectory) ||
      (isWithinDirectory(temporaryDirectory, dataDirectory) &&
        dataDirectory !== renderFreeTemporaryDirectory))
  ) {
    throw new Error(
      'DATA_DIR must be outside the deployment directory and OS temporary directory in production, except for the explicit Render Free test path /tmp/brickquest.',
    )
  }

  return dataDirectory
}

const port = Number(process.env.PORT ?? 3000)
const nodeEnv = process.env.NODE_ENV?.trim() || 'development'
const configuredDataDirectory = process.env.DATA_DIR?.trim()
const jwtSecret = process.env.JWT_SECRET?.trim()
const jwtExpiresInSeconds = Number(
  process.env.JWT_EXPIRES_IN_SECONDS ?? 2592000,
)
const clientOriginInput =
  process.env.CLIENT_ORIGIN?.trim() || 'http://localhost:5173'

function isWithinDirectory(directory: string, candidate: string): boolean {
  const relativePath = relative(resolve(directory), resolve(candidate))
  return (
    relativePath === '' ||
    (relativePath !== '..' &&
      !relativePath.startsWith(`..${sep}`) &&
      !isAbsolute(relativePath))
  )
}

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.')
}

if (
  !jwtSecret ||
  Buffer.byteLength(jwtSecret, 'utf8') < 32 ||
  /^(replace|change|your[-_ ]?secret|placeholder)/i.test(jwtSecret)
) {
  throw new Error(
    'JWT_SECRET must be a non-placeholder value containing at least 32 bytes.',
  )
}

if (
  !Number.isInteger(jwtExpiresInSeconds) ||
  jwtExpiresInSeconds < 300 ||
  jwtExpiresInSeconds > 2592000
) {
  throw new Error('JWT_EXPIRES_IN_SECONDS must be between 300 and 2592000.')
}

let clientOrigin: URL
try {
  clientOrigin = new URL(clientOriginInput)
} catch {
  throw new Error('CLIENT_ORIGIN must be a valid origin URL.')
}

if (
  clientOrigin.origin !== clientOriginInput.replace(/\/$/, '') ||
  (clientOrigin.protocol !== 'http:' && clientOrigin.protocol !== 'https:')
) {
  throw new Error('CLIENT_ORIGIN must contain only an HTTP or HTTPS origin.')
}

export const config = {
  port,
  dataDirectory: resolveDataDirectory(configuredDataDirectory, nodeEnv),
  nodeEnv,
  jwtSecret,
  jwtExpiresInSeconds,
  clientOrigin: clientOrigin.origin,
  authCookieName: 'brickquest_auth',
}
