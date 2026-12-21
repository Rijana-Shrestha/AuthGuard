import { resendEmailOTP } from "@/controllers/resend-email-otp.controller";

export async function POST(request: Request) {
  return resendEmailOTP(request);
}
