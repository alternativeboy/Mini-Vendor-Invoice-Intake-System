import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.vendor.upsert({
    where: { email: "maria.santos@example.com" },
    update: {},
    create: {
      email: "maria.santos@example.com",
      name: "Maria Santos",
      company: "Apex Industrial Supply",
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
