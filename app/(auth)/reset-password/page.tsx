"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  evaluatePasswordStrength,
  getPasswordStrengthColors,
} from "@/lib/security/password-strength";

function EyeIcon({ visible }: { visible: boolean }) {
  return visible ? (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path d="M3 3l18 18" />
      <path d="M10.6 10.6a2 2 0 002.8 2.8" />
      <path d="M9.9 5.2A10.8 10.8 0 0112 5c5 0 8.3 4.2 9.5 7-.5 1.2-1.4 2.5-2.6 3.6" />
      <path d="M6.2 6.2C4.3 7.4 3 9.3 2.5 12c1.2 2.8 4.5 7 9.5 7 1 0 2-.2 2.9-.5" />
    </svg>
  ) : (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path d="M2.5 12s3.3-7 9.5-7 9.5 7 9.5 7-3.3 7-9.5 7-9.5-7-9.5-7z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const strength = evaluatePasswordStrength(password);
  const strengthColors = getPasswordStrengthColors(strength.score);

  const requirements = [
    {
      label: "At least 12 characters",
      passed: password.length >= 12,
    },
    {
      label: "One uppercase letter (A-Z)",
      passed: /[A-Z]/.test(password),
    },
    {
      label: "One lowercase letter (a-z)",
      passed: /[a-z]/.test(password),
    },
    {
      label: "One number (0-9)",
      passed: /[0-9]/.test(password),
    },
    {
      label: "One special character (!@#$...)",
      passed: /[^A-Za-z0-9]/.test(password),
    },
  ];

  const passwordMeetsRequirements = requirements.every(
    (requirement) => requirement.passed,
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (!token) {
      setError("Invalid or missing password reset link.");
      return;
    }

    if (!passwordMeetsRequirements) {
      setError("Please meet all password requirements.");
      return;
    }

    if (password.trim().length === 0) {
      setError("Password cannot contain only spaces.");
      return;
    }

    if (password.length > 128) {
      setError("Password cannot exceed 128 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token,
          password,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.message || "Unable to reset your password.");
        return;
      }

      setMessage(
        "Your password has been reset successfully. Redirecting to login...",
      );

      setPassword("");
      setConfirmPassword("");

      setTimeout(() => {
        router.replace("/login");
      }, 2000);
    } catch {
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-lg sm:p-8">
        {/* Heading */}
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-2xl">
            🔐
          </div>

          <h1 className="text-2xl font-bold text-slate-900">
            Reset your password
          </h1>

          <p className="mt-2 text-sm text-slate-600">
            Create a new strong password for your AuthGuard account.
          </p>
        </div>

        {/* Missing token */}
        {!token && (
          <div
            role="alert"
            className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            Invalid or missing password reset link. Please request a new
            password reset email.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* New password */}
          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-semibold text-slate-700"
            >
              New password
            </label>

            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your new password"
                required
                minLength={12}
                maxLength={128}
                disabled={!token || isSubmitting || !!message}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 pr-11 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
              />

              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                disabled={!token || isSubmitting || !!message}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded text-slate-500 transition hover:text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:opacity-50"
              >
                <EyeIcon visible={showPassword} />
              </button>
            </div>

            {/* Live strength meter */}
            {password.length > 0 && (
              <div className="mt-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    Password strength
                  </span>

                  <span
                    className={`text-xs font-semibold ${strengthColors.text}`}
                  >
                    {strength.label}
                  </span>
                </div>

                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((level) => (
                    <div
                      key={level}
                      className={`h-1.5 flex-1 rounded-full transition-colors ${
                        strength.score >= level
                          ? strengthColors.bar
                          : "bg-slate-200"
                      }`}
                    />
                  ))}
                </div>

                {/* Two-column requirements */}
                <div className="grid grid-flow-col grid-rows-3 grid-cols-2 gap-x-3 gap-y-1.5 pt-1">
                  {requirements.map((requirement) => (
                    <p
                      key={requirement.label}
                      className={`flex items-start gap-1.5 text-xs ${
                        requirement.passed ? "text-green-700" : "text-slate-500"
                      }`}
                    >
                      <span className="shrink-0">
                        {requirement.passed ? "✓" : "○"}
                      </span>
                      <span>{requirement.label}</span>
                    </p>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Confirm password */}
          <div>
            <label
              htmlFor="confirmPassword"
              className="mb-1.5 block text-sm font-semibold text-slate-700"
            >
              Confirm new password
            </label>

            <div className="relative">
              <input
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Confirm your new password"
                required
                maxLength={128}
                disabled={!token || isSubmitting || !!message}
                aria-invalid={
                  confirmPassword.length > 0 && password !== confirmPassword
                }
                className={`w-full rounded-lg border px-3 py-2.5 pr-11 text-sm text-slate-900 outline-none focus:ring-2 disabled:bg-slate-100 ${
                  confirmPassword.length > 0 && password !== confirmPassword
                    ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                    : confirmPassword.length > 0
                      ? "border-green-400 focus:border-green-500 focus:ring-green-100"
                      : "border-slate-300 focus:border-blue-500 focus:ring-blue-100"
                }`}
              />

              <button
                type="button"
                onClick={() => setShowConfirmPassword((current) => !current)}
                disabled={!token || isSubmitting || !!message}
                aria-label={
                  showConfirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
                aria-pressed={showConfirmPassword}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded text-slate-500 transition hover:text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:opacity-50"
              >
                <EyeIcon visible={showConfirmPassword} />
              </button>
            </div>

            {confirmPassword.length > 0 && (
              <p
                className={`mt-2 text-xs font-medium ${
                  password === confirmPassword
                    ? "text-green-700"
                    : "text-red-600"
                }`}
              >
                {password === confirmPassword
                  ? "✓ Passwords match."
                  : "✕ Passwords do not match."}
              </p>
            )}
          </div>

          {/* Error */}
          {error && (
            <div
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {/* Success */}
          {message && (
            <div
              role="status"
              className="rounded-lg bg-green-50 p-3 text-sm text-green-700"
            >
              {message}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={
              !token ||
              isSubmitting ||
              !!message ||
              !passwordMeetsRequirements ||
              password !== confirmPassword
            }
            className="w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Resetting password..." : "Reset password"}
          </button>
        </form>

        {/* Back to login */}
        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => router.push("/login")}
            className="text-sm font-medium text-blue-700 hover:underline"
          >
            ← Back to login
          </button>
        </div>
      </div>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          Loading password reset page...
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
