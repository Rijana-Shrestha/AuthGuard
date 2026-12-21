"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();

  const [step, setStep] = useState<"password" | "mfa">("password");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handlePasswordLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ identifier, password }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to sign in. Please try again.");
      }

      // Resume an unfinished registration.
      if (result.registrationPending && result.redirectTo) {
        setPassword("");
        router.replace(result.redirectTo);
        router.refresh();
        return;
      }

      // Continue normal login for an existing account.
      if (result.requiresMFA) {
        setPassword("");
        setError("");
        setStep("mfa");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleMFAVerification(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/mfa/verify-login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ code }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "MFA verification failed. Please try again.",
        );
      }

      if (result.authenticated) {
        router.replace("/dashboard");
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function goBack() {
    setStep("password");
    setPassword("");
    setCode("");
    setError("");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-slate-900">Welcome back</h1>

          <p className="mt-2 text-sm text-slate-600">
            {step === "password"
              ? "Sign in to your secure AuthGuard account."
              : "Verify your identity using your authenticator app."}
          </p>
        </div>

        {step === "password" ? (
          <form onSubmit={handlePasswordLogin} className="space-y-5">
            <div>
              <label
                htmlFor="identifier"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Username or Email
              </label>

              <input
                id="identifier"
                type="text"
                value={identifier}
                onChange={(event) => {
                  setIdentifier(event.target.value);
                  setError("");
                }}
                placeholder="Enter your username or email"
                required
                autoComplete="username"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError("");
                  }}
                  placeholder="Enter your password"
                  required
                  autoComplete="current-password"
                  aria-invalid={!!error}
                  aria-describedby={error ? "password-error" : undefined}
                  className={`w-full rounded-lg border px-4 py-3 pr-20 outline-none focus:border-blue-600 ${
                    error ? "border-red-500" : "border-slate-300"
                  }`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-medium text-blue-700"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              {error && (
                <p
                  id="password-error"
                  role="alert"
                  className="mt-2 text-sm font-medium text-red-600"
                >
                  {error}
                </p>
              )}
            </div>

            <div className="flex justify-end">
              <Link
                href="/forgot-password"
                className="text-sm font-semibold text-blue-700 hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {isSubmitting ? "Signing in..." : "Continue"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleMFAVerification} className="space-y-5">
            <div>
              <label
                htmlFor="code"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Authenticator Code
              </label>

              <input
                id="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                pattern="[0-9]{6}"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value.replace(/\D/g, ""));
                  setError("");
                }}
                placeholder="Enter 6-digit code"
                required
                aria-invalid={!!error}
                aria-describedby={error ? "mfa-error" : undefined}
                className={`w-full rounded-lg border px-4 py-3 text-center text-xl tracking-[0.5em] outline-none focus:border-blue-600 ${
                  error ? "border-red-500" : "border-slate-300"
                }`}
              />

              {error && (
                <p
                  id="mfa-error"
                  role="alert"
                  className="mt-2 text-sm font-medium text-red-600"
                >
                  {error}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting || code.length !== 6}
              className="w-full rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {isSubmitting ? "Verifying..." : "Verify and Sign In"}
            </button>

            <button
              type="button"
              onClick={goBack}
              className="w-full rounded-lg border border-slate-300 px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Back to Login
            </button>
          </form>
        )}

        {step === "password" && (
          <p className="mt-6 text-center text-sm text-slate-600">
            Don't have an account?{" "}
            <Link
              href="/register"
              className="font-semibold text-blue-700 hover:underline"
            >
              Create Account
            </Link>
          </p>
        )}
      </div>
    </main>
  );
}
