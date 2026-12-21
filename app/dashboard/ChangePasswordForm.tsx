"use client";

import { useState } from "react";
import { evaluatePasswordStrength } from "@/lib/security/password-strength";

export default function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPasswords, setShowPasswords] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [currentPasswordError, setCurrentPasswordError] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const strength = evaluatePasswordStrength(newPassword);

  // Use consistent colours based on the actual strength score.
  const strengthColor =
    strength.score <= 2
      ? "bg-red-500"
      : strength.score <= 4
        ? "bg-amber-500"
        : "bg-green-500";

  const strengthTextColor =
    strength.score <= 2
      ? "text-red-600"
      : strength.score <= 4
        ? "text-amber-600"
        : "text-green-600";

  const requirements = [
    { label: "At least 12 characters", passed: newPassword.length >= 12 },
    { label: "One uppercase letter", passed: /[A-Z]/.test(newPassword) },
    { label: "One lowercase letter", passed: /[a-z]/.test(newPassword) },
    { label: "One number", passed: /[0-9]/.test(newPassword) },
    {
      label: "One special character",
      passed: /[^A-Za-z0-9]/.test(newPassword),
    },
  ];

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage("");
    setError("");
    setCurrentPasswordError("");

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    if (strength.score !== 5) {
      setError("Please meet all password requirements.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        if (result.message === "Your current password is incorrect.") {
          setCurrentPasswordError(result.message);
          return;
        }

        throw new Error(result.message || "Unable to change password.");
      }

      setMessage(result.message);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-6">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            <path d="M12 15v3" />
          </svg>
        </div>

        <h3 className="text-xl font-bold text-slate-900">Change Password</h3>

        <p className="mt-2 text-sm text-slate-500">
          Update your password to help keep your account secure.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Current Password */}
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Current Password
          </label>

          <input
            type={showPasswords ? "text" : "password"}
            value={currentPassword}
            onChange={(e) => {
              setCurrentPassword(e.target.value);
              setCurrentPasswordError("");
            }}
            required
            autoComplete="current-password"
            className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:ring-2 ${
              currentPasswordError
                ? "border-red-500 focus:border-red-500 focus:ring-red-100"
                : "border-slate-300 focus:border-blue-500 focus:ring-blue-100"
            }`}
            placeholder="Enter your current password"
          />

          {currentPasswordError && (
            <p className="mt-2 text-sm text-red-600" role="alert">
              {currentPasswordError}
            </p>
          )}
        </div>

        {/* New Password */}
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            New Password
          </label>

          <input
            type={showPasswords ? "text" : "password"}
            value={newPassword}
            onChange={(e) => {
              setNewPassword(e.target.value);
              setError("");
            }}
            required
            autoComplete="new-password"
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            placeholder="Enter your new password"
          />

          {newPassword && (
            <div className="mt-3">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="text-slate-500">Password strength</span>

                <span className={`font-semibold ${strengthTextColor}`}>
                  {strength.label}
                </span>
              </div>

              {/* Strength indicator */}
              <div className="flex gap-1.5">
                {requirements.map((item, index) => (
                  <div
                    key={index}
                    className={`h-1.5 flex-1 rounded-full transition-colors duration-200 ${
                      index < strength.score ? strengthColor : "bg-slate-200"
                    }`}
                  />
                ))}
              </div>

              {/* Password requirements */}
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {requirements.map((item) => (
                  <li
                    key={item.label}
                    className={`flex items-center gap-2 text-xs ${
                      item.passed ? "text-green-700" : "text-slate-500"
                    }`}
                  >
                    <span>{item.passed ? "✓" : "○"}</span>
                    {item.label}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Confirm Password */}
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Confirm New Password
          </label>

          <input
            type={showPasswords ? "text" : "password"}
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              setError("");
            }}
            required
            autoComplete="new-password"
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            placeholder="Re-enter your new password"
          />

          {confirmPassword && (
            <p
              className={`mt-2 text-xs ${
                newPassword === confirmPassword
                  ? "text-green-700"
                  : "text-red-600"
              }`}
            >
              {newPassword === confirmPassword
                ? "Passwords match."
                : "Passwords do not match."}
            </p>
          )}
        </div>

        {/* Show Passwords */}
        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={showPasswords}
            onChange={(e) => setShowPasswords(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 accent-blue-600"
          />
          Show passwords
        </label>

        {/* General Errors */}
        {error && (
          <p
            className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
            role="alert"
          >
            {error}
          </p>
        )}

        {/* Success Message */}
        {message && (
          <p
            className="rounded-lg bg-green-50 p-3 text-sm text-green-700"
            role="status"
          >
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={
            isSubmitting ||
            !currentPassword ||
            !newPassword ||
            !confirmPassword ||
            strength.score !== 5 ||
            newPassword !== confirmPassword
          }
          className="w-full rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? "Updating Password..." : "Update Password"}
        </button>
      </form>
    </section>
  );
}
