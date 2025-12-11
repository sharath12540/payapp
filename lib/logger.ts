import winston from 'winston';

const { combine, timestamp, printf, colorize, errors } = winston.format;

// Custom log format
const logFormat = printf(({ level, message, timestamp, ...metadata }) => {
  let msg = `${timestamp} [${level}]: ${message}`;
  
  if (Object.keys(metadata).length > 0) {
    msg += ` ${JSON.stringify(metadata)}`;
  }
  
  return msg;
});

// Create logger instance
export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(
    errors({ stack: true }),
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    logFormat
  ),
  transports: [
    // Console transport
    new winston.transports.Console({
      format: combine(
        colorize(),
        logFormat
      ),
    }),
    // File transport for errors
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    // File transport for all logs
    new winston.transports.File({
      filename: 'logs/combined.log',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
  ],
  // Handle exceptions and rejections
  exceptionHandlers: [
    new winston.transports.File({ filename: 'logs/exceptions.log' }),
  ],
  rejectionHandlers: [
    new winston.transports.File({ filename: 'logs/rejections.log' }),
  ],
});

// Logger utilities
export class Logger {
  static info(message: string, meta?: any) {
    logger.info(message, meta);
  }

  static error(message: string, error?: Error | any) {
    if (error instanceof Error) {
      logger.error(message, { error: error.message, stack: error.stack });
    } else {
      logger.error(message, error);
    }
  }

  static warn(message: string, meta?: any) {
    logger.warn(message, meta);
  }

  static debug(message: string, meta?: any) {
    logger.debug(message, meta);
  }

  static http(message: string, meta?: any) {
    logger.http(message, meta);
  }

  // Specific loggers for different domains
  static auth = {
    login: (userId: string, ip: string) => 
      logger.info('User login', { userId, ip, domain: 'auth' }),
    
    logout: (userId: string) => 
      logger.info('User logout', { userId, domain: 'auth' }),
    
    failed: (phone: string, reason: string, ip: string) => 
      logger.warn('Login failed', { phone, reason, ip, domain: 'auth' }),
    
    otpSent: (phone: string) => 
      logger.info('OTP sent', { phone, domain: 'auth' }),
  };

  static payment = {
    initiated: (orderId: string, amount: number, userId: string) =>
      logger.info('Payment initiated', { orderId, amount, userId, domain: 'payment' }),
    
    success: (orderId: string, amount: number, userId: string) =>
      logger.info('Payment successful', { orderId, amount, userId, domain: 'payment' }),
    
    failed: (orderId: string, reason: string) =>
      logger.error('Payment failed', { orderId, reason, domain: 'payment' }),
    
    refund: (orderId: string, amount: number) =>
      logger.info('Payment refunded', { orderId, amount, domain: 'payment' }),
  };

  static security = {
    suspiciousActivity: (userId: string, reason: string, metadata?: any) =>
      logger.warn('Suspicious activity detected', { userId, reason, ...metadata, domain: 'security' }),
    
    rateLimitExceeded: (ip: string, path: string) =>
      logger.warn('Rate limit exceeded', { ip, path, domain: 'security' }),
    
    invalidToken: (ip: string) =>
      logger.warn('Invalid token attempt', { ip, domain: 'security' }),
  };

  static database = {
    queryError: (query: string, error: Error) =>
      logger.error('Database query failed', { query, error: error.message, domain: 'database' }),
    
    connectionError: (error: Error) =>
      logger.error('Database connection failed', { error: error.message, domain: 'database' }),
  };

  static api = {
    request: (method: string, path: string, userId?: string, duration?: number) =>
      logger.http('API request', { method, path, userId, duration, domain: 'api' }),
    
    error: (method: string, path: string, error: string, statusCode: number) =>
      logger.error('API error', { method, path, error, statusCode, domain: 'api' }),
  };
}

// Export default logger
export default logger;
