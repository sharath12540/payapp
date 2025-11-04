'use client';

import { useEffect, useState } from 'react';
import styles from './history.module.css';

interface Transaction {
  id: string;
  amount: number;
  currency: string;
  status: string;
  type: string;
  description?: string;
  createdAt: string;
  sender?: {
    id: string;
    name: string;
    phone: string;
  };
  receiver?: {
    id: string;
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

export default function HistoryPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [currentBalance, setCurrentBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [filters, setFilters] = useState({
    type: '',
    startDate: '',
    endDate: '',
  });

  const fetchTransactions = async (reset = false) => {
    try {
      const queryParams = new URLSearchParams({
        offset: reset ? '0' : offset.toString(),
        limit: '10',
        ...(filters.type && { type: filters.type }),
        ...(filters.startDate && { startDate: filters.startDate }),
        ...(filters.endDate && { endDate: filters.endDate }),
      });

      const res = await fetch(`/api/transactions?${queryParams}`);
      const data: TransactionResponse = await res.json();
      
      if (!res.ok) {
        throw new Error('Failed to fetch transactions');
      }

      setTransactions(prev => reset ? data.transactions : [...prev, ...data.transactions]);
      setCurrentBalance(data.currentBalance);
      setHasMore(data.pagination.hasMore);
      setOffset(reset ? data.transactions.length : offset + data.transactions.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch transactions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatAmount = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>Transaction History</h1>
        <div className={styles.balance}>
          Balance: {formatAmount(currentBalance, 'INR')}
        </div>
      </div>

      <div className={styles.filters}>
        <select
          value={filters.type}
          onChange={(e) => setFilters(prev => ({ ...prev, type: e.target.value }))}
        >
          <option value="">All Types</option>
          <option value="transfer">Transfer</option>
          <option value="topup">Top Up</option>
          <option value="pay">Payment</option>
        </select>

        <input
          type="date"
          value={filters.startDate}
          onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
          placeholder="Start Date"
        />

        <input
          type="date"
          value={filters.endDate}
          onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
          placeholder="End Date"
        />
      </div>

      {error && <div className={styles.error}>{error}</div>}

      <div className={styles.transactions}>
        {transactions.map(tx => (
          <div key={tx.id} className={styles.transaction}>
            <div className={styles.txInfo}>
              <div className={styles.txType}>{tx.type}</div>
              <div className={styles.txDescription}>
                {tx.description || `Transaction ${tx.id.slice(0, 8)}`}
              </div>
              <div className={styles.txDate}>{formatDate(tx.createdAt)}</div>
            </div>

            <div className={styles.txAmount}>
              <div className={`${styles.amount} ${tx.type === 'topup' ? styles.positive : ''}`}>
                {formatAmount(tx.amount, tx.currency)}
              </div>
              <div className={`${styles.status} ${styles[tx.status]}`}>{tx.status}</div>
            </div>
          </div>
        ))}

        {loading && <div className={styles.loading}>Loading...</div>}
        
        {hasMore && !loading && (
          <button 
            onClick={() => fetchTransactions()} 
            className={styles.loadMore}
          >
            Load More
          </button>
        )}

        {!loading && transactions.length === 0 && (
          <div className={styles.empty}>No transactions found</div>
        )}
      </div>
    </div>
  );
}