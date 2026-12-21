import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { prisma } from "@/lib/prisma";
import { decryptSecret } from "@/lib/security/encryption";
import { verifyMFACodeWithStep } from "@/lib/security/mfa";

const SESSION_DURATION_DAYS = 7;

export class MFAVerificationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MFAVerificationError";
  }
}

export async function confirmMFASetup(
  pendingRegistrationId: string,
  submittedCode: string,
  userAgent?: string,
): Promise<{
  confirmed: boolean;
  recoveryCodes: string[];
  sessionToken: string;
  expiresAt: Date;
}> {
  if (!/^\d{6}$/.test(submittedCode)) {
    throw new MFAVerificationError(
      "Please enter a valid six-digit authenticator code.",
    );
  }

  const pendingRegistration = await prisma.pendingRegistration.findFirst({
    where: {
      id: pendingRegistrationId,
      expiresAt: { gt: new Date() },
      emailVerifiedAt: { not: null },
    },
  });

  if (!pendingRegistration) {
    throw new MFAVerificationError(
      "Your registration session has expired. Please register again.",
    );
  }

  if (!pendingRegistration.encryptedMfaSecret) {
    throw new MFAVerificationError(
      "Please generate your authenticator QR code first.",
    );
  }

  const secret = decryptSecret(pendingRegistration.encryptedMfaSecret);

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

  // Generate a new authenticated session token.
  const sessionToken = randomBytes(32).toString("hex");

  const sessionTokenHash = createHash("sha256")
    .update(sessionToken)
    .digest("hex");

  const now = new Date();

  const expiresAt = new Date(
    now.getTime() + SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000,
  );

  await prisma.$transaction(async (tx) => {
    // Atomically claim the pending registration and prevent
    // the same setup code from being used more than once.
    const registrationUpdate = await tx.pendingRegistration.updateMany({
      where: {
        id: pendingRegistration.id,
        expiresAt: { gt: now },
        emailVerifiedAt: { not: null },
        encryptedMfaSecret: { not: null },
        lastUsedTotpStep: null,
      },
      data: {
        lastUsedTotpStep: BigInt(verification.timeStep!),
      },
    });

    if (registrationUpdate.count !== 1) {
      throw new MFAVerificationError(
        "MFA setup has already been completed or this code has already been used.",
      );
    }

    // Create the real user account only after MFA succeeds.
    const user = await tx.user.create({
      data: {
        username: pendingRegistration.username,
        email: pendingRegistration.email,
        passwordHash: pendingRegistration.passwordHash,
        emailVerifiedAt: pendingRegistration.emailVerifiedAt,
        mfaEnabled: true,
        accountStatus: "ACTIVE",
      },
      select: {
        id: true,
      },
    });

    // Save the encrypted authenticator secret.
    await tx.mFASetting.create({
      data: {
        userId: user.id,
        encryptedSecret: pendingRegistration.encryptedMfaSecret!,
        encryptionVersion: pendingRegistration.mfaEncryptionVersion,
        confirmedAt: now,
        lastUsedTotpStep: BigInt(verification.timeStep!),
      },
    });

    // Store only hashes of the recovery codes.
    await tx.recoveryCode.createMany({
      data: recoveryCodes.map((code) => ({
        userId: user.id,
        codeHash: createHash("sha256")
          .update(code.replace(/-/g, ""))
          .digest("hex"),
      })),
    });

    // Create the fully authenticated session.
    await tx.session.create({
      data: {
        userId: user.id,
        tokenHash: sessionTokenHash,
        expiresAt,
        userAgent,
        mfaVerifiedAt: now,
      },
    });

    // Remove the temporary registration record.
    await tx.pendingRegistration.delete({
      where: {
        id: pendingRegistration.id,
      },
    });
  });

  return {
    confirmed: true,
    recoveryCodes,
    sessionToken,
    expiresAt,
  };
}
