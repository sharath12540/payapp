export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { verifyAuth } from '@/lib/auth';
import { prisma } from '@/lib/db';
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '');

export async function POST(req: NextRequest) {
  try {
    const auth = await verifyAuth(req);

    // require an amount
    const { amount } = await req.json();
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      return NextResponse.json({ error: 'Invalid amount' }, { status: 400 });
    }

    // Convert to smallest currency unit (paise)
    const unitAmount = Math.round(numericAmount * 100);

    // Optional: create a record in the DB to track pending topup (not charged yet)
    let userId: string | undefined = undefined;
    let createdOrderId: string | undefined = undefined;
    if (auth.userId) {
      userId = auth.userId;
      const createdOrder = await prisma.order.create({
        data: {
          amount: numericAmount,
          currency: 'INR',
          status: 'pending',
          type: 'topup',
          provider: 'stripe',
          description: 'Top-up via Stripe Checkout',
          senderId: auth.userId // sender is the user topping up (merchant-like)
        }
      });
      createdOrderId = createdOrder.id;
    }

    const successUrl = process.env.STRIPE_SUCCESS_URL || `${new URL(req.url).origin}/dashboard?topup=success`;
    const cancelUrl = process.env.STRIPE_CANCEL_URL || `${new URL(req.url).origin}/dashboard?topup=cancel`;

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'inr',
            product_data: { name: 'Wallet Top-up' },
            unit_amount: unitAmount
          },
          quantity: 1
        }
      ],
      mode: 'payment',
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        userId: userId || '',
        orderId: createdOrderId || ''
      }
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error('Error creating checkout session:', err);
    return NextResponse.json({ error: 'Failed to create checkout session' }, { status: 500 });
  }
}
