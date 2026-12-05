
const MODEL = "openai/text-embedding-3-small";
const DIMENSIONS = 384;

export async function embedText(
  text: string
): Promise<number[]> {
  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is missing.");
  }

  const response = await fetch(
    "https://openrouter.ai/api/v1/embeddings",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        input: text,
        dimensions: DIMENSIONS,
        encoding_format: "float",
      }),
    }
  );

  if (!response.ok) {
    throw new Error(
      `Embedding API failed: ${response.status}`
    );
  }

  const result = await response.json();
  const embedding = result.data?.[0]?.embedding;

  if (
    !Array.isArray(embedding) ||
    embedding.length !== DIMENSIONS ||
    !embedding.every(
      (value) =>
        typeof value === "number" &&
        Number.isFinite(value)
    )
  ) {
    throw new Error("Invalid embedding response.");
  }

  return embedding;
}
