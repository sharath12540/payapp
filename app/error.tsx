'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import styles from './error.module.css';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log error to error reporting service
    console.error('Application error:', error);
  }, [error]);

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <div className={styles.icon}>⚠️</div>
        <h1 className={styles.title}>Something went wrong</h1>
        <p className={styles.message}>
          {error.message || 'An unexpected error occurred. Please try again.'}
        </p>
        {error.digest && (
          <p className={styles.digest}>
            Error ID: <code>{error.digest}</code>
          </p>
        )}
        <div className={styles.actions}>
          <button onClick={reset} className={styles.retryButton}>
            Try Again
          </button>
          <Link href="/" className={styles.homeButton}>
            Go Home
          </Link>
        </div>
        {process.env.NODE_ENV === 'development' && (
          <details className={styles.details}>
            <summary>Error Details (Development Only)</summary>
            <pre className={styles.stack}>{error.stack}</pre>
          </details>
        )}
      </div>
    </div>
  );
}
