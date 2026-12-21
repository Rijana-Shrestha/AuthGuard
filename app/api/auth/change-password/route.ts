import { changePasswordController } from "@/controllers/change-password.controller";

export async function POST(request: Request) {
  return changePasswordController(request);
}
