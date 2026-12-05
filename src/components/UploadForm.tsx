
"use client";

import { useRef, useState } from "react";

type Props = {
  onUploaded: (documentId: string) => void;
};

const MAX_FILE_SIZE = 4 * 1024 * 1024;

export default function UploadForm({ onUploaded }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);

  const [status, setStatus] = useState<
    "idle" | "processing" | "success" | "error"
  >("idle");

  // Validate selected PDF
  function selectFile(selected: File) {
    if (loading) return;

    setMessage("");
    setStatus("idle");

    if (
      !selected.name.toLowerCase().endsWith(".pdf") ||
      (selected.type && selected.type !== "application/pdf")
    ) {
      setFile(null);
      setStatus("error");
      setMessage("Only PDF files are supported.");
      return;
    }

    if (selected.size === 0) {
      setFile(null);
      setStatus("error");
      setMessage("The selected PDF is empty.");
      return;
    }

    if (selected.size > MAX_FILE_SIZE) {
      setFile(null);
      setStatus("error");
      setMessage("PDF file size must be below 4 MB.");
      return;
    }

    setFile(selected);
  }

  // Remove selected file
  function removeFile() {
    setFile(null);
    setMessage("");
    setStatus("idle");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  // Upload and index PDF
  async function upload() {
    if (!file || loading) return;

    setLoading(true);
    setStatus("processing");
    setMessage("Extracting text and creating embeddings...");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/documents", {
        method: "POST",
        body: formData,
      });

      const raw = await response.text();

      let result;

      try {
        result = JSON.parse(raw);
      } catch {
        throw new Error(
          `Server returned an invalid response (HTTP ${response.status}).`
        );
      }

      if (!response.ok) {
        throw new Error(result.error ?? "Upload failed.");
      }

      if (!result.documentId) {
        throw new Error("Document ID was not returned.");
      }

      setStatus("success");

      setMessage(
        `Successfully indexed ${result.chunks} chunks from ${result.pages} pages.`
      );

      onUploaded(result.documentId);

    } catch (error) {
      setStatus("error");

      setMessage(
        error instanceof Error
          ? error.message
          : "Upload failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-5">

      {/* Heading */}
      <div>
        <h2 className="text-lg font-bold">
          Upload document
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          Add a PDF to your AI workspace.
        </p>
      </div>

      {/* Hidden file input */}
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        disabled={loading}
        className="hidden"
        onChange={(event) => {
          const selected = event.target.files?.[0];

          if (selected) {
            selectFile(selected);
          }

          event.target.value = "";
        }}
      />

      {/* Drag and drop area */}
      <button
        type="button"
        disabled={loading}
        onClick={() => inputRef.current?.click()}

        onDragOver={(event) => {
          event.preventDefault();

          if (!loading) {
            setDragging(true);
          }
        }}

        onDragLeave={() => setDragging(false)}

        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);

          if (loading) return;

          const selected = event.dataTransfer.files[0];

          if (selected) {
            selectFile(selected);
          }
        }}

        className={`group w-full rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-all duration-300 disabled:opacity-50 ${
          dragging
            ? "border-violet-400 bg-violet-500/20"
            : "border-slate-700 bg-slate-900/40 hover:border-violet-500 hover:bg-violet-500/10"
        }`}
      >

        {/* Upload icon */}
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-400 transition-transform group-hover:scale-110">

          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="32"
            height="32"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>

        </div>

        <p className="text-sm font-semibold text-slate-200">
          {dragging
            ? "Drop your PDF here"
            : "Drag & drop your PDF here"}
        </p>

        <p className="mt-2 text-xs text-slate-400">
          or click to browse files
        </p>

        <span className="mt-4 inline-block rounded-full bg-violet-500/10 px-3 py-1.5 text-xs text-violet-300">
          PDF only · Max 4 MB
        </span>

      </button>

      {/* Selected file */}
      {file && (
        <div className="animate-fade-up flex items-center gap-3 rounded-xl border border-slate-700 bg-[#080b14] p-3">

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-red-500/10 text-xl">
            📄
          </div>

          <div className="min-w-0 flex-1">

            <p
              title={file.name}
              className="truncate text-sm font-medium"
            >
              {file.name}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              {(file.size / (1024 * 1024)).toFixed(2)} MB
              {" · "}
              {status === "success"
                ? "Indexed"
                : loading
                ? "Processing"
                : "PDF selected"}
            </p>

          </div>

          <button
            type="button"
            onClick={removeFile}
            disabled={loading}
            aria-label="Remove selected file"
            className="rounded-lg px-2 py-1 text-slate-400 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
          >
            ✕
          </button>

        </div>
      )}

      {/* Upload button */}
      <button
        type="button"
        onClick={upload}
        disabled={!file || loading || status === "success"}
        className="gradient-button flex w-full items-center justify-center gap-2 px-4 py-3.5 text-sm disabled:opacity-40"
      >
        {loading ? (
          <>
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />

            Processing document...
          </>
        ) : status === "success" ? (
          "✓ Document indexed"
        ) : (
          "✦ Upload & index document"
        )}
      </button>

      {/* Processing animation */}
      {loading && (
        <div className="space-y-2">

          <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
            <div className="h-full w-full animate-pulse rounded-full bg-gradient-to-r from-violet-600 to-indigo-400" />
          </div>

          <p className="text-center text-xs text-slate-400">
            Preparing your document for AI conversations.
          </p>

        </div>
      )}

      {/* Status messages */}
      {message && (
        <div
          role="status"
          aria-live="polite"
          className={`animate-fade-up break-words rounded-xl border p-3 text-xs leading-relaxed ${
            status === "success"
              ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
              : status === "error"
              ? "border-red-500/20 bg-red-500/10 text-red-300"
              : "border-violet-500/20 bg-violet-500/10 text-violet-300"
          }`}
        >
          {status === "success" && "✓ "}
          {status === "error" && "⚠ "}
          {message}
        </div>
      )}

    </section>
  );
}
