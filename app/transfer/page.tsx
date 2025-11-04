'use client';

import { useState } from 'react';
import styles from './transfer.module.css';

export default function TransferPage() {
  const [recipientId, setRecipientId] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch('/api/transfer/quick', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientIdentifier: recipientId, // Phone or UPI ID
          amount: parseFloat(amount),
          description
        })
      });

      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Transfer failed');
      }

      setSuccess('Transfer successful!');
      // Clear form
      setRecipientId('');
      setAmount('');
      setDescription('');

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transfer failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <h1>Quick Transfer</h1>
      
      {error && <div className={styles.error}>{error}</div>}
      {success && <div className={styles.success}>{success}</div>}

      <form onSubmit={handleTransfer} className={styles.form}>
        <div className={styles.inputGroup}>
          <label htmlFor="recipientId">Phone Number or UPI ID</label>
          <input
            id="recipientId"
            type="text"
            value={recipientId}
            onChange={(e) => setRecipientId(e.target.value)}
            placeholder="+91 1234567890 or user@upi"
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
          <label htmlFor="description">Description (Optional)</label>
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
  );
}