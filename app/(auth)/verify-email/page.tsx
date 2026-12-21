"use client";

import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";

type VerificationResponse = {
  message?: string;
  error?: string;
  verified?: boolean;
};

type ResendResponse = {
  message?: string;
  error?: string;
  retryAfterSeconds?: number;
};

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-12">
          <p className="text-sm text-slate-600">Loading verification form...</p>
        </main>
      }
    >
      <VerifyEmailForm />
    </Suspense>
  );
}

function VerifyEmailForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const emailFromUrl = searchParams.get("email") || "";
  const emailSentFromUrl = searchParams.get("emailSent");

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [resendMessage, setResendMessage] = useState("");
  const [resendError, setResendError] = useState("");
  const [isResending, setIsResending] = useState(false);
  const [retryAfter, setRetryAfter] = useState(0);

  useEffect(() => {
    setEmail(emailFromUrl);
  }, [emailFromUrl]);

  useEffect(() => {
    if (retryAfter <= 0) return;

    const timer = window.setTimeout(() => {
      setRetryAfter((current) => Math.max(current - 1, 0));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [retryAfter]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setResendMessage("");
    setResendError("");

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid six-digit verification code.");
      return;
    }

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), otp }),
      });

      const result: VerificationResponse = await response.json();

      if (!response.ok || result.verified !== true) {
        setError(
          result.error || "Email verification failed. Please try again.",
        );
        return;
      }

      setSuccess("Email verified successfully! Redirecting to MFA setup...");
      setOtp("");

      router.replace("/setup-mfa");
    } catch {
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResendOTP() {
    setResendMessage("");
    setResendError("");
    setError("");

    if (!email.trim()) {
      setResendError("Please enter your email address first.");
      return;
    }

    setIsResending(true);

    try {
      const response = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });

      const result: ResendResponse = await response.json();

      if (!response.ok) {
        setResendError(result.error || "Unable to resend verification code.");

        if (result.retryAfterSeconds) {
          setRetryAfter(result.retryAfterSeconds);
        }

        return;
      }

      setResendMessage(
        result.message ||
          "If verification is required, a new code will be sent.",
      );

      setOtp("");
      setRetryAfter(60);
    } catch {
      setResendError("Unable to connect to the server. Please try again.");
    } finally {
      setIsResending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white">
            A
          </span>
          <span className="text-xl font-bold text-slate-900">AuthGuard</span>
        </Link>

        <div className="mt-9 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-3xl">
            ✉️
          </div>

          <h1 className="mt-5 text-2xl font-bold text-slate-900">
            Verify your email
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-600">
            Enter your email address and the six-digit verification code we sent
            you.
          </p>
        </div>

        {emailSentFromUrl === "false" && !success && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-800"
          >
            Your account has been created, but the verification email could not
            be sent. Please check your email address and try requesting a new
            verification code.
          </div>
        )}

        {success ? (
          <div
            role="status"
            className="mt-7 rounded-xl border border-green-200 bg-green-50 p-5"
          >
            <p className="font-semibold text-green-900">✓ Email verified!</p>
            <p className="mt-2 text-sm text-green-800">{success}</p>
            <p className="mt-3 text-sm text-green-800">
              Your next step is setting up multi-factor authentication.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="otp"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Six-digit verification code
              </label>
              <input
                id="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                maxLength={6}
                pattern="[0-9]{6}"
                value={otp}
                onChange={(event) =>
                  setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="000000"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-center text-2xl font-semibold tracking-[0.5em] outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
              <p className="mt-2 text-xs text-slate-500">
                Your code expires after five minutes.
              </p>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Verifying..." : "Verify email"}
            </button>

            <div className="text-center">
              <button
                type="button"
                onClick={handleResendOTP}
                disabled={isResending || retryAfter > 0 || !email}
                className="text-sm font-semibold text-blue-600 hover:text-blue-700 disabled:cursor-not-allowed disabled:text-slate-400"
              >
                {isResending
                  ? "Sending..."
                  : retryAfter > 0
                    ? `Try again in ${retryAfter} seconds`
                    : "Resend verification code"}
              </button>
            </div>

            {resendMessage && (
              <p role="status" className="text-sm text-green-700">
                {resendMessage}
              </p>
            )}

            {resendError && (
              <p role="alert" className="text-sm text-red-600">
                {resendError}
              </p>
            )}
          </form>
        )}

        <p className="mt-7 text-center text-sm text-slate-600">
          <Link
            href="/register"
            className="font-semibold text-blue-600 hover:text-blue-700"
          >
            Back to registration
          </Link>
        </p>
      </div>
    </main>
  );
}
