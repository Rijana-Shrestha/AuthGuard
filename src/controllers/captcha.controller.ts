import { NextResponse } from "next/server";
import {
  createCaptchaChallenge,
  verifyCaptchaChallenge,
} from "../lib/security/captcha";

export async function getCaptcha() {
  try {
    const challenge = await createCaptchaChallenge();

    return NextResponse.json(challenge, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to generate CAPTCHA challenge." },
      { status: 500 },
    );
  }
}

export async function verifyCaptcha(request: Request) {
  try {
    const body: unknown = await request.json();

    if (
      typeof body !== "object" ||
      body === null ||
      !("token" in body) ||
      !("selectedImageIds" in body)
    ) {
      return NextResponse.json(
        { error: "Invalid CAPTCHA submission." },
        { status: 400 },
      );
    }

    const { token, selectedImageIds } = body;

    if (
      typeof token !== "string" ||
      !Array.isArray(selectedImageIds) ||
      !selectedImageIds.every((id) => typeof id === "string")
    ) {
      return NextResponse.json(
        { error: "Invalid CAPTCHA submission." },
        { status: 400 },
      );
    }

    const verified = await verifyCaptchaChallenge(token, selectedImageIds);

    if (!verified) {
      return NextResponse.json(
        { error: "CAPTCHA verification failed. Please try again." },
        { status: 400 },
      );
    }

    return NextResponse.json({ verified: true });
  } catch {
    return NextResponse.json(
      { error: "Unable to verify CAPTCHA." },
      { status: 500 },
    );
  }
}
