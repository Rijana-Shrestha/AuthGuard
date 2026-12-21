import { register } from "@/controllers/registration.controller";

export async function POST(request: Request) {
  return register(request);
}
