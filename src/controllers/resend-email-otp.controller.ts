import { NextResponse } from "next/server";
import { z } from "zod";

import {
  resendVerificationOTP,
  EmailOTPRequestLimitError,
} from "../services/resend-email-otp.service";

const resendSchema = z.object({
  email: z.string().email().max(254),
});

export async function resendEmailOTP(request: Request) {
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

    const validation = resendSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 },
      );
    }

    await resendVerificationOTP(validation.data.email);

    return NextResponse.json(
      {
        message:
          "If your account requires verification, a new code will be sent shortly.",
      },
      { status: 200 },
    );
  } catch (error) {
    if (error instanceof EmailOTPRequestLimitError) {
      const resendError = error as EmailOTPRequestLimitError;

      return NextResponse.json(
        {
          error: resendError.message,
          retryAfterSeconds: resendError.retryAfterSeconds,
        },
        { status: 429 },
      );
    }

    console.error("Resend OTP error:", error);

    return NextResponse.json(
      { error: "Unable to process your request. Please try again." },
      { status: 500 },
    );
  }
}
