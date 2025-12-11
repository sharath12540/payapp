import Link from 'next/link';
import styles from './not-found.module.css';

export default function NotFound() {
  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <div className={styles.errorCode}>404</div>
        <h1 className={styles.title}>Page Not Found</h1>
        <p className={styles.message}>
          Oops! The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <div className={styles.actions}>
          <Link href="/" className={styles.homeButton}>
            Go Home
          </Link>
          <Link href="/dashboard" className={styles.dashboardButton}>
            Dashboard
          </Link>
        </div>
        <div className={styles.illustration}>
          <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
            <circle cx="100" cy="100" r="80" fill="url(#gradient)" opacity="0.2"/>
            <path d="M60 80 Q 100 50, 140 80" stroke="url(#gradient)" strokeWidth="4" fill="none" strokeLinecap="round"/>
            <circle cx="70" cy="90" r="8" fill="url(#gradient)"/>
            <circle cx="130" cy="90" r="8" fill="url(#gradient)"/>
            <path d="M70 130 Q 100 150, 130 130" stroke="url(#gradient)" strokeWidth="4" fill="none" strokeLinecap="round"/>
            <defs>
              <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#667eea"/>
                <stop offset="100%" stopColor="#764ba2"/>
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>
    </div>
  );
}
