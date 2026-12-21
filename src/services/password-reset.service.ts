import "server-only";

import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { sendPasswordResetEmail } from "@/lib/email";
import { hashPassword, passwordSchema } from "@/lib/security/password";
import { isPasswordReused } from "@/lib/security/password-history";

const RESET_TOKEN_EXPIRY_MINUTES = 15;
const MAX_RESET_REQUESTS_PER_HOUR = 3;

function hashResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export class PasswordResetError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PasswordResetError";
  }
}

// STEP 1: Request a password reset email.
export async function requestPasswordReset(email: string): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();

  // Check for a completed user first.
  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: {
      id: true,
      email: true,
      emailVerifiedAt: true,
      accountStatus: true,
    },
  });

  let ownerFilter: {
    userId?: string;
    pendingRegistrationId?: string;
  };

  let recipientEmail: string;

  if (user) {
    if (!user.emailVerifiedAt || user.accountStatus !== "ACTIVE") {
      return;
    }

    ownerFilter = { userId: user.id };
    recipientEmail = user.email;
  } else {
    // If no completed user exists, check pending registration.
    const pendingRegistration = await prisma.pendingRegistration.findUnique({
      where: { email: normalizedEmail },
      select: {
        id: true,
        email: true,
        expiresAt: true,
      },
    });

    // Do not reveal whether an account exists.
    if (!pendingRegistration || pendingRegistration.expiresAt <= new Date()) {
      return;
    }

    ownerFilter = {
      pendingRegistrationId: pendingRegistration.id,
    };

    recipientEmail = pendingRegistration.email;
  }

  // Limit reset requests to three per hour per account.
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

  const recentRequests = await prisma.passwordReset.count({
    where: {
      ...ownerFilter,
      createdAt: { gte: oneHourAgo },
    },
  });

  if (recentRequests >= MAX_RESET_REQUESTS_PER_HOUR) {
    return;
  }

  // Generate a cryptographically secure reset token.
  const token = randomBytes(32).toString("hex");
  const tokenHash = hashResetToken(token);

  const expiresAt = new Date(
    Date.now() + RESET_TOKEN_EXPIRY_MINUTES * 60 * 1000,
  );

  // Invalidate previous unused reset links.
  await prisma.passwordReset.updateMany({
    where: {
      ...ownerFilter,
      usedAt: null,
    },
    data: {
      usedAt: new Date(),
    },
  });

  // Store only the token hash in the database.
  const resetRequest = await prisma.passwordReset.create({
    data: {
      ...ownerFilter,
      tokenHash,
      expiresAt,
    },
  });

  const appUrl = process.env.APP_URL;

  if (!appUrl) {
    await prisma.passwordReset.update({
      where: { id: resetRequest.id },
      data: { usedAt: new Date() },
    });

    throw new Error("APP_URL is not configured.");
  }

  const resetUrl = `${appUrl.replace(/\/$/, "")}/reset-password?token=${encodeURIComponent(token)}`;

  try {
    await sendPasswordResetEmail(recipientEmail, resetUrl);
  } catch (error) {
    // Invalidate the token if email delivery fails.
    await prisma.passwordReset.update({
      where: { id: resetRequest.id },
      data: { usedAt: new Date() },
    });

    throw error;
  }
}

// STEP 2: Reset the password.
export async function resetPassword(
  token: string,
  newPassword: string,
): Promise<void> {
  // Validate the password against the existing password policy.
  const passwordValidation = passwordSchema.safeParse(newPassword);

  if (!passwordValidation.success) {
    throw new PasswordResetError(
      passwordValidation.error.issues[0]?.message ??
        "Please choose a stronger password.",
    );
  }

  // Validate the reset token format.
  if (!token || !/^[a-f0-9]{64}$/i.test(token)) {
    throw new PasswordResetError("Invalid or expired password reset link.");
  }

  const tokenHash = hashResetToken(token);

  // Find the reset request and its possible owner.
  const resetRequest = await prisma.passwordReset.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          passwordHash: true,
          emailVerifiedAt: true,
          accountStatus: true,
        },
      },
      pendingRegistration: {
        select: {
          id: true,
          passwordHash: true,
          emailVerifiedAt: true,
          expiresAt: true,
        },
      },
    },
  });

  const now = new Date();

  if (!resetRequest || resetRequest.usedAt || resetRequest.expiresAt <= now) {
    throw new PasswordResetError("Invalid or expired password reset link.");
  }

  // Ensure exactly one account owns the reset request.
  const user = resetRequest.user;
  const pendingRegistration = resetRequest.pendingRegistration;

  if (Boolean(user) === Boolean(pendingRegistration)) {
    throw new PasswordResetError("Invalid or expired password reset link.");
  }

  // Hash the new password using Argon2id.
  const newPasswordHash = await hashPassword(newPassword);

  // BRANCH 1: Completed user account.
  if (user) {
    if (!user.emailVerifiedAt || user.accountStatus !== "ACTIVE") {
      throw new PasswordResetError("Invalid or expired password reset link.");
    }

    // Prevent reuse of the current or five previous passwords.
    const passwordReused = await isPasswordReused(user.id, newPassword);

    if (passwordReused) {
      throw new PasswordResetError(
        "You cannot reuse your current or five previous passwords.",
      );
    }

    const previousPasswordHash = user.passwordHash;

    await prisma.$transaction(async (tx) => {
      // Atomically consume the reset token.
      const claimedToken = await tx.passwordReset.updateMany({
        where: {
          id: resetRequest.id,
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
        data: {
          usedAt: new Date(),
        },
      });

      if (claimedToken.count !== 1) {
        throw new PasswordResetError(
          "This reset link has already been used or has expired.",
        );
      }

      // Save the previous password hash.
      await tx.passwordHistory.create({
        data: {
          userId: user.id,
          passwordHash: previousPasswordHash,
        },
      });

      // Keep only the five most recent previous password hashes.
      const oldHistory = await tx.passwordHistory.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        skip: 5,
        select: { id: true },
      });

      if (oldHistory.length > 0) {
        await tx.passwordHistory.deleteMany({
          where: {
            id: { in: oldHistory.map((item) => item.id) },
          },
        });
      }

      // Update the user's password.
      await tx.user.update({
        where: { id: user.id },
        data: {
          passwordHash: newPasswordHash,
          passwordChangedAt: new Date(),
        },
      });

      // Revoke all existing sessions.
      await tx.session.updateMany({
        where: {
          userId: user.id,
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      });

      // Invalidate any other outstanding reset links.
      await tx.passwordReset.updateMany({
        where: {
          userId: user.id,
          usedAt: null,
        },
        data: {
          usedAt: new Date(),
        },
      });
    });

    return;
  }

  // BRANCH 2: Pending registration.
  if (!pendingRegistration) {
    throw new PasswordResetError("Invalid or expired password reset link.");
  }

  if (pendingRegistration.expiresAt <= now) {
    throw new PasswordResetError("Invalid or expired password reset link.");
  }

  // Update the temporary registration without creating a User or session.
  await prisma.$transaction(async (tx) => {
    // Atomically consume the reset token.
    const claimedToken = await tx.passwordReset.updateMany({
      where: {
        id: resetRequest.id,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      data: {
        usedAt: new Date(),
      },
    });

    if (claimedToken.count !== 1) {
      throw new PasswordResetError(
        "This reset link has already been used or has expired.",
      );
    }

    // Update only the password and email verification status.
    const updatedRegistration = await tx.pendingRegistration.updateMany({
      where: {
        id: pendingRegistration.id,
        expiresAt: { gt: new Date() },
      },
      data: {
        passwordHash: newPasswordHash,
        emailVerifiedAt: pendingRegistration.emailVerifiedAt ?? new Date(),
      },
    });

    if (updatedRegistration.count !== 1) {
      throw new PasswordResetError(
        "This registration has expired. Please register again.",
      );
    }

    // Invalidate any other outstanding reset links.
    await tx.passwordReset.updateMany({
      where: {
        pendingRegistrationId: pendingRegistration.id,
        usedAt: null,
      },
      data: {
        usedAt: new Date(),
      },
    });
  });
}
