import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";

import { registrationSchema } from "@/lib/security/validation";
import { setPendingRegistrationCookie } from "@/lib/security/cookies";

import {
  registerUser as createRegisteredUser,
  RegistrationError,
} from "@/services/registration.service";

const captchaSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/),
  selectedImageIds: z.array(z.string()).length(3),
});

const registrationRequestSchema = registrationSchema.extend({
  captcha: captchaSchema,
});

export async function register(request: Request) {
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

    const validation = registrationRequestSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Please check your registration details.",
          details: validation.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const { captcha, ...registrationData } = validation.data;

    const result = await createRegisteredUser(registrationData, captcha);

    // Give the browser a restricted registration cookie.
    await setPendingRegistrationCookie(
      result.token,
      result.pendingRegistration.expiresAt,
    );

    return NextResponse.json(
      {
        message: result.emailSent
          ? "Registration started. Please check your email for your verification code."
          : "Registration started, but the verification email could not be sent. Please try requesting another code.",
        emailSent: result.emailSent,
        pendingRegistration: {
          username: result.pendingRegistration.username,
          email: result.pendingRegistration.email,
          expiresAt: result.pendingRegistration.expiresAt,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof RegistrationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        {
          error:
            "Username or email is already registered or being used in another registration.",
        },
        { status: 409 },
      );
    }

    console.error("Registration error:", error);

    return NextResponse.json(
      { error: "Unable to complete registration. Please try again." },
      { status: 500 },
    );
  }
}
