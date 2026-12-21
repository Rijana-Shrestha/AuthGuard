import { verifyLoginMFAController } from "@/controllers/mfa-login.controller";

export async function POST(request: Request) {
  return verifyLoginMFAController(request);
}
