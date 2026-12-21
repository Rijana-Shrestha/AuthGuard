import { NextResponse } from "next/server";

import { getSession } from "@/lib/security/session";

import { getSessionToken } from "@/lib/security/cookies";

import { createMFASetup, MFASetupError } from "@/services/mfa-setup.service";

export async function setupMFA() {
  try {
    // 1. Read the session cookie.
    const token = await getSessionToken();

    if (!token) {
      return NextResponse.json(
        { error: "Please verify your email or log in first." },
        { status: 401 },
      );
    }

    // 2. Validate the session.
    const session = await getSession(token);

    if (!session || !session.user.emailVerifiedAt) {
      return NextResponse.json(
        { error: "Your session is invalid or your email is not verified." },
        { status: 401 },
      );
    }

    // 3. Generate the user's MFA setup QR code.
    const result = await createMFASetup(session.user.id);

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
