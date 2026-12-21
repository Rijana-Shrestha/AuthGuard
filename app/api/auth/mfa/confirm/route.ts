import { NextResponse } from "next/server";
import { verifyMFASetup } from "@/controllers/mfa-verification.controller";

export async function POST(request: Request) {
  try {
    return await verifyMFASetup(request);
  } catch (error) {
    console.error("MFA confirmation route error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred. Please try again." },
      { status: 500 },
    );
  }
}
