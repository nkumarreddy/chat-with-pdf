
"use client";

import { useState } from "react";

type Props = {
  onUploaded: (documentId: string) => void;
};

const MAX_FILE_SIZE = 4 * 1024 * 1024;

export default function UploadForm({ onUploaded }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function upload() {
    if (!file || loading) return;

    // Validate PDF type
    if (
      file.type !== "application/pdf" ||
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setMessage("Please select a valid PDF file.");
      return;
    }

    // Validate file size
    if (file.size === 0) {
      setMessage("The selected PDF is empty.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setMessage("PDF size must not exceed 4 MB.");
      return;
    }

    setLoading(true);
    setMessage("Extracting text and creating embeddings...");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/documents", {
        method: "POST",
        body: formData,
      });

      // Safely handle empty or non-JSON responses
      const responseText = await response.text();

      let result;

      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error(
          `Server returned an invalid response (HTTP ${response.status}).`
        );
      }

      if (!response.ok) {
        throw new Error(
          result?.error ?? `Upload failed (HTTP ${response.status}).`
        );
      }

      if (typeof result?.documentId !== "string") {
        throw new Error("Invalid document response.");
      }

      setMessage(
        `Indexed ${result.chunks} chunks from ${result.pages} pages.`
      );

      onUploaded(result.documentId);

    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Upload failed."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-3 rounded-xl border p-5">
      <h2 className="text-lg font-semibold">
        Upload a PDF
      </h2>

      <p className="text-sm text-gray-500 dark:text-gray-400">
        Maximum file size: 4 MB
      </p>

      <input
        type="file"
        accept=".pdf,application/pdf"
        disabled={loading}
        onChange={(event) => {
          setFile(event.target.files?.[0] ?? null);
          setMessage("");
        }}
      />

      <button
        onClick={upload}
        disabled={!file || loading}
        className="rounded-lg bg-black px-4 py-2 text-white disabled:opacity-50"
      >
        {loading ? "Processing..." : "Upload and index"}
      </button>

      <p
        aria-live="polite"
        className="text-sm text-gray-600 dark:text-gray-300"
      >
        {message}
      </p>
    </section>
  );
}
