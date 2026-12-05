
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export type ExtractedPage = {
  pageNumber: number;
  text: string;
};

// Point PDF.js to the actual worker file in node_modules.
// This avoids resolving the worker from Next.js's generated chunks.
pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(
  join(
    process.cwd(),
    "node_modules",
    "pdfjs-dist",
    "legacy",
    "build",
    "pdf.worker.mjs"
  )
).href;

export async function extractPdfPages(
  buffer: Buffer
): Promise<ExtractedPage[]> {
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
  });

  const pdf = await loadingTask.promise;

  try {
    if (pdf.numPages > 100) {
      throw new Error("PDF exceeds the 100-page limit.");
    }

    const pages: ExtractedPage[] = [];

    for (
      let pageNumber = 1;
      pageNumber <= pdf.numPages;
      pageNumber++
    ) {
      const page = await pdf.getPage(pageNumber);

      try {
        const content = await page.getTextContent();

        const text = content.items
          .map((item) => ("str" in item ? item.str : ""))
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();

        pages.push({ pageNumber, text });
      } finally {
        page.cleanup();
      }
    }

    return pages;
  } finally {
    await loadingTask.destroy();
  }
}
