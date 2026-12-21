import { NextResponse } from "next/server";
import { setupMFA } from "@/controllers/mfa-setup.controller";

export async function POST() {
  try {
    return await setupMFA();
  } catch (error) {
    console.error("MFA setup route error:", error);

    return NextResponse.json(
      { error: "Unable to start MFA setup. Please try again." },
      { status: 500 },
    );
  }
}
