
"use client";

import { useEffect, useRef } from "react";

import {
  Sparkles,
  FileText,
  Loader2,
  ArrowRight,
} from "lucide-react";

import ChatMessage from "./chat-message";

import type {
  Message,
  Citation,
} from "@/types";

interface ChatInterfaceProps {
  messages: Message[];
  isLoading: boolean;
  isSending: boolean;
  hasDocuments: boolean;
  pendingQuestion: string | null;
  onSuggestion: (question: string) => void;
  onOpenCitation: (citation: Citation) => void;
  onUpload: () => void;
}

const suggestions = [
  "Summarize the main points in my documents.",
  "What are the key policies and requirements?",
  "Find important dates and numerical figures.",
];

export default function ChatInterface({
  messages,
  isLoading,
  isSending,
  hasDocuments,
  pendingQuestion,
  onSuggestion,
  onOpenCitation,
  onUpload,
}: ChatInterfaceProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, isSending]);

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="size-7 animate-spin text-teal-700" />
      </div>
    );
  }

  if (messages.length === 0 && !isSending) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-6 py-8">

        <div className="w-full max-w-xl text-center">

          <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
            <Sparkles className="size-8" />
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl">
            What would you like to know?
          </h1>

          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-500">
            Ask questions about your documents and get
            answers with verifiable source citations.
          </p>

          {!hasDocuments ? (
            <button
              onClick={onUpload}
              className="mx-auto mt-7 flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-medium text-white hover:bg-teal-800"
            >
              <FileText className="size-4" />
              Upload your first PDF
            </button>
          ) : (
            <div className="mx-auto mt-8 max-w-md space-y-3">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() =>
                    onSuggestion(suggestion)
                  }
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3 text-left text-sm text-slate-600 hover:border-teal-300 hover:bg-teal-50"
                >
                  {suggestion}

                  <ArrowRight className="size-4 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-8 md:px-8">

      <div className="mx-auto max-w-3xl space-y-8">

        {messages.map((message) => (
          <ChatMessage
            key={message.id}
            message={message}
            onOpenCitation={onOpenCitation}
          />
        ))}

        {isSending && pendingQuestion && (
          <div className="flex justify-end">
            <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl bg-slate-100 px-5 py-3 text-sm">
              {pendingQuestion}
            </div>
          </div>
        )}

        {isSending && (
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-teal-700 p-2 text-white">
              <Sparkles className="size-5" />
            </div>

            <Loader2 className="size-4 animate-spin text-teal-700" />

            <p className="text-sm text-slate-500">
              Searching documents and preparing your answer...
            </p>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  );
}
