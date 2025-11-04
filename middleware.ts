import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
// Lazy-load Prisma client from the generated client to avoid Edge/runtime
// initialization issues when the dev server bundles modules.
let prisma: any = null;
async function getPrisma() {
  if (prisma) return prisma;
  try {
    // Prefer the generated client used elsewhere in the app
    const mod = await import('./app/generated/prisma');
    prisma = new mod.PrismaClient();
  } catch (err) {
    console.error('Prisma import failed in middleware:', err);
    // Fallback stub so middleware continues to work (rate-limiting will be a no-op)
    prisma = {
      rateLimit: {
        deleteMany: async () => ({}),
        count: async () => 0,
        create: async () => ({})
      }
    };
  }
  return prisma;
}

// Rate limit window in milliseconds (1 minute)
const RATE_LIMIT_WINDOW = 60 * 1000;

// Maximum requests per window
const MAX_REQUESTS = {
  'POST:/api/auth/otp/send': 3,    // 3 OTP requests per minute
  'POST:/api/auth/otp/verify': 5,  // 5 OTP verify attempts per minute
  'POST:/api/transfer/quick': 10,   // 10 transfers per minute
  'POST:/api/checkout/card/session': 5, // 5 checkout sessions per minute
  'GET:/api/transactions': 30       // 30 transaction fetches per minute
};

export async function middleware(request: NextRequest) {
  const response = NextResponse.next();

  // Add comprehensive security headers
  response.headers.set('X-DNS-Prefetch-Control', 'off');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // Strict permissions policy
  response.headers.set('Permissions-Policy', 
    'accelerometer=(), ' +
    'ambient-light-sensor=(), ' +
    'autoplay=(), ' +
    'battery=(), ' +
    'camera=(), ' +
    'cross-origin-isolated=(), ' +
    'display-capture=(), ' +
    'document-domain=(), ' +
    'encrypted-media=(), ' +
    'execution-while-not-rendered=(), ' +
    'execution-while-out-of-viewport=(), ' +
    'fullscreen=(), ' +
    'geolocation=(), ' +
    'gyroscope=(), ' +
    'magnetometer=(), ' +
    'microphone=(), ' +
    'midi=(), ' +
    'navigation-override=(), ' +
    'payment=(), ' +
    'picture-in-picture=(), ' +
    'publickey-credentials-get=(), ' +
    'screen-wake-lock=(), ' +
    'sync-xhr=(), ' +
    'usb=(), ' +
    'web-share=(), ' +
    'xr-spatial-tracking=()'
  );

  // Strict Content Security Policy
  response.headers.set('Content-Security-Policy',
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com; " +
    "style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data: https:; " +
    "font-src 'self'; " +
    "frame-src 'self' https://js.stripe.com https://hooks.stripe.com; " +
    "connect-src 'self' https://api.stripe.com; " +
    "form-action 'self'; " +
    "frame-ancestors 'none'; " +
    "base-uri 'self'; " +
    "object-src 'none'; " +
    "require-trusted-types-for 'script'"
  );

  // Skip rate limiting for non-API routes
  if (!request.nextUrl.pathname.startsWith('/api')) {
    return response;
  }

    const ip = request.headers.get('x-forwarded-for') || 
      request.headers.get('x-real-ip') || 
      request.headers.get('x-client-ip') || 
      'unknown';
  const method = request.method;
  const path = request.nextUrl.pathname;
  const key = `${method}:${path}`;

  // Get rate limit for this endpoint
  const rateLimit = MAX_REQUESTS[key as keyof typeof MAX_REQUESTS];
  if (!rateLimit) {
    return response;
  }

  try {
    // Clean up old rate limit records
    const _prisma = await getPrisma();
    await _prisma.rateLimit.deleteMany({
      where: {
        createdAt: {
          lt: new Date(Date.now() - RATE_LIMIT_WINDOW)
        }
      }
    });

    // Count recent requests
    const recentRequests = await _prisma.rateLimit.count({
      where: {
        ip,
        path: key,
        createdAt: {
          gt: new Date(Date.now() - RATE_LIMIT_WINDOW)
        }
      }
    });

    if (recentRequests >= rateLimit) {
      return new NextResponse(
        JSON.stringify({
          error: 'Too many requests',
          retryAfter: RATE_LIMIT_WINDOW / 1000
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': (RATE_LIMIT_WINDOW / 1000).toString()
          }
        }
      );
    }

    // Record this request
    await _prisma.rateLimit.create({
      data: {
        ip,
        path: key
      }
    });

    return response;
  } catch (error) {
    console.error('Rate limiting error:', error);
    return response; // Continue on error
  }
}

// Configure which paths the middleware runs on
export const config = {
  matcher: [
    '/api/auth/otp/send',
    '/api/auth/otp/verify',
    '/api/transfer/quick',
    '/api/checkout/card/session',
    '/api/transactions'
  ]
}