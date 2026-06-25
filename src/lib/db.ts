import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Database URL — use env var if available, otherwise use the hardcoded Neon URL
// This ensures the app ALWAYS connects to the database, even if Vercel env vars fail
const FALLBACK_DB_URL = 'postgresql://neondb_owner:npg_SJ4s0UBuAEpi@ep-crimson-shadow-ainlmwon-pooler.c-4.us-east-1.aws.neon.tech/neondb?sslmode=require'
const dbUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL || FALLBACK_DB_URL

// Set process.env.DATABASE_URL so Prisma's schema.prisma env() can find it
process.env.DATABASE_URL = dbUrl

export const db = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'production' ? ['error'] : ['query'],
  datasources: {
    db: {
      url: dbUrl,
    },
  },
})

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
