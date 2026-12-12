export type RagIntent =
  | "QUESTION_ANSWERING"
  | "DOCUMENT_SUMMARY";

export function detectRagIntent(
  question: string,
): RagIntent {
  const normalized = question
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

  const summaryPatterns = [
    /^(?:please\s+)?summari[sz]e\s+(?:(?:this|the|my|uploaded|selected|entire|whole|all)\s+)*(?:documents?|pdfs?|files?|content)\b[.!?]*$/,
    /^(?:please\s+)?summari[sz]e[.!?]*$/,
    /^(?:please\s+)?(?:give|provide|show)\s+(?:me\s+)?(?:a\s+|an\s+|the\s+)?(?:brief\s+)?(?:summary|overview|key points)(?:\s+of\s+(?:(?:this|the|my|uploaded|selected|all)\s+)*(?:documents?|pdfs?|files?|content))?[.!?]*$/,
    /^what (?:is|are) (?:this document about|the main points|the key points)[.!?]*$/,
    /^(?:please\s+)?explain (?:this|the) (?:document|pdf|file)[.!?]*$/,
  ];

  return summaryPatterns.some((pattern) =>
    pattern.test(normalized),
  )
    ? "DOCUMENT_SUMMARY"
    : "QUESTION_ANSWERING";
}