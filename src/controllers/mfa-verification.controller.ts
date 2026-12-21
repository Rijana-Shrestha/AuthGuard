import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";

import {
  getPendingRegistrationToken,
  setSessionCookie,
  clearPendingRegistrationCookie,
} from "@/lib/security/cookies";

import { hashPendingRegistrationToken } from "@/lib/security/pending-registration-token";

import {
  confirmMFASetup,
  MFAVerificationError,
} from "@/services/mfa-verification.service";

const confirmationSchema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter a valid six-digit code."),
});

export async function verifyMFASetup(request: Request) {
  try {
    // 1. Retrieve the restricted registration cookie.
    const token = await getPendingRegistrationToken();

    if (!token) {
      return NextResponse.json(
        { error: "Please verify your email before setting up MFA." },
        { status: 401 },
      );
    }

    // 2. Validate the registration token.
    const tokenHash = hashPendingRegistrationToken(token);

    const pendingRegistration = await prisma.pendingRegistration.findFirst({
      where: {
        registrationTokenHash: tokenHash,
        expiresAt: { gt: new Date() },
        emailVerifiedAt: { not: null },
      },
      select: {
        id: true,
      },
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

    // 3. Validate the submitted authenticator code.
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 },
      );
    }

    const validation = confirmationSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Please enter a valid six-digit authenticator code." },
        { status: 400 },
      );
    }

    // 4. Create the account and authenticated session only
    // after successful MFA verification.
    const result = await confirmMFASetup(
      pendingRegistration.id,
      validation.data.code,
      request.headers.get("user-agent") ?? undefined,
    );

    // 5. Issue the authenticated session cookie.
    await setSessionCookie(result.sessionToken, result.expiresAt);

    // 6. Remove the temporary registration cookie.
    await clearPendingRegistrationCookie();

    // 7. Return recovery codes once.
    return NextResponse.json(
      {
        message: "Your account has been created and MFA is enabled!",
        confirmed: result.confirmed,
        recoveryCodes: result.recoveryCodes,
      },
      { status: 200 },
    );
  } catch (error) {
    if (error instanceof MFAVerificationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    console.error("MFA confirmation error:", error);

    return NextResponse.json(
      {
        error: "Unable to verify your authenticator code. Please try again.",
      },
      { status: 500 },
    );
  }
}
