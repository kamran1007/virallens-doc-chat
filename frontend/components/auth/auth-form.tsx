
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import {
  FileText,
  Sparkles,
  Loader2,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { useAuth } from "@/components/providers/auth-provider";
import { getApiError } from "@/lib/api";

const loginSchema = z.object({
  name: z.string().optional(),
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter at least 2 characters")
    .max(100),
  email: z.string().trim().email("Enter a valid email"),
  password: z
    .string()
    .min(8, "Password must contain at least 8 characters")
    .refine(
      (value) =>
        new TextEncoder().encode(value).length <= 72,
      "Password must not exceed 72 bytes",
    ),
});

type FormValues = {
  name?: string;
  email: string;
  password: string;
};

export default function AuthForm({
  mode,
}: {
  mode: "login" | "register";
}) {
  const isRegister = mode === "register";

  const router = useRouter();

  const {
    login,
    register: registerAccount,
    isAuthenticated,
    isLoading,
  } = useAuth();

  const [showPassword, setShowPassword] =
    useState(false);

  const [serverError, setServerError] =
    useState("");

  const schema = isRegister
    ? registerSchema
    : loginSchema;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [isLoading, isAuthenticated, router]);

  async function onSubmit(values: FormValues) {
    setServerError("");

    try {
      if (isRegister) {
        await registerAccount({
          name: values.name || "",
          email: values.email,
          password: values.password,
        });
      } else {
        await login({
          email: values.email,
          password: values.password,
        });
      }
    } catch (error) {
      setServerError(getApiError(error));
    }
  }

  if (isLoading || isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="size-6 animate-spin text-teal-700" />
      </div>
    );
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-[45%_55%]">

      {/* Branding panel */}
      <section className="relative hidden overflow-hidden bg-[#102f30] p-12 text-white lg:flex lg:flex-col lg:justify-between">

        <div className="absolute -right-32 top-24 size-96 rounded-full border border-white/10" />
        <div className="absolute -right-16 top-40 size-72 rounded-full border border-white/10" />

        <div className="relative flex items-center gap-3">
          <div className="rounded-xl bg-teal-400 p-2.5 text-teal-950">
            <FileText className="size-6" />
          </div>

          <span className="text-2xl font-semibold tracking-tight">
            DocLens
          </span>
        </div>

        <div className="relative space-y-8">
          <div className="flex size-24 items-center justify-center rounded-3xl border border-teal-300/20 bg-teal-400/10">
            <Sparkles className="size-12 text-teal-300" />
          </div>

          <h1 className="text-5xl font-semibold leading-tight tracking-tight">
            Your documents.
            <span className="block text-teal-300">
              Your answers.
            </span>
          </h1>

          <p className="max-w-md text-lg leading-relaxed text-teal-100/70">
            Transform complex documents into clear,
            reliable answers with AI-powered search
            and verifiable citations.
          </p>

          <div className="flex items-center gap-2 text-sm text-teal-200">
            <ShieldCheck className="size-5" />
            Private, user-isolated workspace
          </div>
        </div>

        <p className="relative text-sm text-white/40">
          DocLens · AI Document Assistant
        </p>
      </section>

      {/* Authentication panel */}
      <section className="flex items-center justify-center bg-white px-6 py-12 text-slate-900">

        <div className="w-full max-w-sm space-y-8">

          <div className="flex items-center gap-2 lg:hidden">
            <FileText className="size-7 text-teal-700" />
            <span className="text-xl font-semibold">
              DocLens
            </span>
          </div>

          <div className="space-y-2">
            <h2 className="text-3xl font-semibold tracking-tight">
              {isRegister
                ? "Create your account"
                : "Welcome back"}
            </h2>

            <p className="text-sm text-slate-500">
              {isRegister
                ? "Start asking questions about your documents."
                : "Sign in to your DocLens workspace."}
            </p>
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-5"
          >
            {isRegister && (
              <div className="space-y-2">
                <Label htmlFor="name">
                  Full name
                </Label>

                <Input
                  id="name"
                  placeholder="John Smith"
                  autoComplete="name"
                  className="h-11"
                  {...register("name")}
                />

                {errors.name && (
                  <p className="text-xs text-red-600">
                    {errors.name.message}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">
                Email address
              </Label>

              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                className="h-11"
                {...register("email")}
              />

              {errors.email && (
                <p className="text-xs text-red-600">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">
                Password
              </Label>

              <div className="relative">
                <Input
                  id="password"
                  type={
                    showPassword ? "text" : "password"
                  }
                  autoComplete={
                    isRegister
                      ? "new-password"
                      : "current-password"
                  }
                  placeholder="Enter your password"
                  className="h-11 pr-11"
                  {...register("password")}
                />

                <button
                  type="button"
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                  className="absolute inset-y-0 right-3 flex items-center text-slate-500"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>

              {errors.password && (
                <p className="text-xs text-red-600">
                  {errors.password.message}
                </p>
              )}
            </div>

            {serverError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {serverError}
              </div>
            )}

            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-11 w-full bg-teal-700 text-white hover:bg-teal-800"
            >
              {isSubmitting && (
                <Loader2 className="mr-2 size-4 animate-spin" />
              )}

              {isRegister
                ? "Create account"
                : "Sign in"}
            </Button>
          </form>

          <p className="text-center text-sm text-slate-500">
            {isRegister
              ? "Already have an account?"
              : "New to DocLens?"}{" "}

            <Link
              href={isRegister ? "/login" : "/register"}
              className="font-medium text-teal-700 hover:underline"
            >
              {isRegister
                ? "Sign in"
                : "Create an account"}
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
