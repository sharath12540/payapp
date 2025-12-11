'use client';

import { useToast } from './Toast';
import styles from './ToastExample.module.css';

/**
 * Example component showing how to use toast notifications
 * Add this to any page to test toast functionality
 */
export default function ToastExample() {
  const toast = useToast();

  return (
    <div className={styles.container}>
      <h3 className={styles.title}>Toast Notifications Demo</h3>
      <div className={styles.buttons}>
        <button 
          onClick={() => toast.success('Payment successful!')} 
          className={`${styles.button} ${styles.success}`}
        >
          Success Toast
        </button>
        <button 
          onClick={() => toast.error('Payment failed. Please try again.')} 
          className={`${styles.button} ${styles.error}`}
        >
          Error Toast
        </button>
        <button 
          onClick={() => toast.warning('Daily limit approaching ₹90,000/₹1,00,000')} 
          className={`${styles.button} ${styles.warning}`}
        >
          Warning Toast
        </button>
        <button 
          onClick={() => toast.info('Your OTP has been sent to +91 9876543210')} 
          className={`${styles.button} ${styles.info}`}
        >
          Info Toast
        </button>
      </div>
      <p className={styles.note}>
        Click buttons to see different toast notification styles
      </p>
    </div>
  );
}
