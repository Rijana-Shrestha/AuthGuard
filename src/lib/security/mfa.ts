import "server-only";

import { generateSecret, generateURI, verify } from "otplib";
import QRCode from "qrcode";

const MFA_ISSUER = "AuthGuard";

// Generate a new secret, or reuse an existing one when refreshing setup.
export async function generateMFASetup(email: string, existingSecret?: string) {
  const secret = existingSecret ?? generateSecret();

  const otpauthUrl = generateURI({
    issuer: MFA_ISSUER,
    label: email,
    secret,
  });

  const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl);

  return {
    secret,
    qrCodeDataUrl,
  };
}

// Verify a code and return its matching time step.
export async function verifyMFACodeWithStep(
  secret: string,
  token: string,
): Promise<{ valid: boolean; timeStep?: number }> {
  if (!/^\d{6}$/.test(token)) {
    return { valid: false };
  }

  const result = await verify({
    secret,
    token,
  });

  if (!result.valid) {
    return { valid: false };
  }

  const timeStep = Math.floor(Date.now() / 30000) + result.delta;

  return {
    valid: true,
    timeStep,
  };
}

export async function verifyMFACode(
  secret: string,
  token: string,
): Promise<boolean> {
  const result = await verifyMFACodeWithStep(secret, token);
  return result.valid;
}
