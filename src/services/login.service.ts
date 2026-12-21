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

  const rateLimit = await consumeRateLimit(
    LOGIN_RATE_LIMIT_SCOPE,
    normalizedIdentifier,
  );

  if (!rateLimit.allowed) {
    throw new LoginError(
      "Too many unsuccessful login attempts. Please try again in 15 minutes.",
    );
  }

  const user = await prisma.user.findFirst({
    where: {
      OR: [{ email: normalizedIdentifier }, { username: identifier.trim() }],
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

  if (!user) {
    throw new LoginError(getFailedLoginMessage(rateLimit.remainingAttempts));
  }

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
      "Your account setup is incomplete. Please complete MFA setup.",
    );
  }

  return {
    id: user.id,
    username: user.username,
    email: user.email,
  };
}

function getFailedLoginMessage(remainingAttempts: number): string {
  if (remainingAttempts === 0) {
    return "Incorrect username/email or password. This was your last attempt. Further attempts are temporarily blocked for 15 minutes.";
  }

  return `Incorrect username/email or password. ${remainingAttempts} attempt${remainingAttempts === 1 ? "" : "s"} remaining.`;
}
