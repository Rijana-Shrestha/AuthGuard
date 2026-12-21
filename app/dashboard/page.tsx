import { redirect } from "next/navigation";

import { getSession } from "@/lib/security/session";
import { getSessionToken } from "@/lib/security/cookies";

export const instant = false;

export default async function DashboardPage() {
  // 1. Retrieve the user's session cookie.
  const token = await getSessionToken();

  if (!token) {
    redirect("/login");
  }

  // 2. Validate the session against the database.
  const session = await getSession(token);

  if (!session || !session.user.emailVerifiedAt) {
    redirect("/login");
  }

  // 3. Require MFA before allowing dashboard access.
  if (!session.user.mfaEnabled) {
    redirect("/setup-mfa");
  }

  if (session.user.accountStatus !== "ACTIVE" || !session.mfaVerifiedAt) {
    redirect("/login");
  }

  // 4. Display the protected dashboard.
  return (
    <main className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white px-6 py-5">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <h1 className="text-2xl font-bold text-blue-700">AuthGuard</h1>

          <span className="text-sm text-slate-600">
            Secure Account Dashboard
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="rounded-2xl bg-white p-8 shadow-sm">
          <h2 className="text-3xl font-bold text-slate-900">
            Welcome, {session.user.username}!
          </h2>

          <p className="mt-3 text-slate-600">
            You have successfully authenticated and accessed your AuthGuard
            dashboard.
          </p>

          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            <div className="rounded-xl border border-green-200 bg-green-50 p-5">
              <h3 className="font-semibold text-green-800">
                Email Verification
              </h3>
              <p className="mt-2 text-sm text-green-700">
                Your email address is verified.
              </p>
            </div>

            <div className="rounded-xl border border-green-200 bg-green-50 p-5">
              <h3 className="font-semibold text-green-800">
                Multi-Factor Authentication
              </h3>
              <p className="mt-2 text-sm text-green-700">
                Your authenticator app is enabled.
              </p>
            </div>
          </div>

          <div className="mt-8 border-t border-slate-100 pt-5">
            <p className="text-sm text-slate-500">
              Account email: {session.user.email}
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
