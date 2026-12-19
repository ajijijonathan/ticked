import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function daysFromNow(offsetDays: number): Date {
  const date = new Date();
  date.setHours(17, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  return date;
}

async function main() {
  const testEmail = "testuser@example.com";
  const testPassword = "Password123!";
  const passwordHash = await bcrypt.hash(testPassword, 12);

  const testUser = await prisma.user.upsert({
    where: { email: testEmail },
    update: {
      name: "Test User",
      passwordHash,
      emailVerifiedAt: new Date(),
    },
    create: {
      email: testEmail,
      name: "Test User",
      passwordHash,
      emailVerifiedAt: new Date(),
    },
  });

  // Reset test user's lists for an idempotent seed state
  await prisma.list.deleteMany({
    where: { userId: testUser.id },
  });

  await prisma.list.create({
    data: {
      title: "Work Sprint",
      color: "#d95d39",
      userId: testUser.id,
      items: {
        create: [
          {
            title: "Finalize Q4 release checklist",
            notes: "Verify SSL headers and database migration scripts",
            isDone: false,
            dueDate: daysFromNow(-1), // Overdue example
          },
          {
            title: "Review authentication middleware PR",
            notes: "Check tenant isolation and HttpOnly cookie flags",
            isDone: false,
            dueDate: daysFromNow(2),
          },
          {
            title: "Set up Prisma schema and seed data",
            notes: "Confirmed composite foreign keys for strict tenant isolation",
            isDone: true,
            dueDate: daysFromNow(-2),
          },
        ],
      },
    },
  });

  await prisma.list.create({
    data: {
      title: "Personal",
      color: "#2e7d63",
      userId: testUser.id,
      items: {
        create: [
          {
            title: "Schedule annual dental checkup",
            isDone: false,
            dueDate: daysFromNow(5),
          },
          {
            title: "Renew passport",
            notes: "Bring two passport photos",
            isDone: false,
            dueDate: daysFromNow(-3), // Overdue example
          },
          {
            title: "Read 20 pages of Designing Data-Intensive Applications",
            isDone: true,
          },
        ],
      },
    },
  });

  await prisma.list.create({
    data: {
      title: "Groceries",
      color: "#d98a1c",
      userId: testUser.id,
      items: {
        create: [
          {
            title: "Whole-grain sourdough bread",
            isDone: false,
            dueDate: daysFromNow(0),
          },
          {
            title: "Fresh spinach & cherry tomatoes",
            isDone: false,
          },
          {
            title: "Arabica coffee beans",
            isDone: true,
          },
        ],
      },
    },
  });

  // Create a second isolated user to validate multi-tenant isolation
  const secondEmail = "isolateduser@example.com";
  const secondHash = await bcrypt.hash("Password123!", 12);
  const secondUser = await prisma.user.upsert({
    where: { email: secondEmail },
    update: {
      name: "Isolated Tenant",
      passwordHash: secondHash,
      emailVerifiedAt: new Date(),
    },
    create: {
      email: secondEmail,
      name: "Isolated Tenant",
      passwordHash: secondHash,
      emailVerifiedAt: new Date(),
    },
  });

  await prisma.list.deleteMany({
    where: { userId: secondUser.id },
  });

  await prisma.list.create({
    data: {
      title: "Private Tenant Vault",
      color: "#8f4f78",
      userId: secondUser.id,
      items: {
        create: [
          {
            title: "Confidential item — never visible to testuser@example.com",
            isDone: false,
          },
        ],
      },
    },
  });

  console.log("Seeded database successfully:");
  console.log(`  - Primary test user: ${testEmail} / ${testPassword}`);
  console.log(`  - Secondary isolation user: ${secondEmail} / Password123!`);
}

main()
  .catch((err) => {
    console.error("Failed to seed database:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
