
"use client";

import {
  FileText,
  Plus,
  Upload,
  MessageSquare,
  LogOut,
  Loader2,
  Trash2,
  Download,
  History,
  RefreshCw,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/providers/auth-provider";

import type {
  Document,
  Conversation,
} from "@/types";

interface SidebarProps {
  documents: Document[];
  conversations: Conversation[];
  selectedDocumentIds: string[];
  activeConversationId: string | null;
  isLoading: boolean;
  busy: boolean;
  onNewChat: () => void;
  onUpload: () => void;
  onToggleDocument: (id: string) => void;
  onSelectConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  onReplaceDocument: (document: Document) => void;
  onDeleteDocument: (document: Document) => void;
  onViewVersions: (document: Document) => void;
  onDownloadDocument: (document: Document) => void;
}

export default function Sidebar({
  documents,
  conversations,
  selectedDocumentIds,
  activeConversationId,
  isLoading,
  busy,
  onNewChat,
  onUpload,
  onToggleDocument,
  onSelectConversation,
  onDeleteConversation,
  onReplaceDocument,
  onDeleteDocument,
  onViewVersions,
  onDownloadDocument,
}: SidebarProps) {
  const { user, logout } = useAuth();

  const initials =
    user?.name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((name) => name[0])
      .join("")
      .toUpperCase() || "U";

  return (
    <aside className="flex h-full w-full flex-col border-r border-slate-200 bg-slate-50">

      <div className="p-5">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-teal-700 p-2.5 text-white">
            <FileText className="size-5" />
          </div>

          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              DocLens
            </h1>
            <p className="text-xs text-slate-500">
              AI document assistant
            </p>
          </div>
        </div>

        <Button
          onClick={onNewChat}
          disabled={busy}
          className="h-10 w-full bg-teal-700 text-white hover:bg-teal-800"
        >
          <Plus className="size-4" />
          New conversation
        </Button>
      </div>

      <div className="min-h-0 flex-1 space-y-7 overflow-y-auto px-4 pb-5">

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Your documents
            </h2>

            <span className="text-xs text-slate-400">
              {documents.length}
            </span>
          </div>

          <Button
            variant="outline"
            onClick={onUpload}
            disabled={busy}
            className="mb-3 h-10 w-full border-dashed bg-white text-teal-700"
          >
            <Upload className="size-4" />
            Upload PDF
          </Button>

          {isLoading && (
            <div className="flex justify-center py-4">
              <Loader2 className="size-5 animate-spin text-teal-700" />
            </div>
          )}

          {!isLoading && documents.length === 0 && (
            <div className="rounded-lg border border-dashed p-4 text-center text-xs leading-relaxed text-slate-500">
              Upload your first PDF to start
              asking questions.
            </div>
          )}

          <div className="space-y-2">
            {documents.map((document) => {
              const activeVersion =
                document.versions.find(
                  (version) =>
                    version.id === document.activeVersionId,
                );

              const latestVersion = document.versions[0];

              const selected =
                selectedDocumentIds.includes(document.id);

              return (
                <div
                  key={document.id}
                  className={`rounded-xl border p-3 ${
                    selected
                      ? "border-teal-300 bg-teal-50"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <label className="flex cursor-pointer items-start gap-2">
                    <input
                      type="checkbox"
                      checked={selected}
                      disabled={
                        busy || !activeVersion ||
                        activeVersion.status !== "READY"
                      }
                      onChange={() =>
                        onToggleDocument(document.id)
                      }
                      className="mt-1 accent-teal-700"
                    />

                    <FileText className="mt-0.5 size-4 shrink-0 text-teal-700" />

                    <div className="min-w-0 flex-1">
                      <p
                        title={document.name}
                        className="truncate text-sm font-medium"
                      >
                        {document.name}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {activeVersion
                          ? `v${activeVersion.version} · ${activeVersion.pageCount ?? 0} pages`
                          : latestVersion?.status || "Unavailable"}
                      </p>

                      {activeVersion && (
                        <span className="text-xs text-teal-700">
                          Ready
                        </span>
                      )}
                    </div>
                  </label>

                  <div className="mt-3 flex items-center justify-end gap-1 border-t border-slate-200 pt-2">

                    <button
                      title="Download PDF"
                      aria-label="Download PDF"
                      disabled={busy || !activeVersion}
                      onClick={() =>
                        onDownloadDocument(document)
                      }
                      className="rounded-md p-1.5 text-slate-500 hover:bg-slate-200 disabled:opacity-40"
                    >
                      <Download className="size-4" />
                    </button>

                    <button
                      title="Version history"
                      aria-label="Version history"
                      disabled={busy}
                      onClick={() =>
                        onViewVersions(document)
                      }
                      className="rounded-md p-1.5 text-slate-500 hover:bg-slate-200"
                    >
                      <History className="size-4" />
                    </button>

                    <button
                      title="Replace PDF"
                      aria-label="Replace PDF"
                      disabled={busy}
                      onClick={() =>
                        onReplaceDocument(document)
                      }
                      className="rounded-md p-1.5 text-slate-500 hover:bg-slate-200"
                    >
                      <RefreshCw className="size-4" />
                    </button>

                    <button
                      title="Delete document"
                      aria-label="Delete document"
                      disabled={busy}
                      onClick={() =>
                        onDeleteDocument(document)
                      }
                      className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Recent conversations
          </h2>

          {conversations.length === 0 && (
            <p className="px-2 text-xs text-slate-400">
              No conversations yet
            </p>
          )}

          <div className="space-y-1">
            {conversations.map((conversation) => (
              <div
                key={conversation.id}
                className={`group flex items-center rounded-lg ${
                  activeConversationId === conversation.id
                    ? "bg-slate-200"
                    : "hover:bg-slate-100"
                }`}
              >
                <button
                  disabled={busy}
                  onClick={() =>
                    onSelectConversation(conversation.id)
                  }
                  className="flex min-w-0 flex-1 items-center gap-2 px-2 py-3 text-left"
                >
                  <MessageSquare className="size-4 shrink-0 text-slate-500" />

                  <span className="truncate text-sm">
                    {conversation.title}
                  </span>
                </button>

                <button
                  title="Delete conversation"
                  aria-label="Delete conversation"
                  disabled={busy}
                  onClick={() =>
                    onDeleteConversation(conversation.id)
                  }
                  className="mr-2 rounded p-1 text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="flex items-center gap-3 border-t border-slate-200 p-4">

        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-teal-100 text-sm font-semibold text-teal-800">
          {initials}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">
            {user?.name}
          </p>

          <p className="truncate text-xs text-slate-500">
            {user?.email}
          </p>
        </div>

        <button
          title="Sign out"
          aria-label="Sign out"
          onClick={logout}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-200"
        >
          <LogOut className="size-4" />
        </button>
      </div>
    </aside>
  );
}
