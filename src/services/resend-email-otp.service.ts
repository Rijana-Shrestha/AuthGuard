import "server-only";

import { prisma } from "@/lib/prisma";
import {
  createEmailOTP,
  EmailOTPRequestLimitError,
} from "@/lib/security/email-otp";
import { sendVerificationOTP } from "@/lib/email";

export { EmailOTPRequestLimitError };

export async function resendVerificationOTP(email: string) {
  const normalizedEmail = email.trim().toLowerCase();

  // Find the account associated with this email.
  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: {
      id: true,
      email: true,
      emailVerifiedAt: true,
      accountStatus: true,
    },
  });

  // Do not reveal whether an email address has an account.
  if (!user || user.emailVerifiedAt) {
    return { accepted: true };
  }

  // Generate a new OTP and enforce existing request limits.
  const { otp } = await createEmailOTP(user.id);

  // Send the new OTP.
  await sendVerificationOTP(user.email, otp);

  return { accepted: true };
}
