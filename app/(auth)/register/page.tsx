"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import ImageCaptcha from "@/components/captcha/ImageCaptcha";
import { evaluatePasswordStrength } from "@/lib/security/password-strength";

type RegistrationResponse = {
  message?: string;
  error?: string;
  emailSent?: boolean;
  user?: {
    username: string;
    email: string;
    accountStatus: string;
  };
  details?: Record<string, string[]>;
};

export default function RegisterPage() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [captchaSelection, setCaptchaSelection] = useState<{
    token: string;
    selectedImageIds: string[];
  } | null>(null);

  const [captchaKey, setCaptchaKey] = useState(0);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const strength = evaluatePasswordStrength(password);

  const requirements = [
    { label: "At least 12 characters", passed: password.length >= 12 },
    { label: "One uppercase letter (A-Z)", passed: /[A-Z]/.test(password) },
    { label: "One lowercase letter (a-z)", passed: /[a-z]/.test(password) },
    { label: "One number (0-9)", passed: /[0-9]/.test(password) },
    {
      label: "One special character (!@#$...)",
      passed: /[^A-Za-z0-9]/.test(password),
    },
  ];

  const passwordMeetsRequirements = requirements.every(
    (requirement) => requirement.passed,
  );

  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;

  const passwordsDoNotMatch =
    confirmPassword.length > 0 && password !== confirmPassword;

  const strengthColor =
    strength.score <= 1
      ? "bg-red-500"
      : strength.score <= 3
        ? "bg-yellow-500"
        : strength.score === 4
          ? "bg-blue-500"
          : "bg-green-600";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");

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

    if (!captchaSelection) {
      setError("Please complete the CAPTCHA selection.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username,
          email,
          password,
          captcha: captchaSelection,
        }),
      });

      const result: RegistrationResponse = await response.json();

      if (!response.ok) {
        const validationMessages = result.details
          ? Object.values(result.details).flat().join(" ")
          : "";

        setError(
          validationMessages ||
            result.error ||
            "Registration failed. Please try again.",
        );

        setCaptchaSelection(null);
        setCaptchaKey((current) => current + 1);
        return;
      }

      const verificationEmail = result.user?.email || email;

      setPassword("");
      setConfirmPassword("");
      setCaptchaSelection(null);

      router.replace(
        `/verify-email?email=${encodeURIComponent(
          verificationEmail,
        )}&emailSent=${result.emailSent === true ? "true" : "false"}`,
      );
    } catch {
      setError("Unable to connect to the server. Please try again.");
      setCaptchaSelection(null);
      setCaptchaKey((current) => current + 1);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-2">
      {/* Left information panel */}
      <section className="relative flex flex-col justify-center overflow-hidden bg-[#102B50] px-8 py-12 text-white sm:px-14 lg:min-h-screen lg:px-16">
        <Link
          href="/"
          className="absolute left-8 top-8 flex items-center gap-2 sm:left-14 lg:left-16"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500 text-lg font-bold">
            A
          </span>
          <span className="text-xl font-bold">AuthGuard</span>
        </Link>

        <div className="relative mx-auto max-w-lg">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-300">
            Secure authentication
          </p>

          <h1 className="mt-5 text-4xl font-bold leading-tight sm:text-5xl">
            Your security
            <span className="block text-blue-300">starts here.</span>
          </h1>

          <p className="mt-6 max-w-md leading-7 text-blue-100">
            Create your account with multiple layers of protection designed to
            keep your information secure.
          </p>

          <div className="my-10 flex justify-center">
            <div className="flex h-48 w-48 items-center justify-center rounded-full border border-blue-400/30 bg-blue-400/10">
              <span className="text-8xl">🛡️</span>
            </div>
          </div>

          <div className="space-y-5">
            {[
              ["Strong password protection", "Argon2id password hashing"],
              ["Human verification", "Image-selection CAPTCHA"],
              [
                "Extra account protection",
                "Mandatory multi-factor authentication",
              ],
            ].map(([title, description]) => (
              <div key={title} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-400/20 text-sm text-blue-200">
                  ✓
                </span>

                <div>
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="mt-1 text-xs text-blue-200">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-12 text-xs text-blue-300">
          Built with security in mind.
        </p>
      </section>

      {/* Right registration panel */}
      <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:min-h-screen lg:px-12">
        <div className="w-full max-w-2xl">
          <div className="mb-7">
            <p className="text-sm font-semibold text-blue-600">GET STARTED</p>

            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Create your account
            </h2>

            <p className="mt-2 text-sm text-slate-600">
              Enter your details to get started with AuthGuard.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              {/* Username */}
              <div>
                <label
                  htmlFor="username"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Username
                </label>

                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  required
                  minLength={3}
                  maxLength={30}
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="Enter username"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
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
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {/* Password */}
              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Password
                </label>

                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={12}
                    maxLength={128}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Create password"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 pr-11 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-blue-600"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>

                {/* Password strength */}
                {password.length > 0 && (
                  <div className="mt-3 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Password strength</span>
                      <span className="font-semibold text-slate-700">
                        {strength.label}
                      </span>
                    </div>

                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((level) => (
                        <div
                          key={level}
                          className={`h-1.5 flex-1 rounded-full transition-colors ${
                            strength.score >= level
                              ? strengthColor
                              : "bg-slate-200"
                          }`}
                        />
                      ))}
                    </div>

                    {/* Requirements checklist */}
                    <div className="space-y-1.5 pt-1">
                      {requirements.map((requirement) => (
                        <p
                          key={requirement.label}
                          className={`flex items-center gap-2 text-xs ${
                            requirement.passed
                              ? "text-green-700"
                              : "text-slate-500"
                          }`}
                        >
                          <span>{requirement.passed ? "✓" : "○"}</span>
                          {requirement.label}
                        </p>
                      ))}
                    </div>

                    {strength.score === 5 && (
                      <p className="text-xs text-green-700">
                        All password requirements are satisfied.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Confirm password */}
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Confirm password
                </label>

                <div className="relative">
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    maxLength={128}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Confirm password"
                    aria-invalid={passwordsDoNotMatch}
                    className={`w-full rounded-lg border px-3 py-2.5 pr-11 text-sm outline-none focus:ring-2 ${
                      passwordsDoNotMatch
                        ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                        : passwordsMatch
                          ? "border-green-400 focus:border-green-500 focus:ring-green-100"
                          : "border-slate-300 focus:border-blue-500 focus:ring-blue-100"
                    }`}
                  />

                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirm password"
                        : "Show confirm password"
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-blue-600"
                  >
                    {showConfirmPassword ? "Hide" : "Show"}
                  </button>
                </div>

                {passwordsMatch && (
                  <p className="mt-2 text-xs font-medium text-green-700">
                    ✓ Passwords match.
                  </p>
                )}

                {passwordsDoNotMatch && (
                  <p className="mt-2 text-xs font-medium text-red-600">
                    ✕ Passwords do not match.
                  </p>
                )}
              </div>
            </div>

            {/* Image CAPTCHA */}
            <div className="border-t border-slate-200 pt-4">
              <ImageCaptcha
                key={captchaKey}
                disabled={isSubmitting}
                onSubmit={(data) => {
                  setCaptchaSelection(data);
                  setError("");
                }}
              />

              {captchaSelection && (
                <p className="mt-2 text-xs font-medium text-blue-700">
                  CAPTCHA selection received.
                </p>
              )}
            </div>

            {/* Error message */}
            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={
                isSubmitting ||
                !passwordMeetsRequirements ||
                !passwordsMatch ||
                !captchaSelection
              }
              className="w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-blue-600 hover:text-blue-700"
            >
              Log in
            </Link>
          </p>

          <p className="mt-5 text-center text-xs text-slate-400">
            Your security and privacy matter to us.
          </p>
        </div>
      </section>
    </main>
  );
}
