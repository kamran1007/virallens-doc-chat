import type {
  ExtractedPage,
} from "./pdf-extractor.js";

export interface TextChunk {
  chunkIndex: number;
  pageNumber: number;
  content: string;
}

const CHUNK_SIZE = 1800;
const CHUNK_OVERLAP = 300;

export function chunkPages(
  pages: ExtractedPage[]
): TextChunk[] {
  const chunks: TextChunk[] = [];

  let chunkIndex = 0;

  for (const page of pages) {
    const text = page.text.trim();

    if (!text) {
      continue;
    }

    let start = 0;

    while (start < text.length) {
      let end = Math.min(
        start + CHUNK_SIZE,
        text.length
      );

      // Prefer a natural text boundary.
      if (end < text.length) {
        const minimumBoundary =
          start + Math.floor(CHUNK_SIZE * 0.7);

        const newlineBoundary =
          text.lastIndexOf("\n", end);

        const sentenceBoundary =
          text.lastIndexOf(". ", end);

        const wordBoundary =
          text.lastIndexOf(" ", end);

        if (newlineBoundary >= minimumBoundary) {
          end = newlineBoundary + 1;
        } else if (
          sentenceBoundary >= minimumBoundary
        ) {
          end = sentenceBoundary + 1;
        } else if (
          wordBoundary >= minimumBoundary
        ) {
          end = wordBoundary;
        }
      }

      const content = text.slice(start, end).trim();

      if (content) {
        chunks.push({
          chunkIndex,
          pageNumber: page.pageNumber,
          content,
        });

        chunkIndex++;
      }

      if (end >= text.length) {
        break;
      }

      start = Math.max(
        start + 1,
        end - CHUNK_OVERLAP
      );
    }
  }

  return chunks;
}