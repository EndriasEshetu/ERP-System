import { PrismaClient } from '@prisma/client';

/**
 * Manual one-off script to assign an existing user to an existing organization
 * (e.g., Default Organization 00000000-0000-0000-0000-000000000001 after upgrade).
 *
 * Usage:
 *   npx tsx prisma/assign-org-member.ts --email user@example.com [--org 00000000-0000-0000-0000-000000000001]
 */
const DEFAULT_ORG_ID = '00000000-0000-0000-0000-000000000001';

function getArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  return idx !== -1 ? process.argv[idx + 1] : undefined;
}

async function main(): Promise<void> {
  const email = getArg('--email')?.toLowerCase().trim();
  const organizationId = getArg('--org')?.trim() || DEFAULT_ORG_ID;

  if (!email) {
    console.error('Missing required --email <user-email> argument.');
    process.exit(1);
  }

  const prisma = new PrismaClient();
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      console.error(`User not found: ${email}`);
      process.exit(1);
    }

    const org = await prisma.organization.findUnique({ where: { id: organizationId } });
    if (!org) {
      console.error(`Organization not found: ${organizationId}`);
      process.exit(1);
    }

    const existing = await prisma.organizationMember.findUnique({ where: { userId: user.id } });
    if (existing) {
      console.error(
        `User ${email} already belongs to organization ${existing.organizationId}. No changes made.`
      );
      process.exit(1);
    }

    const member = await prisma.organizationMember.create({
      data: {
        organizationId: org.id,
        userId: user.id,
        status: 'ACTIVE',
      },
    });

    console.log(
      `Assigned user ${email} (${user.id}) to organization ${org.slug} (${org.id}), membership=${member.id}.`
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Assignment failed:', err);
  process.exit(1);
});
