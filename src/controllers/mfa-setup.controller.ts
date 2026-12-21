import { NextResponse } from "next/server";

import { getPendingRegistrationToken } from "@/lib/security/cookies";

import { hashPendingRegistrationToken } from "@/lib/security/pending-registration-token";

import { prisma } from "@/lib/prisma";

import { createMFASetup, MFASetupError } from "@/services/mfa-setup.service";

export async function setupMFA() {
  try {
    // 1. Read the restricted pending-registration cookie.
    const token = await getPendingRegistrationToken();

    if (!token) {
      return NextResponse.json(
        { error: "Please verify your email before setting up MFA." },
        { status: 401 },
      );
    }

    // 2. Validate the token against its stored hash.
    const tokenHash = hashPendingRegistrationToken(token);

    const pendingRegistration = await prisma.pendingRegistration.findFirst({
      where: {
        registrationTokenHash: tokenHash,
        expiresAt: { gt: new Date() },
        emailVerifiedAt: { not: null },
      },
      select: { id: true },
    });

    if (!pendingRegistration) {
      return NextResponse.json(
        {
          error:
            "Your registration session is invalid or expired. Please register again.",
        },
        { status: 401 },
      );
    }

    // 3. Generate or retrieve the MFA setup QR code.
    const result = await createMFASetup(pendingRegistration.id);

    // 4. Return the QR code.
    return NextResponse.json(
      {
        message: "MFA setup QR code generated successfully.",
        qrCodeDataUrl: result.qrCodeDataUrl,
      },
      { status: 200 },
    );
  } catch (error) {
    if (error instanceof MFASetupError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    console.error("MFA setup error:", error);

    return NextResponse.json(
      { error: "Unable to start MFA setup. Please try again." },
      { status: 500 },
    );
  }
}
