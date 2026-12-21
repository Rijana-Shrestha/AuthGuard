import {
  getCaptcha,
  verifyCaptcha,
} from "../../../src/controllers/captcha.controller";

export async function GET() {
  return getCaptcha();
}

export async function POST(request: Request) {
  return verifyCaptcha(request);
}
