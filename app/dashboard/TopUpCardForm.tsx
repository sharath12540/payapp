"use client";

import React, { useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '');

function InnerForm({ amount, onSuccess }: { amount: number; onSuccess: () => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!stripe || !elements) return;
    setLoading(true);

    try {
      const res = await fetch('/api/checkout/card/payment-intent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ amount })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create payment intent');

      const clientSecret = data.clientSecret;
      const elementsObj = elements as unknown as { getElement: (el: unknown) => unknown };
      const stripeObj = stripe as unknown as {
        confirmCardPayment: (
          clientSecret: string,
          opts: { payment_method: { card: unknown } }
        ) => Promise<{ error?: { message?: string }; paymentIntent?: { status?: string } }>;
      };

      const card = elementsObj.getElement(CardElement);
      if (!card) throw new Error('Card element not found');

      const result = await stripeObj.confirmCardPayment(clientSecret, {
        payment_method: { card }
      });

      if (result.error) {
        throw new Error(result.error.message || 'Payment failed');
      }

      if (result.paymentIntent && result.paymentIntent.status === 'succeeded') {
        onSuccess();
      } else {
        throw new Error('Payment did not succeed');
      }
    } catch (err: unknown) {
      const message = err && typeof err === 'object' && 'message' in err && typeof (err as Record<string, unknown>).message === 'string'
        ? (err as Record<string, unknown>).message as string
        : 'Payment failed';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ padding: 12, border: '1px solid #ddd', borderRadius: 8 }}>
        <CardElement />
      </div>
      {error && <div style={{ color: 'red' }}>{error}</div>}
      <button type="submit" disabled={!stripe || loading}>
        {loading ? 'Processing…' : `Pay ₹${amount.toFixed(2)}`}
      </button>
    </form>
  );
}

export default function TopUpCardForm({ amount, onSuccess }: { amount: number; onSuccess: () => void }) {
  return (
    <Elements stripe={stripePromise}>
      <InnerForm amount={amount} onSuccess={onSuccess} />
    </Elements>
  );
}
