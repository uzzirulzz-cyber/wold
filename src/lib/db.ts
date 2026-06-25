// CRITICAL: Ensure DATABASE_URL is set before Prisma initializes
// On Vercel, the env var IS set but Prisma's generated client sometimes can't find it.
// We explicitly pass it via datasources.

import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Get the database URL from multiple possible env var names
const dbUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.PG_URL || ''

if (!dbUrl) {
  console.error('[db] FATAL: No DATABASE_URL found in environment!')
}

// Create PrismaClient with explicit datasource URL
// This bypasses Prisma's env() lookup in schema.prisma
const prismaOptions: any = {
  log: process.env.NODE_ENV === 'production' ? ['error'] : ['query'],
}

// Only set datasources if we have a URL (avoids crash if env is missing during build)
if (dbUrl) {
  prismaOptions.datasources = {
    db: {
      url: dbUrl,
    },
  }
}

export const db = globalForPrisma.prisma ?? new PrismaClient(prismaOptions)

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
