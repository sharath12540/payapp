export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth';
import { prisma } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    // Verify authentication
    const auth = await verifyAuth(req);
    if (!auth.userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get query parameters
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get('limit') || '10');
    const offset = parseInt(searchParams.get('offset') || '0');
    const type = searchParams.get('type'); // 'sent' or 'received'

    // Build filters
    let where = {
      OR: [
        { senderId: auth.userId },
        { receiverId: auth.userId }
      ]
    };

    if (type === 'sent') {
      where = { OR: [{ senderId: auth.userId }] };
    } else if (type === 'received') {
      where = { OR: [{ receiverId: auth.userId }] };
    }

    // Get transactions with pagination
    const [transactions, total] = await prisma.$transaction([
      prisma.order.findMany({
        where,
        select: {
          id: true,
          amount: true,
          currency: true,
          status: true,
          type: true,
          provider: true,
          description: true,
          createdAt: true,
          sender: {
            select: {
              id: true,
              name: true,
              phone: true,
              upiId: true
            }
          },
          receiver: {
            select: {
              id: true,
              name: true,
              phone: true,
              upiId: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit
      }),
      prisma.order.count({ where })
    ]);

    // Get user's current balance
    const user = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: { walletBalance: true }
    });

    return NextResponse.json({
      transactions,
      total,
      currentBalance: user?.walletBalance,
      pagination: {
        offset,
        limit,
        hasMore: offset + transactions.length < total
      }
    });

  } catch (err) {
    console.error('Error fetching transactions:', err);
    return NextResponse.json(
      { error: 'Failed to fetch transactions' },
      { status: 500 }
    );
  }
}