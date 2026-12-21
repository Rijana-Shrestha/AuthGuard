import Link from "next/link";

const features = [
  {
    number: "01",
    title: "Strong Password Protection",
    description:
      "Protect accounts with secure Argon2id password hashing and intelligent password strength evaluation.",
  },
  {
    number: "02",
    title: "Image CAPTCHA Verification",
    description:
      "Help prevent automated registrations through an interactive image-selection security challenge.",
  },
  {
    number: "03",
    title: "Multi-Factor Authentication",
    description:
      "Add another layer of account protection using authenticator-based verification and recovery codes.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-white text-slate-900">
      {/* Navigation */}
      <header className="border-b border-slate-100">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-8">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white">
              A
            </span>
            <span className="text-xl font-bold tracking-tight">AuthGuard</span>
          </Link>

          <div className="flex items-center gap-5">
            <Link
              href="/login"
              className="text-sm font-semibold text-slate-600 transition hover:text-blue-600"
            >
              Log in
            </Link>

            <Link
              href="/register"
              className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Get started
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero section */}
      <section className="mx-auto grid max-w-7xl items-center gap-14 px-6 py-24 lg:grid-cols-2 lg:px-8 lg:py-32">
        <div>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-700">
            <span className="h-2 w-2 rounded-full bg-blue-600" />
            Security-focused authentication
          </div>

          <h1 className="max-w-2xl text-5xl font-bold leading-tight tracking-tight sm:text-6xl">
            Your account.
            <span className="block text-blue-600">Your security.</span>
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
            A secure authentication experience designed to protect user accounts
            through strong password protection, CAPTCHA verification and
            multi-factor authentication.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <Link
              href="/register"
              className="rounded-lg bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
            >
              Create an account →
            </Link>

            <Link
              href="/login"
              className="rounded-lg border border-slate-200 px-6 py-3.5 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:text-blue-600"
            >
              Sign in
            </Link>
          </div>
        </div>

        {/* Security illustration */}
        <div className="relative mx-auto flex w-full max-w-md items-center justify-center">
          <div className="absolute h-72 w-72 rounded-full bg-blue-50 blur-3xl" />

          <div className="relative w-full rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/60">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Account protection
                </p>
                <h2 className="mt-1 text-xl font-bold">Security overview</h2>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-2xl">
                🔒
              </div>
            </div>

            <div className="my-8 flex justify-center">
              <div className="flex h-36 w-36 items-center justify-center rounded-full border-8 border-blue-100 bg-blue-50">
                <span className="text-6xl">🛡️</span>
              </div>
            </div>

            <div className="space-y-4">
              {[
                "Password protection",
                "Human verification",
                "Multi-factor authentication",
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                    ✓
                  </span>
                  <span className="text-sm font-medium text-slate-700">
                    {item}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-slate-100 bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-widest text-blue-600">
              Built with security in mind
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Multiple layers of protection.
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              AuthGuard combines several security mechanisms to make account
              registration and authentication more secure.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {features.map((feature) => (
              <article
                key={feature.number}
                className="rounded-2xl border border-slate-200 bg-white p-7 transition hover:-translate-y-1 hover:shadow-lg"
              >
                <span className="text-sm font-bold text-blue-600">
                  {feature.number}
                </span>
                <h3 className="mt-5 text-xl font-bold">{feature.title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-600">
                  {feature.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto max-w-7xl px-6 py-20 text-center lg:px-8">
        <h2 className="text-3xl font-bold tracking-tight">
          Ready to secure your account?
        </h2>
        <p className="mt-4 text-slate-600">
          Get started with a more secure authentication experience.
        </p>
        <Link
          href="/register"
          className="mt-8 inline-block rounded-lg bg-blue-600 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          Create your account →
        </Link>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 py-7">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-6 text-sm text-slate-500 sm:flex-row lg:px-8">
          <p>© 2026 AuthGuard. All rights reserved.</p>
          <p>Designed with security in mind.</p>
        </div>
      </footer>
    </main>
  );
}
