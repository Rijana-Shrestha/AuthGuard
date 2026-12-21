import { NextResponse } from "next/server";
import { z } from "zod";

import { getSessionToken } from "@/lib/security/cookies";
import {
  changePassword,
  ChangePasswordError,
} from "@/services/change-password.service";

// Validate the Change Password request.
const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required."),
  newPassword: z.string().min(1, "New password is required."),
});

// Handle authenticated password changes.
export async function changePasswordController(request: Request) {
  try {
    const body = await request.json();

    const validation = changePasswordSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { message: "Please provide your current and new passwords." },
        { status: 400 },
      );
    }

    const sessionToken = await getSessionToken();

    if (!sessionToken) {
      return NextResponse.json(
        { message: "Please log in to change your password." },
        { status: 401 },
      );
    }

    await changePassword(
      sessionToken,
      validation.data.currentPassword,
      validation.data.newPassword,
    );

    return NextResponse.json({
      message: "Your password has been changed successfully.",
    });
  } catch (error) {
    if (error instanceof ChangePasswordError) {
      return NextResponse.json({ message: error.message }, { status: 400 });
    }

    console.error("Change password error:", error);

    return NextResponse.json(
      { message: "Unable to change your password. Please try again later." },
      { status: 500 },
    );
  }
}
