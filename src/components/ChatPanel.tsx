
"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type Source = {
  page: number;
  excerpt: string;
  similarity: number;
};

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  error?: string;
};

export default function ChatPanel({
  documentId,
}: {
  documentId: string;
}) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState("");
  const [copyError, setCopyError] = useState("");

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const suggestions = [
    "Summarize this document",
    "Explain the key concepts",
    "List the important points",
    "What is the main conclusion?",
  ];

  // Automatically scroll during streaming
  useEffect(() => {
    const container = scrollRef.current;

    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, loading]);

  // Cancel request when component is removed
  useEffect(() => {
    return () => controllerRef.current?.abort();
  }, []);

  // Reset copy indicator
  useEffect(() => {
    if (!copiedId) return;

    const timer = setTimeout(() => {
      setCopiedId("");
    }, 2000);

    return () => clearTimeout(timer);
  }, [copiedId]);

  function updateMessage(
    id: string,
    updater: (message: Message) => Message
  ) {
    setMessages((previous) =>
      previous.map((message) =>
        message.id === id ? updater(message) : message
      )
    );
  }

  // Send question and stream AI response
  async function askQuestion(text: string) {
    const trimmed = text.trim();

    if (!trimmed || controllerRef.current) return;

    const userId = crypto.randomUUID();
    const assistantId = crypto.randomUUID();

    const controller = new AbortController();
    controllerRef.current = controller;

    setMessages((previous) => [
      ...previous,
      {
        id: userId,
        role: "user",
        content: trimmed,
      },
      {
        id: assistantId,
        role: "assistant",
        content: "",
        sources: [],
      },
    ]);

    setQuestion("");
    setLoading(true);

    let receivedText = false;

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          documentId,
          question: trimmed,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const result = await response.json().catch(() => null);

        throw new Error(
          result?.error ??
            `Request failed (HTTP ${response.status}).`
        );
      }

      if (!response.body) {
        throw new Error("Streaming response is unavailable.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      let buffer = "";

      // Process individual SSE events
      function processEvent(event: string) {
        const payload = event
          .split(/\r?\n/)
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).trimStart())
          .join("\n");

        if (!payload || payload === "[DONE]") return;

        let data;

        try {
          data = JSON.parse(payload);
        } catch {
          return;
        }

        // Stream tokens into the current answer
        if (data.type === "token") {
          if (typeof data.text !== "string") return;

          if (data.text.length > 0) {
            receivedText = true;
          }

          updateMessage(assistantId, (message) => ({
            ...message,
            content: message.content + data.text,
          }));
        }

        // Receive document citations
        else if (data.type === "sources") {
          updateMessage(assistantId, (message) => ({
            ...message,
            sources: Array.isArray(data.sources)
              ? data.sources
              : [],
          }));
        }

        // Handle streaming errors
        else if (data.type === "error") {
          throw new Error(
            data.message || "Could not generate an answer."
          );
        }
      }

      try {
        while (true) {
          const { value, done } = await reader.read();

          if (done) {
            buffer += decoder.decode();
            break;
          }

          buffer += decoder.decode(value, {
            stream: true,
          });

          const events = buffer.split(/\r?\n\r?\n/);

          buffer = events.pop() ?? "";

          for (const event of events) {
            processEvent(event);
          }
        }

        // Process any remaining event
        if (buffer.trim()) {
          processEvent(buffer);
        }
      } finally {
        await reader.cancel().catch(() => {});
        reader.releaseLock();
      }

      if (!receivedText) {
        throw new Error("No answer was received.");
      }

    } catch (error) {
      if (controller.signal.aborted) {
        updateMessage(assistantId, (message) => ({
          ...message,
          error: "Response stopped.",
        }));
      } else {
        updateMessage(assistantId, (message) => ({
          ...message,
          error:
            error instanceof Error
              ? error.message
              : "Request failed. Please try again.",
        }));
      }
    } finally {
      controllerRef.current = null;
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  // Stop streaming
  function stopGenerating() {
    controllerRef.current?.abort();
  }

  // Copy answer
  async function copyAnswer(id: string, content: string) {
    setCopyError("");

    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
    } catch {
      setCopyError("Unable to copy. Please select the text manually.");
    }
  }

  // Clear current conversation
  function clearChat() {
    if (loading) return;

    setMessages([]);
    setQuestion("");
    setCopiedId("");
    setCopyError("");
  }

  return (
    <section className="flex min-w-0 flex-col">

      {/* Chat header */}
      <header className="flex items-center justify-between gap-3 border-b border-slate-800 pb-5">

        <div className="flex items-center gap-3">

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-2xl text-violet-300">
            ✦
          </div>

          <div>
            <h2 className="font-bold sm:text-lg">
              Document Assistant
            </h2>

            <div className="mt-1 flex items-center gap-2 text-xs text-emerald-400">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />

              {loading
                ? "Generating response..."
                : "Ready to answer"}
            </div>
          </div>

        </div>

        
<button
  type="button"
  onClick={clearChat}
  disabled={loading || messages.length === 0}
  title="Clear conversation"
  aria-label="Clear conversation"
  className="flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2.5 text-xs font-semibold text-red-300 hover:border-red-400 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40"
>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 6h18" />
    <path d="M19 6v14H5V6" />
    <path d="M8 6V3h8v3" />
    <path d="M10 11v5" />
    <path d="M14 11v5" />
  </svg>

  Clear chat
</button>


      </header>

      {/* Scrollable conversation */}
      <div
        ref={scrollRef}
        className="h-[500px] space-y-6 overflow-y-auto py-6 pr-2 sm:h-[550px]"
      >

        {/* Empty chat screen */}
        {messages.length === 0 && (
          <div className="flex min-h-full flex-col items-center justify-center px-2 text-center">

            <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-violet-500/10 text-4xl text-violet-300">
              ✦
            </div>

            <h3 className="text-2xl font-bold">
              How can I help you?
            </h3>

            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">
              Ask questions about your uploaded PDF and
              discover information from your document.
            </p>

            <div className="mt-7 grid w-full max-w-lg gap-3 sm:grid-cols-2">

              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => askQuestion(suggestion)}
                  className="rounded-xl border border-slate-700 bg-slate-900/50 p-4 text-left text-sm text-slate-300 hover:border-violet-500 hover:bg-violet-500/10 hover:text-violet-200"
                >
                  {suggestion}
                  <span className="ml-2 text-violet-400">
                    →
                  </span>
                </button>
              ))}

            </div>

          </div>
        )}

        {/* Chat messages */}
        {messages.map((message, index) => {
          const isStreaming =
            loading &&
            message.role === "assistant" &&
            index === messages.length - 1;

          return (
            <div
              key={message.id}
              className={`flex items-start gap-3 ${
                message.role === "user"
                  ? "justify-end"
                  : "justify-start"
              }`}
            >

              {/* AI avatar */}
              {message.role === "assistant" && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300 sm:h-10 sm:w-10">
                  ✦
                </div>
              )}

              {/* Message bubble */}
              <div
                className={`min-w-0 max-w-[90%] rounded-2xl px-4 py-3 ${
                  message.role === "user"
                    ? "rounded-tr-sm bg-gradient-to-br from-violet-600 to-indigo-600 text-white"
                    : "flex-1 rounded-tl-sm border border-slate-800 bg-slate-900/70"
                }`}
              >

                <p
                  className={`mb-2 text-xs font-semibold ${
                    message.role === "user"
                      ? "text-violet-200"
                      : "text-violet-400"
                  }`}
                >
                  {message.role === "user"
                    ? "You"
                    : "ChatPDF AI"}
                </p>

                
{/* Formatted streamed text */}
<div className="break-words text-sm leading-7">

  {message.role === "assistant" ? (
    <div className="markdown-content">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml
      >
        {message.content}
      </ReactMarkdown>
    </div>
  ) : (
    <div className="whitespace-pre-wrap">
      {message.content}
    </div>
  )}

  {isStreaming && message.content && (
    <span className="ml-1 inline-block h-4 w-1 animate-pulse rounded-sm bg-violet-400 align-middle" />
  )}

</div>


                {/* Typing animation */}
                {isStreaming && !message.content && (
                  <div
                    aria-label="Generating answer"
                    className="flex items-center gap-1.5 py-3"
                  >
                    {[0, 1, 2].map((dot) => (
                      <span
                        key={dot}
                        className="h-2 w-2 animate-bounce rounded-full bg-violet-400"
                        style={{
                          animationDelay: `${dot * 150}ms`,
                        }}
                      />
                    ))}
                  </div>
                )}

                {/* Error message */}
                {message.error && (
                  <p
                    role="alert"
                    className="mt-3 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300"
                  >
                    {message.error}
                  </p>
                )}

                {/* Retrieved sources */}
                {message.sources &&
                  message.sources.length > 0 && (
                    <details className="mt-4 rounded-xl border border-slate-700 bg-[#080b14]/60">

                      <summary className="px-3 py-3 text-xs font-medium text-violet-300 hover:text-violet-200">
                        Document sources
                        {" · "}
                        {[...new Set(
                          message.sources.map(
                            (source) => source.page
                          )
                        )]
                          .sort((a, b) => a - b)
                          .map((page) => `Page ${page}`)
                          .join(", ")}
                      </summary>

                      <div className="space-y-3 border-t border-slate-800 p-3">

                        {message.sources.map((source, i) => (
                          <div
                            key={`${source.page}-${i}`}
                            className="rounded-lg border border-slate-800 bg-slate-900/60 p-3"
                          >

                            <span className="inline-block rounded-md bg-violet-500/10 px-2 py-1 text-xs font-medium text-violet-300">
                              Page {source.page}
                            </span>

                            <p className="mt-2 break-words text-xs leading-relaxed text-slate-400">
                              {source.excerpt}
                            </p>

                          </div>
                        ))}

                      </div>

                    </details>
                  )}

                {/* Copy answer */}
                {message.role === "assistant" &&
                  message.content &&
                  !isStreaming && (
                    <button
                      type="button"
                      onClick={() =>
                        copyAnswer(
                          message.id,
                          message.content
                        )
                      }
                      className="mt-4 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-400 hover:border-violet-500 hover:text-violet-300"
                    >
                      {copiedId === message.id
                        ? "✓ Copied"
                        : "Copy answer"}
                    </button>
                  )}

              </div>

              {/* User avatar */}
              {message.role === "user" && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-700 text-xs font-bold text-slate-200 sm:h-10 sm:w-10">
                  U
                </div>
              )}

            </div>
          );
        })}

      </div>

      {/* Question input */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          askQuestion(question);
        }}
        className="border-t border-slate-800 pt-4"
      >

        <div className="flex items-end gap-3 rounded-2xl border border-slate-700 bg-[#080b14] p-3 focus-within:border-violet-500">

          <textarea
            ref={inputRef}
            rows={2}
            maxLength={2000}
            value={question}
            onChange={(event) =>
              setQuestion(event.target.value)
            }
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                askQuestion(question);
              }
            }}
            placeholder="Ask anything about your PDF..."
            aria-label="Question about your PDF"
            className="min-w-0 flex-1 resize-none bg-transparent px-2 py-2 text-sm leading-relaxed outline-none focus:shadow-none"
          />

          {loading ? (
            <button
              type="button"
              onClick={stopGenerating}
              title="Stop generating"
              aria-label="Stop generating"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-500/15 text-red-400 hover:bg-red-500/25"
            >
              ■
            </button>
          ) : (
            <button
              type="submit"
              disabled={!question.trim()}
              title="Send question"
              aria-label="Send question"
              className="gradient-button flex h-11 w-11 shrink-0 items-center justify-center disabled:opacity-40"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m22 2-7 20-4-9-9-4Z" />
                <path d="M22 2 11 13" />
              </svg>
            </button>
          )}

        </div>

        <div className="mt-3 flex flex-wrap justify-between gap-2 text-[10px] text-slate-500">
          <span>Enter to send · Shift + Enter for new line</span>
          <span>{question.length}/2000</span>
        </div>

        {copyError && (
          <p role="alert" className="mt-2 text-xs text-red-400">
            {copyError}
          </p>
        )}

        <p className="mt-4 text-center text-[11px] text-slate-500">
          AI-generated answers may contain mistakes.
          Verify important information using document sources.
        </p>

      </form>

    </section>
  );
}
