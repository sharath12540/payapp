'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import styles from './support.module.css';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  timestamp: Date;
}

const FAQ_RESPONSES: Record<string, string> = {
  'transfer': 'To transfer money: Go to Dashboard → Enter recipient phone/UPI ID → Enter amount → Confirm with UPI PIN. Daily limit is ₹1,00,000.',
  'topup': 'To add money to wallet: Dashboard → Top Up → Enter amount → Pay with Card. Funds are added instantly after successful payment.',
  'balance': 'Check your wallet balance on the Dashboard. It displays at the top in the blue card section.',
  'otp': 'OTP expires in 5 minutes. You have 3 attempts. If you don\'t receive it, check your phone number and request a new one.',
  'limit': 'Daily transaction limit is ₹1,00,000 (one lakh rupees) for all outgoing transfers and topups combined.',
  'failed': 'If payment fails: 1) Check internet connection 2) Verify card details 3) Ensure sufficient balance 4) Contact your bank if issue persists.',
  'refund': 'Refunds are processed within 5-7 business days. Amount will be credited back to your original payment method.',
  'security': 'ZapPay uses bank-level encryption, OTP verification, and device fingerprinting. All transactions are secured with 256-bit SSL.',
  'history': 'View all transactions in History tab. Filter by sent/received, search by date, and export statements.',
  'account': 'To close account: Settings → Account → Close Account. Withdraw all funds first as this action is permanent.',
};

export default function SupportPage() {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: 'Hi! I\'m your PayApp AI Assistant. How can I help you today? Ask me about transfers, wallet topup, transaction limits, security, or any other questions.',
      sender: 'ai',
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const getAIResponse = (userMessage: string): string => {
    const lowerMessage = userMessage.toLowerCase();

    // Check for FAQ matches
    for (const [keyword, response] of Object.entries(FAQ_RESPONSES)) {
      if (lowerMessage.includes(keyword)) {
        return response;
      }
    }

    // Check for greetings
    if (lowerMessage.match(/^(hi|hello|hey|good morning|good evening)/)) {
      return 'Hello! How can I assist you with ZapPay today? I can help with transfers, topups, transaction history, security, and more.';
    }

    // Check for thank you
    if (lowerMessage.match(/(thank|thanks|appreciate)/)) {
      return 'You\'re welcome! Feel free to ask if you have any other questions. Have a great day! 😊';
    }

    // Check for problem keywords
    if (lowerMessage.match(/(problem|issue|error|not working|broken|bug)/)) {
      return 'I\'m sorry you\'re experiencing an issue. Please describe the problem in detail, including:\n\n1. What you were trying to do\n2. What happened instead\n3. Any error messages you saw\n\nFor urgent issues, you can also email support@zappay.com or call our 24/7 helpline.';
    }

    // Check for contact
    if (lowerMessage.match(/(contact|email|phone|call|speak|talk)/)) {
      return '📧 Email: support@zappay.com\n📞 Phone: 1800-123-4567 (24/7)\n💬 WhatsApp: +91 98765 43210\n\nOur support team typically responds within 2-4 hours.';
    }

    // Check for help
    if (lowerMessage.match(/(help|assist|support)/)) {
      return 'I can help you with:\n\n• Money Transfers\n• Wallet Topup\n• Transaction Limits\n• Payment Issues\n• Security & Privacy\n• Transaction History\n• Account Management\n\nWhat would you like to know more about?';
    }

    // Default response
    return 'I understand you have a question, but I need more details to help you better. Could you please rephrase or ask about:\n\n• Transfers & Payments\n• Wallet Balance\n• Transaction Limits\n• Technical Issues\n• Security Questions\n\nOr type "contact" to reach our human support team.';
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: input,
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    // Simulate AI thinking
    setTimeout(() => {
      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        text: getAIResponse(input),
        sender: 'ai',
        timestamp: new Date()
      };

      setMessages(prev => [...prev, aiResponse]);
      setLoading(false);
    }, 800);
  };

  const handleQuickAction = (action: string) => {
    setInput(action);
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <button onClick={() => router.back()} className={styles.backBtn}>
          ← Back
        </button>
        <h1>Support Center</h1>
        <div className={styles.status}>
          <span className={styles.statusDot}></span>
          Online
        </div>
      </div>

      <div className={styles.chatContainer}>
        <div className={styles.messages}>
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`${styles.message} ${
                msg.sender === 'user' ? styles.userMessage : styles.aiMessage
              }`}
            >
              <div className={styles.messageContent}>
                <div className={styles.avatar}>
                  {msg.sender === 'ai' ? '🤖' : '👤'}
                </div>
                <div className={styles.bubble}>
                  <p>{msg.text}</p>
                  <span className={styles.timestamp}>
                    {msg.timestamp.toLocaleTimeString([], { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </span>
                </div>
              </div>
            </div>
          ))}
          {loading && (
            <div className={`${styles.message} ${styles.aiMessage}`}>
              <div className={styles.messageContent}>
                <div className={styles.avatar}>🤖</div>
                <div className={styles.bubble}>
                  <div className={styles.typing}>
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className={styles.quickActions}>
          <button onClick={() => handleQuickAction('How do I transfer money?')}>
            💸 Transfer Money
          </button>
          <button onClick={() => handleQuickAction('How do I top up my wallet?')}>
            💰 Top Up Wallet
          </button>
          <button onClick={() => handleQuickAction('What is my transaction limit?')}>
            📊 Transaction Limit
          </button>
          <button onClick={() => handleQuickAction('Payment failed, what should I do?')}>
            ⚠️ Payment Issue
          </button>
        </div>

        <div className={styles.inputContainer}>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Type your question here..."
            className={styles.input}
          />
          <button onClick={handleSend} className={styles.sendBtn} disabled={!input.trim()}>
            Send ➤
          </button>
        </div>
      </div>

      <div className={styles.footer}>
        <p>
          Need urgent help? Call <strong>1800-123-4567</strong> (24/7) or email{' '}
          <strong>support@payapp.com</strong>
        </p>
      </div>
    </div>
  );
}
