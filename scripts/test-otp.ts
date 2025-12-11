import { PrismaClient } from '../app/generated/prisma';
import { sendSMS } from '../lib/sms';

const prisma = new PrismaClient();

async function testOTP() {
  const phone = '+919876543210';
  
  try {
    // Find or create user
    const user = await prisma.user.upsert({
      where: { phone },
      update: {},
      create: {
        phone,
        name: 'Test User',
        walletBalance: 0
      }
    });

    console.log('User:', user);

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Save OTP
    const otpRecord = await prisma.oTP.create({
      data: {
        code: otp, // In production this should be hashed
        type: 'phone_verify',
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        userId: user.id
      }
    });

    console.log('OTP Record:', otpRecord);

    // Send SMS
    const message = `Your ZapPay verification code is: ${otp}. Valid for 10 minutes. DO NOT share with anyone.`;
    const smsResult = await sendSMS(phone, message);
    
    console.log('SMS Result:', smsResult);

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testOTP().catch(console.error);