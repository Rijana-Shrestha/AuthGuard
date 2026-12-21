import { NextResponse } from "next/server";
import { z } from "zod";

import { verifyLoginCredentials, LoginError } from "@/services/login.service";
import { createSession } from "@/lib/security/session";
import { setSessionCookie } from "@/lib/security/cookies";

const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Enter your username or email."),
  password: z.string().min(1, "Enter your password."),
});

const MFA_PENDING_SESSION_DURATION = 5 * 60 * 1000;

export async function loginUser(request: Request) {
  try {
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 },
      );
    }

    const validation = loginSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Please enter your username/email and password." },
        { status: 400 },
      );
    }

    const user = await verifyLoginCredentials(
      validation.data.identifier,
      validation.data.password,
    );

    const session = await createSession(
      user.id,
      request.headers.get("user-agent") ?? undefined,
      MFA_PENDING_SESSION_DURATION,
    );

    await setSessionCookie(session.token, session.expiresAt);

    return NextResponse.json(
      {
        message: "Password verified. Please enter your authenticator code.",
        requiresMFA: true,
      },
      { status: 200 },
    );
  } catch (error) {
    if (error instanceof LoginError) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }

    console.error("Login error:", error);

    return NextResponse.json(
      { error: "Unable to log in. Please try again." },
      { status: 500 },
    );
  }
}
