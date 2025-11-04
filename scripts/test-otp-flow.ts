import { PrismaClient } from '../app/generated/prisma';
import { sendSMS, formatOTPMessage } from '../lib/sms';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function hashOTP(otp: string): string {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

async function run() {
  const phone = '+919876543210';
  try {
    // Upsert user
    const user = await prisma.user.upsert({
      where: { phone },
      update: {},
      create: {
        phone,
        name: 'Flow Test User',
        walletBalance: 0
      }
    });
    console.log('User id:', user.id);

    // Simulate send route: generate OTP, hash it, save, send SMS
    const otp = generateOTP();
    const hashed = hashOTP(otp);

    const otpRecord = await prisma.oTP.create({
      data: {
        code: hashed,
        type: 'phone_verify',
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        userId: user.id
      }
    });

    console.log('Generated OTP (plaintext, dev-only):', otp);

    const sms = await sendSMS(phone, formatOTPMessage(otp));
    console.log('SMS send result:', sms);

    // Now simulate verification: find OTP and compare
    const stored = await prisma.oTP.findFirst({
      where: { userId: user.id, verified: false, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' }
    });

    if (!stored) {
      console.error('No OTP record found');
      return;
    }

    const incomingOtp = otp; // using the same OTP we generated
    const incomingHashed = hashOTP(incomingOtp);

    if (incomingHashed !== stored.code) {
      console.error('Verification failed: hash mismatch');
    } else {
      console.log('Verification success: hashes match');

      // mark verified and create session similarly to verify route
      await prisma.$transaction([
        prisma.oTP.update({ where: { id: stored.id }, data: { verified: true } }),
        prisma.user.update({ where: { id: user.id }, data: { isVerified: true } }),
        prisma.session.create({ data: { token: crypto.createHash('sha256').update(incomingOtp + Date.now()).digest('hex'), userId: user.id, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) } })
      ]);

      console.log('User marked verified and session created.');
    }

  } catch (err) {
    console.error('Error in flow test:', err);
  } finally {
    await prisma.$disconnect();
  }
}

run();