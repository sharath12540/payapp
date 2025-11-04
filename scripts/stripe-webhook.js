#!/usr/bin/env node

import { spawn } from 'child_process';

// Get webhook endpoint from environment variable or use default
const WEBHOOK_URL = process.env.STRIPE_WEBHOOK_URL || 'http://localhost:3000/api/webhook';

// Function to start Stripe webhook listener
function startStripeWebhook() {
  console.log('Starting Stripe webhook listener...');
  console.log(`Forwarding webhooks to: ${WEBHOOK_URL}`);

  // Run stripe listen command
  const stripe = spawn('stripe', ['listen', '--forward-to', WEBHOOK_URL]);

  // Handle process output
  stripe.stdout.on('data', (data) => {
    console.log(`[Stripe CLI]: ${data}`);
  });

  stripe.stderr.on('data', (data) => {
    console.error(`[Stripe CLI Error]: ${data}`);
  });

  stripe.on('close', (code) => {
    console.log(`Stripe CLI process exited with code ${code}`);
  });

  // Handle script termination
  process.on('SIGINT', () => {
    console.log('\nStopping Stripe webhook listener...');
    stripe.kill();
    process.exit();
  });
}

// Check if Stripe CLI is installed
const checkStripeCLI = spawn('stripe', ['--version']);

checkStripeCLI.on('error', (err) => {
  if (err.code === 'ENOENT') {
    console.error('\x1b[31mError: Stripe CLI is not installed!\x1b[0m');
    console.log('\nTo install Stripe CLI:');
    console.log('\n1. On macOS with Homebrew:');
    console.log('   brew install stripe/stripe-cli/stripe');
    console.log('\n2. On Windows:');
    console.log('   scoop bucket add stripe https://github.com/stripe/scoop-stripe-cli.git');
    console.log('   scoop install stripe');
    console.log('\n3. Other installation methods:');
    console.log('   https://stripe.com/docs/stripe-cli#install');
    process.exit(1);
  }
});

checkStripeCLI.on('close', (code) => {
  if (code === 0) {
    startStripeWebhook();
  }
});