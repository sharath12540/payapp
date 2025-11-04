import { NextRequest, NextResponse } from 'next/server';
import { Stripe } from 'stripe';
import { PrismaClient } from '@prisma/client';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '');
const prisma = new PrismaClient();

// Verify Stripe webhook signature
const verifyStripeWebhook = (req: NextRequest, body: string) => {
  const signature = req.headers.get('stripe-signature');
  try {
    if (!signature) throw new Error('No Stripe signature found');
    return stripe.webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET || '');
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err?.message || err);
    return null;
  }
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.text();
    const event = await verifyStripeWebhook(req, body);

    if (!event) {
      return NextResponse.json(
        { error: 'Invalid webhook signature' },
        { status: 400 }
      );
    }

    const session = event.data.object as Stripe.Checkout.Session;
    const orderId = session.metadata?.orderId;

    if (!orderId) {
      return NextResponse.json({ error: 'No order ID in session metadata' }, { status: 400 });
    }

    // Handle specific Stripe events
    switch (event.type) {
      case 'checkout.session.completed': {
        // Mark the order as paid
        const order = await prisma.order.findUnique({ where: { id: orderId } });
        if (order) {
          await prisma.order.update({ where: { id: orderId }, data: { status: 'paid' } });
          // If this was a topup, credit the user's wallet
          if (order.type === 'topup' && order.senderId) {
            await prisma.user.update({
              where: { id: order.senderId },
              data: { walletBalance: { increment: order.amount } }
            });
          }
        }
        break;
      }

      case 'charge.failed':
        await prisma.order.update({ where: { id: orderId }, data: { status: 'failed' } });
        break;

      case 'charge.refunded':
        await prisma.order.update({ where: { id: orderId }, data: { status: 'refunded' } });
        break;

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('Error processing webhook:', err);
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    );
  }
}