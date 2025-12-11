'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import styles from './auth.module.css';
import React, { Suspense } from 'react';

interface Transaction {
  id: string;
  amount: number;
  description: string;
  createdAt: string;
  type: string;
  status: string;
  sender: {
    name: string;
    phone: string;
  };
  receiver: {
    name: string;
    phone: string;
  };
}

interface TransactionResponse {
  transactions: Transaction[];
  total: number;
  currentBalance: number;
  pagination: {
    offset: number;
    limit: number;
    hasMore: boolean;
  };
}

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [recipientId, setRecipientId] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [topupAmount, setTopupAmount] = useState('');
  const [topupStatus, setTopupStatus] = useState<null | 'success' | 'cancel'>(null);
  const [showCardForm, setShowCardForm] = useState(false);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  const fetchTransactions = useCallback(async () => {
    try {
      const res = await fetch(`/api/transactions?offset=${offset}&limit=10`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (!res.ok) {
        throw new Error('Failed to fetch transactions');
      }

      const data: TransactionResponse = await res.json();
      setTransactions(prev => offset === 0 ? data.transactions : [...prev, ...data.transactions]);
      setBalance(data.currentBalance);
      setHasMore(data.pagination.hasMore);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error fetching transactions');
    }
  }, [offset]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/auth');
      return;
    }
    fetchTransactions();
    // Detect Stripe Checkout redirect
    try {
      const params = new URLSearchParams(window.location.search);
      const t = params.get('topup');
      if (t === 'success') {
        setTopupStatus('success');
        // Refresh transactions/balance once
        fetchTransactions();
        // Remove query param from URL
        router.replace('/dashboard');
      } else if (t === 'cancel') {
        setTopupStatus('cancel');
        router.replace('/dashboard');
      }
    } catch {
      // ignore in non-browser environments
    }
  }, [offset, fetchTransactions, router]);

  // Wrap fetchTransactions with useCallback so it can be safely used in effects
  

  const handleTopUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/checkout/card/session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ amount: parseFloat(topupAmount) })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create checkout session');

      // Redirect to Stripe Checkout
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Top-up failed');
    } finally {
      setLoading(false);
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/transfer/quick', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          recipientIdentifier: recipientId,
          amount: parseFloat(amount),
          description
        })
      });

      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Transfer failed');
      }

      // Reset form
      setRecipientId('');
      setAmount('');
      setDescription('');
      
      // Refresh transactions
      setOffset(0);
      fetchTransactions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transfer failed');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    router.push('/auth');
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1>Dashboard</h1>
        <button onClick={handleLogout} className={styles.logoutBtn}>Logout</button>
      </header>

      <div className={styles.balance}>
        <h2>Your Balance</h2>
        <p className={styles.amount}>₹{balance.toFixed(2)}</p>
      </div>

      {topupStatus === 'success' && (
        <div className={styles.success} style={{ margin: '16px 0', padding: '12px', borderRadius: 8, background: '#ecfdf5', color: '#065f46' }}>
          Top-up successful — your balance will reflect shortly. If it doesn&apos;t, wait a few seconds and refresh.
        </div>
      )}

      {topupStatus === 'cancel' && (
        <div className={styles.error} style={{ margin: '16px 0' }}>
          Top-up was cancelled.
        </div>
      )}

      <div className={styles.transferSection}>
        <h2>Top-up Wallet (Card)</h2>
        <p>Add money to your wallet using a credit/debit card via Stripe Checkout.</p>
        {error && <div className={styles.error}>{error}</div>}
  <form onSubmit={handleTopUp} className={styles.transferForm}>
          <div className={styles.inputGroup}>
            <label htmlFor="topup">Amount (₹)</label>
            <input
              id="topup"
              type="number"
              value={topupAmount}
              onChange={(e) => setTopupAmount(e.target.value)}
              placeholder="Enter amount"
              min="1"
              step="0.01"
              required
            />
          </div>
          <button type="submit" disabled={loading}>{loading ? 'Redirecting...' : 'Top up with Card'}</button>
        </form>

        <div style={{ marginTop: 12 }}>
          <button type="button" onClick={() => setShowCardForm(s => !s)} className={styles.secondary}>
            {showCardForm ? 'Hide In-app Card Form' : 'Use In-app Card Form'}
          </button>
        </div>

        {showCardForm && topupAmount && (
          <div style={{ marginTop: 16 }}>
            {/* Dynamically import the TopUpCardForm to avoid SSR issues */}
            <DynamicTopUpCardForm amount={parseFloat(topupAmount || '0')} onSuccess={() => { setShowCardForm(false); setTopupStatus('success'); fetchTransactions(); }} />
          </div>
        )}

        <hr style={{ margin: '24px 0' }} />

        <h2>Quick Transfer</h2>
        {error && <div className={styles.error}>{error}</div>}
        
        <form onSubmit={handleTransfer} className={styles.transferForm}>
          <div className={styles.inputGroup}>
            <label htmlFor="recipient">Phone Number or UPI ID</label>
            <input
              id="recipient"
              type="text"
              value={recipientId}
              onChange={(e) => setRecipientId(e.target.value)}
              placeholder="Enter recipient's phone or UPI ID"
              required
            />
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="amount">Amount (₹)</label>
            <input
              id="amount"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount"
              min="1"
              step="0.01"
              required
            />
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="description">Description (optional)</label>
            <input
              id="description"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What's this for?"
            />
          </div>

          <button type="submit" disabled={loading}>
            {loading ? 'Processing...' : 'Send Money'}
          </button>
        </form>
      </div>

      <div className={styles.transactions}>
        <h2>Recent Transactions</h2>
        
        {transactions.length === 0 ? (
          <p className={styles.noTransactions}>No transactions yet</p>
        ) : (
          <>
            <div className={styles.transactionList}>
              {transactions.map(tx => (
                <div key={tx.id} className={styles.transaction}>
                  <div className={styles.txInfo}>
                    <p className={styles.txDescription}>
                      {tx.description || `Transfer to ${tx.receiver.phone}`}
                    </p>
                    <p className={styles.txDate}>
                      {new Date(tx.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <p className={styles.txAmount}>
                    {tx.sender.phone === localStorage.getItem('userPhone') ? '-' : '+'}
                    ₹{tx.amount.toFixed(2)}
                  </p>
                </div>
              ))}
            </div>
            
            {hasMore && (
              <button
                onClick={() => setOffset(prev => prev + 10)}
                className={styles.loadMore}
              >
                Load More
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// Dynamic loader component placed at the bottom to keep DashboardPage focused.
function DynamicTopUpCardForm({ amount, onSuccess }: { amount: number; onSuccess: () => void }) {
  const Lazy = React.lazy(() => import('../dashboard/TopUpCardForm'));
  return (
    <Suspense fallback={<div>Loading payment form…</div>}>
    <Lazy amount={amount} onSuccess={onSuccess} />
    </Suspense>
  );
}