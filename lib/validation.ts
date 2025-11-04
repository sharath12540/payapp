import { z } from 'zod';
import { NextRequest, NextResponse } from 'next/server';

// Common validation schemas
export const phoneSchema = z.string()
  .regex(/^\+[1-9]\d{1,14}$/, 'Invalid phone number format. Must start with + and contain 1-15 digits');

export const amountSchema = z.number()
  .positive('Amount must be positive')
  .max(100000, 'Amount cannot exceed ₹1,00,000');

export const otpSchema = z.string()
  .length(6, 'OTP must be exactly 6 digits')
  .regex(/^\d+$/, 'OTP must contain only digits');

export const upiIdSchema = z.string()
  .regex(/^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/, 'Invalid UPI ID format');

// Helper function to validate request body against a schema
export async function validateRequest<T extends z.ZodType>(
  request: NextRequest,
  schema: T,
  errorStatus = 400
): Promise<{ success: true; data: z.infer<T> } | { success: false; response: NextResponse }> {
  try {
    const body = await request.json();
    const result = schema.safeParse(body);

    if (!result.success) {
      return {
        success: false,
        response: NextResponse.json(
          {
            error: 'Validation failed',
            details: result.error.issues.map(issue => ({
              path: issue.path.join('.'),
              message: issue.message
            }))
          },
          { status: errorStatus }
        )
      };
    }

    return { success: true, data: result.data };
  } catch {
    return {
      success: false,
      response: NextResponse.json(
        { error: 'Invalid JSON payload' },
        { status: 400 }
      )
    };
  }
}

// Helper function to sanitize strings (prevent XSS)
export function sanitizeString(str: string): string {
  return str
    .replace(/[<>]/g, '') // Remove < and >
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+=/gi, '') // Remove onclick= and similar
    .trim();
}

// Helper to validate and sanitize query parameters
export function validateQueryParams<T extends z.ZodType>(
  searchParams: URLSearchParams,
  schema: T
): { success: true; data: z.infer<T> } | { success: false; error: string } {
  try {
    const params = Object.fromEntries(searchParams.entries());
    const result = schema.safeParse(params);

    if (!result.success) {
      return {
        success: false,
        error: 'Invalid query parameters'
      };
    }

    // Type assertion needed because we know the shape matches the schema
    const data = result.data as Record<string, unknown>;
    
    // Sanitize string values and maintain type safety
    const sanitized = Object.keys(data).reduce<Record<string, unknown>>((acc, key) => {
      const value = data[key];
      acc[key] = typeof value === 'string' ? sanitizeString(value) : value;
      return acc;
    }, {});

    return { success: true, data: sanitized as z.infer<T> };
  } catch {
    return { success: false, error: 'Invalid query parameters' };
  }
}