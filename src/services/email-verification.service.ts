import "server-only";

import { createHmac } from "crypto";
import { prisma } from "@/lib/prisma";

const MAX_OTP_ATTEMPTS = 5;

function hashOTP(otp: string): string {
  const secret = process.env.EMAIL_OTP_SECRET;

  if (!secret || !/^[a-f0-9]{64}$/i.test(secret)) {
    throw new Error("EMAIL_OTP_SECRET is missing or invalid.");
  }

  return createHmac("sha256", Buffer.from(secret, "hex"))
    .update(otp)
    .digest("hex");
}

export class EmailVerificationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EmailVerificationError";
  }
}

export async function verifyUserEmail(email: string, submittedOTP: string) {
  if (!/^\d{6}$/.test(submittedOTP)) {
    throw new EmailVerificationError(
      "Please enter a valid six-digit verification code.",
    );
  }

  const normalizedEmail = email.trim().toLowerCase();
  const tokenHash = hashOTP(submittedOTP);
  const now = new Date();

  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { email: normalizedEmail },
      select: {
        id: true,
        emailVerifiedAt: true,
      },
    });

    if (!user) {
      return { success: false as const, reason: "INVALID" as const };
    }

    if (user.emailVerifiedAt) {
      return {
        success: false as const,
        reason: "ALREADY_VERIFIED" as const,
      };
    }

    // Only successfully delivered and activated OTPs are eligible.
    const verification = await tx.emailVerification.findFirst({
      where: {
        userId: user.id,
        activatedAt: { not: null },
        usedAt: null,
        expiresAt: { gt: now },
        attempts: { lt: MAX_OTP_ATTEMPTS },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!verification) {
      return { success: false as const, reason: "EXPIRED" as const };
    }

    if (verification.tokenHash !== tokenHash) {
      const attemptUpdate = await tx.emailVerification.updateMany({
        where: {
          id: verification.id,
          activatedAt: { not: null },
          usedAt: null,
          expiresAt: { gt: now },
          attempts: { lt: MAX_OTP_ATTEMPTS },
        },
        data: {
          attempts: { increment: 1 },
        },
      });

      if (attemptUpdate.count !== 1) {
        return { success: false as const, reason: "EXPIRED" as const };
      }

      return { success: false as const, reason: "INCORRECT" as const };
    }

    // Consume the OTP exactly once.
    const consumed = await tx.emailVerification.updateMany({
      where: {
        id: verification.id,
        tokenHash,
        activatedAt: { not: null },
        usedAt: null,
        expiresAt: { gt: now },
        attempts: { lt: MAX_OTP_ATTEMPTS },
      },
      data: {
        usedAt: now,
      },
    });

    if (consumed.count !== 1) {
      return { success: false as const, reason: "EXPIRED" as const };
    }

    // Mark the email verified in the same transaction.
    await tx.user.update({
      where: { id: user.id },
      data: {
        emailVerifiedAt: now,
      },
    });

    return {
      success: true as const,
      userId: user.id,
    };
  });

  if (!result.success) {
    switch (result.reason) {
      case "INVALID":
        throw new EmailVerificationError(
          "Invalid email address or verification code.",
        );

      case "ALREADY_VERIFIED":
        throw new EmailVerificationError(
          "This email address has already been verified.",
        );

      case "INCORRECT":
        throw new EmailVerificationError(
          "Incorrect verification code. Please try again.",
        );

      case "EXPIRED":
        throw new EmailVerificationError(
          "The verification code has expired or is no longer valid. Please request a new code.",
        );
    }
  }

  return {
    verified: true,
    email: normalizedEmail,
    userId: result.userId,
  };
}
