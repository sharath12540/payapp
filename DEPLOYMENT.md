# ZapPay Deployment Guide 🚀

**Last Updated:** December 12, 2025

This guide covers deploying ZapPay to production using Vercel (recommended) or other platforms.

---

## 📋 Pre-Deployment Checklist

### 1. Code Ready ✅
- [x] All tests passing (`npm test`)
- [x] Build succeeds (`npm run build`)
- [x] Zero security vulnerabilities
- [x] Environment variables documented

### 2. External Services Setup
Before deploying, ensure you have accounts and credentials for:

#### Required Services
- **Neon/PostgreSQL** - Database ([neon.tech](https://neon.tech))
- **Stripe** - Payment processing ([stripe.com](https://stripe.com))
- **Twilio** - SMS/OTP delivery ([twilio.com](https://twilio.com))
- **SendGrid** - Email delivery ([sendgrid.com](https://sendgrid.com))
- **Sentry** - Error monitoring ([sentry.io](https://sentry.io))

#### Optional Services
- **Redis Cloud** - Caching ([redis.com](https://redis.com))
- **Vercel** - Hosting ([vercel.com](https://vercel.com))

---

## 🎯 Option 1: Deploy to Vercel (Recommended)

### Step 1: Install Vercel CLI
```bash
npm i -g vercel
```

### Step 2: Login to Vercel
```bash
vercel login
```

### Step 3: Link Project
```bash
cd /Users/sharathraj/payapp
vercel link
```

### Step 4: Set Environment Variables
Run these commands to add all required secrets:

```bash
# Database
vercel env add DATABASE_URL production

# Authentication Secrets (generate new random strings!)
vercel env add JWT_SECRET production
vercel env add SESSION_SECRET production
vercel env add OTP_SECRET production

# Stripe
vercel env add STRIPE_SECRET_KEY production
vercel env add STRIPE_WEBHOOK_SECRET production
vercel env add NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY production

# Twilio SMS
vercel env add TWILIO_ACCOUNT_SID production
vercel env add TWILIO_AUTH_TOKEN production
vercel env add TWILIO_PHONE_NUMBER production

# SendGrid Email
vercel env add SENDGRID_API_KEY production
vercel env add SENDGRID_FROM_EMAIL production

# Sentry Monitoring
vercel env add SENTRY_DSN production

# App URL (will be your-app.vercel.app initially)
vercel env add NEXT_PUBLIC_URL production
```

**When prompted, enter the actual values for each secret.**

### Step 5: Deploy to Production
```bash
# Deploy to production
vercel --prod

# Or push to main branch (auto-deploys via GitHub Actions)
git add .
git commit -m "Deploy to production"
git push origin main
```

### Step 6: Configure Custom Domain (Optional)
```bash
# Add your domain
vercel domains add zappay.com

# Vercel will provide DNS records to configure
```

---

## 🔧 Option 2: Deploy to Other Platforms

### Railway.app
```bash
# Install Railway CLI
npm i -g @railway/cli

# Login and init
railway login
railway init

# Add environment variables in Railway dashboard
railway up
```

### Render.com
1. Connect GitHub repository
2. Select "Web Service"
3. Build Command: `npm run build`
4. Start Command: `npm start`
5. Add environment variables in dashboard

### DigitalOcean App Platform
1. Connect GitHub repository
2. Detect as Node.js app
3. Set build command: `npm run build`
4. Set run command: `npm start`
5. Add environment variables

### Docker (Self-Hosted)
```dockerfile
# Create Dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY . .
RUN npm run build
EXPOSE 5000
CMD ["npm", "start"]
```

Build and run:
```bash
docker build -t zappay .
docker run -p 5000:5000 --env-file .env.production zappay
```

---

## 🗄️ Database Setup (Neon PostgreSQL)

### Step 1: Create Database
1. Go to [neon.tech](https://neon.tech)
2. Create new project: "ZapPay Production"
3. Copy connection string

### Step 2: Run Migrations
```bash
# Set production database URL
export DATABASE_URL="postgresql://user:pass@host.neon.tech/zappay?sslmode=require"

# Push schema
npm run prisma:push

# Generate Prisma client
npx prisma generate
```

### Step 3: Seed Initial Data (Optional)
```bash
npm run prisma-seed
```

---

## 🔐 Security Configuration

### Generate Production Secrets
**NEVER use dev secrets in production!**

```bash
# Generate strong random secrets
node -e "console.log('JWT_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
node -e "console.log('SESSION_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
node -e "console.log('OTP_SECRET=' + require('crypto').randomBytes(16).toString('hex'))"
```

Copy the output and use these values in your environment variables.

### Stripe Webhook Configuration
1. Go to Stripe Dashboard → Developers → Webhooks
2. Add endpoint: `https://your-domain.com/api/webhook`
3. Select events:
   - `checkout.session.completed`
   - `payment_intent.succeeded`
   - `payment_intent.failed`
   - `charge.refunded`
4. Copy webhook signing secret → Add as `STRIPE_WEBHOOK_SECRET`

### Twilio Phone Number Setup
1. Purchase phone number in Twilio console
2. Configure messaging webhook (optional)
3. Verify sending limits and region

---

## 📊 Post-Deployment Verification

### 1. Health Check
```bash
curl https://your-domain.com/api/health
# Expected: {"status":"ok","timestamp":"..."}
```

### 2. Test Authentication
```bash
# Send OTP
curl -X POST https://your-domain.com/api/auth/otp/send \
  -H "Content-Type: application/json" \
  -d '{"phone":"+919876543210"}'

# Check your phone for OTP SMS
```

### 3. Monitor Errors
- Open Sentry dashboard: [sentry.io](https://sentry.io)
- Check for any deployment errors
- Verify error tracking is working

### 4. Test Payments
- Use Stripe test card: `4242 4242 4242 4242`
- Complete a test transaction
- Verify webhook receives events

---

## 🚨 Troubleshooting

### Build Fails with Prisma Error
```bash
# Ensure Prisma generates before build
npm run postinstall
npm run build
```

### Environment Variables Not Loading
- Check variable names match exactly (case-sensitive)
- Verify no extra spaces in values
- Re-deploy after changing env vars: `vercel --prod --force`

### Database Connection Fails
- Verify DATABASE_URL includes `?sslmode=require` for Neon
- Check IP whitelist (Neon allows all by default)
- Test connection: `npx prisma db pull`

### Stripe Webhooks Not Working
- Verify webhook URL is correct
- Check webhook signing secret matches
- Test with Stripe CLI: `stripe trigger checkout.session.completed`
- View webhook logs in Stripe dashboard

### SMS Not Sending
- Verify Twilio credentials
- Check phone number format: E.164 (`+[country][number]`)
- Verify SMS_PROVIDER is set to "twilio"
- Check Twilio console logs

---

## 📈 Monitoring & Maintenance

### Error Monitoring (Sentry)
- Dashboard: https://sentry.io/organizations/your-org/projects/zappay/
- Real-time alerts configured
- Session replay enabled

### Application Logs
```bash
# Vercel logs
vercel logs --follow

# Or in Vercel dashboard
# Project → Logs → Real-time
```

### Database Monitoring
```bash
# Open Prisma Studio
npx prisma studio

# Or use Neon dashboard
# https://console.neon.tech
```

### Performance Monitoring
- Sentry Performance tab
- Vercel Analytics (if enabled)
- Core Web Vitals

---

## 🔄 CI/CD Pipeline

### GitHub Actions (Automatic)
Already configured in `.github/workflows/ci.yml`:

**Triggers:**
- Push to `main` → Auto-deploy to production
- Push to `develop` → Run tests only
- Pull requests → Run tests and build

**Pipeline Stages:**
1. **Lint** - ESLint checks
2. **Test** - Run test suite
3. **Build** - Verify production build
4. **Security** - npm audit
5. **Deploy** - Deploy to Vercel (main branch only)

### Manual Deployment
```bash
# Deploy specific branch
vercel --prod --branch=main

# Deploy with specific environment
vercel --prod --env-file=.env.production

# Rollback to previous deployment
vercel rollback
```

---

## 🌍 Environment Configuration

### Production Environment Variables
Create `.env.production` (DO NOT COMMIT):

```bash
NODE_ENV=production

# Database
DATABASE_URL="postgresql://user:pass@host.neon.tech/zappay?sslmode=require"

# Auth Secrets (GENERATE NEW ONES!)
JWT_SECRET="<64-char-random-hex>"
SESSION_SECRET="<64-char-random-hex>"
OTP_SECRET="<32-char-random-hex>"

# Stripe
STRIPE_SECRET_KEY="sk_live_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_live_..."

# Twilio
TWILIO_ACCOUNT_SID="ACxxxxxxxxxxxxx"
TWILIO_AUTH_TOKEN="your_auth_token"
TWILIO_PHONE_NUMBER="+1234567890"
SMS_PROVIDER="twilio"

# SendGrid
SENDGRID_API_KEY="SG.xxxxxxxxxx"
SENDGRID_FROM_EMAIL="noreply@zappay.com"
SENDGRID_FROM_NAME="ZapPay"

# Sentry
SENTRY_DSN="https://xxxxx@sentry.io/xxxxx"
SENTRY_AUTH_TOKEN="your_auth_token"
SENTRY_ORG="your-org"
SENTRY_PROJECT="zappay"

# App URL
NEXT_PUBLIC_URL="https://zappay.com"

# Redis (optional)
REDIS_URL="redis://default:password@host:6379"
```

---

## 📝 Post-Deployment Tasks

### Day 1
- [ ] Verify all pages load correctly
- [ ] Test authentication flow
- [ ] Process test payment
- [ ] Check Sentry for errors
- [ ] Monitor SMS delivery rate

### Week 1
- [ ] Set up uptime monitoring (UptimeRobot/Pingdom)
- [ ] Configure alerts for critical errors
- [ ] Review transaction success rate
- [ ] Optimize slow API endpoints
- [ ] Set up database backups

### Month 1
- [ ] Implement KYC verification
- [ ] Add 2FA/MFA
- [ ] Set up fraud detection
- [ ] Add transaction analytics
- [ ] Conduct security audit

---

## 🎓 Quick Deploy Checklist

```bash
# 1. Commit all changes
git add .
git commit -m "Ready for production"

# 2. Run final checks
npm test           # All tests pass?
npm run build      # Build succeeds?
npm audit          # No vulnerabilities?

# 3. Deploy to Vercel
vercel --prod

# 4. Configure environment variables (if first time)
vercel env add DATABASE_URL production
vercel env add JWT_SECRET production
# ... (add all required env vars)

# 5. Verify deployment
curl https://your-app.vercel.app/api/health

# 6. Monitor for errors
# Check Sentry dashboard
```

---

## 🆘 Support & Resources

### Documentation
- [Next.js Deployment](https://nextjs.org/docs/deployment)
- [Vercel Deployment](https://vercel.com/docs)
- [Prisma Production](https://www.prisma.io/docs/guides/deployment)
- [Stripe Webhooks](https://stripe.com/docs/webhooks)

### Get Help
- **GitHub Issues**: Report bugs and feature requests
- **Sentry**: Automatic error tracking and alerts
- **Vercel Support**: Deployment and hosting issues

---

## ✅ Deployment Success Criteria

Your deployment is successful when:
- [x] Health check responds: `/api/health` returns 200
- [x] OTP SMS is received within 30 seconds
- [x] Test payment completes successfully
- [x] Webhook events logged in Stripe dashboard
- [x] No errors in Sentry dashboard
- [x] All pages load without console errors
- [x] Database connections stable

---

**🎉 Congratulations! ZapPay is now live in production!**

For ongoing maintenance, see [PRODUCTION_COMPLETE.md](./PRODUCTION_COMPLETE.md)
