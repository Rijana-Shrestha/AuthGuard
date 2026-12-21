import { redirect } from "next/navigation";

import { getSession } from "@/lib/security/session";
import { getSessionToken } from "@/lib/security/cookies";
import LogoutButton from "./LogoutButton";
import ChangePasswordForm from "./ChangePasswordForm";

export const instant = false;

export default async function DashboardPage() {
  const token = await getSessionToken();

  if (!token) {
    redirect("/login");
  }

  const session = await getSession(token);

  if (!session || !session.user.emailVerifiedAt) {
    redirect("/login");
  }

  if (!session.user.mfaEnabled) {
    redirect("/setup-mfa");
  }

  if (session.user.accountStatus !== "ACTIVE" || !session.mfaVerifiedAt) {
    redirect("/login");
  }

  const passwordChangedDate = new Date(
    session.user.passwordChangedAt,
  ).toLocaleString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <main className="min-h-screen bg-slate-50">
      {/* Dashboard header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-blue-700">
              AuthGuard
            </h1>
            <p className="text-xs text-slate-500">Secure Account Dashboard</p>
          </div>

          <LogoutButton />
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-10">
        {/* Welcome section */}
        <section className="mb-9 overflow-hidden rounded-3xl bg-gradient-to-r from-blue-950 via-blue-800 to-blue-600 p-8 text-white shadow-lg sm:p-10">
          <p className="mb-3 text-sm font-medium text-blue-200">
            YOUR ACCOUNT OVERVIEW
          </p>

          <h2 className="text-3xl font-bold sm:text-4xl">
            Welcome, {session.user.username}!
          </h2>

          <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100 sm:text-base">
            Your account is protected with multiple layers of security. Manage
            your account information and keep your credentials up to date.
          </p>

          <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-green-300/30 bg-green-400/15 px-4 py-2 text-sm font-medium text-green-100">
            <span className="h-2 w-2 rounded-full bg-green-400" />
            Account Active and Protected
          </div>
        </section>

        {/* Account information */}
        <section className="mb-9">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-slate-900">
              Account Information
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Your account details and security status.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {/* Username */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-sm font-medium text-slate-500">Username</p>
              <p className="mt-3 break-all text-lg font-semibold text-slate-900">
                {session.user.username}
              </p>
            </div>

            {/* Email */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-sm font-medium text-slate-500">
                Email Address
              </p>
              <p className="mt-3 break-all text-base font-semibold text-slate-900">
                {session.user.email}
              </p>
            </div>

            {/* Password date */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-sm font-medium text-slate-500">
                Last Password Change
              </p>
              <p className="mt-3 text-base font-semibold text-slate-900">
                {passwordChangedDate}
              </p>
            </div>
          </div>
        </section>

        {/* Security status */}
        <section className="mb-9">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-slate-900">
              Security Overview
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Your account security protections are currently enabled.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex items-start gap-4 rounded-2xl border border-green-200 bg-green-50 p-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-green-100 text-green-700">
                <span className="text-xl">✓</span>
              </div>

              <div>
                <h3 className="font-semibold text-green-900">Email Verified</h3>
                <p className="mt-1 text-sm leading-5 text-green-800">
                  Your email address has been successfully verified.
                </p>
                <p className="mt-3 text-xs font-bold uppercase tracking-wide text-green-700">
                  Active
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 rounded-2xl border border-green-200 bg-green-50 p-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-green-100 text-green-700">
                <span className="text-xl">✓</span>
              </div>

              <div>
                <h3 className="font-semibold text-green-900">
                  Multi-Factor Authentication
                </h3>
                <p className="mt-1 text-sm leading-5 text-green-800">
                  Your authenticator app is enabled and protecting your account.
                </p>
                <p className="mt-3 text-xs font-bold uppercase tracking-wide text-green-700">
                  Enabled
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Password management */}
        <section className="mb-10">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-slate-900">
              Password Management
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Keep your account secure by updating your password when needed.
            </p>
          </div>

          <ChangePasswordForm />
        </section>

        {/* Footer */}
        <footer className="border-t border-slate-200 py-6 text-center">
          <p className="text-sm text-slate-500">
            AuthGuard · Secure Authentication System
          </p>
        </footer>
      </div>
    </main>
  );
}
