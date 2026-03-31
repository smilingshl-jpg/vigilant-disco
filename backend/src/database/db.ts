// db.ts — Prisma ORM client (TypeScript)
//
// Exports a singleton Prisma client instance.
// Used by all model/service files instead of raw SQL.
//
// Usage: import { db } from '../database/db'
//        const user = await db.user.findUnique({ where: { email } })
//
// Schema defined in: prisma/schema.prisma (root of backend/)
// Run migrations with: npx prisma migrate dev
//
// Falls back to direct pg pool for raw SQL queries (e.g. vector search).

import { PrismaClient } from '@prisma/client'

const globalForPrisma = global as unknown as { prisma: PrismaClient }

export const db = globalForPrisma.prisma ?? new PrismaClient({ log: ['error'] })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
