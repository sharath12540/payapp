// Production SMS integration with Twilio
import twilio from 'twilio';
import { logger } from './logger';

const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const SMS_PROVIDER = process.env.SMS_PROVIDER || 'console';

interface SendSMSResult {
  success: boolean;
  error?: string;
  messageId?: string;
}

// Initialize Twilio client if configured
let twilioClient: ReturnType<typeof twilio> | null = null;
if (SMS_PROVIDER === 'twilio' && process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
  twilioClient = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
  );
  logger.info('Twilio SMS client initialized');
}

export async function sendSMS(
  to: string,
  message: string
): Promise<SendSMSResult> {
  try {
    // Console mode for development
    if (SMS_PROVIDER === 'console' || !IS_PRODUCTION) {
      console.log('\n==================================');
      console.log('🔐 NEW OTP MESSAGE');
      console.log('----------------------------------');
      console.log(`📱 To: ${to}`);
      console.log(`📝 Message:\n${message}`);
      console.log('==================================\n');
      logger.info(`SMS sent (console): ${to}`);
      return { success: true, messageId: 'dev_' + Date.now() };
    }

    // Twilio SMS provider
    if (SMS_PROVIDER === 'twilio') {
      if (!twilioClient) {
        throw new Error('Twilio client not initialized. Check TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN');
      }
      
      if (!process.env.TWILIO_PHONE_NUMBER) {
        throw new Error('TWILIO_PHONE_NUMBER not configured');
      }

      const result = await twilioClient.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: to
      });

      logger.info(`SMS sent via Twilio: ${to}`, { messageId: result.sid });
      return { success: true, messageId: result.sid };
    }

    // Fallback for unconfigured provider
    logger.warn('SMS provider not configured for production', { provider: SMS_PROVIDER });
    return { success: false, error: `SMS provider '${SMS_PROVIDER}' not configured` };

  } catch (error) {
    logger.error('[SMS Error]:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send SMS'
    };
  }
}

export function formatOTPMessage(otp: string): string {
  return `Your ZapPay verification code is: ${otp}\n\n` +
         'This code will expire in 10 minutes.\n' +
         'DO NOT share this code with anyone.';
}