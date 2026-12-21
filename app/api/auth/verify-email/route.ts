import { verifyEmail } from "../../../../src/controllers/email-verification.controller";

export async function POST(request: Request) {
  return verifyEmail(request);
}
