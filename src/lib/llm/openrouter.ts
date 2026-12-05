
export async function askOpenRouter(
  messages: { role: "system" | "user"; content: string }[],
  signal?: AbortSignal
) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const model = process.env.OPENROUTER_MODEL;

  if (!apiKey || !model) {
    throw new Error("LLM provider configuration is missing.");
  }

  const timeout = AbortSignal.timeout(45_000);

  return fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",

      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },

      body: JSON.stringify({
        model,
        messages,
        stream: true,
        temperature: 0.1,
        max_tokens: 700,

        reasoning: {
          enabled: false,
          exclude: true,
        },
      }),

      signal: signal
        ? AbortSignal.any([signal, timeout])
        : timeout,

      cache: "no-store",
    }
  );
}
