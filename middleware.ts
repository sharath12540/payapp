// middleware.ts
import { NextResponse } from 'next/server';

// Only cheap, synchronous checks here (no DB, no Prisma, no Node-only APIs)
export function middleware() {
  return NextResponse.next();
}

// Optional: limit where it runs
export const config = {
  matcher: ['/dashboard/:path*', '/transfer/:path*', '/api/:path*'],
};
