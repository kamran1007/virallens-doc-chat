
"use client";

import {
  History,
  FileText,
  Loader2,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import type {
  DocumentVersionHistory,
} from "@/types";

interface VersionDialogProps {
  history?: DocumentVersionHistory;
  isLoading: boolean;
  error?: string;
  onClose: () => void;
}

export default function VersionDialog({
  history,
  isLoading,
  error,
  onClose,
}: VersionDialogProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="version-title"
        className="flex max-h-[85dvh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-xl"
      >
        <header className="flex items-start justify-between border-b p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-teal-50 p-3 text-teal-700">
              <History className="size-5" />
            </div>

            <div>
              <h2
                id="version-title"
                className="text-xl font-semibold"
              >
                Version history
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {history?.name || "Document versions"}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close version history"
            className="rounded-lg p-2 hover:bg-slate-100"
          >
            <X className="size-5" />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-6">
          {isLoading && (
            <div className="flex justify-center py-10">
              <Loader2 className="size-7 animate-spin text-teal-700" />
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          {history?.versions.map((version) => {
            const isActive =
              version.id === history.activeVersionId;

            return (
              <div
                key={version.id}
                className={`rounded-xl border p-4 ${
                  isActive
                    ? "border-teal-300 bg-teal-50"
                    : "border-slate-200"
                }`}
              >
                <div className="flex items-start gap-3">
                  <FileText className="mt-1 size-5 shrink-0 text-teal-700" />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">
                        Version {version.version}
                      </span>

                      {isActive && (
                        <span className="rounded-full bg-teal-700 px-2 py-1 text-xs text-white">
                          Active
                        </span>
                      )}

                      <span
                        className={`rounded-full px-2 py-1 text-xs ${
                          version.status === "FAILED"
                            ? "bg-red-100 text-red-700"
                            : version.status === "PROCESSING"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {version.status}
                      </span>
                    </div>

                    <p className="mt-2 break-all text-sm text-slate-600">
                      {version.fileName}
                    </p>

                    <p className="mt-2 text-xs text-slate-500">
                      {version.pageCount ?? 0} pages
                      {" · "}
                      {version._count.chunks} chunks
                      {" · "}
                      {(version.fileSize / 1024).toFixed(1)} KB
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {new Date(version.createdAt).toLocaleString()}
                    </p>

                    {version.error && (
                      <p className="mt-2 text-xs text-red-600">
                        {version.error}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <footer className="border-t p-5">
          <p className="mb-4 text-xs leading-relaxed text-slate-500">
            Only the active, successfully processed version
            is used to answer new questions. Historical
            versions are retained until the document is deleted.
          </p>

          <div className="flex justify-end">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </footer>
      </section>
    </div>
  );
}
