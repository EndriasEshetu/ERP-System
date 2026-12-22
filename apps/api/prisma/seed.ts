import { PrismaClient } from '@prisma/client';

const DEFAULT_ORG_ID = '00000000-0000-0000-0000-000000000001';

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    console.error('Refusing to run development seed when NODE_ENV=production.');
    process.exit(1);
  }

  const prisma = new PrismaClient();
  try {
    await prisma.organization.upsert({
      where: { id: DEFAULT_ORG_ID },
      update: {},
      create: {
        id: DEFAULT_ORG_ID,
        name: 'Default Organization',
        slug: 'default-org',
        status: 'ACTIVE',
      },
    });
    console.log(`Seeded default organization (${DEFAULT_ORG_ID}).`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
