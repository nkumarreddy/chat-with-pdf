
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import UploadForm from "@/components/UploadForm";
import ChatPanel from "@/components/ChatPanel";

export default function HomePage() {
  const supabase = createClient();
  const router = useRouter();

  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [documentId, setDocumentId] = useState("");
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;

    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;

      setUserEmail(data.user?.email ?? null);
      setChecking(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUserEmail(session?.user?.email ?? null);
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [supabase]);

  async function signOut() {
    await supabase.auth.signOut();
    setDocumentId("");
    router.push("/login");
    router.refresh();
  }

  if (checking) {
    return <main className="p-8">Loading...</main>;
  }

  if (!userEmail) {
    return (
      <main className="mx-auto max-w-xl p-8">
        <h1 className="text-3xl font-bold">Chat with PDF</h1>
        <p className="mt-3 text-gray-600">
          Upload a document and ask questions using RAG.
        </p>
        <Link
          className="mt-6 inline-block rounded-lg bg-black px-5 py-3 text-white"
          href="/login"
        >
          Sign in or create an account
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-5 py-10">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Chat with PDF</h1>
          <p className="mt-1 text-sm text-gray-600">{userEmail}</p>
        </div>

        <button
          onClick={signOut}
          className="rounded-lg border px-4 py-2"
        >
          Sign out
        </button>
      </header>

      <p className="text-gray-600">
        Upload a PDF, index its content, and ask questions about it.
      </p>

      <UploadForm
        onUploaded={(id) => setDocumentId(id)}
      />

      {documentId && (
        <ChatPanel key={documentId} documentId={documentId} />
      )}
    </main>
  );
}
