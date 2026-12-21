import "server-only";

import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

const FROM_EMAIL = "AuthGuard <onboarding@resend.dev>";

export async function sendVerificationOTP(email: string, otp: string) {
  const { data, error } = await resend.emails.send({
    from: FROM_EMAIL,
    to: email,
    subject: "Your AuthGuard email verification code",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 30px; color: #1a1a2e;">
        <h1 style="color: #145faf;">Verify your email</h1>

        <p>Thank you for registering with AuthGuard.</p>

        <p>Use the following verification code to verify your email address:</p>

        <div style="background: #f0f5fb; padding: 20px; text-align: center; border-radius: 8px; margin: 24px 0;">
          <h1 style="color: #145faf; letter-spacing: 10px; margin: 0;">
            ${otp}
          </h1>
        </div>

        <p>This code expires in <strong>5 minutes</strong>.</p>

        <p>For your security, do not share this code with anyone.</p>

        <p>If you did not create an AuthGuard account, you can ignore this email.</p>

        <p>Regards,<br />AuthGuard Security Team</p>
      </div>
    `,
  });

  if (error) {
    console.error("Resend email error:", error);
    throw new Error("Unable to send verification email.");
  }

  return data;
}
