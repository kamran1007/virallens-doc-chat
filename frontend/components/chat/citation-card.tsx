
"use client";

import {
  FileText,
  ExternalLink,
} from "lucide-react";

import type { Citation } from "@/types";

interface CitationCardProps {
  citation: Citation;
  onOpen: (citation: Citation) => void;
}

export default function CitationCard({
  citation,
  onOpen,
}: CitationCardProps) {
  return (
    <button
      type="button"
      onClick={() => onOpen(citation)}
      className="w-full rounded-xl border border-slate-200 bg-slate-50 p-4 text-left transition-colors hover:border-teal-300 hover:bg-teal-50"
    >
      <div className="flex items-start gap-3">
        <div className="rounded-lg bg-teal-100 p-2 text-teal-700">
          <FileText className="size-4" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-semibold text-teal-800">
            [{citation.source}] {citation.documentName}
          </p>

          <p className="mt-1 break-all text-xs text-slate-500">
            {citation.fileName}
          </p>

          <div className="mt-2 flex flex-wrap gap-2">
            <span className="rounded-md border bg-white px-2 py-1 text-xs">
              Version {citation.version}
            </span>

            <span className="rounded-md border bg-white px-2 py-1 text-xs">
              Page {citation.pageNumber}
            </span>
          </div>
        </div>

        <ExternalLink className="size-4 shrink-0 text-slate-400" />
      </div>

      <p className="mt-3 line-clamp-4 border-l-2 border-teal-300 pl-3 text-xs leading-relaxed text-slate-600">
        {citation.excerpt}
      </p>
    </button>
  );
}
