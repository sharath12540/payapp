export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from 'next/server';
import * as crypto from 'crypto';
import { prisma } from '@/lib/db';

// Generate a 6-digit OTP
function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Hash OTP for storage (in production, use proper password hashing)
function hashOTP(otp: string): string {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { phone } = body;

    if (!phone) {
      return NextResponse.json(
        { error: 'Phone number is required' },
        { status: 400 }
      );
    }

    // Find or create user
    const user = await prisma.user.upsert({
      where: { phone },
      update: {},
      create: {
        phone,
        name: 'New User', // This should be set during registration
        walletBalance: 0
      }
    });

    // Generate new OTP
    const otp = generateOTP();
    const hashedOTP = hashOTP(otp);

    // Save OTP to database
    await prisma.oTP.create({
      data: {
        code: hashedOTP,
        type: 'phone_verify',
        expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
        userId: user.id
      }
    });

    // Send OTP via SMS
    const { formatOTPMessage, sendSMS } = await import('@/lib/sms');
    const smsResult = await sendSMS(phone, formatOTPMessage(otp));

    if (!smsResult.success) {
      return NextResponse.json(
        { error: 'Failed to send OTP via SMS' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: 'OTP sent successfully',
      userId: user.id
    });

  } catch (err) {
    console.error('Error sending OTP:', err);
    return NextResponse.json(
      { error: 'Failed to send OTP' },
      { status: 500 }
    );
  }
}