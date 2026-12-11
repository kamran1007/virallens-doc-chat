
"use client";

import { Sparkles, Copy } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";

import CitationCard from "./citation-card";

import type {
  Message,
  Citation,
} from "@/types";

interface ChatMessageProps {
  message: Message;
  onOpenCitation: (citation: Citation) => void;
}

export default function ChatMessage({
  message,
  onOpenCitation,
}: ChatMessageProps) {
  if (message.role === "USER") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-slate-100 px-5 py-3 text-sm leading-relaxed text-slate-800">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3">

      <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white">
        <Sparkles className="size-5" />
      </div>

      <div className="min-w-0 flex-1">

        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-semibold">
            DocLens AI
          </p>

          <button
            title="Copy answer"
            aria-label="Copy answer"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(
                  message.content,
                );

                toast.success("Answer copied");
              } catch {
                toast.error("Unable to copy answer");
              }
            }}
            className="rounded-md p-2 text-slate-400 hover:bg-slate-100"
          >
            <Copy className="size-4" />
          </button>
        </div>

        <div className="space-y-3 break-words text-sm leading-7 text-slate-800 [&_h1]:text-xl [&_h2]:text-lg [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5 [&_strong]:font-semibold [&_td]:border [&_td]:p-2 [&_th]:border [&_th]:bg-slate-50 [&_th]:p-2">

          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            skipHtml
            components={{
              a: ({ children }) => (
                <span>{children}</span>
              ),
              img: () => null,
              table: ({ children }) => (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    {children}
                  </table>
                </div>
              ),
            }}
          >
            {message.content}
          </ReactMarkdown>
        </div>

        {message.citations.length > 0 && (
          <div className="mt-5">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Source citations
            </h3>

            <div className="grid gap-3">
              {message.citations.map((citation) => (
                <CitationCard
                  key={citation.chunkId}
                  citation={citation}
                  onOpen={onOpenCitation}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
