/**
 * Environment variable validation
 * Ensures all required env vars are present on app startup
 */

interface EnvConfig {
  DATABASE_URL: string;
  JWT_SECRET: string;
  SESSION_SECRET: string;
  OTP_SECRET: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?: string;
  NEXT_PUBLIC_URL?: string;
  NODE_ENV: 'development' | 'production' | 'test';
}

const requiredEnvVars = [
  'DATABASE_URL',
  'JWT_SECRET',
  'SESSION_SECRET',
  'OTP_SECRET',
] as const;

const optionalEnvVars = [
  'STRIPE_SECRET_KEY',
  'STRIPE_WEBHOOK_SECRET',
  'NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY',
  'NEXT_PUBLIC_URL',
] as const;

class EnvironmentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EnvironmentError';
  }
}

/**
 * Validates that all required environment variables are set
 * @throws {EnvironmentError} if any required env var is missing
 */
export function validateEnv(): EnvConfig {
  const missing: string[] = [];
  const warnings: string[] = [];

  // Check required vars
  for (const envVar of requiredEnvVars) {
    if (!process.env[envVar]) {
      missing.push(envVar);
    }
  }

  // Check optional but recommended vars
  for (const envVar of optionalEnvVars) {
    if (!process.env[envVar]) {
      warnings.push(envVar);
    }
  }

  // Throw error if required vars are missing
  if (missing.length > 0) {
    throw new EnvironmentError(
      `Missing required environment variables:\n${missing.map(v => `  - ${v}`).join('\n')}\n\n` +
      `Please add these to your .env file.`
    );
  }

  // Log warnings for optional vars
  if (warnings.length > 0 && process.env.NODE_ENV === 'development') {
    console.warn(
      `⚠️  Missing optional environment variables:\n${warnings.map(v => `  - ${v}`).join('\n')}\n` +
      `Some features may not work correctly.`
    );
  }

  // Validate format
  validateEnvFormats();

  return {
    DATABASE_URL: process.env.DATABASE_URL!,
    JWT_SECRET: process.env.JWT_SECRET!,
    SESSION_SECRET: process.env.SESSION_SECRET!,
    OTP_SECRET: process.env.OTP_SECRET!,
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
    STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_URL: process.env.NEXT_PUBLIC_URL,
    NODE_ENV: (process.env.NODE_ENV || 'development') as 'development' | 'production' | 'test',
  };
}

/**
 * Validates environment variable formats
 */
function validateEnvFormats(): void {
  const errors: string[] = [];

  // Check DATABASE_URL format
  if (process.env.DATABASE_URL && !process.env.DATABASE_URL.startsWith('postgresql://')) {
    errors.push('DATABASE_URL must be a PostgreSQL connection string starting with postgresql://');
  }

  // Check JWT_SECRET length
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
    errors.push('JWT_SECRET must be at least 32 characters long for security');
  }

  // Check SESSION_SECRET length
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length < 32) {
    errors.push('SESSION_SECRET must be at least 32 characters long for security');
  }

  // Check OTP_SECRET length
  if (process.env.OTP_SECRET && process.env.OTP_SECRET.length < 16) {
    errors.push('OTP_SECRET must be at least 16 characters long for security');
  }

  // Check Stripe key formats
  if (process.env.STRIPE_SECRET_KEY) {
    if (!process.env.STRIPE_SECRET_KEY.startsWith('sk_')) {
      errors.push('STRIPE_SECRET_KEY must start with sk_test_ or sk_live_');
    }
  }

  if (process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) {
    if (!process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY.startsWith('pk_')) {
      errors.push('NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY must start with pk_test_ or pk_live_');
    }
  }

  if (errors.length > 0) {
    throw new EnvironmentError(
      `Invalid environment variable formats:\n${errors.map(e => `  - ${e}`).join('\n')}`
    );
  }
}

/**
 * Gets a validated environment configuration
 * Safe to call multiple times - validates only once
 */
let cachedConfig: EnvConfig | null = null;

export function getEnv(): EnvConfig {
  if (!cachedConfig) {
    cachedConfig = validateEnv();
  }
  return cachedConfig;
}

/**
 * Checks if running in production
 */
export function isProduction(): boolean {
  return getEnv().NODE_ENV === 'production';
}

/**
 * Checks if running in development
 */
export function isDevelopment(): boolean {
  return getEnv().NODE_ENV === 'development';
}

// Validate on module load (server-side only)
if (typeof window === 'undefined') {
  try {
    validateEnv();
    console.log('✓ Environment variables validated successfully');
  } catch (error) {
    if (error instanceof EnvironmentError) {
      console.error('\n❌ Environment Validation Failed:\n');
      console.error(error.message);
      console.error('\n');
      process.exit(1);
    }
    throw error;
  }
}
