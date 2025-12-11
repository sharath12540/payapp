export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { validateApiRequest } from '@/lib/api';
import { checkDailyLimit } from '@/lib/limits';
import { z } from 'zod';
import { prisma } from '@/lib/db';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '');

const paymentSchema = z.object({
  amount: z.number()
    .positive('Amount must be positive')
    .max(100000, 'Amount cannot exceed ₹1,00,000')
});

export async function POST(req: NextRequest) {
  try {
    // Validate request
    const validation = await validateApiRequest(req, paymentSchema, { requireAuth: true });
    if (!validation.success) {
      return validation.response;
    }

    const { amount } = validation.data;
    const userId = validation.userId!;

    // Check daily limit
    const limitCheck = await checkDailyLimit(userId, amount);
    if (!limitCheck.allowed) {
      return NextResponse.json(
        { error: limitCheck.error },
        { status: 400 }
      );
    }

    const unitAmount = Math.round(amount * 100); // paise

    // Create a pending order in DB so we can reconcile later
    const order = await prisma.order.create({
      data: {
        amount,
        currency: 'INR',
        status: 'pending',
        type: 'topup',
        provider: 'stripe',
        description: 'Top-up via PaymentIntent',
        senderId: userId
      }
    });

    const paymentIntent = await stripe.paymentIntents.create({
      amount: unitAmount,
      currency: 'inr',
      metadata: { orderId: order.id, userId },
      automatic_payment_methods: { enabled: true }
    });

    return NextResponse.json({ clientSecret: paymentIntent.client_secret, orderId: order.id });
  } catch (err) {
    console.error('Error creating payment intent:', err);
    return NextResponse.json({ error: 'Failed to create payment intent' }, { status: 500 });
  }
}
