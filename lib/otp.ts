import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
import { createHash, randomBytes } from 'crypto';

// Constants for OTP configuration
const OTP_LENGTH = 6;
const OTP_EXPIRY_MINUTES = 5;
const MAX_OTP_ATTEMPTS = 3;
const LOCKOUT_DURATION_MINUTES = 30;
const BACKOFF_MULTIPLIER = 2;

interface GenerateOTPResult {
  success: boolean;
  otp?: string;
  error?: string;
  lockoutMinutes?: number;
}

export async function generateOTP(userId: string, type: string): Promise<GenerateOTPResult> {
  try {
    // Check for existing attempts and lockout
    const recentOtps = await prisma.oTP.findMany({
      where: {
        userId,
        type,
        createdAt: {
          gt: new Date(Date.now() - LOCKOUT_DURATION_MINUTES * 60 * 1000)
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 1
    });

    const lastOtp = recentOtps[0];

    if (lastOtp && !lastOtp.verified && lastOtp.attempts >= MAX_OTP_ATTEMPTS) {
      const lockoutEnd = new Date(lastOtp.createdAt.getTime() + LOCKOUT_DURATION_MINUTES * 60 * 1000);
      const remainingMinutes = Math.ceil((lockoutEnd.getTime() - Date.now()) / (60 * 1000));

      if (remainingMinutes > 0) {
        return {
          success: false,
          error: 'Too many attempts',
          lockoutMinutes: remainingMinutes
        };
      }
    }

    // Generate new OTP
    const otp = randomBytes(3).toString('hex').toUpperCase().slice(0, OTP_LENGTH);
    
    // Hash OTP for storage
    const hashedOtp = createHash('sha256')
      .update(otp + process.env.OTP_SECRET)
      .digest('hex');

    // Calculate expiry with exponential backoff
    const backoffMinutes = lastOtp && !lastOtp.verified
      ? Math.min(LOCKOUT_DURATION_MINUTES, OTP_EXPIRY_MINUTES * Math.pow(BACKOFF_MULTIPLIER, lastOtp.attempts))
      : OTP_EXPIRY_MINUTES;

    // Store hashed OTP
    await prisma.oTP.create({
      data: {
        userId,
        type,
        code: hashedOtp,
        attempts: 0,
        expiresAt: new Date(Date.now() + backoffMinutes * 60 * 1000)
      }
    });

    return { success: true, otp };
  } catch (error) {
    console.error('[OTP Generation Error]:', error);
    return { success: false, error: 'Failed to generate OTP' };
  }
}

export async function verifyOTP(userId: string, type: string, code: string): Promise<boolean> {
  try {
    // Find latest unverified OTP
    const otp = await prisma.oTP.findFirst({
      where: {
        userId,
        type,
        verified: false,
        expiresAt: { gt: new Date() }
      },
      orderBy: { createdAt: 'desc' }
    });

    if (!otp) {
      return false;
    }

    // Check attempts
    if (otp.attempts >= MAX_OTP_ATTEMPTS) {
      return false;
    }

    // Hash provided OTP
    const hashedCode = createHash('sha256')
      .update(code + process.env.OTP_SECRET)
      .digest('hex');

    // Increment attempt counter
    await prisma.oTP.update({
      where: { id: otp.id },
      data: { attempts: { increment: 1 } }
    });

    // Verify OTP
    if (otp.code === hashedCode) {
      await prisma.oTP.update({
        where: { id: otp.id },
        data: { verified: true }
      });
      return true;
    }

    return false;
  } catch (error) {
    console.error('[OTP Verification Error]:', error);
    return false;
  }
}