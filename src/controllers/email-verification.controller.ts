import { NextResponse } from "next/server";
import { z } from "zod";

import {
  verifyUserEmail,
  EmailVerificationError,
} from "@/services/email-verification.service";

const verificationSchema = z.object({
  email: z.string().email().max(254),
  otp: z.string().regex(/^\d{6}$/, "Enter a valid six-digit code."),
});

export async function verifyEmail(request: Request) {
  try {
    // 1. Read the request body.
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 },
      );
    }

    // 2. Validate the submitted email and OTP.
    const validation = verificationSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Please enter a valid email address and six-digit code." },
        { status: 400 },
      );
    }

    // 3. Verify the email address.
    const result = await verifyUserEmail(
      validation.data.email,
      validation.data.otp,
    );

    // 4. Return success.
    return NextResponse.json(
      {
        message: "Email verified successfully!",
        verified: result.verified,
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
