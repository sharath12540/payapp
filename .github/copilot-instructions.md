# ZapPay - AI Coding Agent Instructions

## Quick Start (5 Minutes)
```bash
# 1. Clone and install
git clone <repo-url> && cd zappay
npm install

# 2. Setup PostgreSQL database
creatdb zappay

# 3. Configure environment
cp .env.example .env
# Edit .env: Set DATABASE_URL, add JWT_SECRET, SESSION_SECRET, OTP_SECRET

# 4. Initialize database
npm run prisma:push
npm run prisma-seed  # Creates Alice & Bob test users

# 5. Start development server
npm run dev  # Runs on http://localhost:5000 (NOT 3000!)
```

## Project Overview
ZapPay is a Next.js 16 payment application with P2P transfers, wallet functionality, and Stripe integration. Built with TypeScript, Prisma ORM (PostgreSQL), and React 19.

**Key Project Facts:**
- Dev server: Port **5000** (not 3000)
- TypeScript path alias: `@/*` maps to project root
- Prisma client: Custom output at `app/generated/prisma`
- Auth: OTP-based (no passwords), JWT sessions with device fingerprinting
- Currency: INR (Indian Rupees) with ₹1,00,000 daily transaction limit

## Architecture & Key Patterns

### Database & Prisma
- **Custom output path**: Prisma client generates to `app/generated/prisma` (not default `node_modules`)
- Import Prisma client: `import { PrismaClient } from '@/app/generated/prisma'` or `from '@prisma/client'`
- Schema location: [prisma/schema.prisma](prisma/schema.prisma)
- Run migrations: `npm run prisma:push`
- Studio: `npm run prisma:studio`
- Seed database: `npm run prisma-seed` (creates Alice & Bob with sample transactions)

### Authentication Flow
- **OTP-based auth** (no passwords): Users authenticate via 6-digit SMS OTP
- OTPs are SHA-256 hashed before storage in `OTP` model
- Sessions use JWT tokens with custom session management in [lib/session.ts](lib/session.ts)
- Session tokens are also hashed and tracked with device fingerprints (IP + user-agent)
- Auth verification: Import `verifyAuth` from [lib/auth.ts](lib/auth.ts) in API routes
- JWT secret: `process.env.JWT_SECRET`
- Max 5 sessions per user (oldest auto-deleted when limit reached)

**⚠️ OAuth/Social Login Not Implemented:**
- Currently NO Google, Facebook, Apple, or other OAuth providers
- User model has `email` field (nullable) for future OAuth integration
- **To add Google Sign-In (like Google Pay):**
  1. Install: `npm install next-auth @auth/prisma-adapter`
  2. Update User schema:
     ```prisma
     model User {
       googleId     String?  @unique
       provider     String?  // 'google', 'facebook', 'apple'
       providerId   String?  // OAuth provider user ID
       image        String?  // Profile picture URL
       // ... existing fields
     }
     model Account {
       id                String  @id @default(cuid())
       userId            String
       type              String  // 'oauth', 'email', etc.
       provider          String  // 'google', 'facebook'
       providerAccountId String
       refresh_token     String?
       access_token      String?
       expires_at        Int?
       token_type        String?
       scope             String?
       id_token          String?
       session_state     String?
       user              User    @relation(fields: [userId], references: [id], onDelete: Cascade)
       @@unique([provider, providerAccountId])
     }
     ```
  3. Create `app/api/auth/[...nextauth]/route.ts`:
     ```typescript
     import NextAuth from 'next-auth';
     import GoogleProvider from 'next-auth/providers/google';
     import { PrismaAdapter } from '@auth/prisma-adapter';
     import { PrismaClient } from '@/app/generated/prisma';
     
     const prisma = new PrismaClient();
     
     export const authOptions = {
       adapter: PrismaAdapter(prisma),
       providers: [
         GoogleProvider({
           clientId: process.env.GOOGLE_CLIENT_ID!,
           clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
         }),
       ],
       callbacks: {
         async signIn({ user, account, profile }) {
           // Merge with existing phone-based user if email matches
           const existingUser = await prisma.user.findUnique({
             where: { email: user.email }
           });
           if (existingUser) {
             await prisma.user.update({
               where: { id: existingUser.id },
               data: { 
                 googleId: profile?.sub,
                 provider: 'google',
                 image: user.image 
               }
             });
           }
           return true;
         },
       },
     };
     
     const handler = NextAuth(authOptions);
     export { handler as GET, handler as POST };
     ```
  4. Add env vars: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`
  5. Frontend: Use `signIn('google')` from `next-auth/react`

### API Route Patterns
- All API routes in `app/api/` directory (Next.js App Router convention)
- Use `NextRequest` and `NextResponse` from `next/server`
- Authentication check pattern:
  ```typescript
  const { userId, error } = await verifyAuth(req);
  if (error) return NextResponse.json({ error }, { status: 401 });
  ```
- Use Zod schemas from [lib/validation.ts](lib/validation.ts) for input validation
- Common schemas: `phoneSchema`, `amountSchema`, `otpSchema`, `upiIdSchema`

### Payment Integration
- **Stripe** for card payments (checkout sessions & payment intents)
- Payment Intent flow: [app/api/checkout/card/payment-intent/route.ts](app/api/checkout/card/payment-intent/route.ts)
- Checkout Session flow: [app/api/checkout/session/route.ts](app/api/checkout/session/route.ts)
- Webhook endpoint: [app/api/webhook/route.ts](app/api/webhook/route.ts) (currently empty - needs implementation)
- Stripe CLI for local testing: `npm run stripe:listen` (forwards to `localhost:5000/api/webhook`)
- Order tracking in `Order` model with `extId` field for external payment IDs
- Payment types: `pay`, `transfer`, `topup`, `withdraw` (enum in schema)
- Payment providers: `stripe`, `upi`, `wallet` (enum in schema)

### P2P Transfer Flow
- Endpoint: [app/api/transfer/quick/route.ts](app/api/transfer/quick/route.ts)
- Uses Prisma `$transaction` to ensure atomicity:
  1. Create `Order` with `type: 'transfer'`
  2. Decrement sender's `walletBalance`
  3. Increment receiver's `walletBalance`
  4. Update order status to `paid`
- Daily limit check: `checkDailyLimit()` from [lib/limits.ts](lib/limits.ts) (₹1,00,000 daily limit)
- Requires UPI PIN (currently not validated - needs implementation)

### Security Features
- **Rate limiting**: `RateLimit` model tracks IP + path + timestamp
- **Session management**: Device fingerprinting (IP, user-agent, platform)
  - Suspicious activity detection on fingerprint mismatch
  - Sets `suspicious: true` and `suspiciousReason` in session
- **Security logging**: `RequestLog` and `SecurityAlert` models
- **Daily transaction limits**: ₹1,00,000 per user per day (outgoing only)
- **Input sanitization**: `sanitizeString()` in [lib/validation.ts](lib/validation.ts)

## Development Workflow

### Running the App
```bash
npm run dev           # Start dev server on port 5000 (not 3000!)
npm run build         # Production build
npm start             # Production server on port 5000
npm run lint          # Run ESLint
```

### Database Setup
1. PostgreSQL required (local or remote)
2. Set `DATABASE_URL` in `.env` (example: `postgresql://postgres:password@localhost:5432/zappay?schema=public`)
3. Run `npx prisma migrate dev` or `npm run prisma:push`
4. Seed data: `npm run prisma-seed` (creates Alice & Bob with sample wallet balances)
5. View data: `npm run prisma:studio`

### Stripe Setup
1. Set `STRIPE_SECRET_KEY` and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` in `.env`
2. Set `STRIPE_WEBHOOK_SECRET` (get from Stripe CLI)
3. Listen to webhooks locally: `npm run stripe:listen`
4. Webhook forwards to `localhost:5000/api/webhook`

### Testing Scripts
- [scripts/seed.js](scripts/seed.js) - Seed database with sample data
- [scripts/test-otp-flow.ts](scripts/test-otp-flow.ts) - Test OTP send/verify flow
- [scripts/test-server.ts](scripts/test-server.ts) - Test server endpoints
- [scripts/verify-otp.ts](scripts/verify-otp.ts) - Verify OTP codes

## Common Patterns

### Creating New API Routes
1. Create route in `app/api/<resource>/route.ts`
2. Export async functions: `POST`, `GET`, `PUT`, `DELETE`
3. Always instantiate PrismaClient at module level: `const prisma = new PrismaClient()`
4. Use try-catch with proper error responses
5. Use `validateRequest()` from [lib/validation.ts](lib/validation.ts) for input validation

### Working with Orders
- Use `OrderStatus` enum: `created`, `pending`, `processing`, `paid`, `failed`, `refunded`
- P2P transfers have `senderId` and `receiverId` relations
- Store Stripe session/payment intent IDs in `extId` field
- Currency is stored as string (default: `'INR'`)
- Amount is `Decimal` type with `@db.Decimal(10, 2)` precision

### Working with Wallet Balances
- Stored as `Decimal` in `User.walletBalance`
- Use Prisma's `increment` and `decrement` operations:
  ```typescript
  await prisma.user.update({
    where: { id: userId },
    data: { walletBalance: { increment: amount } }
  });
  ```
- Always check balance before deducting: `user.walletBalance.lt(amount)`
- Use transactions (`$transaction`) for atomic balance updates

### Frontend Components
- **Client components**: Use `"use client"` directive
- **Stripe Elements**: [app/dashboard/TopUpCardForm.tsx](app/dashboard/TopUpCardForm.tsx) shows pattern
  - Load Stripe: `loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)`
  - Wrap form in `<Elements stripe={stripePromise}>`
  - Use `useStripe()` and `useElements()` hooks
- **Auth token storage**: JWT stored in `localStorage.getItem('token')`
- **Module CSS**: Use `.module.css` files (e.g., [app/auth/auth.module.css](app/auth/auth.module.css))

### SMS Integration
- SMS utilities in [lib/sms.ts](lib/sms.ts)
- Format OTP messages: `formatOTPMessage(otp)`
- Send SMS: `sendSMS(phone, message)`

### Session Management Advanced
- Session tokens include secret salt: `process.env.SESSION_SECRET`
- Max 5 concurrent sessions (oldest deleted automatically)
- Device fingerprint checks: IP + User-Agent
- Platform detection from User-Agent (Windows, MacOS, Linux, Android, iOS)
- Session functions in [lib/session.ts](lib/session.ts):
  - `createSession(userId, request)` - Create new session with device info
  - `validateSession(request)` - Validate and update last active time
  - `revokeSession(token)` - Logout single session
  - `revokeAllSessions(userId, exceptToken?)` - Logout all/other sessions

### Request Logging & Audit Trail
- All API requests automatically logged to `RequestLog` model
- Captures: method, path, IP, user-agent, userId, duration, status code, errors
- Use `validateApiRequest()` from [lib/api.ts](lib/api.ts) for automatic logging
- Security alerts stored in `SecurityAlert` model with severity levels

## Important Files
- [prisma/schema.prisma](prisma/schema.prisma) - Database schema with all models & enums
- [lib/auth.ts](lib/auth.ts) - JWT auth verification (`verifyAuth`)
- [lib/session.ts](lib/session.ts) - Session management with device fingerprinting
- [lib/limits.ts](lib/limits.ts) - Daily transaction limit checking (₹1,00,000)
- [lib/validation.ts](lib/validation.ts) - Zod schemas & validation helpers
- [lib/otp.ts](lib/otp.ts) - OTP generation and validation
### Advanced Auth Patterns (Google Pay-like)
To build production-grade auth similar to Google Pay:

**1. Multi-Factor Authentication (MFA)**
- Add `mfaEnabled`, `mfaSecret` fields to User model
- Use `speakeasy` or `otplib` for TOTP generation
- Store backup codes (hashed) in separate table
- Require MFA for high-value transactions (>₹10,000)

**2. Biometric Authentication**
- Frontend: Use WebAuthn API (`navigator.credentials.create()`)
- Backend: Store public keys in `Authenticator` model
- Pattern:
  ```typescript
  model Authenticator {
    id              String  @id @default(cuid())
    userId          String
    credentialId    String  @unique
    publicKey       String
    counter         Int
    deviceType      String  // 'platform' (Touch ID/Face ID) or 'cross-platform'
    transports      String? // JSON array: ['usb', 'nfc', 'ble', 'internal']
    user            User    @relation(fields: [userId], references: [id], onDelete: Cascade)
    createdAt       DateTime @default(now())
  }
  ```
- Use `@simplewebauthn/server` package for verification
- Allow biometric for quick auth + high-value transaction approval

**3. Device Trust & Risk Scoring**
- Track device fingerprints: screen resolution, timezone, language, canvas hash
- Calculate risk score: new device (high), new location (medium), known device (low)
- Step-up authentication: require OTP/biometric for risky actions
- Implementation: Add `DeviceTrust` model with fields: `fingerprint`, `trustScore`, `firstSeenAt`, `lastSeenAt`

**4. Transaction PIN (like UPI PIN)**
- Add `transactionPin` (hashed) to User model
- Require 4-6 digit PIN for all P2P transfers and withdrawals
- Lock account after 3 failed attempts (24-hour cooldown)
- Pattern in transfer flow:
  ```typescript
  // Verify PIN
  const hashedPin = createHash('sha256').update(pin + process.env.PIN_SECRET).digest('hex');
  if (user.transactionPin !== hashedPin) {
    await incrementPinAttempts(userId);
    return { error: 'Invalid PIN' };
  }
  ```

**5. Smart Lock / Auto-Lock**
- Frontend: Lock app after 5 minutes of inactivity
- Use session `lastActive` timestamp to enforce server-side
- Require re-authentication (biometric or OTP) to unlock
- Store lock preference per device in `Session` model

**6. Social Login Integration Pattern**
- **Google**: Use NextAuth + GoogleProvider (see OAuth section above)
- **Apple**: Add `AppleProvider` with Sign in with Apple
- **Facebook**: Add `FacebookProvider` with limited data access
- Always link social account to phone number for payment compliance
- Require phone verification even with social login (regulatory requirement)

**7. Suspicious Activity Detection**
- Current: Basic fingerprint mismatch detection in [lib/session.ts](lib/session.ts)
- Enhanced: Add ML-based anomaly detection:
  - Unusual transaction amounts (>3x average)
  - New beneficiary + large amount
  - Login from new country/city
  - Rapid successive transactions
- Auto-lock account + send notification on high-risk activity
- Store in `SecurityAlert` model with `type`, `severity`, `metadata`- [middleware.ts](middleware.ts) - Next.js middleware (minimal, only route matching)
- [app/api/auth/otp/](app/api/auth/otp/) - OTP send/verify endpoints
- [app/api/transfer/quick/route.ts](app/api/transfer/quick/route.ts) - P2P transfer with transaction

## Environment Variables Required
```bash
DATABASE_URL                        # PostgreSQL connection string
JWT_SECRET                          # For session tokens
SESSION_SECRET                      # For session token hashing
OTP_SECRET                          # For OTP code hashing
STRIPE_SECRET_KEY                   # Stripe API key (server-side)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY  # Stripe publishable key (client-side)
STRIPE_WEBHOOK_SECRET               # Stripe webhook signing secret
NEXT_PUBLIC_URL                     # Frontend URL for Stripe redirects
NODE_ENV                            # 'development' or 'production' (affects SMS behavior)
```

**⚠️ Critical Notes:**
- `.env.example` has port 3000 in `NEXT_PUBLIC_URL` - change to port **5000** for local dev
- Missing `SESSION_SECRET` or `OTP_SECRET` will cause runtime errors
- In development, OTPs print to console instead of sending actual SMS

### Transaction History Pattern
- Endpoint: [app/api/transactions/route.ts](app/api/transactions/route.ts)
- Supports filtering: `?type=sent` or `?type=received`
- Pagination: `?limit=10&offset=0`
- Returns transactions with sender/receiver details + current balance
- Use Prisma select for specific fields (avoid overfetching)

### OTP System Details
- OTP constants in [lib/otp.ts](lib/otp.ts):
  - Length: 6 characters (hex, uppercase)
  - Expiry: 5 minutes
  - Max attempts: 3
  - Lockout: 30 minutes after max attempts
  - Exponential backoff for repeated generation
- OTP includes secret salt: `process.env.OTP_SECRET` (not just SHA-256)
- In dev mode, OTPs logged to console (see [lib/sms.ts](lib/sms.ts))

### Rate Limiting Pattern
- Use `validateApiRequest()` from [lib/api.ts](lib/api.ts) with rate limit options:
  ```typescript

## Troubleshooting

### Common Errors & Solutions

**❌ "PrismaClient is unable to run in the browser"**
- Cause: Importing Prisma in client component
- Fix: Use API routes for database operations, never import Prisma in `"use client"` components

**❌ "Invalid `prisma.user.findUnique()` invocation"**
- Cause: Prisma client not generated or outdated
- Fix: Run `npx prisma generate` or `npm run prisma:push`

**❌ "Error: connect ECONNREFUSED ::1:5432"**
- Cause: PostgreSQL not running
- Fix: Start PostgreSQL: `brew services start postgresql@14`

**❌ "JWT malformed" or "Invalid token"**
- Cause: Missing or changed `JWT_SECRET` in `.env`
- Fix: Ensure `JWT_SECRET` is set and consistent across restarts

## Production Deployment Checklist

### Pre-Deployment
- [ ] Set all environment variables in production (especially secrets: `JWT_SECRET`, `SESSION_SECRET`, `OTP_SECRET`, `PIN_SECRET`)
- [ ] Configure SMS provider (Twilio/AWS SNS) - replace console logging in [lib/sms.ts](lib/sms.ts)
- [ ] Implement Stripe webhook handler in [app/api/webhook/route.ts](app/api/webhook/route.ts)
- [ ] Set `NODE_ENV=production`
- [ ] Update `NEXT_PUBLIC_URL` to production domain
- [ ] Configure CORS for production domain
- [ ] Enable Prisma connection pooling for production database
- [ ] Set up database backups and monitoring

### Security Hardening
- [ ] Rotate all secrets (`JWT_SECRET`, `SESSION_SECRET`, `OTP_SECRET`)
- [ ] Enable HTTPS/SSL certificates
- [ ] Configure rate limiting (current: in-memory, consider Redis for distributed systems)
- [ ] Set up DDoS protection (Cloudflare/AWS WAF)
- [ ] Implement UPI PIN validation in transfer flow
- [ ] Add transaction notification system (email/SMS)
- [ ] Configure security headers in `next.config.ts`
- [ ] Set up error tracking (Sentry/Datadog)
- [ ] Enable audit logging for all financial transactions
- [ ] Implement KYC verification flow

### Performance Optimization
- [ ] Add Redis for session storage (currently database-based)
- [ ] Enable Next.js caching for static routes
- [ ] Configure CDN for static assets
- [ ] Add database indexes for frequently queried fields
- [ ] Implement query result caching for transaction history
- [ ] Set up APM monitoring (New Relic/Datadog)

### Compliance & Legal
- [ ] Add Terms of Service and Privacy Policy
- [ ] Implement user consent management
- [ ] Add transaction receipt generation
- [ ] Set up tax reporting (TDS/GST for India)
- [ ] Implement PCI-DSS compliance for card storage
- [ ] Add RBI compliance for payment aggregators (if applicable)

### Monitoring & Alerts
- [ ] Set up uptime monitoring
- [ ] Configure alerts for failed transactions
- [ ] Monitor daily transaction limits
- [ ] Track suspicious activity patterns
- [ ] Set up database connection monitoring
- [ ] Configure Stripe webhook failure alerts

**❌ "Cannot find module '@/app/generated/prisma'"**
- Cause: Prisma client not generated
- Fix: Run `npm run postinstall` or `npx prisma generate`

**❌ Port 5000 already in use**
- Cause: Another process using port 5000
- Fix: Kill process `lsof -ti:5000 | xargs kill` or change port in package.json

**❌ "OTP verification failed" in production**
- Cause: OTP_SECRET missing or changed
- Fix: Set `OTP_SECRET` in production environment variables

**❌ Stripe payment intent creation fails**
- Cause: Invalid `STRIPE_SECRET_KEY` or amount formatting
- Fix: Verify Stripe key format (starts with `sk_test_` or `sk_live_`), ensure amount is in paise (multiply by 100)
  const validation = await validateApiRequest(req, schema, {
    requireAuth: true,
    rateLimit: { max: 5, windowMs: 60000 } // 5 requests per minute
  });
  ```
- Automatically logs requests to `RequestLog` table
- Returns 429 with `Retry-After` header when limit exceeded

### Error Handling Conventions
- Always use try-catch in API routes
- Log errors to console with context: `console.error('[Context]:', err)`
- Return consistent error shape: `{ error: 'message', details?: [...] }`
- Use appropriate HTTP status codes (400, 401, 403, 404, 429, 500)
- Transaction errors: return specific messages (e.g., "Insufficient balance", "Daily limit exceeded")

### Testing & Debugging
- **Dev mode SMS**: OTPs printed to terminal console (no actual SMS sent)
- **Stripe testing**: Use `npm run stripe:listen` to see webhook events in real-time
- **Database inspection**: Use `npm run prisma:studio` for GUI data browser
- **Sample users**: Alice (+919876543210) and Bob (+919876543211) created by seed script
- **Transaction testing**: Use seed data with ₹10,000 and ₹5,000 initial balances

## Known Issues & Missing Features

### Not Implemented (Needs Development)
- **OAuth/Social Login**: No Google, Facebook, Apple, or GitHub authentication
- **Email/Password auth**: Only OTP-based phone authentication exists
- **2FA/MFA**: No two-factor authentication beyond OTP
- **Biometric auth**: No fingerprint/FaceID support
- **Magic links**: No passwordless email links
- **UPI PIN validation**: Transfer flow accepts but doesn't validate UPI PIN
- **Stripe webhooks**: [app/api/webhook/route.ts](app/api/webhook/route.ts) is empty
- **SMS provider**: Only dev console logging works (no Twilio/SNS integration)

### Known Issues & Gotchas
- Server runs on port **5000**, not default 3000
- Empty files exist: [app/dashboard/page.tsx](app/dashboard/page.tsx), [app/api/webhook/route.ts](app/api/webhook/route.ts)
- Prisma client path is non-standard - always check imports
- Session model has fields: `ip`, `userAgent`, `platform`, `suspicious`, `suspiciousReason`
- Phone format must be E.164: `+[country code][number]` (e.g., `+919876543210`)
- SMS provider not configured for production - only dev console logging works
