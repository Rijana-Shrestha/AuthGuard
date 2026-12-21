import { NextResponse } from "next/server";

import { getSession } from "@/lib/security/session";

import {
  getSessionToken,
  setSessionCookie,
  clearSessionCookie,
} from "@/lib/security/cookies";

import { verifyLoginMFA, MFALoginError } from "@/services/mfa-login.service";

export async function verifyLoginMFAController(request: Request) {
  try {
    const token = await getSessionToken();

    if (!token) {
      return NextResponse.json(
        { error: "Your login session has expired. Please log in again." },
        { status: 401 },
      );
    }

    const session = await getSession(token);

    if (
      !session ||
      session.revokedAt !== null ||
      session.expiresAt <= new Date() ||
      session.mfaVerifiedAt !== null ||
      !session.user.emailVerifiedAt ||
      !session.user.mfaEnabled ||
      session.user.accountStatus !== "ACTIVE"
    ) {
      await clearSessionCookie();

      return NextResponse.json(
        { error: "Invalid or expired login session. Please log in again." },
        { status: 401 },
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 },
      );
    }

    if (
      typeof body !== "object" ||
      body === null ||
      !("code" in body) ||
      typeof body.code !== "string" ||
      !/^\d{6}$/.test(body.code)
    ) {
      return NextResponse.json(
        { error: "Please enter a valid six-digit authenticator code." },
        { status: 400 },
      );
    }

    const result = await verifyLoginMFA(session.user.id, session.id, body.code);

    await setSessionCookie(token, result.expiresAt);

    return NextResponse.json(
      {
        message: "Login successful!",
        authenticated: result.verified,
      },
      { status: 200 },
    );
  } catch (error) {
    if (error instanceof MFALoginError) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }

    console.error("MFA login error:", error);

    return NextResponse.json(
      {
        error: "Unable to verify your authenticator code. Please try again.",
      },
      { status: 500 },
    );
  }
}
