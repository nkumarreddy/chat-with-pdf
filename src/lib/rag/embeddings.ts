
import { pipeline, env } from "@huggingface/transformers";

// Configure model caching for Vercel.
if (process.env.VERCEL) {
  env.cacheDir = "/tmp/transformers-cache";
  env.allowLocalModels = false;
}

const MODEL = "Xenova/all-MiniLM-L6-v2";

type Extractor = Awaited<
  ReturnType<typeof pipeline<"feature-extraction">>
>;

let extractorPromise: Promise<Extractor> | undefined;

async function getExtractor(): Promise<Extractor> {
  if (!extractorPromise) {
    extractorPromise = pipeline(
      "feature-extraction",
      MODEL
    ).catch((error) => {
      extractorPromise = undefined;
      throw error;
    });
  }

  return extractorPromise;
}

export async function embedText(
  text: string
): Promise<number[]> {
  const extractor = await getExtractor();

  const output = await extractor(text, {
    pooling: "mean",
    normalize: true,
  });

  return Array.from(output.data as Float32Array);
}
