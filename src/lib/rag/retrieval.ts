
import type { SupabaseClient } from "@supabase/supabase-js";
import { embedText } from "@/lib/rag/embeddings";

export type RetrievedChunk = {
  id: string;
  content: string;
  page_number: number;
  similarity: number;
};

export async function retrieveChunks(
  supabase: SupabaseClient,
  documentId: string,
  question: string
): Promise<RetrievedChunk[]> {
  const queryEmbedding = await embedText(question);

  const { data, error } = await supabase.rpc(
    "hybrid_match_document_chunks",
    {
      query_embedding: queryEmbedding,
      p_document_id: documentId,
      query_text: question,
      match_count: 10,
    }
  );

  if (error) {
    console.error("Hybrid retrieval failed:", error.message);
    throw new Error("Document retrieval failed.");
  }

  const results = (data ?? []) as RetrievedChunk[];

console.log("QUESTION:", question);
console.log(
  "RETRIEVED CHUNKS:",
  results.map((chunk) => ({
    page: chunk.page_number,
    score: chunk.similarity,
    content: chunk.content,
  }))
);

return results;
}
