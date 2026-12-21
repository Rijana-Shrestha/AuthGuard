import "server-only";

import { getSession } from "../security/session";
import { getSessionToken } from "../security/cookies";

export async function getCurrentSession() {
  const token = await getSessionToken();

  if (!token) {
    return null;
  }

  return getSession(token);
}

export async function getCurrentUser() {
  const session = await getCurrentSession();

  return session?.user ?? null;
}
