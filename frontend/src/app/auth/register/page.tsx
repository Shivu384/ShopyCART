"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import Image from "next/image";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import Link from "next/link";
import { UserPlus, Sparkles } from "lucide-react";

const registerSchema = z
  .object({
    first_name: z.string().min(1, "First name is required"),
    last_name:  z.string().min(1, "Last name is required"),
    email:      z.string().email("Please provide a valid email address"),
    password:   z.string().min(8, "Password must be at least 8 characters"),
    password2:  z.string().min(8, "Confirmation password is required"),
  })
  .refine((data) => data.password === data.password2, {
    message: "Passwords do not match",
    path: ["password2"],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setIsSubmitting(true);
    setFormError(null);
    setFormSuccess(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Registration failed");
      }

      setFormSuccess("Account created successfully. Redirecting to sign in...");
      setTimeout(() => {
        router.push("/auth/login");
      }, 1500);
    } catch (err: any) {
      setFormError(err.message || "Something went sideways. Please check your details and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] grid grid-cols-1 lg:grid-cols-2 font-sans-dtc text-foreground transition-colors">
      
      {/* Left Column: DTC Visual Hero Banner */}
      <div className="hidden lg:relative lg:flex flex-col justify-between p-12 bg-neutral-900 text-white overflow-hidden">
        <Image
          src="https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?q=80&w=1200"
          alt="ShopyCart Craftsmanship Showcase"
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
            Join the ShopyCart Collective.
          </h2>
          <p className="text-xs text-neutral-300 leading-relaxed font-medium">
            Create an account to save curated items, track real-time order dispatches, and unlock express checkout.
          </p>
        </div>
      </div>

      {/* Right Column: Register Form */}
      <div className="flex flex-col justify-center items-center p-6 sm:p-12 bg-warm-sand dark:bg-[#0F1713]">
        <div className="max-w-md w-full bg-white dark:bg-[#16221C] border border-border-dtc dark:border-neutral-800 p-8 space-y-6 shadow-md">
          
          <div className="text-center space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-accent-dtc dark:text-emerald-400 flex items-center justify-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Join ShopyCart</span>
            </span>
            <h2 className="font-serif-dtc font-extrabold text-2xl uppercase tracking-wide">
              Create Account
            </h2>
            <p className="text-xs text-muted-dtc dark:text-neutral-400 font-medium">
              Create an account to start shopping curated DTC essentials
            </p>
          </div>

          {formError && (
            <div className="bg-red-50 dark:bg-red-950/40 border-l-2 border-red-500 p-3 text-xs text-red-700 dark:text-red-300 font-medium">
              {formError}
            </div>
          )}

          {formSuccess && (
            <div className="bg-emerald-50 dark:bg-emerald-950/40 border-l-2 border-emerald-500 p-3 text-xs text-emerald-700 dark:text-emerald-300 font-medium">
              {formSuccess}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="First Name"
                type="text"
                placeholder="Alex"
                error={errors.first_name?.message}
                {...register("first_name")}
              />
              <Input
                label="Last Name"
                type="text"
                placeholder="Smith"
                error={errors.last_name?.message}
                {...register("last_name")}
              />
            </div>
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
              placeholder="Min 8 characters"
              error={errors.password?.message}
              {...register("password")}
            />
            <Input
              label="Confirm Password"
              type="password"
              placeholder="Repeat password"
              error={errors.password2?.message}
              {...register("password2")}
            />
            
            <Button
              type="submit"
              variant="primary"
              className="w-full flex items-center justify-center gap-2 py-3 mt-2"
              isLoading={isSubmitting}
              disabled={!!formSuccess}
            >
              <UserPlus className="w-4 h-4" />
              <span>Create Account</span>
            </Button>
          </form>

          <div className="border-t border-border-dtc dark:border-neutral-800 pt-4 text-center text-xs text-muted-dtc dark:text-neutral-400">
            <span>Already have an account? </span>
            <Link href="/auth/login" className="font-bold text-accent-dtc dark:text-emerald-400 hover:underline uppercase tracking-wider text-[10px]">
              Sign In
            </Link>
          </div>

        </div>
      </div>

    </div>
  );
}
