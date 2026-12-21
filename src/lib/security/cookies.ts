import "server-only";

import { cookies } from "next/headers";

const SESSION_COOKIE_NAME = "auth_session";
const PENDING_REGISTRATION_COOKIE_NAME = "pending_registration";

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

export async function setSessionCookie(token: string, expiresAt: Date) {
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    ...COOKIE_OPTIONS,
    expires: expiresAt,
  });
}

export async function getSessionToken(): Promise<string | null> {
  const cookieStore = await cookies();

  return cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE_NAME, "", {
    ...COOKIE_OPTIONS,
    expires: new Date(0),
  });
}

// Restricted cookie used only during registration and mandatory MFA setup.
export async function setPendingRegistrationCookie(
  token: string,
  expiresAt: Date,
) {
  const cookieStore = await cookies();

  cookieStore.set(PENDING_REGISTRATION_COOKIE_NAME, token, {
    ...COOKIE_OPTIONS,
    expires: expiresAt,
  });
}

export async function getPendingRegistrationToken(): Promise<string | null> {
  const cookieStore = await cookies();

  return cookieStore.get(PENDING_REGISTRATION_COOKIE_NAME)?.value ?? null;
}

export async function clearPendingRegistrationCookie() {
  const cookieStore = await cookies();

  cookieStore.set(PENDING_REGISTRATION_COOKIE_NAME, "", {
    ...COOKIE_OPTIONS,
    expires: new Date(0),
  });
}
