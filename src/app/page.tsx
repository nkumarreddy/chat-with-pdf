
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import UploadForm from "@/components/UploadForm";
import ChatPanel from "@/components/ChatPanel";

export default function HomePage() {
  const [supabase] = useState(() => createClient());
  const router = useRouter();

  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [documentId, setDocumentId] = useState("");
  const [checking, setChecking] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;

      setUserEmail(data.user?.email ?? null);
      setChecking(false);
    }).catch(() => {
      if (active) setChecking(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUserEmail(session?.user?.email ?? null);

        if (!session) {
          setDocumentId("");
        }
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [supabase]);

  async function signOut() {
    setSigningOut(true);
    setError("");

    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      setDocumentId("");
      router.push("/login");
      router.refresh();
    } catch {
      setError("Unable to sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  const features = [
    {
      icon: "📄",
      title: "Smart PDF Upload",
      description:
        "Upload documents and extract useful information from their content.",
    },
    {
      icon: "✦",
      title: "AI-Powered Answers",
      description:
        "Ask natural language questions and get answers based on your PDF.",
    },
    {
      icon: "🔒",
      title: "Personal Workspace",
      description:
        "Sign in to access your document question-answering workspace.",
    },
  ];

  if (checking) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-5">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-800 border-t-violet-500" />

        <h2 className="text-lg font-semibold text-violet-300">
          ChatPDF AI
        </h2>

        <p className="text-sm text-slate-400">
          Preparing your workspace...
        </p>
      </main>
    );
  }

  // Landing page for visitors
  if (!userEmail) {
    return (
      <main className="min-h-screen">

        {/* Navigation */}
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-6 sm:px-8">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-600 text-xl shadow-lg shadow-violet-900/40">
              📄
            </div>

            <span className="text-xl font-bold">
              ChatPDF <span className="text-violet-400">AI</span>
            </span>
          </Link>

          <Link
            href="/login"
            className="rounded-xl border border-slate-700 px-5 py-2.5 text-sm font-medium hover:border-violet-500 hover:bg-violet-500/10"
          >
            Sign in
          </Link>
        </nav>

        {/* Hero Section */}
        <section className="animate-fade-up mx-auto max-w-5xl px-6 pb-20 pt-20 text-center sm:pt-28">

          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-4 py-2 text-xs font-medium text-violet-300 sm:text-sm">
            ✦ AI-powered document intelligence
          </div>

          <h1 className="text-5xl font-extrabold leading-tight tracking-tight sm:text-7xl">
            Your documents.
            <br />
            <span className="gradient-text">
              Now conversational.
            </span>
          </h1>

          <p className="mx-auto mt-7 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
            Transform static PDFs into interactive conversations.
            Upload your document, ask questions, and discover
            meaningful insights with artificial intelligence.
          </p>

          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link
              href="/login"
              className="gradient-button inline-flex items-center gap-3 px-8 py-4 hover:-translate-y-1"
            >
              Get started
              <span>→</span>
            </Link>

            <a
              href="#features"
              className="rounded-xl border border-slate-700 px-8 py-4 font-medium hover:border-violet-500 hover:bg-violet-500/10"
            >
              Explore features
            </a>
          </div>
        </section>

        {/* Features */}
        <section
          id="features"
          className="mx-auto max-w-6xl px-6 pb-24"
        >
          <div className="mb-10 text-center">
            <h2 className="text-3xl font-bold">
              Everything you need
            </h2>

            <p className="mt-3 text-slate-400">
              A smarter way to interact with your documents.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {features.map((feature) => (
              <article
                key={feature.title}
                className="glass-card p-7 transition-all duration-300 hover:-translate-y-2 hover:border-violet-500/50 hover:shadow-violet-900/20"
              >
                <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10 text-2xl text-violet-300">
                  {feature.icon}
                </div>

                <h3 className="text-xl font-semibold">
                  {feature.title}
                </h3>

                <p className="mt-3 leading-relaxed text-slate-400">
                  {feature.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-slate-800 px-6 py-8 text-center text-sm text-slate-500">
          ChatPDF AI · Powered by intelligent document retrieval
        </footer>

      </main>
    );
  }

  // Dashboard for authenticated users
  return (
    <main className="min-h-screen">

      {/* Dashboard Navigation */}
      <header className="sticky top-0 z-20 border-b border-slate-800 bg-[#080b14]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-600 text-xl">
              📄
            </div>

            <div>
              <h1 className="text-xl font-bold">
                ChatPDF <span className="text-violet-400">AI</span>
              </h1>

              <p className="text-xs text-slate-400">
                Document workspace
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="hidden items-center gap-3 sm:flex">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-500/20 font-bold text-violet-300">
                {userEmail.charAt(0).toUpperCase()}
              </div>

              <span className="max-w-52 truncate text-sm text-slate-300">
                {userEmail}
              </span>
            </div>

            <button
              onClick={signOut}
              disabled={signingOut}
              className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-300 disabled:opacity-50"
            >
              {signingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="animate-fade-up mx-auto max-w-7xl space-y-8 px-5 py-10 sm:px-8">

        <section>
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-400">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            Workspace ready
          </div>

          <h2 className="text-3xl font-bold sm:text-4xl">
            Welcome to your{" "}
            <span className="gradient-text">AI workspace.</span>
          </h2>

          <p className="mt-3 text-slate-400">
            Upload a PDF and start a conversation with your document.
          </p>

          {error && (
            <p role="alert" className="mt-3 text-sm text-red-400">
              {error}
            </p>
          )}
        </section>

        {/* Workspace Cards */}
        <div className="grid gap-6 lg:grid-cols-3">

          {/* Upload Section */}
          <aside className="space-y-5 lg:col-span-1">
            <div className="glass-card p-4">
              <UploadForm
                onUploaded={(id) => setDocumentId(id)}
              />
            </div>

            <div className="glass-card p-5">
              <h3 className="mb-4 font-semibold">
                Document status
              </h3>

              <div className="flex items-center gap-3">
                <span
                  className={`h-3 w-3 rounded-full ${
                    documentId
                      ? "bg-emerald-400"
                      : "bg-amber-400"
                  }`}
                />

                <p className="text-sm text-slate-400">
                  {documentId
                    ? "Document indexed and ready"
                    : "Waiting for document"}
                </p>
              </div>
            </div>

            <div className="glass-card p-5">
              <h3 className="font-semibold">
                Quick tips
              </h3>

              <ul className="mt-3 space-y-3 text-sm leading-relaxed text-slate-400">
                <li>✦ Upload a text-based PDF.</li>
                <li>✦ Maximum file size is 4 MB.</li>
                <li>✦ Ask specific questions for better answers.</li>
                <li>✦ Review the cited document sources.</li>
              </ul>
            </div>
          </aside>

          {/* Chat Section */}
          <section className="glass-card min-w-0 min-h-[500px] p-5 sm:p-7 lg:col-span-2">

            {documentId ? (
              <ChatPanel
                key={documentId}
                documentId={documentId}
              />
            ) : (
              <div className="flex min-h-[450px] flex-col items-center justify-center px-4 text-center">

                <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-3xl border border-violet-500/20 bg-violet-500/10 text-5xl text-violet-300">
                  ✦
                </div>

                <h3 className="text-2xl font-bold">
                  Start a conversation
                </h3>

                <p className="mt-4 max-w-sm leading-relaxed text-slate-400">
                  Upload a PDF document to unlock AI-powered
                  conversations and explore your content.
                </p>

                <div className="mt-8 flex flex-wrap justify-center gap-2">
                  {[
                    "Summarize this PDF",
                    "Explain key concepts",
                    "Find important details",
                  ].map((example) => (
                    <span
                      key={example}
                      className="rounded-full border border-slate-700 bg-slate-900/50 px-4 py-2 text-xs text-slate-400"
                    >
                      {example}
                    </span>
                  ))}
                </div>

              </div>
            )}

          </section>
        </div>
      </div>
    </main>
  );
}
