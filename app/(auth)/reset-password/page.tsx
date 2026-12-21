"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { evaluatePasswordStrength } from "@/lib/security/password-strength";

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

  const strengthColor =
    strength.score <= 1
      ? "bg-red-500"
      : strength.score <= 3
        ? "bg-yellow-500"
        : strength.score === 4
          ? "bg-blue-500"
          : "bg-green-500";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        {/* Heading */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-2xl">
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

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* New password */}
          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-medium text-slate-700"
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
                className="w-full rounded-lg border border-slate-300 px-4 py-3 pr-16 text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                disabled={!token || isSubmitting || !!message}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-medium text-blue-700"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            {/* Live strength meter */}
            {password.length > 0 && (
              <div className="mt-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600">
                    Password strength
                  </span>

                  <span className="text-xs font-semibold text-slate-700">
                    {strength.label}
                  </span>
                </div>

                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((level) => (
                    <div
                      key={level}
                      className={`h-1.5 flex-1 rounded-full ${
                        strength.score >= level ? strengthColor : "bg-slate-200"
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Password requirements */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <h3 className="mb-3 text-sm font-semibold text-slate-800">
              Password requirements
            </h3>

            <div className="space-y-2">
              {requirements.map((requirement) => (
                <div
                  key={requirement.label}
                  className="flex items-center gap-2 text-sm"
                >
                  <span
                    className={
                      requirement.passed ? "text-green-600" : "text-slate-400"
                    }
                  >
                    {requirement.passed ? "✓" : "○"}
                  </span>

                  <span
                    className={
                      requirement.passed ? "text-green-700" : "text-slate-600"
                    }
                  >
                    {requirement.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Confirm password */}
          <div>
            <label
              htmlFor="confirmPassword"
              className="mb-2 block text-sm font-medium text-slate-700"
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
                className="w-full rounded-lg border border-slate-300 px-4 py-3 pr-16 text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
              />

              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                disabled={!token || isSubmitting || !!message}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-medium text-blue-700"
              >
                {showConfirmPassword ? "Hide" : "Show"}
              </button>
            </div>

            {confirmPassword.length > 0 && (
              <p
                className={`mt-2 text-sm ${
                  password === confirmPassword
                    ? "text-green-600"
                    : "text-red-600"
                }`}
              >
                {password === confirmPassword
                  ? "Passwords match."
                  : "Passwords do not match."}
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
            className="w-full rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Resetting password..." : "Reset password"}
          </button>
        </form>

        {/* Back to login */}
        <div className="mt-6 text-center">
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
