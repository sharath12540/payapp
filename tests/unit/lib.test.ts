import { describe, it, expect } from 'vitest';
import { formatOTPMessage } from '@/lib/sms';
import { validateEnv, isProduction, isDevelopment } from '@/lib/env';

describe('SMS Utilities', () => {
  it('should format OTP message correctly', () => {
    const otp = '123456';
    const message = formatOTPMessage(otp);
    
    expect(message).toContain('ZapPay');
    expect(message).toContain(otp);
    expect(message).toContain('10 minutes');
    expect(message).toContain('DO NOT share');
  });
  
  it('should include branding in OTP message', () => {
    const message = formatOTPMessage('999999');
    expect(message).toMatch(/ZapPay/i);
  });
});

describe('Environment Validation', () => {
  it('should validate required environment variables', () => {
    expect(() => validateEnv()).not.toThrow();
  });
  
  it('should return correct environment', () => {
    const env = validateEnv();
    expect(env.JWT_SECRET).toBeDefined();
    expect(env.SESSION_SECRET).toBeDefined();
    expect(env.OTP_SECRET).toBeDefined();
    expect(env.DATABASE_URL).toBeDefined();
  });
  
  it('should detect test environment', () => {
    expect(process.env.NODE_ENV).toBe('test');
    expect(isProduction()).toBe(false);
    expect(isDevelopment()).toBe(false);
  });
});

describe('Environment Security', () => {
  it('should have minimum secret lengths', () => {
    const env = validateEnv();
    expect(env.JWT_SECRET.length).toBeGreaterThanOrEqual(32);
    expect(env.SESSION_SECRET.length).toBeGreaterThanOrEqual(32);
    expect(env.OTP_SECRET.length).toBeGreaterThanOrEqual(16);
  });
});
