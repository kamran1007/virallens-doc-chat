
"use client";

import { useEffect, useState } from "react";

import {
  FileText,
  Loader2,
  Download,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { documentService } from "@/services/document.service";
import { getApiError } from "@/lib/api";

interface PdfViewerProps {
  documentId: string;
  documentVersionId: string;
  fileName: string;
  pageNumber?: number;
  onClose: () => void;
}

export default function PdfViewer({
  documentId,
  documentVersionId,
  fileName,
  pageNumber = 1,
  onClose,
}: PdfViewerProps) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;

    async function loadPdf() {
      try {
        // Verify the citation still references the active version.
        const document =
          await documentService.getById(documentId);

        if (document.activeVersionId !== documentVersionId) {
          throw new Error(
            "This document version is no longer active.",
          );
        }

        const blob =
          await documentService.download(documentId);

        // Recheck after download to detect a concurrent replacement.
        const latest =
          await documentService.getById(documentId);

        if (latest.activeVersionId !== documentVersionId) {
          throw new Error(
            "The document changed during download. Please refresh.",
          );
        }

        if (cancelled) return;

        objectUrl = URL.createObjectURL(
          new Blob([blob], {
            type: "application/pdf",
          }),
        );

        setUrl(objectUrl);
      } catch (error) {
        if (!cancelled) {
          setError(getApiError(error));
        }
      }
    }

    void loadPdf();

    return () => {
      cancelled = true;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [documentId, documentVersionId]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 md:p-6">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="pdf-title"
        className="flex h-[90dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
      >
        <header className="flex items-center justify-between gap-3 border-b p-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="rounded-lg bg-teal-50 p-2 text-teal-700">
              <FileText className="size-5" />
            </div>

            <div className="min-w-0">
              <h2
                id="pdf-title"
                className="truncate text-sm font-semibold"
              >
                {fileName}
              </h2>

              <p className="text-xs text-slate-500">
                Source page {pageNumber}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              disabled={!url}
              onClick={() => {
                if (!url) return;

                const link = document.createElement("a");
                link.href = url;
                link.download = fileName;
                link.click();
              }}
            >
              <Download className="size-4" />
              Download
            </Button>

            <button
              onClick={onClose}
              aria-label="Close PDF viewer"
              className="rounded-lg p-2 hover:bg-slate-100"
            >
              <X className="size-5" />
            </button>
          </div>
        </header>

        <div className="relative min-h-0 flex-1 bg-slate-100">
          {!url && !error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
              <Loader2 className="size-8 animate-spin text-teal-700" />

              <p className="text-sm text-slate-500">
                Loading source document...
              </p>
            </div>
          )}

          {error && (
            <div role="alert" className="p-8 text-center text-sm text-red-600">
              {error}
            </div>
          )}

          {url && (
            <iframe
              src={`${url}#page=${pageNumber}`}
              title={`PDF source: ${fileName}`}
              referrerPolicy="no-referrer"
              className="h-full w-full border-0"
            />
          )}
        </div>
      </section>
    </div>
  );
}
