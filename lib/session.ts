import { randomBytes, createHash } from 'crypto';
import { NextRequest } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Constants
const SESSION_DURATION = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
const MAX_SESSIONS_PER_USER = 5;

export async function createSession(userId: string, request: NextRequest): Promise<string> {
  try {
    // Get device info
    const forwardedFor = request.headers.get('x-forwarded-for');
    const ip = forwardedFor ? forwardedFor.split(',')[0].trim() : 'unknown';
    const userAgent = request.headers.get('user-agent') ?? 'unknown';
    const platform = getPlatformFromUserAgent(userAgent);

    // Generate session token
    const sessionToken = randomBytes(32).toString('hex');
    const tokenHash = hashToken(sessionToken);

    // Check for existing sessions
    const existingSessions = await prisma.session.count({
      where: { userId }
    });

    if (existingSessions >= MAX_SESSIONS_PER_USER) {
      // Remove oldest session if limit reached
      await prisma.session.deleteMany({
        where: { userId },
        orderBy: { lastActive: 'asc' },
        take: 1
      });
    }

    // Store session
    await prisma.session.create({
      data: {
        token: tokenHash,
        userId,
        ip,
        userAgent,
        platform,
        expiresAt: new Date(Date.now() + SESSION_DURATION)
      }
    });

    return sessionToken;
  } catch (error) {
    console.error('[Session Creation Error]:', error);
    throw new Error('Failed to create session');
  }
}

export async function validateSession(request: NextRequest): Promise<string | null> {
  try {
    // Get token from Authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.slice(7);
    const tokenHash = hashToken(token);

    // Verify session exists and is valid
    const session = await prisma.session.findFirst({
      where: {
        token: tokenHash,
        expiresAt: { gt: new Date() }
      }
    });

    if (!session) {
      return null;
    }

    // Check for device fingerprint mismatch
    const forwardedFor = request.headers.get('x-forwarded-for');
    const currentIp = forwardedFor ? forwardedFor.split(',')[0].trim() : 'unknown';
    const currentUserAgent = request.headers.get('user-agent') ?? 'unknown';

    if (session.ip !== currentIp || session.userAgent !== currentUserAgent) {
      // Log suspicious activity
      await prisma.session.update({
        where: { id: session.id },
        data: {
          suspicious: true,
          suspiciousReason: 'Device fingerprint mismatch'
        }
      });
      return null;
    }

    // Update last active timestamp
    await prisma.session.update({
      where: { id: session.id },
      data: { lastActive: new Date() }
    });

    return session.userId;
  } catch (error) {
    console.error('[Session Validation Error]:', error);
    return null;
  }
}

export async function revokeSession(token: string): Promise<boolean> {
  try {
    const tokenHash = hashToken(token);
    await prisma.session.deleteMany({
      where: { token: tokenHash }
    });
    return true;
  } catch {
    return false;
  }
}

export async function revokeAllSessions(userId: string, exceptToken?: string): Promise<boolean> {
  try {
    await prisma.session.deleteMany({
      where: {
        userId,
        ...(exceptToken && { token: { not: hashToken(exceptToken) } })
      }
    });
    return true;
  } catch {
    return false;
  }
}

// Helper functions
function getPlatformFromUserAgent(userAgent: string): string {
  if (/windows/i.test(userAgent)) return 'Windows';
  if (/macintosh|mac os/i.test(userAgent)) return 'MacOS';
  if (/linux/i.test(userAgent)) return 'Linux';
  if (/android/i.test(userAgent)) return 'Android';
  if (/iphone|ipad|ipod/i.test(userAgent)) return 'iOS';
  return 'Unknown';
}

function hashToken(token: string): string {
  return createHash('sha256')
    .update(token + process.env.SESSION_SECRET)
    .digest('hex');
}