import { AppError } from "../utils/app-error.js";

export interface ExtractedPage {
  pageNumber: number;
  text: string;
}

export interface ExtractedDocument {
  pageCount: number;
  pages: ExtractedPage[];
}

const MAX_PAGES = 300;
const MAX_EXTRACTED_CHARACTERS = 2_000_000;

export async function extractPdfText(
  buffer: Buffer
): Promise<ExtractedDocument> {
  // Verify the actual PDF signature.
  if (buffer.subarray(0, 5).toString() !== "%PDF-") {
    throw new AppError("Invalid PDF file", 400);
  }

  const pdfjs = await import(
    "pdfjs-dist/legacy/build/pdf.mjs"
  );

  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    isEvalSupported: false,
    useSystemFonts: true,
    disableFontFace: true,
    stopAtErrors: true,
  });

  try {
    const pdf = await loadingTask.promise;

    if (pdf.numPages > MAX_PAGES) {
      throw new AppError(
        `PDF must not exceed ${MAX_PAGES} pages`,
        400
      );
    }

    const pages: ExtractedPage[] = [];

    let totalCharacters = 0;

    for (
      let pageNumber = 1;
      pageNumber <= pdf.numPages;
      pageNumber++
    ) {
      const page = await pdf.getPage(pageNumber);

      try {
        const textContent = await page.getTextContent();

        const text = textContent.items
          .map((item) => {
            if ("str" in item) {
              return item.str + (
                item.hasEOL ? "\n" : " "
              );
            }

            return "";
          })
          .join("")
          .replace(/[ \t]+/g, " ")
          .replace(/\n{3,}/g, "\n\n")
          .trim();

        totalCharacters += text.length;

        if (
          totalCharacters > MAX_EXTRACTED_CHARACTERS
        ) {
          throw new AppError(
            "PDF contains too much extracted text",
            400
          );
        }

        if (text.length > 0) {
          pages.push({
            pageNumber,
            text,
          });
        }
      } finally {
        page.cleanup();
      }
    }

    if (pages.length === 0) {
      throw new AppError(
        "No extractable text found. Scanned PDFs require OCR.",
        422
      );
    }

    return {
      pageCount: pdf.numPages,
      pages,
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(
      "Unable to extract text from this PDF",
      422
    );
  } finally {
    await loadingTask.destroy();
  }
}