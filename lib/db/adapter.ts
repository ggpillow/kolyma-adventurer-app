import { PrismaPg } from '@prisma/adapter-pg'

const MAX_CONNECTIONS = 10
const IDLE_TIMEOUT_MS = 30_000
const CONNECTION_TIMEOUT_MS = 10_000

export function createPrismaAdapter(connectionString: string) {
  if (!connectionString) {
    throw new Error('DATABASE_URL не задан')
  }

  return new PrismaPg({
    connectionString,
    max: MAX_CONNECTIONS,
    idleTimeoutMillis: IDLE_TIMEOUT_MS,
    connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
  })
}
