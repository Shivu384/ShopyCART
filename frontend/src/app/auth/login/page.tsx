"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import Image from "next/image";
import { useAuth } from "@/lib/auth-context";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import Link from "next/link";
import { LogIn, Sparkles, KeyRound, CheckCircle2 } from "lucide-react";
import { DEMO_CREDENTIALS } from "@/lib/mock-data";

const loginSchema = z.object({
  email: z.string().email("Please provide a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function LoginForm() {
  const { login, isAuthenticated } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const redirectUrl = searchParams.get("next") || "/account";

  useEffect(() => {
    if (isAuthenticated) {
      router.push(redirectUrl);
    }
  }, [isAuthenticated, router, redirectUrl]);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: DEMO_CREDENTIALS.email,
      password: DEMO_CREDENTIALS.password,
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setIsSubmitting(true);
    setFormError(null);
    try {
      await login(values.email, values.password);
      router.push(redirectUrl);
    } catch (err: any) {
      setFormError(err.message || "Invalid credentials. Please use the 1-Click Demo Login.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickDemoLogin = async () => {
    setValue("email", DEMO_CREDENTIALS.email);
    setValue("password", DEMO_CREDENTIALS.password);
    setIsSubmitting(true);
    setFormError(null);
    try {
      await login(DEMO_CREDENTIALS.email, DEMO_CREDENTIALS.password);
      router.push(redirectUrl);
    } catch (err: any) {
      setFormError(err.message || "Demo login failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] grid grid-cols-1 lg:grid-cols-2 font-sans-dtc text-foreground transition-colors">
      
      {/* Left Column: DTC Lifestyle Hero Banner */}
      <div className="hidden lg:relative lg:flex flex-col justify-between p-12 bg-neutral-900 text-white overflow-hidden">
        <Image
          src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=1200"
          alt="ShopyCart Editorial Studio"
          fill
          sizes="50vw"
          className="object-cover opacity-45"
          priority
        />
        <div className="relative z-10">
          <span className="font-serif-dtc font-extrabold text-xl uppercase tracking-widest text-emerald-400">
            ShopyCart
          </span>
        </div>
        <div className="relative z-10 max-w-md space-y-3">
          <h2 className="font-serif-dtc text-3xl font-extrabold leading-tight">
            Curated DTC Essentials for Modern Living.
          </h2>
          <p className="text-xs text-neutral-300 leading-relaxed font-medium">
            Sign in to access your order history, manage saved addresses, and experience effortless express checkout.
          </p>
        </div>
      </div>

      {/* Right Column: Form Container */}
      <div className="flex flex-col justify-center items-center p-6 sm:p-12 bg-warm-sand dark:bg-[#0F1713]">
        <div className="max-w-md w-full bg-white dark:bg-[#16221C] border border-border-dtc dark:border-neutral-800 p-8 space-y-6 shadow-md">
          
          <div className="text-center space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-accent-dtc dark:text-emerald-400 flex items-center justify-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Welcome Back</span>
            </span>
            <h2 className="font-serif-dtc font-extrabold text-2xl uppercase tracking-wide">
              Sign In
            </h2>
            <p className="text-xs text-muted-dtc dark:text-neutral-400 font-medium">
              Access your secure DTC storefront dashboard
            </p>
          </div>

          {/* 1-Click Demo Credentials Quick Action Box */}
          <div className="bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5" />
                <span>Demo Access</span>
              </span>
              <span className="text-[10px] bg-emerald-200/80 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 px-2 py-0.5 font-bold uppercase tracking-widest">
                Zero Setup
              </span>
            </div>
            
            <div className="text-[11px] text-emerald-900/90 dark:text-emerald-200/90 font-mono space-y-1 bg-white/70 dark:bg-black/20 p-2.5 border border-emerald-100 dark:border-emerald-900/40">
              <div className="flex justify-between">
                <span className="font-sans text-muted-dtc dark:text-neutral-400 font-medium">Email:</span>
                <span className="font-semibold">{DEMO_CREDENTIALS.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-sans text-muted-dtc dark:text-neutral-400 font-medium">Password:</span>
                <span className="font-semibold">{DEMO_CREDENTIALS.password}</span>
              </div>
            </div>

            <Button
              type="button"
              variant="primary"
              onClick={handleQuickDemoLogin}
              isLoading={isSubmitting}
              className="w-full flex items-center justify-center gap-2 py-2.5 text-xs bg-emerald-700 hover:bg-emerald-800 text-white"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>1-Click Demo Login</span>
            </Button>
          </div>

          {formError && (
            <div className="bg-red-50 dark:bg-red-950/40 border-l-2 border-red-500 p-3 text-xs text-red-700 dark:text-red-300 font-medium">
              {formError}
            </div>
          )}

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
              variant="secondary"
              className="w-full flex items-center justify-center gap-2 py-3 mt-2"
              isLoading={isSubmitting}
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In with Custom Email</span>
            </Button>
          </form>

          <div className="border-t border-border-dtc dark:border-neutral-800 pt-4 text-center text-xs text-muted-dtc dark:text-neutral-400">
            <span>New to ShopyCart? </span>
            <Link href="/auth/register" className="font-bold text-accent-dtc dark:text-emerald-400 hover:underline uppercase tracking-wider text-[10px]">
              Create Account
            </Link>
          </div>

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
