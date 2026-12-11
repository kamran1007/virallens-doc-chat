
import api from "@/lib/api";

import type {
  ApiResponse,
  AuthResponse,
  LoginInput,
  RegisterInput,
  User,
} from "@/types";

export const authService = {
  async login(input: LoginInput) {
    const response = await api.post<
      ApiResponse<AuthResponse>
    >("/auth/login", input);

    return response.data.data;
  },

  async register(input: RegisterInput) {
    const response = await api.post<
      ApiResponse<AuthResponse>
    >("/auth/register", input);

    return response.data.data;
  },

  async me() {
    const response = await api.get<
      ApiResponse<User>
    >("/auth/me");

    return response.data.data;
  },
};
