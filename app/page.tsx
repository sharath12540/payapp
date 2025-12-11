'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import styles from "./page.module.css";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // Check if user is already logged in
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    
    if (token) {
      // If logged in, redirect to auth page (dashboard)
      router.push('/auth');
    }
  }, [router]);

  const handleGetStarted = () => {
    router.push('/auth');
  };

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <div className={styles.hero}>
          <div className={styles.logo}>
            <svg width="60" height="60" viewBox="0 0 60 60" fill="none">
              <rect width="60" height="60" rx="12" fill="#2563eb"/>
              <path d="M30 15L45 25V40L30 50L15 40V25L30 15Z" stroke="white" strokeWidth="3" fill="none"/>
              <circle cx="30" cy="30" r="8" fill="white"/>
            </svg>
          </div>
          
          <h1 className={styles.title}>Welcome to ZapPay</h1>
          
          <p className={styles.description}>
            Fast, secure, and simple money transfers. 
            Send money to anyone, anytime, with zero hassle.
          </p>

          <div className={styles.features}>
            <div className={styles.feature}>
              <div className={styles.featureIcon}>⚡</div>
              <h3>Instant Transfers</h3>
              <p>Send money in seconds</p>
            </div>
            <div className={styles.feature}>
              <div className={styles.featureIcon}>🔒</div>
              <h3>Secure</h3>
              <p>Bank-level encryption</p>
            </div>
            <div className={styles.feature}>
              <div className={styles.featureIcon}>💰</div>
              <h3>Low Fees</h3>
              <p>Competitive rates</p>
            </div>
          </div>

          <button onClick={handleGetStarted} className={styles.ctaButton}>
            Get Started
          </button>

          <div className={styles.stats}>
            <div className={styles.stat}>
              <strong>₹1,00,000</strong>
              <span>Daily Limit</span>
            </div>
            <div className={styles.stat}>
              <strong>24/7</strong>
              <span>Support</span>
            </div>
            <div className={styles.stat}>
              <strong>100%</strong>
              <span>Secure</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
