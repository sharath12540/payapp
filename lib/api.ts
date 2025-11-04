import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { validateSession } from './session';

const prisma = new PrismaClient();

export interface RequestMetadata {
  method: string;
  path: string;
  ip: string;
  userAgent: string;
  userId?: string;
  duration: number;
  statusCode: number;
  error?: string;
}

export async function validateApiRequest<T extends z.ZodType>(
  request: NextRequest,
  schema: T,
  options: {
    requireAuth?: boolean;
    rateLimit?: {
      max: number;
      windowMs: number;
    };
  } = {}
): Promise<
  | { success: true; data: z.infer<T>; userId?: string }
  | { success: false; response: NextResponse }
> {
  const startTime = Date.now();
  const metadata: RequestMetadata = {
    method: request.method,
    path: request.nextUrl.pathname,
    ip: request.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown',
    userAgent: request.headers.get('user-agent') || 'unknown',
    duration: 0,
    statusCode: 200
  };

  try {
    // Check authentication if required
    if (options.requireAuth) {
      const userId = await validateSession(request);
      if (!userId) {
        await logRequest({
          ...metadata,
          statusCode: 401,
          error: 'Unauthorized',
          duration: Date.now() - startTime,
        });
        return {
          success: false,
          response: new NextResponse('Unauthorized', { status: 401 }),
        };
      }
      metadata.userId = userId;
    }

    // Check rate limit if specified
    if (options.rateLimit) {
      const { max, windowMs } = options.rateLimit;
      const recentRequests = await prisma.rateLimit.count({
        where: {
          ip: metadata.ip,
          path: metadata.path,
          createdAt: { gt: new Date(Date.now() - windowMs) },
        },
      });

      if (recentRequests >= max) {
        await logRequest({
          ...metadata,
          statusCode: 429,
          error: 'Rate limit exceeded',
          duration: Date.now() - startTime,
        });
        return {
          success: false,
          response: new NextResponse('Too Many Requests', {
            status: 429,
            headers: {
              'Retry-After': Math.ceil(windowMs / 1000).toString(),
            },
          }),
        };
      }

      // Record this request
      await prisma.rateLimit.create({
        data: {
          ip: metadata.ip,
          path: metadata.path,
        },
      });
    }

    // Validate request body
    let data: z.infer<T>;
    try {
      const body = await request.json();
      const result = schema.safeParse(body);
      
      if (!result.success) {
        await logRequest({
          ...metadata,
          statusCode: 400,
          error: 'Validation failed: ' + result.error.message,
          duration: Date.now() - startTime,
        });
        return {
          success: false,
          response: NextResponse.json(
            {
              error: 'Validation failed',
              details: result.error.issues,
            },
            { status: 400 }
          ),
        };
      }
      
      data = result.data;
    } catch {
      await logRequest({
        ...metadata,
        statusCode: 400,
        error: 'Invalid JSON payload',
        duration: Date.now() - startTime,
      });
      return {
        success: false,
        response: NextResponse.json(
          { error: 'Invalid JSON payload' },
          { status: 400 }
        ),
      };
    }

    // Log successful validation
    await logRequest({
      ...metadata,
      statusCode: 200,
      duration: Date.now() - startTime,
    });

    return {
      success: true,
      data,
      userId: metadata.userId,
    };
  } catch (error) {
    // Log internal error
    await logRequest({
      ...metadata,
      statusCode: 500,
      error: error instanceof Error ? error.message : 'Internal server error',
      duration: Date.now() - startTime,
    });

    return {
      success: false,
      response: NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      ),
    };
  }
}

// Log request for audit and monitoring
async function logRequest(metadata: RequestMetadata): Promise<void> {
  try {
    await prisma.requestLog.create({
      data: {
        method: metadata.method,
        path: metadata.path,
        ip: metadata.ip,
        userAgent: metadata.userAgent,
        userId: metadata.userId,
        duration: metadata.duration,
        statusCode: metadata.statusCode,
        error: metadata.error,
      },
    });
  } catch (error) {
    console.error('Failed to log request:', error);
  }
}