
export async function askOpenRouter(
  messages: { role: "system" | "user"; content: string }[]
) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const model = process.env.OPENROUTER_MODEL;

  if (!apiKey || !model) {
    throw new Error("LLM provider configuration is missing.");
  }

  return fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages,
      stream: true,
      temperature: 0.1,
      max_tokens: 700,

      // Exclude separately returned reasoning tokens.
      reasoning: {
  enabled: false,
  exclude: true,
},
    }),
    signal: AbortSignal.timeout(45_000),
    cache: "no-store",
  });
}

