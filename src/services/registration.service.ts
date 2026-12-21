import "server-only";

import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/security/password";
import { verifyCaptchaChallenge } from "@/lib/security/captcha";
import {
  createEmailOTP,
  activateEmailOTP,
  discardEmailOTP,
} from "@/lib/security/email-otp";
import { sendVerificationOTP } from "@/lib/email";
import type { RegistrationInput } from "@/lib/security/validation";

type CaptchaSubmission = {
  token: string;
  selectedImageIds: string[];
};

export class RegistrationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RegistrationError";
  }
}

export async function registerUser(
  input: RegistrationInput,
  captcha: CaptchaSubmission,
) {
  // 1. Verify CAPTCHA before creating the account.
  const captchaVerified = await verifyCaptchaChallenge(
    captcha.token,
    captcha.selectedImageIds,
  );

  if (!captchaVerified) {
    throw new RegistrationError(
      "CAPTCHA verification failed. Please try again.",
    );
  }

  // 2. Hash the password using Argon2id.
  const passwordHash = await hashPassword(input.password);

  // 3. Create a pending user account.
  const user = await prisma.user.create({
    data: {
      username: input.username,
      email: input.email,
      passwordHash,
      accountStatus: "PENDING",
      mfaEnabled: false,
    },
    select: {
      id: true,
      username: true,
      email: true,
      accountStatus: true,
      createdAt: true,
    },
  });

  // 4. Create an inactive OTP.
  const { id, otp } = await createEmailOTP(user.id);

  let emailSent = false;

  try {
    // 5. Send the OTP email.
    await sendVerificationOTP(user.email, otp);

    // 6. Activate the OTP only after successful email delivery.
    emailSent = await activateEmailOTP(user.id, id);

    if (!emailSent) {
      await discardEmailOTP(user.id, id);
      console.error(
        "Verification OTP was delivered but could not be activated.",
      );
    }
  } catch (error) {
    // Keep an undelivered OTP unusable.
    await discardEmailOTP(user.id, id);

    console.error("Verification email could not be sent or activated:", error);
  }

  return {
    user,
    emailSent,
  };
}
