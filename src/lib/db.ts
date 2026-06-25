// CRITICAL: Set DATABASE_URL before importing Prisma
// Vercel sets env vars but Prisma's generated client reads schema.prisma's env() at init time
// This ensures the env var is available when PrismaClient initializes

// Read from multiple possible sources
const dbUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.PG_URL

if (dbUrl && !process.env.DATABASE_URL) {
  process.env.DATABASE_URL = dbUrl
}

if (!process.env.DATABASE_URL) {
  console.error('[db] FATAL: DATABASE_URL is not set in environment!')
}

// Now import Prisma
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'production' ? ['error'] : ['query'],
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
