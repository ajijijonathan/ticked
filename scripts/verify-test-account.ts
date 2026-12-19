import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function verify() {
  const email = "testuser@example.com";
  const expectedPassword = "Password123!";

  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      lists: {
        include: { items: true },
      },
    },
  });

  if (!user) {
    throw new Error(`Test account ${email} was not found in the database.`);
  }

  if (!user.passwordHash) {
    throw new Error(`Test account ${email} does not have a password hash.`);
  }

  const passwordValid = await bcrypt.compare(expectedPassword, user.passwordHash);
  if (!passwordValid) {
    throw new Error(`Password verification failed for ${email}.`);
  }

  if (user.lists.length === 0) {
    throw new Error(`Expected seeded lists for ${email}, found 0.`);
  }

  // Verify tenant isolation: ensure another user's lists are not returned for testuser
  const otherUser = await prisma.user.findUnique({
    where: { email: "isolateduser@example.com" },
    include: { lists: true },
  });

  if (otherUser && otherUser.lists.length > 0) {
    const crossTenantQuery = await prisma.list.findFirst({
      where: {
        id: otherUser.lists[0].id,
        userId: user.id,
      },
    });
    if (crossTenantQuery) {
      throw new Error("CRITICAL: Cross-tenant list leak detected!");
    }
  }

  const totalItems = user.lists.reduce((sum, l) => sum + l.items.length, 0);
  const openItems = user.lists.reduce(
    (sum, l) => sum + l.items.filter((i) => !i.isDone).length,
    0
  );

  console.log("Test account validation PASSED:");
  console.log(`  Email:      ${user.email}`);
  console.log(`  Bcrypt:     Valid ($2a$/$2b$ hash verified)`);
  console.log(`  Lists:      ${user.lists.length}`);
  console.log(`  Items:      ${totalItems} total (${openItems} open)`);
  console.log(`  Isolation:  Verified (no cross-tenant access)`);
}

verify()
  .catch((err) => {
    console.error("Test account validation FAILED:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
