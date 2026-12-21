import { NextResponse } from "next/server";
import { z } from "zod";

import { getSession } from "@/lib/security/session";
import { getSessionToken, setSessionCookie } from "@/lib/security/cookies";

import {
  confirmMFASetup,
  MFAVerificationError,
} from "@/services/mfa-verification.service";

const confirmationSchema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter a valid six-digit code."),
});

export async function verifyMFASetup(request: Request) {
  try {
    // 1. Retrieve the pre-MFA session.
    const token = await getSessionToken();

    if (!token) {
      return NextResponse.json(
        { error: "Please verify your email first." },
        { status: 401 },
      );
    }

    const session = await getSession(token);

    if (!session || !session.user.emailVerifiedAt) {
      return NextResponse.json(
        { error: "Your session is invalid or expired." },
        { status: 401 },
      );
    }

    if (session.user.mfaEnabled) {
      return NextResponse.json(
        { error: "MFA is already enabled for your account." },
        { status: 400 },
      );
    }

    // 2. Validate the submitted authenticator code.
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

    // 3. Confirm MFA and generate recovery codes.
    const result = await confirmMFASetup(
      session.user.id,
      session.id,
      validation.data.code,
    );

    // 4. Extend the browser cookie to match the database session.
    await setSessionCookie(token, result.expiresAt);

    // 5. Return recovery codes once.
    return NextResponse.json(
      {
        message: "Authenticator app successfully configured!",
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
