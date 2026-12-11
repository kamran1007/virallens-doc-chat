
import api from "@/lib/api";

import type {
  ApiResponse,
  Document,
  DocumentUploadResponse,
  DocumentVersionHistory,
  DeleteDocumentResponse,
} from "@/types";

export const documentService = {
  async getAll() {
    const response = await api.get<
      ApiResponse<Document[]>
    >("/documents");

    return response.data.data;
  },

  async getById(documentId: string) {
    const response = await api.get<
      ApiResponse<Document>
    >(`/documents/${documentId}`);

    return response.data.data;
  },

  async upload(file: File, name?: string) {
    const formData = new FormData();

    formData.append("file", file);

    if (name?.trim()) {
      formData.append("name", name.trim());
    }

    const response = await api.post<
      ApiResponse<DocumentUploadResponse>
    >("/documents/upload", formData);

    return response.data.data;
  },

  async replace(documentId: string, file: File) {
    const formData = new FormData();

    formData.append("file", file);

    const response = await api.post<
      ApiResponse<DocumentUploadResponse>
    >(`/documents/${documentId}/versions`, formData);

    return response.data.data;
  },

  async getVersions(documentId: string) {
    const response = await api.get<
      ApiResponse<DocumentVersionHistory>
    >(`/documents/${documentId}/versions`);

    return response.data.data;
  },

  async delete(documentId: string) {
    const response = await api.delete<
      ApiResponse<DeleteDocumentResponse>
    >(`/documents/${documentId}`);

    return response.data.data;
  },

  async download(documentId: string) {
    const response = await api.get<Blob>(
      `/documents/${documentId}/download`,
      {
        responseType: "blob",
      },
    );

    return response.data;
  },
};
