
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { extractPdfPages } from "@/lib/pdf/extract";
import { chunkText } from "@/lib/rag/chunk";
import { embedText } from "@/lib/rag/embeddings";


export const maxDuration = 60;

export async function POST(request: Request) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Please sign in first." },
      { status: 401 }
    );
  }

  let documentId: string | undefined;

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "A PDF file is required." },
        { status: 400 }
      );
    }

    if (
      file.type !== "application/pdf" ||
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      return NextResponse.json(
        { error: "Only PDF files are supported." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: "PDF must be between 1 byte and 10 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // Check the PDF structure, not just the filename.
    const pages = await extractPdfPages(buffer);
    const usablePages = pages.filter((page) => page.text.length > 0);

    if (usablePages.length === 0) {
      return NextResponse.json(
        { error: "No extractable text found. OCR may be required." },
        { status: 422 }
      );
    }

    const { data: document, error: insertError } = await supabase
      .from("documents")
      .insert({
        user_id: user.id,
        filename: file.name,
        status: "processing",
      })
      .select("id")
      .single();

    if (insertError || !document) {
  console.error("Document insert failed:", {
    message: insertError?.message,
    code: insertError?.code,
    details: insertError?.details,
    hint: insertError?.hint,
    documentReturned: Boolean(document),
  });

  throw new Error("Could not create document record.");
}

    documentId = document.id;

    const rows: {
      document_id: string;
      user_id: string;
      content: string;
      page_number: number;
      chunk_index: number;
      embedding: number[];
    }[] = [];

    let chunkIndex = 0;

    for (const page of usablePages) {
      const chunks = chunkText(page.text, 1000, 150);

      for (const chunk of chunks) {
        rows.push({
          document_id: document.id,
          user_id: user.id,
          content: chunk.content,
          page_number: page.pageNumber,
          chunk_index: chunkIndex++,
          embedding: await embedText(chunk.content),
        });
      }
    }

    // Insert in batches to avoid excessively large requests.
    for (let i = 0; i < rows.length; i += 25) {
      const { error } = await supabase
        .from("document_chunks")
        .insert(rows.slice(i, i + 25));

      if (error) throw new Error("Could not save document chunks.");
    }

    const { error: updateError } = await supabase
      .from("documents")
      .update({ status: "ready" })
      .eq("id", document.id);

    if (updateError) throw new Error("Could not finalize indexing.");

    return NextResponse.json({
      documentId: document.id,
      filename: file.name,
      pages: pages.length,
      chunks: rows.length,
      status: "ready",
    });
  } catch (error) {
    if (documentId) {
      await supabase
        .from("documents")
        .update({ status: "failed" })
        .eq("id", documentId);
    }

    console.error("PDF ingestion failed:", error);

    return NextResponse.json(
      { error: "PDF processing failed. Please try again." },
      { status: 500 }
    );
  }
}
