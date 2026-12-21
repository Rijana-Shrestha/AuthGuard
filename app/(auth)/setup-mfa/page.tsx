"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function SetupMFAPage() {
  const router = useRouter();

  const [qrCode, setQrCode] = useState("");
  const [code, setCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function generateQRCode() {
    setIsLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/mfa/setup", {
        method: "POST",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not generate QR code.");
      }

      setQrCode(result.qrCodeDataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsLoading(false);
    }
  }

  // Automatically generate the QR code when the page opens.
  useEffect(() => {
    generateQRCode();
  }, []);

  async function confirmMFA(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setIsLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/mfa/confirm", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ code }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "MFA verification failed.");
      }

      setRecoveryCodes(result.recoveryCodes || []);
      setSuccess(true);
      setCode("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsLoading(false);
    }
  }

  async function copyRecoveryCodes() {
    try {
      await navigator.clipboard.writeText(recoveryCodes.join("\n"));
      alert("Recovery codes copied successfully.");
    } catch {
      setError("Could not copy recovery codes. Please save them manually.");
    }
  }

  function continueToDashboard() {
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="mb-2 text-2xl font-bold text-slate-900">
          Set Up Multi-Factor Authentication
        </h1>

        <p className="mb-6 text-sm text-slate-600">
          Protect your AuthGuard account by connecting an authenticator app. MFA
          setup is required before accessing your dashboard.
        </p>

        {!success && (
          <>
            {isLoading && !qrCode ? (
              <div className="py-10 text-center">
                <p className="text-sm text-slate-600">
                  Preparing your secure authenticator setup...
                </p>
              </div>
            ) : !qrCode ? (
              <div>
                <p className="mb-4 text-sm text-slate-700">
                  We could not generate your QR code. Please try again.
                </p>

                <button
                  type="button"
                  onClick={generateQRCode}
                  disabled={isLoading}
                  className="w-full rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  {isLoading ? "Generating..." : "Try Again"}
                </button>
              </div>
            ) : (
              <>
                <div className="mb-6 flex justify-center">
                  <img
                    src={qrCode}
                    alt="Authenticator setup QR code"
                    className="h-56 w-56"
                  />
                </div>

                <p className="mb-5 text-center text-sm text-slate-600">
                  Scan this QR code with Google Authenticator or Microsoft
                  Authenticator. Then enter the six-digit code shown in your
                  authenticator app.
                </p>

                <form onSubmit={confirmMFA}>
                  <label
                    htmlFor="code"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Authenticator code
                  </label>

                  <input
                    id="code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    pattern="[0-9]{6}"
                    value={code}
                    onChange={(event) =>
                      setCode(event.target.value.replace(/\D/g, ""))
                    }
                    placeholder="Enter 6-digit code"
                    required
                    className="mb-4 w-full rounded-lg border border-slate-300 px-4 py-3 text-center text-lg tracking-[0.4em] outline-none focus:border-blue-600"
                  />

                  <button
                    type="submit"
                    disabled={isLoading || code.length !== 6}
                    className="w-full rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                  >
                    {isLoading ? "Verifying..." : "Verify and Enable MFA"}
                  </button>
                </form>
              </>
            )}
          </>
        )}

        {success && (
          <div>
            <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4">
              <h2 className="mb-2 font-semibold text-green-800">
                MFA successfully enabled!
              </h2>

              <p className="text-sm text-green-700">
                Your authenticator app has been verified and your account is now
                active.
              </p>
            </div>

            <div className="mb-5 rounded-lg border border-amber-300 bg-amber-50 p-4">
              <h2 className="mb-2 font-semibold text-amber-900">
                Save your recovery codes
              </h2>

              <p className="mb-4 text-sm text-amber-800">
                Keep these codes somewhere safe. Each code can be used once if
                you lose access to your authenticator app. They will not be
                shown again.
              </p>

              <div className="mb-4 grid grid-cols-2 gap-2">
                {recoveryCodes.map((recoveryCode, index) => (
                  <div
                    key={index}
                    className="rounded bg-white p-2 text-center font-mono text-sm text-slate-800"
                  >
                    {recoveryCode}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={copyRecoveryCodes}
                className="w-full rounded-lg border border-amber-400 px-4 py-2 font-semibold text-amber-900 hover:bg-amber-100"
              >
                Copy Recovery Codes
              </button>
            </div>

            <button
              type="button"
              onClick={continueToDashboard}
              className="w-full rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white hover:bg-blue-800"
            >
              Continue to Dashboard
            </button>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}
      </div>
    </main>
  );
}
