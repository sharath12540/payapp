// In production, integrate with your preferred SMS provider (Twilio, MessageBird, etc.)
const SMS_PROVIDER = process.env.SMS_PROVIDER || 'console';
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

interface SendSMSResult {
  success: boolean;
  error?: string;
  messageId?: string;
}

export async function sendSMS(
  to: string,
  message: string
): Promise<SendSMSResult> {
  try {
    if (!IS_PRODUCTION) {
      // In development, just log the message
      console.log('\n==================================');
      console.log('🔐 NEW OTP MESSAGE');
      console.log('----------------------------------');
      console.log(`📱 To: ${to}`);
      console.log(`📝 Message:\n${message}`);
      console.log('==================================\n');
      return { success: true, messageId: 'dev_' + Date.now() };
    }

    // In production, use your preferred SMS provider
    // This is a placeholder - replace with actual SMS service integration
    console.warn('Production SMS sending is not configured');
    return { success: true, messageId: 'prod_' + Date.now() };

  } catch (error) {
    console.error('[SMS Error]:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send SMS'
    };
  }
}

export function formatOTPMessage(otp: string): string {
  return `Your PayApp verification code is: ${otp}\n\n` +
         'This code will expire in 10 minutes.\n' +
         'DO NOT share this code with anyone.';
}