import { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

interface AuthPayload {
  userId?: string;
  phone?: string;
  error?: string;
}

export async function verifyAuth(req: NextRequest): Promise<AuthPayload> {
  try {
    const token = req.headers.get('authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return { error: 'No token provided' };
    }

    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string; phone: string };
    return {
      userId: decoded.userId,
      phone: decoded.phone
    };
  } catch (err) {
    return { error: 'Invalid token' };
  }
}