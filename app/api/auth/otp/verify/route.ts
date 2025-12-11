export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from 'next/server';
import * as crypto from 'crypto';
import * as jwt from 'jsonwebtoken';
import { prisma } from '@/lib/db';
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Hash OTP for verification
function hashOTP(otp: string): string {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, otp } = body;

    if (!userId || !otp) {
      return NextResponse.json(
        { error: 'User ID and OTP are required' },
        { status: 400 }
      );
    }

    // Find the latest unverified OTP for this user
    const otpRecord = await prisma.oTP.findFirst({
      where: {
        userId,
        verified: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' }
    });

    if (!otpRecord) {
      return NextResponse.json(
        { error: 'OTP expired or not found' },
        { status: 400 }
      );
    }

    // Check attempts
    if (otpRecord.attempts >= 3) {
      return NextResponse.json(
        { error: 'Too many attempts. Request a new OTP.' },
        { status: 400 }
      );
    }

    // Verify OTP
    const hashedOTP = hashOTP(otp);
    if (hashedOTP !== otpRecord.code) {
      // Increment attempts
      await prisma.oTP.update({
        where: { id: otpRecord.id },
        data: { attempts: { increment: 1 } }
      });

      return NextResponse.json(
        { error: 'Invalid OTP' },
        { status: 400 }
      );
    }

    // OTP is valid - update records
    await prisma.$transaction([
      // Mark OTP as verified
      prisma.oTP.update({
        where: { id: otpRecord.id },
        data: { verified: true }
      }),
      // Mark user as verified
      prisma.user.update({
        where: { id: userId },
        data: { isVerified: true }
      })
    ]);

    // Generate JWT token
    const token = jwt.sign(
      { userId, verified: true },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Store session
    await prisma.session.create({
      data: {
        token: crypto.createHash('sha256').update(token).digest('hex'),
        userId,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
      }
    });

    return NextResponse.json({
      message: 'Phone verified successfully',
      token
    });

  } catch (err) {
    console.error('Error verifying OTP:', err);
    return NextResponse.json(
      { error: 'Verification failed' },
      { status: 500 }
    );
  }
}