import "server-only";

import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";

const MAX_ATTEMPTS = 5;
const WINDOW_DURATION_MS = 15 * 60 * 1000;
const BLOCK_DURATION_MS = 15 * 60 * 1000;

type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds: number;
  remainingAttempts: number;
};

function createRateLimitKey(scope: string, identifier: string): string {
  const normalizedIdentifier = identifier.trim().toLowerCase();

  return createHash("sha256")
    .update(`${scope}:${normalizedIdentifier}`)
    .digest("hex");
}

async function lockRateLimitKey(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  key: string,
) {
  await tx.$queryRaw`
    WITH lock_result AS MATERIALIZED (
      SELECT pg_advisory_xact_lock(hashtext(${key})::bigint)
    )
    SELECT 1::integer AS locked
    FROM lock_result
  `;
}

export async function consumeRateLimit(
  scope: string,
  identifier: string,
): Promise<RateLimitResult> {
  const key = createRateLimitKey(scope, identifier);

  return prisma.$transaction(async (tx) => {
    await lockRateLimitKey(tx, key);

    const now = new Date();

    const existing = await tx.loginRateLimit.findUnique({
      where: { key },
    });

    if (existing?.blockedUntil && existing.blockedUntil > now) {
      return {
        allowed: false,
        retryAfterSeconds: Math.ceil(
          (existing.blockedUntil.getTime() - now.getTime()) / 1000,
        ),
        remainingAttempts: 0,
      };
    }

    const windowExpired =
      !existing ||
      now.getTime() - existing.windowStartedAt.getTime() >= WINDOW_DURATION_MS;

    const attempts = windowExpired ? 1 : existing.attempts + 1;
    const windowStartedAt = windowExpired ? now : existing.windowStartedAt;

    const blockedUntil =
      attempts >= MAX_ATTEMPTS
        ? new Date(now.getTime() + BLOCK_DURATION_MS)
        : null;

    if (!existing) {
      await tx.loginRateLimit.create({
        data: {
          key,
          attempts,
          windowStartedAt,
          blockedUntil,
        },
      });
    } else {
      await tx.loginRateLimit.update({
        where: { key },
        data: {
          attempts,
          windowStartedAt,
          blockedUntil,
        },
      });
    }

    return {
      allowed: true,
      retryAfterSeconds: 0,
      remainingAttempts: Math.max(0, MAX_ATTEMPTS - attempts),
    };
  });
}

export async function resetRateLimit(
  scope: string,
  identifier: string,
): Promise<void> {
  const key = createRateLimitKey(scope, identifier);

  await prisma.$transaction(async (tx) => {
    await lockRateLimitKey(tx, key);

    await tx.loginRateLimit.deleteMany({
      where: { key },
    });
  });
}
