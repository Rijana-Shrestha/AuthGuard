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
        <p>Use this code to verify your email address:</p>
        <div style="background: #f0f5fb; padding: 20px; text-align: center; border-radius: 8px; margin: 24px 0;">
          <h1 style="color: #145faf; letter-spacing: 10px; margin: 0;">${otp}</h1>
        </div>
        <p>This code expires in <strong>5 minutes</strong>.</p>
        <p>For your security, do not share this code with anyone.</p>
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

export async function sendPasswordResetEmail(email: string, resetUrl: string) {
  const { data, error } = await resend.emails.send({
    from: FROM_EMAIL,
    to: email,
    subject: "Reset your AuthGuard password",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 30px; color: #1a1a2e;">
        <h1 style="color: #145faf;">Password Reset Request</h1>

        <p>We received a request to reset your AuthGuard password.</p>

        <p>Click the button below to choose a new password:</p>

        <div style="text-align: center; margin: 30px 0;">
          <a
            href="${resetUrl}"
            style="background: #145faf; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;"
          >
            Reset Password
          </a>
        </div>

        <p>This link expires in <strong>15 minutes</strong>.</p>

        <p>If you did not request a password reset, you can safely ignore this email.</p>

        <p>For your security, never share this link with anyone.</p>

        <p>Regards,<br />AuthGuard Security Team</p>
      </div>
    `,
  });

  if (error) {
    console.error("Password reset email error:", error);
    throw new Error("Unable to send password reset email.");
  }

  return data;
}
