import { resetPasswordController } from "@/controllers/password-reset.controller";

export async function POST(request: Request) {
  return resetPasswordController(request);
}
