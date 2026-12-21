import "server-only";

import { createHash, randomBytes } from "crypto";

/**
 * Generates a cryptographically secure registration token.
 * The raw token is returned for the browser cookie.
 * Only its SHA-256 hash should be stored in the database.
 */
export function createPendingRegistrationToken() {
  const token = randomBytes(32).toString("hex");

  return {
    token,
    tokenHash: hashPendingRegistrationToken(token),
  };
}

/**
 * Hashes a registration token before database lookup or storage.
 */
export function hashPendingRegistrationToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
