"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAuth } from "@/lib/auth-context";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import Link from "next/link";
import { LogIn, Sparkles } from "lucide-react";

const loginSchema = z.object({
  email:    z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function LoginForm() {
  const { login, isAuthenticated } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const redirectUrl = searchParams.get("next") || "/account";

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      router.push(redirectUrl);
    }
  }, [isAuthenticated, router, redirectUrl]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    setIsSubmitting(true);
    setFormError(null);
    try {
      await login(values.email, values.password);
      router.push(redirectUrl);
    } catch (err: any) {
      setFormError(err.message || "Invalid credentials. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-md w-full mx-auto py-20 px-6 font-sans-dtc flex flex-col justify-center h-full">
      <div className="bg-white border border-border-dtc p-8 space-y-6">
        
        {/* Header Title */}
        <div className="text-center space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-widest text-accent-dtc flex items-center justify-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Welcome Back</span>
          </span>
          <h2 className="font-serif-dtc font-extrabold text-2xl uppercase tracking-wide">
            Sign In
          </h2>
          <p className="text-xs text-muted-dtc font-medium">
            Access your secure DTC storefront dashboard
          </p>
        </div>

        {formError && (
          <div className="bg-red-50 border-l-2 border-red-500 p-3 text-xs text-red-700 font-medium">
            {formError}
          </div>
        )}

        {/* Login form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Email Address"
            type="email"
            placeholder="name@domain.com"
            error={errors.email?.message}
            {...register("email")}
          />
          <Input
            label="Password"
            type="password"
            placeholder="••••••••"
            error={errors.password?.message}
            {...register("password")}
          />
          
          <Button
            type="submit"
            variant="primary"
            className="w-full flex items-center justify-center gap-2 py-3"
            isLoading={isSubmitting}
          >
            <LogIn className="w-4 h-4" />
            <span>Sign In</span>
          </Button>
        </form>

        {/* Footer actions */}
        <div className="border-t border-neutral-100 pt-4 text-center text-xs text-muted-dtc">
          <span>Don&apos;t have an account? </span>
          <Link href="/auth/register" className="font-bold text-accent-dtc hover:underline uppercase tracking-wider text-[10px]">
            Sign Up
          </Link>
        </div>

      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="max-w-md w-full mx-auto py-20 px-6 font-sans-dtc text-center">
        <p className="text-xs uppercase tracking-wider text-muted-dtc font-bold animate-pulse">
          Loading Secure Sign In...
        </p>
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}
