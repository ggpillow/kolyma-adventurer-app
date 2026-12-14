import { PrismaPg } from '@prisma/adapter-pg'

export function createPrismaAdapter(connectionString: string) {
  return new PrismaPg({
    connectionString,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  })
}
