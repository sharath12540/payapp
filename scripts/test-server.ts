import express from 'express';
import { PrismaClient } from './app/generated/prisma';
import { sendSMS } from './lib/sms';
import crypto from 'crypto';

const app = express();
const prisma = new PrismaClient();
const port = 3002;

app.use(express.json());

function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function hashOTP(otp: string): string {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

app.post('/api/auth/otp/send', async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({ error: 'Phone number is required' });
    }

    // Find or create user
    const user = await prisma.user.upsert({
      where: { phone },
      update: {},
      create: {
        phone,
        name: 'New User',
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
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        userId: user.id
      }
    });

    // Send OTP via SMS
    const message = `Your PayApp verification code is: ${otp}. Valid for 10 minutes. DO NOT share with anyone.`;
    const smsResult = await sendSMS(phone, message);

    if (!smsResult.success) {
      return res.status(500).json({ error: 'Failed to send OTP via SMS' });
    }

    return res.json({ success: true });
  } catch (error) {
    console.error('Error in OTP send:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

app.listen(port, () => {
  console.log(`Test server running at http://localhost:${port}`);
});