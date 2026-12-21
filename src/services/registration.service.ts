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
import { createPendingRegistrationToken } from "@/lib/security/pending-registration-token";
import type { RegistrationInput } from "@/lib/security/validation";

type CaptchaSubmission = {
  token: string;
  selectedImageIds: string[];
};

const PENDING_REGISTRATION_DURATION_MS = 24 * 60 * 60 * 1000;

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
  // 1. Verify CAPTCHA before processing registration.
  const captchaVerified = await verifyCaptchaChallenge(
    captcha.token,
    captcha.selectedImageIds,
  );

  if (!captchaVerified) {
    throw new RegistrationError(
      "CAPTCHA verification failed. Please try again.",
    );
  }

  const now = new Date();

  // 2. Remove expired unfinished registrations.
  await prisma.pendingRegistration.deleteMany({
    where: {
      expiresAt: { lte: now },
    },
  });

  // 3. Check whether the username or email belongs to an existing user.
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [{ username: input.username }, { email: input.email }],
    },
    select: { id: true },
  });

  if (existingUser) {
    throw new RegistrationError("Username or email is already registered.");
  }

  // 4. Check unfinished registrations too.
  const existingPending = await prisma.pendingRegistration.findFirst({
    where: {
      OR: [{ username: input.username }, { email: input.email }],
    },
    select: { id: true },
  });

  if (existingPending) {
    throw new RegistrationError(
      "A registration with this username or email is already in progress. Please log in with your existing password to continue.",
    );
  }

  // 5. Hash the password using Argon2id.
  const passwordHash = await hashPassword(input.password);

  // 6. Generate a secure registration token.
  const { token, tokenHash } = createPendingRegistrationToken();

  const expiresAt = new Date(now.getTime() + PENDING_REGISTRATION_DURATION_MS);

  // 7. Create an unfinished registration, not an active User.
  const pendingRegistration = await prisma.pendingRegistration.create({
    data: {
      username: input.username,
      email: input.email,
      passwordHash,
      registrationTokenHash: tokenHash,
      expiresAt,
    },
    select: {
      id: true,
      username: true,
      email: true,
      expiresAt: true,
    },
  });

  // 8. Create an inactive OTP for this pending registration.
  let otpRecord: Awaited<ReturnType<typeof createEmailOTP>>;

  try {
    otpRecord = await createEmailOTP({
      pendingRegistrationId: pendingRegistration.id,
    });
  } catch (error) {
    await prisma.pendingRegistration.delete({
      where: { id: pendingRegistration.id },
    });

    throw error;
  }

  let emailSent = false;

  try {
    // 9. Send the verification email.
    await sendVerificationOTP(pendingRegistration.email, otpRecord.otp);

    // 10. Activate the OTP only after successful delivery.
    emailSent = await activateEmailOTP(
      { pendingRegistrationId: pendingRegistration.id },
      otpRecord.id,
    );

    if (!emailSent) {
      await discardEmailOTP(
        { pendingRegistrationId: pendingRegistration.id },
        otpRecord.id,
      );

      console.error(
        "Verification OTP was delivered but could not be activated.",
      );
    }
  } catch (error) {
    await discardEmailOTP(
      { pendingRegistrationId: pendingRegistration.id },
      otpRecord.id,
    );

    console.error("Verification email could not be sent:", error);
  }

  return {
    pendingRegistration,
    emailSent,
    token,
  };
}
