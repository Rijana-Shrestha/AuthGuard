import "server-only";

import { prisma } from "@/lib/prisma";
import {
  createEmailOTP,
  activateEmailOTP,
  discardEmailOTP,
  EmailOTPRequestLimitError,
} from "@/lib/security/email-otp";
import { sendVerificationOTP } from "@/lib/email";

export { EmailOTPRequestLimitError };

export async function resendVerificationOTP(
  pendingRegistrationId: string,
  email: string,
) {
  const normalizedEmail = email.trim().toLowerCase();

  const pendingRegistration = await prisma.pendingRegistration.findFirst({
    where: {
      id: pendingRegistrationId,
      email: normalizedEmail,
      expiresAt: { gt: new Date() },
    },
    select: {
      id: true,
      email: true,
      emailVerifiedAt: true,
    },
  });

  // Keep the response generic and avoid revealing registration details.
  if (!pendingRegistration || pendingRegistration.emailVerifiedAt) {
    return { accepted: true };
  }

  const owner = {
    pendingRegistrationId: pendingRegistration.id,
  };

  const { id, otp } = await createEmailOTP(owner);

  try {
    await sendVerificationOTP(pendingRegistration.email, otp);

    const activated = await activateEmailOTP(owner, id);

    if (!activated) {
      await discardEmailOTP(owner, id);

      console.error("Resent OTP was delivered but could not be activated.");
    }
  } catch (error) {
    await discardEmailOTP(owner, id);

    console.error("Verification OTP resend failed:", error);
  }

  return { accepted: true };
}
