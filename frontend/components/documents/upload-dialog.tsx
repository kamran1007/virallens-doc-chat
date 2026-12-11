
"use client";

import { useRef, useState } from "react";

import {
  UploadCloud,
  FileText,
  Loader2,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import type { Document } from "@/types";

interface UploadDialogProps {
  replacement?: Document | null;
  isUploading: boolean;
  error?: string;
  onClose: () => void;
  onSubmit: (file: File, name?: string) => void;
}

const MAX_FILE_SIZE = 25 * 1024 * 1024;

export default function UploadDialog({
  replacement,
  isUploading,
  error,
  onClose,
  onSubmit,
}: UploadDialogProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [validationError, setValidationError] =
    useState("");

  function selectFile(selected?: File) {
    setValidationError("");
    setFile(null);

    if (!selected) return;

    if (
      !selected.name.toLowerCase().endsWith(".pdf")
    ) {
      setValidationError("Please select a PDF file.");
      return;
    }

    if (selected.size > MAX_FILE_SIZE) {
      setValidationError(
        "PDF size must not exceed 25 MB.",
      );
      return;
    }

    if (selected.size === 0) {
      setValidationError("The selected file is empty.");
      return;
    }

    setFile(selected);

    if (!replacement) {
      setName(
        selected.name.replace(/\.pdf$/i, ""),
      );
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-title"
        className="w-full max-w-lg rounded-2xl border bg-white p-6 shadow-xl"
      >
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h2
              id="upload-title"
              className="text-xl font-semibold"
            >
              {replacement
                ? "Replace document"
                : "Upload document"}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {replacement
                ? `Upload a new version of ${replacement.name}.`
                : "Add a PDF to your AI workspace."}
            </p>
          </div>

          <button
            onClick={onClose}
            disabled={isUploading}
            aria-label="Close upload dialog"
            className="rounded-lg p-2 hover:bg-slate-100"
          >
            <X className="size-5" />
          </button>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          disabled={isUploading}
          onChange={(event) =>
            selectFile(event.target.files?.[0])
          }
        />

        <button
          type="button"
          disabled={isUploading}
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) =>
            event.preventDefault()
          }
          onDrop={(event) => {
            event.preventDefault();

            if (!isUploading) {
              selectFile(event.dataTransfer.files[0]);
            }
          }}
          className="flex w-full flex-col items-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-8 hover:border-teal-500 hover:bg-teal-50"
        >
          {file ? (
            <>
              <FileText className="mb-3 size-10 text-teal-700" />

              <p className="max-w-full break-all text-sm font-medium">
                {file.name}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                {(file.size / 1024).toFixed(1)} KB
              </p>
            </>
          ) : (
            <>
              <UploadCloud className="mb-3 size-10 text-slate-400" />

              <p className="text-sm font-medium">
                Click to upload or drag and drop
              </p>

              <p className="mt-2 text-xs text-slate-500">
                PDF files only · Maximum 25 MB
              </p>
            </>
          )}
        </button>

        {!replacement && (
          <div className="mt-5 space-y-2">
            <label
              htmlFor="document-name"
              className="text-sm font-medium"
            >
              Document name
            </label>

            <Input
              id="document-name"
              value={name}
              maxLength={255}
              disabled={isUploading}
              onChange={(event) =>
                setName(event.target.value)
              }
              placeholder="Employee Handbook"
            />
          </div>
        )}

        {replacement && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
            The new version becomes active only after
            successful processing. Conversations citing
            previous versions will be removed.
          </div>
        )}

        {(validationError || error) && (
          <p role="alert" className="mt-4 text-sm text-red-600">
            {validationError || error}
          </p>
        )}

        {isUploading && (
          <div className="mt-5 flex items-center gap-3 rounded-lg bg-teal-50 p-3 text-sm text-teal-800">
            <Loader2 className="size-5 animate-spin" />

            Extracting text and generating embeddings.
            Please wait...
          </div>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <Button
            variant="outline"
            disabled={isUploading}
            onClick={onClose}
          >
            Cancel
          </Button>

          <Button
            disabled={!file || isUploading}
            onClick={() => {
              if (file) {
                onSubmit(file, name.trim() || undefined);
              }
            }}
            className="bg-teal-700 text-white hover:bg-teal-800"
          >
            {isUploading && (
              <Loader2 className="size-4 animate-spin" />
            )}

            {replacement
              ? "Upload new version"
              : "Upload document"}
          </Button>
        </div>
      </section>
    </div>
  );
}
