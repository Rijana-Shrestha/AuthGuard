import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { prisma } from "@/lib/prisma";
import { decryptSecret } from "@/lib/security/encryption";
import { verifyMFACodeWithStep } from "@/lib/security/mfa";

export class MFAVerificationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MFAVerificationError";
  }
}

export async function confirmMFASetup(
  userId: string,
  sessionId: string,
  submittedCode: string,
): Promise<{
  confirmed: boolean;
  recoveryCodes: string[];
  expiresAt: Date;
}> {
  if (!/^\d{6}$/.test(submittedCode)) {
    throw new MFAVerificationError(
      "Please enter a valid six-digit authenticator code.",
    );
  }

  const setting = await prisma.mFASetting.findUnique({
    where: { userId },
  });

  if (!setting) {
    throw new MFAVerificationError(
      "Please generate your authenticator QR code first.",
    );
  }

  if (setting.confirmedAt) {
    throw new MFAVerificationError(
      "MFA is already configured for this account.",
    );
  }

  const secret = decryptSecret(setting.encryptedSecret);

  const verification = await verifyMFACodeWithStep(secret, submittedCode);

  if (!verification.valid || verification.timeStep === undefined) {
    throw new MFAVerificationError(
      "Incorrect authenticator code. Please try again.",
    );
  }

  // Generate ten unpredictable recovery codes.
  const recoveryCodes = Array.from({ length: 10 }, () =>
    randomBytes(8).toString("hex").toUpperCase().match(/.{4}/g)!.join("-"),
  );

  const now = new Date();

  const sessionExpiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  await prisma.$transaction(async (tx) => {
    // Activate MFA and record the setup code's time step atomically.
    const settingUpdate = await tx.mFASetting.updateMany({
      where: {
        userId,
        confirmedAt: null,
        lastUsedTotpStep: null,
      },
      data: {
        confirmedAt: now,
        lastUsedTotpStep: BigInt(verification.timeStep!),
      },
    });

    if (settingUpdate.count !== 1) {
      throw new MFAVerificationError(
        "MFA setup has already been completed or the code has already been used.",
      );
    }

    const sessionUpdate = await tx.session.updateMany({
      where: {
        id: sessionId,
        userId,
        revokedAt: null,
        expiresAt: { gt: now },
        mfaVerifiedAt: null,
      },
      data: {
        mfaVerifiedAt: now,
        expiresAt: sessionExpiresAt,
      },
    });

    if (sessionUpdate.count !== 1) {
      throw new MFAVerificationError(
        "Your session has expired. Please verify your email again.",
      );
    }

    await tx.user.update({
      where: { id: userId },
      data: {
        mfaEnabled: true,
        accountStatus: "ACTIVE",
      },
    });

    await tx.recoveryCode.createMany({
      data: recoveryCodes.map((code) => ({
        userId,
        codeHash: createHash("sha256")
          .update(code.replace(/-/g, ""))
          .digest("hex"),
      })),
    });
  });

  return {
    confirmed: true,
    recoveryCodes,
    expiresAt: sessionExpiresAt,
  };
}
