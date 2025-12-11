export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from 'next/server';
import { validateApiRequest } from '@/lib/api';
import { checkDailyLimit } from '@/lib/limits';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { PrismaClient } from '@prisma/client';

const transferSchema = z.object({
  fromPhone: z.string().min(1, 'Sender phone is required'),
  toPhone: z.string().min(1, 'Receiver phone is required'),
  amount: z.number().positive('Amount must be positive').max(100000, 'Amount cannot exceed ₹1,00,000'),
  description: z.string().optional(),
  upiPin: z.string().min(1, 'UPI PIN is required')
});

export async function POST(req: NextRequest) {
  try {
    // Validate request
    const validation = await validateApiRequest(req, transferSchema, { requireAuth: true });
    if (!validation.success) {
      return validation.response;
    }

    const { fromPhone, toPhone, amount, description } = validation.data;
    const userId = validation.userId!;

    // Find sender and receiver
    const [sender, receiver] = await Promise.all([
      prisma.user.findUnique({ where: { phone: fromPhone } }),
      prisma.user.findUnique({ where: { phone: toPhone } })
    ]);

    if (!sender || !receiver) {
      return NextResponse.json(
        { error: 'Sender or receiver not found' },
        { status: 404 }
      );
    }

    // Verify sender is the authenticated user
    if (sender.id !== userId) {
      return NextResponse.json(
        { error: 'Unauthorized transfer attempt' },
        { status: 403 }
      );
    }

    // Check daily limit
    const limitCheck = await checkDailyLimit(userId, amount);
    if (!limitCheck.allowed) {
      return NextResponse.json(
        { error: limitCheck.error },
        { status: 400 }
      );
    }

    // Check sender's wallet balance
    if (sender.walletBalance.lt(amount)) {
      return NextResponse.json(
        { error: 'Insufficient balance' },
        { status: 400 }
      );
    }

    // Perform transfer in a transaction
    const transfer = await prisma.$transaction(async (tx: PrismaClient) => {
      // Create the order
      const order = await tx.order.create({
        data: {
          amount,
          currency: 'INR',
          status: 'processing',
          provider: 'wallet',
          type: 'transfer',
          description,
          senderId: sender.id,
          receiverId: receiver.id
        }
      });

      // Update sender's wallet
      await tx.user.update({
        where: { id: sender.id },
        data: {
          walletBalance: { decrement: amount }
        }
      });

      // Update receiver's wallet
      await tx.user.update({
        where: { id: receiver.id },
        data: {
          walletBalance: { increment: amount }
        }
      });

      // Mark order as paid
      return await tx.order.update({
        where: { id: order.id },
        data: { status: 'paid' }
      });
    });

    return NextResponse.json({
      success: true,
      message: 'Transfer successful',
      transfer
    });

  } catch (err) {
    console.error('Transfer error:', err);
    return NextResponse.json(
      { error: 'Transfer failed' },
      { status: 500 }
    );
  }
}