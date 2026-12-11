
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { TOKEN_KEY } from "@/lib/api";
import { authService } from "@/services/auth.service";

import type {
  User,
  LoginInput,
  RegisterInput,
} from "@/types";

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => void;
}

const AuthContext =
  createContext<AuthContextValue | undefined>(
    undefined,
  );

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      const token = localStorage.getItem(TOKEN_KEY);

      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        const currentUser = await authService.me();

        if (!cancelled) {
          setUser(currentUser);
        }
      } catch {
        if (!cancelled) {
          localStorage.removeItem(TOKEN_KEY);
          queryClient.clear();
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void restoreSession();

    return () => {
      cancelled = true;
    };
  }, [queryClient]);

  async function login(input: LoginInput) {
    const result = await authService.login(input);

    await queryClient.cancelQueries();
    queryClient.clear();

    localStorage.setItem(TOKEN_KEY, result.token);

    setUser(result.user);

    router.replace("/dashboard");
  }

  async function register(input: RegisterInput) {
    const result = await authService.register(input);

    await queryClient.cancelQueries();
    queryClient.clear();

    localStorage.setItem(TOKEN_KEY, result.token);

    setUser(result.user);

    router.replace("/dashboard");
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);

    setUser(null);

    void queryClient.cancelQueries();
    queryClient.clear();

    // Full navigation also clears component-level state.
    window.location.replace("/login");
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used within AuthProvider",
    );
  }

  return context;
}
