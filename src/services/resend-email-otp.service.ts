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

export async function resendVerificationOTP(email: string) {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: {
      id: true,
      email: true,
      emailVerifiedAt: true,
    },
  });

  // Do not reveal whether an email address has an account.
  if (!user || user.emailVerifiedAt) {
    return { accepted: true };
  }

  // Create an inactive OTP and enforce request limits.
  const { id, otp } = await createEmailOTP(user.id);

  try {
    // Send the OTP first.
    await sendVerificationOTP(user.email, otp);

    // Activate it only after successful delivery.
    const activated = await activateEmailOTP(user.id, id);

    if (!activated) {
      await discardEmailOTP(user.id, id);

      console.error("Resent OTP was delivered but could not be activated.");
    }
  } catch (error) {
    await discardEmailOTP(user.id, id);

    console.error("Verification OTP resend failed:", error);
  }

  // Keep the response generic to protect account privacy.
  return { accepted: true };
}
