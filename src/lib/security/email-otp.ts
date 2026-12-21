import "server-only";

import { createHmac, randomInt } from "crypto";
import { prisma } from "@/lib/prisma";

const OTP_EXPIRY_MINUTES = 5;
const MAX_OTP_ATTEMPTS = 5;

const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_REQUESTS_PER_HOUR = 5;
const MAX_REQUESTS_PER_DAY = 10;

export class EmailOTPRequestLimitError extends Error {
  constructor(
    message: string,
    public readonly retryAfterSeconds: number,
  ) {
    super(message);
    this.name = "EmailOTPRequestLimitError";
  }
}

function hashOTP(otp: string): string {
  const secret = process.env.EMAIL_OTP_SECRET;

  if (!secret || !/^[a-f0-9]{64}$/i.test(secret)) {
    throw new Error("EMAIL_OTP_SECRET is missing or invalid.");
  }

  return createHmac("sha256", Buffer.from(secret, "hex"))
    .update(otp)
    .digest("hex");
}

export async function createEmailOTP(userId: string) {
  const otp = randomInt(100000, 1000000).toString();
  const tokenHash = hashOTP(otp);
  const now = new Date();

  const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MINUTES * 60 * 1000);

  await prisma.$transaction(async (tx) => {
    // Serialize OTP requests for this user.
    await tx.$queryRaw`
      SELECT pg_advisory_xact_lock(hashtext(${userId})::bigint)
    `;

    const latestRequest = await tx.emailOTPRequest.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    });

    // Enforce the 60-second resend cooldown.
    if (latestRequest) {
      const elapsed = now.getTime() - latestRequest.createdAt.getTime();

      if (elapsed < RESEND_COOLDOWN_MS) {
        const retryAfter = Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000);

        throw new EmailOTPRequestLimitError(
          "Please wait before requesting another verification code.",
          retryAfter,
        );
      }
    }

    // Count requests within the last hour.
    const hourlyCount = await tx.emailOTPRequest.count({
      where: {
        userId,
        createdAt: {
          gte: new Date(now.getTime() - 60 * 60 * 1000),
        },
      },
    });

    if (hourlyCount >= MAX_REQUESTS_PER_HOUR) {
      throw new EmailOTPRequestLimitError(
        "You have reached the hourly OTP request limit. Please try again later.",
        3600,
      );
    }

    // Count requests within the last 24 hours.
    const dailyCount = await tx.emailOTPRequest.count({
      where: {
        userId,
        createdAt: {
          gte: new Date(now.getTime() - 24 * 60 * 60 * 1000),
        },
      },
    });

    if (dailyCount >= MAX_REQUESTS_PER_DAY) {
      throw new EmailOTPRequestLimitError(
        "You have reached the daily OTP request limit. Please try again later.",
        86400,
      );
    }

    // Invalidate any previous unused OTP.
    await tx.emailVerification.updateMany({
      where: {
        userId,
        usedAt: null,
      },
      data: {
        usedAt: now,
      },
    });

    // Store the new OTP hash and expiry.
    await tx.emailVerification.create({
      data: {
        userId,
        tokenHash,
        expiresAt,
        attempts: 0,
      },
    });

    // Record this request for future rate-limit checks.
    await tx.emailOTPRequest.create({
      data: { userId },
    });
  });

  return { otp, expiresAt };
}

export async function verifyEmailOTP(
  userId: string,
  submittedOTP: string,
): Promise<boolean> {
  if (!/^\d{6}$/.test(submittedOTP)) {
    return false;
  }

  const tokenHash = hashOTP(submittedOTP);
  const now = new Date();

  const verification = await prisma.emailVerification.findFirst({
    where: {
      userId,
      usedAt: null,
      expiresAt: { gt: now },
      attempts: { lt: MAX_OTP_ATTEMPTS },
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      tokenHash: true,
    },
  });

  if (!verification) {
    return false;
  }

  if (verification.tokenHash !== tokenHash) {
    await prisma.emailVerification.updateMany({
      where: {
        id: verification.id,
        usedAt: null,
        expiresAt: { gt: now },
        attempts: { lt: MAX_OTP_ATTEMPTS },
      },
      data: {
        attempts: { increment: 1 },
      },
    });

    return false;
  }

  const result = await prisma.emailVerification.updateMany({
    where: {
      id: verification.id,
      tokenHash,
      usedAt: null,
      expiresAt: { gt: now },
      attempts: { lt: MAX_OTP_ATTEMPTS },
    },
    data: {
      usedAt: now,
    },
  });

  return result.count === 1;
}
