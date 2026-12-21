import "server-only";

import { redirect } from "next/navigation";
import { getCurrentUser } from "./session";

export async function requireActiveUser() {
  const user = await getCurrentUser();

  // User must be logged in.
  if (!user) {
    redirect("/login");
  }

  // User must verify their email.
  if (!user.emailVerifiedAt) {
    redirect("/verify-email");
  }

  // Every user must enable MFA.
  if (!user.mfaEnabled) {
    redirect("/setup-mfa");
  }

  // Only active accounts can access protected pages.
  if (user.accountStatus !== "ACTIVE") {
    redirect("/login?error=account-inactive");
  }

  return user;
}
