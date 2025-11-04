import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DAILY_LIMIT = 100000; // ₹1,00,000

export async function checkDailyLimit(userId: string, amount: number): Promise<{ 
  allowed: boolean;
  remaining: number;
  error?: string;
}> {
  try {
    // Get start and end of current day in user's timezone (assuming IST)
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(startOfDay.getDate() + 1);

    // Get all transactions for today
    const todaysTransactions = await prisma.order.findMany({
      where: {
        OR: [
          { senderId: userId },
          { receiverId: userId }
        ],
        createdAt: {
          gte: startOfDay,
          lt: endOfDay
        },
        status: {
          in: ['processing', 'paid']
        }
      },
      select: {
        amount: true,
        type: true,
        senderId: true,
        receiverId: true
      }
    });

    // Calculate total outgoing amount (sent money + topups)
    let dailyTotal = 0;
    for (const tx of todaysTransactions) {
      // Only count outgoing transactions
      if (tx.senderId === userId) {
        dailyTotal += Number(tx.amount);
      }
    }

    // Check if new transaction would exceed limit
    const remaining = DAILY_LIMIT - dailyTotal;
    if (dailyTotal + amount > DAILY_LIMIT) {
      return {
        allowed: false,
        remaining,
        error: `Daily limit exceeded. Remaining limit: ₹${remaining.toLocaleString('en-IN', { 
          maximumFractionDigits: 2 
        })}`
      };
    }

    return {
      allowed: true,
      remaining
    };

  } catch (error) {
    console.error('[Daily Limit Check Error]:', error);
    return {
      allowed: false,
      remaining: 0,
      error: 'Failed to check daily limit'
    };
  }
}

export function getDailyLimit(): number {
  return DAILY_LIMIT;
}