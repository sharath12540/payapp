import sendgrid from '@sendgrid/mail';
import { Logger } from './logger';

const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY;
const FROM_EMAIL = process.env.FROM_EMAIL || 'noreply@zappay.com';
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Initialize SendGrid if API key is available
if (SENDGRID_API_KEY) {
  sendgrid.setApiKey(SENDGRID_API_KEY);
  Logger.info('[Email] SendGrid client initialized');
} else {
  Logger.warn('[Email] SendGrid API key not configured');
}

export interface EmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Send email using SendGrid
 */
export async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<EmailResult> {
  try {
    if (!IS_PRODUCTION) {
      // Development: Log email
      console.log('\n📧 Email (Development Mode)');
      console.log('To:', params.to);
      console.log('Subject:', params.subject);
      console.log('---\n');
      Logger.info('[Email] Development mode - email logged', {
        to: params.to,
        subject: params.subject
      });
      
      return {
        success: true,
        messageId: `dev-${Date.now()}`,
      };
    }

    if (!SENDGRID_API_KEY) {
      Logger.warn('[Email] SendGrid not configured in production');
      return {
        success: false,
        error: 'Email service not configured',
      };
    }

    const msg = {
      to: params.to,
      from: FROM_EMAIL,
      subject: params.subject,
      text: params.text || params.html.replace(/<[^>]*>/g, ''),
      html: params.html,
    };

    const [response] = await sendgrid.send(msg);

    Logger.info('[Email] Email sent successfully', {
      to: params.to,
      subject: params.subject,
      messageId: response.headers['x-message-id'],
    });

    return {
      success: true,
      messageId: response.headers['x-message-id'],
    };
  } catch (error: any) {
    Logger.error('[Email] Failed to send email', error);
    
    return {
      success: false,
      error: error.message || 'Failed to send email',
    };
  }
}

/**
 * Email Templates
 */
export const EmailTemplates = {
  /**
   * Transaction receipt email
   */
  transactionReceipt(params: {
    userName: string;
    amount: number;
    recipient: string;
    transactionId: string;
    date: Date;
  }) {
    return {
      subject: `Transaction Receipt - ₹${params.amount.toFixed(2)}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .transaction-details { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
            .detail-label { font-weight: bold; color: #666; }
            .amount { font-size: 24px; font-weight: bold; color: #10b981; }
            .footer { text-align: center; color: #666; padding: 20px; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>⚡ ZapPay</h1>
              <p>Transaction Receipt</p>
            </div>
            <div class="content">
              <p>Hi ${params.userName},</p>
              <p>Your transaction was successful!</p>
              
              <div class="transaction-details">
                <div class="detail-row">
                  <span class="detail-label">Amount</span>
                  <span class="amount">₹${params.amount.toFixed(2)}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Recipient</span>
                  <span>${params.recipient}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Transaction ID</span>
                  <span>${params.transactionId}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Date</span>
                  <span>${params.date.toLocaleString()}</span>
                </div>
              </div>
              
              <p>Thank you for using ZapPay!</p>
            </div>
            <div class="footer">
              <p>© 2025 ZapPay. All rights reserved.</p>
              <p>If you have any questions, contact us at support@zappay.com</p>
            </div>
          </div>
        </body>
        </html>
      `,
    };
  },

  /**
   * Welcome email
   */
  welcome(params: { userName: string; phone: string }) {
    return {
      subject: 'Welcome to ZapPay! 🎉',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .feature { background: white; padding: 15px; margin: 10px 0; border-radius: 8px; border-left: 4px solid #667eea; }
            .cta { background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; display: inline-block; margin: 20px 0; }
            .footer { text-align: center; color: #666; padding: 20px; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>⚡ Welcome to ZapPay!</h1>
              <p>Lightning-fast payments, instantly</p>
            </div>
            <div class="content">
              <p>Hi ${params.userName},</p>
              <p>Welcome aboard! We're excited to have you as part of the ZapPay family.</p>
              
              <h3>What you can do:</h3>
              <div class="feature">
                <strong>💸 Instant Transfers</strong><br>
                Send money to anyone instantly with zero hassle
              </div>
              <div class="feature">
                <strong>💳 Top Up Wallet</strong><br>
                Add money to your wallet using cards or UPI
              </div>
              <div class="feature">
                <strong>🔒 Bank-Level Security</strong><br>
                Your money and data are always protected
              </div>
              <div class="feature">
                <strong>📊 Transaction History</strong><br>
                Track all your payments in one place
              </div>
              
              <p style="text-align: center;">
                <a href="https://zappay.com/dashboard" class="cta">Get Started</a>
              </p>
              
              <p>Need help? Our support team is available 24/7 at support@zappay.com</p>
            </div>
            <div class="footer">
              <p>© 2025 ZapPay. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    };
  },

  /**
   * Security alert email
   */
  securityAlert(params: {
    userName: string;
    alertType: string;
    description: string;
    timestamp: Date;
    ipAddress?: string;
  }) {
    return {
      subject: '🔒 Security Alert - ZapPay',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #ef4444; color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .alert-box { background: #fee; border: 2px solid #ef4444; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .detail-row { padding: 8px 0; }
            .cta { background: #ef4444; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; display: inline-block; margin: 20px 0; }
            .footer { text-align: center; color: #666; padding: 20px; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🔒 Security Alert</h1>
            </div>
            <div class="content">
              <p>Hi ${params.userName},</p>
              <p>We detected unusual activity on your account:</p>
              
              <div class="alert-box">
                <div class="detail-row">
                  <strong>Alert Type:</strong> ${params.alertType}
                </div>
                <div class="detail-row">
                  <strong>Description:</strong> ${params.description}
                </div>
                <div class="detail-row">
                  <strong>Time:</strong> ${params.timestamp.toLocaleString()}
                </div>
                ${params.ipAddress ? `
                <div class="detail-row">
                  <strong>IP Address:</strong> ${params.ipAddress}
                </div>
                ` : ''}
              </div>
              
              <p><strong>If this was you:</strong> No action needed.</p>
              <p><strong>If this wasn't you:</strong> Please secure your account immediately.</p>
              
              <p style="text-align: center;">
                <a href="https://zappay.com/security" class="cta">Secure My Account</a>
              </p>
              
              <p>Contact support immediately if you need help: support@zappay.com</p>
            </div>
            <div class="footer">
              <p>© 2025 ZapPay. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    };
  },
};
