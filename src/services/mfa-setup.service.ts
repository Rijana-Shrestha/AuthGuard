import "server-only";

import { prisma } from "@/lib/prisma";
import { encryptSecret } from "@/lib/security/encryption";
import { generateMFASetup } from "@/lib/security/mfa";

export class MFASetupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MFASetupError";
  }
}

export async function createMFASetup(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      email: true,
      emailVerifiedAt: true,
      mfaEnabled: true,
    },
  });

  if (!user || !user.emailVerifiedAt) {
    throw new MFASetupError("Email verification is required.");
  }

  if (user.mfaEnabled) {
    throw new MFASetupError("MFA is already enabled for this account.");
  }

  const existingSetting = await prisma.mFASetting.findUnique({
    where: { userId },
    select: { confirmedAt: true },
  });

  if (existingSetting?.confirmedAt) {
    throw new MFASetupError("MFA has already been configured.");
  }

  const { secret, qrCodeDataUrl } = await generateMFASetup(user.email);

  const encryptedSecret = encryptSecret(secret);

  await prisma.mFASetting.upsert({
    where: { userId },
    create: {
      userId,
      encryptedSecret,
    },
    update: {
      encryptedSecret,
      confirmedAt: null,
    },
  });

  return {
    qrCodeDataUrl,
  };
}
