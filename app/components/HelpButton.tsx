'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './HelpButton.module.css';

export default function HelpButton() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  const handleSupportClick = () => {
    router.push('/support');
  };

  return (
    <>
      <div className={styles.helpButton} onClick={() => setIsOpen(!isOpen)}>
        <span className={styles.icon}>💬</span>
        <span className={styles.badge}>AI</span>
      </div>

      {isOpen && (
        <div className={styles.helpMenu}>
          <div className={styles.menuHeader}>
            <h3>Need Help?</h3>
            <button onClick={() => setIsOpen(false)} className={styles.closeBtn}>
              ✕
            </button>
          </div>
          
          <div className={styles.menuContent}>
            <button onClick={handleSupportClick} className={styles.menuItem}>
              <span>🤖</span>
              <div>
                <strong>AI Assistant</strong>
                <p>Get instant answers</p>
              </div>
            </button>

            <button 
              onClick={() => window.location.href = 'mailto:support@zappay.com'} 
              className={styles.menuItem}
            >
              <span>📧</span>
              <div>
                <strong>Email Support</strong>
                <p>support@zappay.com</p>
              </div>
            </button>

            <button 
              onClick={() => window.location.href = 'tel:18001234567'} 
              className={styles.menuItem}
            >
              <span>📞</span>
              <div>
                <strong>Call Us</strong>
                <p>1800-123-4567 (24/7)</p>
              </div>
            </button>

            <a 
              href="https://wa.me/919876543210" 
              target="_blank" 
              rel="noopener noreferrer"
              className={styles.menuItem}
            >
              <span>💬</span>
              <div>
                <strong>WhatsApp</strong>
                <p>Chat with us</p>
              </div>
            </a>
          </div>
        </div>
      )}
    </>
  );
}
