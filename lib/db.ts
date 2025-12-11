import { PrismaClient } from '@prisma/client';
import '../lib/env'; // Validate env vars on import

declare global {
  var __prisma: PrismaClient | undefined;
}

let prismaInstance: PrismaClient | undefined;

try {
  prismaInstance = global.__prisma ?? new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

  if (process.env.NODE_ENV !== 'production') {
    global.__prisma = prismaInstance;
  }
} catch (error) {
  console.warn('Warning: Prisma Client could not be initialized:', error);
  // Fallback to undefined - will fail at runtime if actually used
}

export const prisma = prismaInstance as PrismaClient;
