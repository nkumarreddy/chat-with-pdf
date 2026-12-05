
export type TextChunk = {
  content: string;
  chunkIndex: number;
};

export function chunkText(
  text: string,
  chunkSize = 1000,
  overlap = 150
): TextChunk[] {
  if (chunkSize <= 0 || overlap < 0 || overlap >= chunkSize) {
    throw new Error("Invalid chunk size or overlap");
  }

  const normalized = text.replace(/\s+/g, " ").trim();

  if (!normalized) return [];

  const chunks: TextChunk[] = [];
  let start = 0;

  while (start < normalized.length) {
    let end = Math.min(start + chunkSize, normalized.length);

    // Prefer a word boundary when one is reasonably close.
    if (end < normalized.length) {
      const boundary = normalized.lastIndexOf(" ", end);
      if (boundary > start + chunkSize * 0.7) {
        end = boundary;
      }
    }

    const content = normalized.slice(start, end).trim();

    if (content) {
      chunks.push({
        content,
        chunkIndex: chunks.length,
      });
    }

    if (end >= normalized.length) break;
    start = end - overlap;
  }

  return chunks;
}
