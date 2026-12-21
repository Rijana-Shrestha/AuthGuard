import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { getPendingRegistrationToken } from "@/lib/security/cookies";
import { hashPendingRegistrationToken } from "@/lib/security/pending-registration-token";

import {
  verifyPendingRegistrationEmail,
  EmailVerificationError,
} from "@/services/email-verification.service";

const verificationSchema = z.object({
  email: z.string().email().max(254),
  otp: z.string().regex(/^\d{6}$/),
});

export async function verifyEmail(request: Request) {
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

    const validation = verificationSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Please enter a valid email address and six-digit code." },
        { status: 400 },
      );
    }

    const pendingToken = await getPendingRegistrationToken();

    if (!pendingToken) {
      return NextResponse.json(
        {
          error:
            "Your registration session has expired. Please register again.",
        },
        { status: 401 },
      );
    }

    const tokenHash = hashPendingRegistrationToken(pendingToken);

    const pendingRegistration = await prisma.pendingRegistration.findUnique({
      where: {
        registrationTokenHash: tokenHash,
      },
      select: {
        id: true,
        email: true,
        expiresAt: true,
      },
    });

    if (
      !pendingRegistration ||
      pendingRegistration.expiresAt <= new Date() ||
      pendingRegistration.email !== validation.data.email.trim().toLowerCase()
    ) {
      return NextResponse.json(
        {
          error:
            "Your registration session is invalid or expired. Please register again.",
        },
        { status: 401 },
      );
    }

    const result = await verifyPendingRegistrationEmail(
      pendingRegistration.id,
      validation.data.email,
      validation.data.otp,
    );

    return NextResponse.json(
      {
        message:
          "Email verified successfully. Please set up multi-factor authentication.",
        verified: result.verified,
        email: result.email,
      },
      { status: 200 },
    );
  } catch (error) {
    if (error instanceof EmailVerificationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    console.error("Email verification error:", error);

    return NextResponse.json(
      { error: "Unable to verify your email. Please try again." },
      { status: 500 },
    );
  }
}
