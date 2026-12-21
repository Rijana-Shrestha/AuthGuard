const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const challenge = await prisma.captchaChallenge.findFirst({
    orderBy: { createdAt: "desc" },
    select: {
      expectedImageIds: true,
      usedAt: true,
      attempts: true,
    },
  });

  console.log(challenge);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
