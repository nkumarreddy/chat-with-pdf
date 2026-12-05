
"use client";

import { useState } from "react";

type Source = {
  page: number;
  excerpt: string;
  similarity: number;
};

export default function ChatPanel({
  documentId,
}: {
  documentId: string;
}) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function askQuestion(e: React.FormEvent) {
    e.preventDefault();

    if (!question.trim() || loading) return;

    setLoading(true);
    setAnswer("");
    setSources([]);
    setError("");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId,
          question: question.trim(),
        }),
      });

      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error ?? "Could not answer question.");
      }

      if (!response.body) {
        throw new Error("Streaming is not supported by this response.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const event of events) {
          const line = event
            .split("\n")
            .find((item) => item.startsWith("data: "));

          if (!line) continue;

          try {
            const data = JSON.parse(line.slice(6));

            if (data.type === "sources") {
              setSources(data.sources);
            } else if (data.type === "token") {
              setAnswer((previous) => previous + data.text);
            } else if (data.type === "error") {
              setError(data.message);
            }
          } catch {
            // Ignore incomplete or malformed events.
          }
        }
      }
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Request failed."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-4 rounded-xl border p-5">
      <h2 className="text-lg font-semibold">Ask your PDF</h2>

      <form onSubmit={askQuestion} className="flex gap-2">
        <input
          className="min-w-0 flex-1 rounded-lg border p-3"
          placeholder="What is this document about?"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          maxLength={2000}
          required
        />

        <button
          disabled={loading || !question.trim()}
          className="rounded-lg bg-black px-4 py-2 text-white disabled:opacity-50"
        >
          {loading ? "Generating answer..." : "Ask"}
        </button>
      </form>

      {answer && (
        <article className="whitespace-pre-wrap rounded-lg bg-gray-50 p-4 text-gray-900">
          {answer}
        </article>
      )}



      {answer && sources.length > 0 && (
  <p className="text-sm text-gray-500">
    Sources:{" "}
    {[...new Set(sources.map((source) => source.page))]
      .sort((a, b) => a - b)
      .map((page) => `Page ${page}`)
      .join(", ")}
  </p>
)}

      {sources.length > 0 && (
        <div>
          <h3 className="font-semibold">Retrieved sources</h3>

          <ul className="mt-2 space-y-3">
            {sources.map((source, index) => (
              <li key={`${source.page}-${index}`} className="rounded-lg border p-3">
                <p className="text-sm font-medium">
                  Page {source.page}
                </p>
                <p className="mt-1 text-sm text-gray-600">
                  {source.excerpt}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </section>
  );
}
