
"use client";

import { useState } from "react";
import { ArrowUp, Loader2 } from "lucide-react";

interface ChatInputProps {
  disabled: boolean;
  isSending: boolean;
  onSend: (question: string) => void;
}

export default function ChatInput({
  disabled,
  isSending,
  onSend,
}: ChatInputProps) {
  const [question, setQuestion] = useState("");

  function submit() {
    const value = question.trim();

    if (!value || disabled || isSending) return;

    onSend(value);
    setQuestion("");
  }

  return (
    <div className="shrink-0 bg-white px-4 pb-5 pt-3 md:px-8">

      <div className="mx-auto max-w-3xl">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
          className="flex items-end gap-3 rounded-2xl border border-slate-300 bg-white p-3 shadow-sm focus-within:border-teal-500"
        >
          <textarea
            value={question}
            disabled={disabled || isSending}
            maxLength={4000}
            rows={2}
            onChange={(event) =>
              setQuestion(event.target.value)
            }
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                submit();
              }
            }}
            placeholder={
              disabled
                ? "Upload a PDF to start chatting..."
                : "Ask a question about your documents..."
            }
            aria-label="Your question"
            className="min-h-12 flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none placeholder:text-slate-400"
          />

          <button
            type="submit"
            aria-label="Send question"
            disabled={
              disabled ||
              isSending ||
              !question.trim()
            }
            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white hover:bg-teal-800 disabled:bg-slate-200 disabled:text-slate-400"
          >
            {isSending ? (
              <Loader2 className="size-5 animate-spin" />
            ) : (
              <ArrowUp className="size-5" />
            )}
          </button>
        </form>

        <p className="mt-3 text-center text-xs text-slate-400">
          AI answers may be imperfect. Always verify
          the cited sources.
        </p>
      </div>
    </div>
  );
}
