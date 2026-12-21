import { generateSecret, generateURI, verify } from "otplib";

import QRCode from "qrcode";

// Application name shown in authenticator apps
const MFA_ISSUER = "Secure Auth";

// Generate a new MFA secret and QR code
export async function generateMFASetup(email: string) {
  const secret = generateSecret();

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

// Verify a six-digit authenticator code
export async function verifyMFACode(
  secret: string,
  token: string,
): Promise<boolean> {
  if (!/^\d{6}$/.test(token)) {
    return false;
  }

  const result = await verify({
    secret,
    token,
  });

  return result.valid;
}
