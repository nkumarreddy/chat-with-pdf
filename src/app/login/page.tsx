
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [supabase] = useState(() => createClient());
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("login");

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<
    "success" | "error"
  >("success");

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [awaitingVerification, setAwaitingVerification] =
    useState(false);

  // Redirect authenticated users automatically
  useEffect(() => {
    let active = true;

    supabase.auth.getUser().then(({ data }) => {
      if (active && data.user) {
        router.replace("/");
        router.refresh();
      }
    }).catch(() => {});

    const { data: listener } =
      supabase.auth.onAuthStateChange((_event, session) => {
        if (active && session?.user) {
          router.replace("/");
          router.refresh();
        }
      });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [supabase, router]);

  function changeMode(nextMode: "login" | "signup") {
    setMode(nextMode);
    setMessage("");
    setPassword("");
    setAwaitingVerification(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setMessage("");

    try {
      if (mode === "signup") {
        const { data, error } =
  await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      emailRedirectTo: `${window.location.origin}/auth/callback`,
    },
  });

        if (error) throw error;

        if (data.session) {
          router.replace("/");
          router.refresh();
        } else {
          setAwaitingVerification(true);
          setMessageType("success");
          setMessage(
            "Verification email requested. Please check your inbox and confirm your account."
          );
        }
      } else {
        const { error } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

        if (error) throw error;

        router.replace("/");
        router.refresh();
      }
    } catch (error) {
      setMessageType("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "Authentication failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  // Resend confirmation email
  async function resendEmail() {
    if (loading) return;

    setLoading(true);
    setMessage("");

    try {
      const { error } = await supabase.auth.resend({
  type: "signup",
  email: email.trim(),
  options: {
    emailRedirectTo: `${window.location.origin}/auth/callback`,
  },
});

      if (error) throw error;

      setMessageType("success");
      setMessage(
        "Verification email requested again. Check your inbox."
      );
    } catch (error) {
      setMessageType("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to resend verification email."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center px-5 py-16">

      {/* Background effects */}
      <div className="pointer-events-none absolute left-0 top-0 h-64 w-64 rounded-full bg-violet-600/10 blur-3xl" />

      <div className="pointer-events-none absolute bottom-0 right-0 h-64 w-64 rounded-full bg-indigo-600/10 blur-3xl" />

      {/* Back button */}
      <Link
        href="/"
        className="absolute left-6 top-6 text-sm text-slate-400 hover:text-violet-300"
      >
        ← Back to home
      </Link>

      <div className="animate-fade-up relative w-full max-w-md">

        {/* Brand */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-3xl shadow-lg shadow-violet-900/40">
            📄
          </div>

          <h1 className="text-3xl font-bold">
            ChatPDF <span className="gradient-text">AI</span>
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Your intelligent document assistant
          </p>
        </div>

        {/* Authentication card */}
        <section className="glass-card p-6 sm:p-8">

          <h2 className="text-center text-2xl font-bold">
            {awaitingVerification
              ? "Check your inbox"
              : mode === "login"
              ? "Welcome back"
              : "Create your account"}
          </h2>

          <p className="mt-2 text-center text-sm text-slate-400">
            {awaitingVerification
              ? "Confirm your email to activate your account."
              : mode === "login"
              ? "Sign in to continue to your workspace."
              : "Start your AI-powered document journey."}
          </p>

          {!awaitingVerification && (
            <>
              {/* Login / Signup tabs */}
              <div className="mt-7 flex rounded-xl border border-slate-800 bg-[#080b14] p-1">

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => changeMode("login")}
                  className={`flex-1 rounded-lg py-2.5 text-sm font-medium ${
                    mode === "login"
                      ? "bg-violet-600 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Sign in
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => changeMode("signup")}
                  className={`flex-1 rounded-lg py-2.5 text-sm font-medium ${
                    mode === "signup"
                      ? "bg-violet-600 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Sign up
                </button>

              </div>

              {/* Form */}
              <form
                onSubmit={handleSubmit}
                className="mt-7 space-y-5"
              >

                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-medium text-slate-300"
                  >
                    Email address
                  </label>

                  <input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    autoComplete="email"
                    required
                    disabled={loading}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-[#080b14] px-4 py-3 text-sm outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="mb-2 block text-sm font-medium text-slate-300"
                  >
                    Password
                  </label>

                  <div className="relative">

                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Minimum 8 characters"
                      autoComplete={
                        mode === "login"
                          ? "current-password"
                          : "new-password"
                      }
                      minLength={8}
                      required
                      disabled={loading}
                      value={password}
                      onChange={(e) =>
                        setPassword(e.target.value)
                      }
                      className="w-full rounded-xl border border-slate-700 bg-[#080b14] py-3 pl-4 pr-16 text-sm outline-none"
                    />

                    <button
                      type="button"
                      aria-label={
                        showPassword
                          ? "Hide password"
                          : "Show password"
                      }
                      onClick={() =>
                        setShowPassword(!showPassword)
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-violet-300"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>

                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="gradient-button flex w-full items-center justify-center gap-3 py-3.5 disabled:opacity-50"
                >
                  {loading && (
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  )}

                  {loading
                    ? "Please wait..."
                    : mode === "login"
                    ? "Sign in →"
                    : "Create account →"}
                </button>

              </form>

              <div className="mt-6 text-center text-sm text-slate-400">
                {mode === "login"
                  ? "New here? "
                  : "Already registered? "}

                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    changeMode(
                      mode === "login" ? "signup" : "login"
                    )
                  }
                  className="font-medium text-violet-400 hover:text-violet-300 hover:underline"
                >
                  {mode === "login"
                    ? "Create an account"
                    : "Sign in"}
                </button>
              </div>
            </>
          )}

          {/* Email verification screen */}
          {awaitingVerification && (
            <div className="mt-6 space-y-5 text-center">

              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-violet-500/10 text-4xl">
                ✉️
              </div>

              <p className="text-sm leading-relaxed text-slate-400">
                Check for a confirmation link at
                <span className="mt-2 block break-all font-semibold text-violet-300">
                  {email}
                </span>
              </p>

              <button
                type="button"
                onClick={resendEmail}
                disabled={loading}
                className="gradient-button w-full py-3 disabled:opacity-50"
              >
                {loading
                  ? "Please wait..."
                  : "Resend verification email"}
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => changeMode("login")}
                className="text-sm text-slate-400 hover:text-violet-300"
              >
                ← Back to sign in
              </button>

            </div>
          )}

          {/* Success and error messages */}
          {message && (
            <div
              role="status"
              className={`mt-5 break-words rounded-xl border p-4 text-sm ${
                messageType === "success"
                  ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                  : "border-red-500/20 bg-red-500/10 text-red-300"
              }`}
            >
              {message}
            </div>
          )}

        </section>

        <p className="mt-7 text-center text-xs text-slate-500">
          ChatPDF AI · Intelligent document conversations
        </p>

      </div>
    </main>
  );
}
