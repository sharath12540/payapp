require('dotenv/config');
const { PrismaClient } = require('../app/generated/prisma');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding sample users and orders...');

  // Create some users
  const alice = await prisma.user.create({
    data: {
      name: 'Alice',
      email: 'alice@example.com',
      phone: '+919876543210',
      upiId: 'alice@bankupi',
      walletBalance: 10000, // ₹10,000
      isVerified: true
    }
  });

  const bob = await prisma.user.create({
    data: {
      name: 'Bob',
      email: 'bob@example.com',
      phone: '+919876543211',
      upiId: 'bob@bankupi',
      walletBalance: 5000, // ₹5,000
      isVerified: true
    }
  });

  // Create a sample wallet transfer
  const transfer = await prisma.order.create({
    data: {
      amount: 1000,
      currency: 'INR',
      status: 'paid',
      provider: 'wallet',
      type: 'transfer',
      description: 'Dinner split',
      senderId: alice.id,
      receiverId: bob.id
    }
  });

  // Create a sample UPI payment
  const payment = await prisma.order.create({
    data: {
      amount: 2500,
      currency: 'INR',
      status: 'paid',
      provider: 'upi',
      type: 'pay',
      description: 'Groceries',
      senderId: bob.id,
      extId: 'upi_ref_123'
    }
  });

  const stats = await prisma.$transaction([
    prisma.user.count(),
    prisma.order.count()
  ]);

  console.log('Seeding complete!');
  console.log('Users:', stats[0]);
  console.log('Orders:', stats[1]);
  console.log('\nSample data:');
  console.log('- Users:', { alice: alice.id, bob: bob.id });
  console.log('- Transfer:', transfer.id);
  console.log('- Payment:', payment.id);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
