
import api from "@/lib/api";

import type {
  ApiResponse,
  ChatRequest,
  ChatResponse,
  Conversation,
  ConversationDetail,
} from "@/types";

export const chatService = {
  async ask(input: ChatRequest) {
    const response = await api.post<
      ApiResponse<ChatResponse>
    >("/chat", input);

    return response.data.data;
  },

  async getConversations() {
    const response = await api.get<
      ApiResponse<Conversation[]>
    >("/chat/conversations");

    return response.data.data;
  },

  async getConversation(conversationId: string) {
    const response = await api.get<
      ApiResponse<ConversationDetail>
    >(`/chat/conversations/${conversationId}`);

    return response.data.data;
  },

  async deleteConversation(conversationId: string) {
    await api.delete(
      `/chat/conversations/${conversationId}`,
    );
  },
};
