require('dotenv/config');
const { PrismaClient } = require('../app/generated/prisma');

const prisma = new PrismaClient();

async function createOrder() {
  console.log('Creating a test Order...');
  const order = await prisma.order.create({
    data: {
      amount: 1999,
      currency: 'usd',
      status: 'created',
      provider: 'stripe',
      extId: null,
    },
  });

  console.log('Created Order:', order);

  const all = await prisma.order.findMany();
  console.log(`Total orders in DB: ${all.length}`);
  console.log(all[all.length - 1]);
}

async function cleanupLatestOrder() {
  console.log('Cleaning up latest test Order...');
  const latest = await prisma.order.findFirst({
    orderBy: { createdAt: 'desc' },
  });

  if (!latest) {
    console.log('No orders found to delete.');
    return;
  }

  const deleted = await prisma.order.delete({ where: { id: latest.id } });
  console.log('Deleted Order:', deleted);
}

async function main() {
  const args = process.argv.slice(2);
  const isCleanup = args.includes('--cleanup') || args.includes('-c');

  if (isCleanup) {
    await cleanupLatestOrder();
  } else {
    await createOrder();
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
