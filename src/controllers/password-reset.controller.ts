import { NextResponse } from "next/server";
import { z } from "zod";

import {
  requestPasswordReset,
  resetPassword,
  PasswordResetError,
} from "@/services/password-reset.service";

// Validate forgot-password requests.
const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
});

// Validate reset-password submissions.
const resetPasswordSchema = z.object({
  token: z.string().min(1, "Reset token is required."),
  password: z.string().min(1, "New password is required."),
});

// Request a password reset email.
export async function requestPasswordResetController(request: Request) {
  try {
    const body = await request.json();

    const validation = forgotPasswordSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { message: "Please enter a valid email address." },
        { status: 400 },
      );
    }

    await requestPasswordReset(validation.data.email);

    // Same response whether the account exists or not.
    return NextResponse.json({
      message:
        "If an eligible account exists with this email, a password reset link will be sent.",
    });
  } catch (error) {
    console.error("Password reset request error:", error);

    // Keep the response identical to prevent account enumeration.
    return NextResponse.json({
      message:
        "If an eligible account exists with this email, a password reset link will be sent.",
    });
  }
}

// Submit a new password.
export async function resetPasswordController(request: Request) {
  try {
    const body = await request.json();

    const validation = resetPasswordSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          message: "Please provide a valid reset token and password.",
        },
        { status: 400 },
      );
    }

    await resetPassword(validation.data.token, validation.data.password);

    return NextResponse.json({
      message:
        "Your password has been reset successfully. Please log in again.",
    });
  } catch (error) {
    if (error instanceof PasswordResetError) {
      return NextResponse.json({ message: error.message }, { status: 400 });
    }

    console.error("Password reset error:", error);

    return NextResponse.json(
      {
        message: "Unable to reset your password. Please try again later.",
      },
      { status: 500 },
    );
  }
}
