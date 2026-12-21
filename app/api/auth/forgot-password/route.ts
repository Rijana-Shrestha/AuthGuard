import { requestPasswordResetController } from "@/controllers/password-reset.controller";

export async function POST(request: Request) {
  return requestPasswordResetController(request);
}
