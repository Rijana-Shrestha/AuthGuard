import "server-only";

import { createHash, randomBytes } from "crypto";
import { prisma } from "../prisma";

const SESSION_DURATION_DAYS = 7;

function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(
  userId: string,
  userAgent?: string,
  durationMs: number = SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000,
) {
  // Generate a secure, unpredictable session token.
  const token = randomBytes(32).toString("hex");

  // Store only the token's hash in the database.
  const tokenHash = hashSessionToken(token);

  const expiresAt = new Date(Date.now() + durationMs);

  await prisma.session.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
      userAgent,
    },
  });

  // Return the original token only so it can be placed in a cookie.
  return { token, expiresAt };
}

export async function getSession(token: string) {
  if (!token) return null;

  const tokenHash = hashSessionToken(token);

  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          email: true,
          emailVerifiedAt: true,
          mfaEnabled: true,
          accountStatus: true,
          passwordChangedAt: true,
        },
      },
    },
  });

  if (!session) return null;

  if (session.revokedAt || session.expiresAt <= new Date()) {
    return null;
  }

  return session;
}

export async function revokeSession(token: string) {
  if (!token) return;

  const tokenHash = hashSessionToken(token);

  await prisma.session.updateMany({
    where: {
      tokenHash,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
}

export async function revokeAllUserSessions(userId: string) {
  await prisma.session.updateMany({
    where: {
      userId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
}

export async function isMFAVerifiedSession(token: string): Promise<boolean> {
  const session = await getSession(token);

  if (!session) return false;

  return (
    session.user.emailVerifiedAt !== null &&
    session.user.mfaEnabled &&
    session.mfaVerifiedAt !== null
  );
}
