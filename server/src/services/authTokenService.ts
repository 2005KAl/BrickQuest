import { jwtVerify, SignJWT } from 'jose'
import { config } from '../config/env.js'

const JWT_ISSUER = 'brick-breaker-quest'
const JWT_AUDIENCE = 'brick-breaker-quest-api'
const JWT_ALGORITHM = 'HS256'
const secret = new TextEncoder().encode(config.jwtSecret)

export function createPlayerToken(subject: string): Promise<string> {
  const expiresAt = Math.floor(Date.now() / 1000) + config.jwtExpiresInSeconds
  return new SignJWT({})
    .setProtectedHeader({ alg: JWT_ALGORITHM, typ: 'JWT' })
    .setSubject(subject)
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(secret)
}

export async function verifyPlayerToken(token: string): Promise<string> {
  const { payload } = await jwtVerify(token, secret, {
    algorithms: [JWT_ALGORITHM],
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  })

  if (!payload.sub) {
    throw new Error('Token subject is missing.')
  }

  return payload.sub
}
