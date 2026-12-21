import "server-only";

import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/security/password";
import {
  consumeRateLimit,
  resetRateLimit,
} from "@/lib/security/login-rate-limit";

const LOGIN_RATE_LIMIT_SCOPE = "password-login";

export class LoginError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LoginError";
  }
}

export async function verifyLoginCredentials(
  identifier: string,
  password: string,
) {
  const normalizedIdentifier = identifier.trim().toLowerCase();
  const trimmedIdentifier = identifier.trim();

  const rateLimit = await consumeRateLimit(
    LOGIN_RATE_LIMIT_SCOPE,
    normalizedIdentifier,
  );

  if (!rateLimit.allowed) {
    throw new LoginError(
      "Too many unsuccessful login attempts. Please try again in 15 minutes.",
    );
  }

  // Always check completed accounts first.
  const user = await prisma.user.findFirst({
    where: {
      OR: [{ email: normalizedIdentifier }, { username: trimmedIdentifier }],
    },
    select: {
      id: true,
      username: true,
      email: true,
      passwordHash: true,
      emailVerifiedAt: true,
      mfaEnabled: true,
      accountStatus: true,
    },
  });

  // Existing registered user.
  if (user) {
    const passwordIsValid = await verifyPassword(user.passwordHash, password);

    if (!passwordIsValid) {
      throw new LoginError(getFailedLoginMessage(rateLimit.remainingAttempts));
    }

    await resetRateLimit(LOGIN_RATE_LIMIT_SCOPE, normalizedIdentifier);

    if (!user.emailVerifiedAt) {
      throw new LoginError("Please verify your email before logging in.");
    }

    if (!user.mfaEnabled || user.accountStatus !== "ACTIVE") {
      throw new LoginError(
        "Your account setup is incomplete. Please contact support.",
      );
    }

    return {
      type: "user" as const,
      id: user.id,
      username: user.username,
      email: user.email,
    };
  }

  // No completed account exists. Check for an incomplete registration.
  const pendingRegistration = await prisma.pendingRegistration.findFirst({
    where: {
      OR: [{ email: normalizedIdentifier }, { username: trimmedIdentifier }],
      expiresAt: { gt: new Date() },
    },
    select: {
      id: true,
      username: true,
      email: true,
      passwordHash: true,
      emailVerifiedAt: true,
      expiresAt: true,
    },
  });

  if (!pendingRegistration) {
    throw new LoginError(getFailedLoginMessage(rateLimit.remainingAttempts));
  }

  // Verify the same Argon2id password hash used during registration.
  const passwordIsValid = await verifyPassword(
    pendingRegistration.passwordHash,
    password,
  );

  if (!passwordIsValid) {
    throw new LoginError(getFailedLoginMessage(rateLimit.remainingAttempts));
  }

  await resetRateLimit(LOGIN_RATE_LIMIT_SCOPE, normalizedIdentifier);

  // Return restricted registration information only.
  // The controller will issue a pending-registration cookie,
  // never a normal authenticated session.
  return {
    type: "pending-registration" as const,
    id: pendingRegistration.id,
    email: pendingRegistration.email,
    username: pendingRegistration.username,
    emailVerified: Boolean(pendingRegistration.emailVerifiedAt),
    expiresAt: pendingRegistration.expiresAt,
  };
}

function getFailedLoginMessage(remainingAttempts: number): string {
  if (remainingAttempts === 0) {
    return "Incorrect username/email or password. This was your last attempt. Further attempts are temporarily blocked for 15 minutes.";
  }

  return `Incorrect username/email or password. ${remainingAttempts} attempt${remainingAttempts === 1 ? "" : "s"} remaining.`;
}
