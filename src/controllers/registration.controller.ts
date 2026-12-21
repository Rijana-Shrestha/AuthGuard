import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";

import { registrationSchema } from "@/lib/security/validation";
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
    // 1. Read the incoming request.
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 },
      );
    }

    // 2. Validate registration fields.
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

    // 3. Register the user and send the verification OTP.
    const result = await createRegisteredUser(registrationData, captcha);

    // 4. Return an appropriate response.
    return NextResponse.json(
      {
        message: result.emailSent
          ? "Account created. Please check your email for your verification code."
          : "Account created, but the verification email could not be sent. Please request another code.",
        emailSent: result.emailSent,
        user: {
          username: result.user.username,
          email: result.user.email,
          accountStatus: result.user.accountStatus,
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
        { error: "Username or email is already registered." },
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
