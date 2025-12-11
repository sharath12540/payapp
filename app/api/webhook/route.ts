export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import Stripe from 'stripe';
import { prisma } from '@/lib/db';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '');
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';

export async function POST(req: NextRequest) {
  try {
    const body = await req.text();
    const headersList = await headers();
    const signature = headersList.get('stripe-signature');

    if (!signature) {
      console.error('[Webhook] Missing stripe-signature header');
      return NextResponse.json(
        { error: 'Missing stripe-signature header' },
        { status: 400 }
      );
    }

    // Verify webhook signature
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (err) {
      const error = err as Error;
      console.error('[Webhook] Signature verification failed:', error.message);
      return NextResponse.json(
        { error: `Webhook signature verification failed: ${error.message}` },
        { status: 400 }
      );
    }

    console.log(`[Webhook] Received event: ${event.type}`);

    // Handle different event types
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        await handleCheckoutSessionCompleted(session);
        break;
      }

      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        await handlePaymentIntentSucceeded(paymentIntent);
        break;
      }

      case 'payment_intent.payment_failed': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        await handlePaymentIntentFailed(paymentIntent);
        break;
      }

      case 'charge.refunded': {
        const charge = event.data.object as Stripe.Charge;
        await handleChargeRefunded(charge);
        break;
      }

      default:
        console.log(`[Webhook] Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('[Webhook] Error processing webhook:', err);
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    );
  }
}

async function handleCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
  try {
    const orderId = session.metadata?.orderId;
    
    if (!orderId) {
      console.error('[Webhook] No orderId in session metadata');
      return;
    }

    // Update order status to paid
    const order = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: 'paid',
        extId: session.id
      }
    });

    // If it's a topup, update user's wallet balance
    if (order.type === 'topup' && order.senderId) {
      await prisma.user.update({
        where: { id: order.senderId },
        data: {
          walletBalance: {
            increment: order.amount
          }
        }
      });
      console.log(`[Webhook] Wallet topped up for user ${order.senderId} with ₹${order.amount}`);
    }

    console.log(`[Webhook] Order ${orderId} marked as paid`);
  } catch (error) {
    console.error('[Webhook] Error handling checkout.session.completed:', error);
    throw error;
  }
}

async function handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  try {
    const orderId = paymentIntent.metadata?.orderId;
    
    if (!orderId) {
      console.error('[Webhook] No orderId in payment intent metadata');
      return;
    }

    // Update order status
    const order = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: 'paid',
        extId: paymentIntent.id
      }
    });

    // If it's a topup, update user's wallet balance
    if (order.type === 'topup' && order.senderId) {
      await prisma.user.update({
        where: { id: order.senderId },
        data: {
          walletBalance: {
            increment: order.amount
          }
        }
      });
      console.log(`[Webhook] Wallet topped up for user ${order.senderId} with ₹${order.amount}`);
    }

    console.log(`[Webhook] Payment intent succeeded for order ${orderId}`);
  } catch (error) {
    console.error('[Webhook] Error handling payment_intent.succeeded:', error);
    throw error;
  }
}

async function handlePaymentIntentFailed(paymentIntent: Stripe.PaymentIntent) {
  try {
    const orderId = paymentIntent.metadata?.orderId;
    
    if (!orderId) {
      console.error('[Webhook] No orderId in payment intent metadata');
      return;
    }

    // Update order status to failed
    await prisma.order.update({
      where: { id: orderId },
      data: {
        status: 'failed',
        extId: paymentIntent.id
      }
    });

    console.log(`[Webhook] Payment intent failed for order ${orderId}`);
  } catch (error) {
    console.error('[Webhook] Error handling payment_intent.payment_failed:', error);
    throw error;
  }
}

async function handleChargeRefunded(charge: Stripe.Charge) {
  try {
    const paymentIntentId = charge.payment_intent as string;
    
    // Find order by extId (payment intent ID)
    const order = await prisma.order.findFirst({
      where: { extId: paymentIntentId }
    });

    if (!order) {
      console.error(`[Webhook] No order found for payment intent ${paymentIntentId}`);
      return;
    }

    // Update order status to refunded
    await prisma.order.update({
      where: { id: order.id },
      data: { status: 'refunded' }
    });

    // If it was a topup, deduct from user's wallet
    if (order.type === 'topup' && order.senderId) {
      const user = await prisma.user.findUnique({
        where: { id: order.senderId }
      });

      if (user && user.walletBalance.gte(order.amount)) {
        await prisma.user.update({
          where: { id: order.senderId },
          data: {
            walletBalance: {
              decrement: order.amount
            }
          }
        });
        console.log(`[Webhook] Refund processed for user ${order.senderId}, deducted ₹${order.amount}`);
      }
    }

    console.log(`[Webhook] Charge refunded for order ${order.id}`);
  } catch (error) {
    console.error('[Webhook] Error handling charge.refunded:', error);
    throw error;
  }
}
