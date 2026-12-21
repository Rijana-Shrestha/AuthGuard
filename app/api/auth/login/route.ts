import { loginUser } from "@/controllers/login.controller";

export async function POST(request: Request) {
  return loginUser(request);
}
