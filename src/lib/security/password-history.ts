import "server-only";

import argon2 from "argon2";
import { prisma } from "../prisma";

const PASSWORD_HISTORY_LIMIT = 5;

export async function isPasswordReused(
  userId: string,
  newPassword: string,
): Promise<boolean> {
  // Get the user's current password hash.
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true },
  });

  if (!user) {
    throw new Error("User not found.");
  }

  // Check against the current password.
  if (await argon2.verify(user.passwordHash, newPassword)) {
    return true;
  }

  // Get the five most recent previous password hashes.
  const previousPasswords = await prisma.passwordHistory.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: PASSWORD_HISTORY_LIMIT,
  });

  // Check against each previous password.
  for (const previous of previousPasswords) {
    if (await argon2.verify(previous.passwordHash, newPassword)) {
      return true;
    }
  }

  return false;
}

export async function savePreviousPassword(
  userId: string,
  previousPasswordHash: string,
): Promise<void> {
  // Save the password being replaced.
  await prisma.passwordHistory.create({
    data: {
      userId,
      passwordHash: previousPasswordHash,
    },
  });

  // Keep only the five most recent previous passwords.
  const oldPasswords = await prisma.passwordHistory.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    skip: PASSWORD_HISTORY_LIMIT,
    select: { id: true },
  });

  if (oldPasswords.length > 0) {
    await prisma.passwordHistory.deleteMany({
      where: {
        id: { in: oldPasswords.map((item) => item.id) },
      },
    });
  }
}
