
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  Loader2,
  X,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "@/components/providers/auth-provider";
import { useWorkspace } from "@/hooks/use-workspace";

import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";

import ChatInterface from "@/components/chat/chat-interface";
import ChatInput from "@/components/chat/chat-input";

import UploadDialog from "@/components/documents/upload-dialog";
import VersionDialog from "@/components/documents/version-dialog";
import PdfViewer from "@/components/documents/pdf-viewer";

function Workspace() {
  const workspace = useWorkspace();

  const [sidebarOpen, setSidebarOpen] =
    useState(false);

  const activeConversation =
    workspace.conversations.find(
      (conversation) =>
        conversation.id ===
        workspace.activeConversationId,
    );

  const title =
    activeConversation?.title ||
    "Document workspace";

  const sidebar = (
    <Sidebar
      documents={workspace.documents}
      conversations={workspace.conversations}
      selectedDocumentIds={
        workspace.selectedDocumentIds
      }
      activeConversationId={
        workspace.activeConversationId
      }
      isLoading={workspace.isDocumentsLoading}
      busy={workspace.busy}
      onNewChat={() => {
        workspace.newChat();
        setSidebarOpen(false);
      }}
      onUpload={() => {
        setSidebarOpen(false);
        workspace.openUpload();
      }}
      onToggleDocument={
        workspace.toggleDocument
      }
      onSelectConversation={(id) => {
        workspace.selectConversation(id);
        setSidebarOpen(false);
      }}
      onDeleteConversation={
        workspace.deleteConversation
      }
      onReplaceDocument={(document) => {
        setSidebarOpen(false);
        workspace.openUpload(document);
      }}
      onDeleteDocument={
        workspace.deleteDocument
      }
      onViewVersions={(document) => {
        setSidebarOpen(false);
        workspace.openVersions(document);
      }}
      onDownloadDocument={(document) => {
        void workspace.downloadDocument(document);
      }}
    />
  );

  return (
    <main className="flex h-dvh overflow-hidden bg-white text-slate-900">

      {/* Desktop sidebar */}
      <div className="hidden h-full w-[300px] shrink-0 lg:block">
        {sidebar}
      </div>

      {/* Mobile sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            className="absolute inset-0 bg-slate-950/40"
          />

          <div className="relative h-full w-[300px] max-w-[85vw] shadow-xl">
            <button
              aria-label="Close navigation"
              onClick={() => setSidebarOpen(false)}
              className="absolute -right-11 top-3 rounded-lg bg-white p-2"
            >
              <X className="size-5" />
            </button>

            {sidebar}
          </div>
        </div>
      )}

      {/* Main chat workspace */}
      <section className="flex min-w-0 flex-1 flex-col">

        <Header
          title={title}
          selectedCount={
            workspace.selectedDocumentIds.length
          }
          onToggleSidebar={() =>
            setSidebarOpen((previous) => !previous)
          }
        />

        {(workspace.documentsError ||
          workspace.conversationsError) && (
          <div
            role="alert"
            className="flex items-center gap-3 border-b border-red-200 bg-red-50 px-5 py-3 text-sm text-red-700"
          >
            <AlertCircle className="size-4 shrink-0" />

            {workspace.documentsError ||
              workspace.conversationsError}
          </div>
        )}

        {workspace.conversationError ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
            <AlertCircle className="size-9 text-slate-400" />

            <h2 className="font-semibold">
              Conversation unavailable
            </h2>

            <p className="text-sm text-slate-500">
              {workspace.conversationError}
            </p>

            <button
              onClick={workspace.newChat}
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm text-white"
            >
              Start new conversation
            </button>
          </div>
        ) : (
          <ChatInterface
            messages={workspace.messages}
            isLoading={
              workspace.isConversationLoading ||
              workspace.isDocumentsLoading
            }
            isSending={workspace.isSending}
            hasDocuments={workspace.hasDocuments}
            pendingQuestion={
              workspace.pendingQuestion
            }
            onSuggestion={
              workspace.sendQuestion
            }
            onOpenCitation={
              workspace.openCitation
            }
            onUpload={() =>
              workspace.openUpload()
            }
          />
        )}

        <ChatInput
          disabled={
            !workspace.hasDocuments ||
            workspace.busy ||
            workspace.isConversationLoading ||
            Boolean(workspace.documentsError) ||
            Boolean(workspace.conversationError)
          }
          isSending={workspace.isSending}
          onSend={workspace.sendQuestion}
        />
      </section>

      {/* Upload / replacement */}
      {workspace.uploadOpen && (
        <UploadDialog
          replacement={workspace.replacement}
          isUploading={workspace.isUploading}
          error={workspace.uploadError}
          onClose={workspace.closeUpload}
          onSubmit={workspace.uploadDocument}
        />
      )}

      {/* Version history */}
      {workspace.versionsDocumentId && (
        <VersionDialog
          history={workspace.versionsHistory}
          isLoading={workspace.isVersionsLoading}
          error={workspace.versionsError}
          onClose={workspace.closeVersions}
        />
      )}

      {/* Source PDF preview */}
      {workspace.activeCitation && (
        <PdfViewer
          key={workspace.activeCitation.chunkId}
          documentId={
            workspace.activeCitation.documentId
          }
          documentVersionId={
            workspace.activeCitation.documentVersionId
          }
          fileName={
            workspace.activeCitation.fileName
          }
          pageNumber={
            workspace.activeCitation.pageNumber
          }
          onClose={workspace.closeCitation}
        />
      )}
    </main>
  );
}

export default function DashboardPage() {
  const router = useRouter();

  const {
    user,
    isLoading,
    isAuthenticated,
  } = useAuth();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading || !isAuthenticated || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="size-7 animate-spin text-teal-700" />
      </div>
    );
  }

  return <Workspace key={user.id} />;
}
