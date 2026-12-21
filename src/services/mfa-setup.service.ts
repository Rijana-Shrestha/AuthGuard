import "server-only";

import { prisma } from "@/lib/prisma";
import { encryptSecret, decryptSecret } from "@/lib/security/encryption";
import { generateMFASetup } from "@/lib/security/mfa";

export class MFASetupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MFASetupError";
  }
}

export async function createMFASetup(pendingRegistrationId: string) {
  const pendingRegistration = await prisma.pendingRegistration.findFirst({
    where: {
      id: pendingRegistrationId,
      expiresAt: { gt: new Date() },
    },
    select: {
      id: true,
      email: true,
      emailVerifiedAt: true,
      encryptedMfaSecret: true,
    },
  });

  if (!pendingRegistration) {
    throw new MFASetupError(
      "Your registration session has expired. Please register again.",
    );
  }

  if (!pendingRegistration.emailVerifiedAt) {
    throw new MFASetupError("Please verify your email before setting up MFA.");
  }

  let secret: string;

  if (pendingRegistration.encryptedMfaSecret) {
    // Reuse the existing secret so refreshing the page does not
    // invalidate the authenticator app already configured.
    secret = decryptSecret(pendingRegistration.encryptedMfaSecret);
  } else {
    const setup = await generateMFASetup(pendingRegistration.email);
    const encryptedSecret = encryptSecret(setup.secret);

    // Save only if another request has not already saved a secret.
    const saved = await prisma.pendingRegistration.updateMany({
      where: {
        id: pendingRegistration.id,
        encryptedMfaSecret: null,
        emailVerifiedAt: { not: null },
        expiresAt: { gt: new Date() },
      },
      data: {
        encryptedMfaSecret: encryptedSecret,
        mfaEncryptionVersion: 1,
      },
    });

    if (saved.count === 1) {
      secret = setup.secret;
    } else {
      // Another setup request may have saved the secret first.
      const latest = await prisma.pendingRegistration.findUnique({
        where: { id: pendingRegistration.id },
        select: { encryptedMfaSecret: true },
      });

      if (!latest?.encryptedMfaSecret) {
        throw new MFASetupError(
          "Unable to prepare MFA setup. Please try again.",
        );
      }

      secret = decryptSecret(latest.encryptedMfaSecret);
    }
  }

  const { qrCodeDataUrl } = await generateMFASetup(
    pendingRegistration.email,
    secret,
  );

  return { qrCodeDataUrl };
}
