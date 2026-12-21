import "server-only";

import { createHmac, randomInt } from "crypto";
import { prisma } from "@/lib/prisma";

const OTP_EXPIRY_MINUTES = 5;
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

async function lockUserOTPRequests(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  userId: string,
) {
  await tx.$queryRaw`
    WITH lock_result AS MATERIALIZED (
      SELECT pg_advisory_xact_lock(hashtext(${userId})::bigint)
    )
    SELECT 1::integer AS locked
    FROM lock_result
  `;
}

export async function createEmailOTP(userId: string) {
  const otp = randomInt(100000, 1000000).toString();
  const tokenHash = hashOTP(otp);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MINUTES * 60 * 1000);

  const verification = await prisma.$transaction(async (tx) => {
    await lockUserOTPRequests(tx, userId);

    const latestRequest = await tx.emailOTPRequest.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    });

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

    // Save the new OTP as inactive until its email is delivered.
    const created = await tx.emailVerification.create({
      data: {
        userId,
        tokenHash,
        expiresAt,
        attempts: 0,
        activatedAt: null,
      },
      select: {
        id: true,
      },
    });

    await tx.emailOTPRequest.create({
      data: { userId },
    });

    return created;
  });

  return {
    id: verification.id,
    otp,
    expiresAt,
  };
}

export async function activateEmailOTP(
  userId: string,
  verificationId: string,
): Promise<boolean> {
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    await lockUserOTPRequests(tx, userId);

    // Activate only a valid, unused candidate OTP.
    const activated = await tx.emailVerification.updateMany({
      where: {
        id: verificationId,
        userId,
        activatedAt: null,
        usedAt: null,
        expiresAt: { gt: now },
        attempts: { lt: 5 },
      },
      data: {
        activatedAt: now,
      },
    });

    if (activated.count !== 1) {
      return false;
    }

    // Invalidate older active OTPs only after successful delivery.
    await tx.emailVerification.updateMany({
      where: {
        userId,
        id: { not: verificationId },
        activatedAt: { not: null },
        usedAt: null,
      },
      data: {
        usedAt: now,
      },
    });

    return true;
  });
}

export async function discardEmailOTP(
  userId: string,
  verificationId: string,
): Promise<void> {
  await prisma.emailVerification.updateMany({
    where: {
      id: verificationId,
      userId,
      activatedAt: null,
      usedAt: null,
    },
    data: {
      usedAt: new Date(),
    },
  });
}
