"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { toast } from "sonner";

import { useAuth } from "@/components/providers/auth-provider";
import { documentService } from "@/services/document.service";
import { chatService } from "@/services/chat.service";
import { getApiError } from "@/lib/api";
import { useActiveConversation } from "@/hooks/use-active-conversation";
import type { Document, Citation } from "@/types";

export function useWorkspace() {
  const { user, isAuthenticated } = useAuth();

  const queryClient = useQueryClient();

  const userId = user?.id;

  const documentsKey = ["documents", userId];
  const conversationsKey = ["conversations", userId];
  const conversationKey = ["conversation", userId];

  const {
    activeConversationId,
    setActiveConversationId,
    isConversationRestored,
    clearIfCurrent,
  } = useActiveConversation(userId);

  const [selectedDocumentIds, setSelectedDocumentIds] = useState<string[]>([]);

  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);

  const [uploadOpen, setUploadOpen] = useState(false);

  const [replacement, setReplacement] = useState<Document | null>(null);

  const [uploadError, setUploadError] = useState("");

  const [versionsDocumentId, setVersionsDocumentId] = useState<string | null>(
    null,
  );

  const [activeCitation, setActiveCitation] = useState<Citation | null>(null);

  const [isDownloading, setIsDownloading] = useState(false);

  // Prevent overlapping operations before React rerenders.
  const operationLock = useRef(false);

  const documentsQuery = useQuery({
    queryKey: documentsKey,
    queryFn: documentService.getAll,
    enabled: isAuthenticated && Boolean(userId),
  });

  const conversationsQuery = useQuery({
    queryKey: conversationsKey,
    queryFn: chatService.getConversations,
    enabled: isAuthenticated && Boolean(userId),
  });

  const conversationQuery = useQuery({
    queryKey: [...conversationKey, activeConversationId],

    queryFn: () => chatService.getConversation(activeConversationId!),

    enabled:
      isAuthenticated &&
      Boolean(userId) &&
      isConversationRestored &&
      Boolean(activeConversationId),

    retry: false,
  });

  useEffect(() => {
    if (
      activeConversationId &&
      axios.isAxiosError(conversationQuery.error) &&
      conversationQuery.error.response?.status === 404
    ) {
      clearIfCurrent(activeConversationId);
      void queryClient.invalidateQueries({
        queryKey: ["conversations", userId],
      });
    }
  }, [activeConversationId, conversationQuery.error, clearIfCurrent, queryClient, userId]);

  const versionsQuery = useQuery({
    queryKey: ["document-versions", userId, versionsDocumentId],

    queryFn: () => documentService.getVersions(versionsDocumentId!),

    enabled: isAuthenticated && Boolean(userId) && Boolean(versionsDocumentId),

    retry: false,
  });

  const documents = documentsQuery.data ?? [];

  const conversations = conversationsQuery.data ?? [];

  const messages = conversationQuery.data?.messages ?? [];

  const readyDocuments = documents.filter((document) =>
    document.versions.some(
      (version) =>
        version.id === document.activeVersionId && version.status === "READY",
    ),
  );

  const validSelectedIds = selectedDocumentIds.filter((id) =>
    readyDocuments.some((document) => document.id === id),
  );

  async function refreshDocuments() {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: documentsKey,
      }),

      queryClient.invalidateQueries({
        queryKey: ["document-versions", userId],
      }),
    ]);
  }

  async function resetConversationCache() {
    setActiveConversationId(null);
    setActiveCitation(null);

    await queryClient.cancelQueries({
      queryKey: conversationKey,
    });

    queryClient.removeQueries({
      queryKey: conversationKey,
    });

    await queryClient.invalidateQueries({
      queryKey: conversationsKey,
    });
  }

  const uploadMutation = useMutation({
    mutationFn: async ({
      file,
      name,
      replacementId,
    }: {
      file: File;
      name?: string;
      replacementId?: string;
    }) => {
      if (replacementId) {
        return documentService.replace(replacementId, file);
      }

      return documentService.upload(file, name);
    },

    onSuccess: async (result, variables) => {
      setUploadOpen(false);
      setReplacement(null);
      setUploadError("");

      if (variables.replacementId) {
        await resetConversationCache();

        toast.success(`Version ${result.version} is now active`);
      } else {
        toast.success("Document uploaded successfully");
      }

      await refreshDocuments();

      setSelectedDocumentIds((previous) =>
        Array.from(new Set([...previous, result.documentId])),
      );
    },

    onError: async (error) => {
      setUploadError(getApiError(error));

      // Failed uploads may still create version records.
      await refreshDocuments();
    },

    onSettled: () => {
      operationLock.current = false;
    },
  });

  const chatMutation = useMutation({
    mutationFn: chatService.ask,

    onSuccess: async (result) => {
      setActiveConversationId(result.conversationId);

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: conversationsKey,
        }),

        queryClient.invalidateQueries({
          queryKey: [...conversationKey, result.conversationId],
        }),
      ]);
    },

    onError: (error) => {
      toast.error(getApiError(error));
    },

    onSettled: () => {
      setPendingQuestion(null);
      operationLock.current = false;
    },
  });

  const deleteDocumentMutation = useMutation({
    mutationFn: documentService.delete,

    onSuccess: async (result) => {
      setSelectedDocumentIds((previous) =>
        previous.filter((id) => id !== result.documentId),
      );

      await resetConversationCache();
      await refreshDocuments();

      toast.success("Document and associated data deleted");
    },

    onError: (error) => {
      toast.error(getApiError(error));
    },

    onSettled: () => {
      operationLock.current = false;
    },
  });

  const deleteConversationMutation = useMutation({
    mutationFn: chatService.deleteConversation,

    onSuccess: async (_, id) => {
      if (activeConversationId === id) {
        setActiveConversationId(null);
      }

      await queryClient.cancelQueries({
        queryKey: [...conversationKey, id],
      });

      queryClient.removeQueries({
        queryKey: [...conversationKey, id],
      });

      await queryClient.invalidateQueries({
        queryKey: conversationsKey,
      });

      toast.success("Conversation deleted");
    },

    onError: (error) => {
      toast.error(getApiError(error));
    },

    onSettled: () => {
      operationLock.current = false;
    },
  });

  const busy =
    uploadMutation.isPending ||
    chatMutation.isPending ||
    deleteDocumentMutation.isPending ||
    deleteConversationMutation.isPending ||
    isDownloading;

  function newChat() {
    if (operationLock.current) return;

    setActiveConversationId(null);
    setPendingQuestion(null);
    setActiveCitation(null);
  }

  function selectConversation(id: string) {
    if (operationLock.current) return;

    setActiveConversationId(id);
    setActiveCitation(null);
  }

  function toggleDocument(id: string) {
    if (operationLock.current) return;

    setSelectedDocumentIds((previous) =>
      previous.includes(id)
        ? previous.filter((value) => value !== id)
        : [...previous, id],
    );
  }

  function openUpload(document?: Document) {
    if (operationLock.current) return;

    setReplacement(document ?? null);
    setUploadError("");
    setUploadOpen(true);
  }

  function closeUpload() {
    if (uploadMutation.isPending) return;

    setUploadOpen(false);
    setReplacement(null);
    setUploadError("");
  }

  function uploadDocument(file: File, name?: string) {
    if (operationLock.current) return;

    operationLock.current = true;
    setUploadError("");

    uploadMutation.mutate({
      file,
      name,
      replacementId: replacement?.id,
    });
  }

  function sendQuestion(question: string) {
    const value = question.trim();

    if (
      !value ||
      !isConversationRestored ||
      operationLock.current ||
      readyDocuments.length === 0 ||
      conversationQuery.isError ||
      conversationQuery.isLoading
    ) {
      return;
    }

    if (value.length > 4000) {
      toast.error("Question must not exceed 4000 characters");
      return;
    }

    if (validSelectedIds.length > 50) {
      toast.error("Select no more than 50 documents");
      return;
    }

    operationLock.current = true;

    setPendingQuestion(value);

    chatMutation.mutate({
      question: value,

      conversationId: activeConversationId ?? undefined,

      documentIds: validSelectedIds.length > 0 ? validSelectedIds : undefined,
    });
  }

  function deleteDocument(document: Document) {
    if (operationLock.current) return;

    const confirmed = window.confirm(
      `Delete "${document.name}" permanently?\n\n` +
        "All versions, stored PDFs, embeddings, and " +
        "conversations citing this document will be removed.",
    );

    if (!confirmed) return;

    operationLock.current = true;

    deleteDocumentMutation.mutate(document.id);
  }

  function deleteConversation(id: string) {
    if (operationLock.current) return;

    if (!window.confirm("Permanently delete this conversation?")) {
      return;
    }

    operationLock.current = true;

    deleteConversationMutation.mutate(id);
  }

  async function downloadDocument(document: Document) {
    if (operationLock.current) return;

    const activeVersion = document.versions.find(
      (version) =>
        version.id === document.activeVersionId && version.status === "READY",
    );

    if (!activeVersion) {
      toast.error("No active document version");
      return;
    }

    operationLock.current = true;
    setIsDownloading(true);

    let objectUrl: string | null = null;

    try {
      const blob = await documentService.download(document.id);

      const latest = await documentService.getById(document.id);

      if (latest.activeVersionId !== activeVersion.id) {
        throw new Error("The document version changed. Please refresh.");
      }

      objectUrl = URL.createObjectURL(blob);

      const link = window.document.createElement("a");

      link.href = objectUrl;
      link.download = activeVersion.fileName;

      window.document.body.appendChild(link);
      link.click();
      link.remove();

      toast.success("Download started");
    } catch (error) {
      toast.error(getApiError(error));
    } finally {
      if (objectUrl) {
        const url = objectUrl;

        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }

      setIsDownloading(false);
      operationLock.current = false;
    }
  }

  return {
    documents,
    conversations,
    messages,

    selectedDocumentIds: validSelectedIds,
    activeConversationId,
    pendingQuestion,

    hasDocuments: readyDocuments.length > 0,

    isDocumentsLoading: documentsQuery.isLoading,

    isConversationLoading:
      !isConversationRestored || conversationQuery.isLoading,
    documentsError: documentsQuery.isError
      ? getApiError(documentsQuery.error)
      : "",

    conversationsError: conversationsQuery.isError
      ? getApiError(conversationsQuery.error)
      : "",

    conversationError: conversationQuery.isError
      ? getApiError(conversationQuery.error)
      : "",

    isSending: chatMutation.isPending,
    isUploading: uploadMutation.isPending,

    busy,

    uploadOpen,
    replacement,
    uploadError,

    versionsDocumentId,
    versionsHistory: versionsQuery.data,
    isVersionsLoading: versionsQuery.isLoading,

    versionsError: versionsQuery.isError
      ? getApiError(versionsQuery.error)
      : "",

    activeCitation,

    newChat,
    selectConversation,
    toggleDocument,

    openUpload,
    closeUpload,
    uploadDocument,

    sendQuestion,

    deleteDocument,
    deleteConversation,
    downloadDocument,

    openVersions: (document: Document) => setVersionsDocumentId(document.id),

    closeVersions: () => setVersionsDocumentId(null),

    openCitation: (citation: Citation) => setActiveCitation(citation),

    closeCitation: () => setActiveCitation(null),

    refreshDocuments,
  };
}
