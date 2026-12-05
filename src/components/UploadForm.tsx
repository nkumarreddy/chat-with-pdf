
"use client";

import { useState } from "react";

type Props = {
  onUploaded: (documentId: string) => void;
};

export default function UploadForm({ onUploaded }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function upload() {
    if (!file || loading) return;

    setLoading(true);
    setMessage("Extracting text and creating embeddings...");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/documents", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Upload failed.");
      }

      setMessage(
        `Indexed ${result.chunks} chunks from ${result.pages} pages.`
      );

      onUploaded(result.documentId);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Upload failed."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-3 rounded-xl border p-5">
      <h2 className="text-lg font-semibold">Upload a PDF</h2>

      <input
        type="file"
        accept=".pdf,application/pdf"
        onChange={(event) =>
          setFile(event.target.files?.[0] ?? null)
        }
      />

      <button
        onClick={upload}
        disabled={!file || loading}
        className="rounded-lg bg-black px-4 py-2 text-white disabled:opacity-50"
      >
        {loading ? "Processing..." : "Upload and index"}
      </button>

      <p aria-live="polite" className="text-sm text-gray-600">
        {message}
      </p>
    </section>
  );
}
