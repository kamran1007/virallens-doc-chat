
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export type DocumentStatus =
  | "PROCESSING"
  | "READY"
  | "FAILED";

export interface DocumentVersion {
  id: string;
  version: number;
  fileName: string;
  fileSize: number;
  mimeType?: string;
  pageCount: number | null;
  status: DocumentStatus;
  error: string | null;
  createdAt: string;
  isActive?: boolean;
  _count: {
    chunks: number;
  };
}

export interface Document {
  id: string;
  name: string;
  activeVersionId: string | null;
  createdAt: string;
  updatedAt: string;
  versions: DocumentVersion[];
}

export interface DocumentVersionHistory {
  id: string;
  name: string;
  activeVersionId: string | null;
  versions: DocumentVersion[];
}

export interface DocumentUploadResponse {
  id: string;
  documentId: string;
  versionId: string;
  name: string;
  fileName: string;
  version: number;
  pageCount: number;
  chunkCount: number;
  status: DocumentStatus;
}

export interface Citation {
  source: number;
  chunkId: string;
  documentId: string;
  documentVersionId: string;
  documentName: string;
  fileName: string;
  version: number;
  pageNumber: number;
  excerpt: string;
}

export interface ChatRequest {
  question: string;
  conversationId?: string;
  documentIds?: string[];
}

export interface ChatResponse {
  conversationId: string;
  messageId: string;
  createdAt: string;
  answer: string;
  supported: boolean;
  citations: Citation[];
}

export interface Message {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  createdAt: string;
  citations: Citation[];
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  _count?: {
    messages: number;
  };
}

export interface ConversationDetail
  extends Conversation {
  messages: Message[];
}

export interface DeleteDocumentResponse {
  documentId: string;
  deleted: boolean;
  deletedConversations: number;
}
