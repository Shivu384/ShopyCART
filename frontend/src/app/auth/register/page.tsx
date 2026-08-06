"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import Link from "next/link";
import { UserPlus, Sparkles } from "lucide-react";

// Register validation schema
const registerSchema = z
  .object({
    first_name: z.string().min(1, "First name is required"),
    last_name:  z.string().min(1, "Last name is required"),
    email:      z.string().email("Invalid email address"),
    password:   z.string().min(8, "Password must be at least 8 characters"),
    password2:  z.string().min(8, "Confirmation password is required"),
  })
  .refine((data) => data.password === data.password2, {
    message: "Passwords must match",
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

      setFormSuccess("Account created successfully! Redirecting to login...");
      setTimeout(() => {
        router.push("/auth/login");
      }, 2000);
    } catch (err: any) {
      setFormError(err.message || "Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-md w-full mx-auto py-20 px-6 font-sans-dtc flex flex-col justify-center h-full">
      <div className="bg-white border border-border-dtc p-8 space-y-6">
        
        {/* Title */}
        <div className="text-center space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-widest text-accent-dtc flex items-center justify-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Join ShopyCart</span>
          </span>
          <h2 className="font-serif-dtc font-extrabold text-2xl uppercase tracking-wide">
            Register Account
          </h2>
          <p className="text-xs text-muted-dtc font-medium">
            Create an account to start shopping premium essentials
          </p>
        </div>

        {formError && (
          <div className="bg-red-50 border-l-2 border-red-500 p-3 text-xs text-red-700 font-medium">
            {formError}
          </div>
        )}

        {formSuccess && (
          <div className="bg-green-50 border-l-2 border-green-500 p-3 text-xs text-green-700 font-medium">
            {formSuccess}
          </div>
        )}

        {/* Register Form */}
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
            className="w-full flex items-center justify-center gap-2 py-3"
            isLoading={isSubmitting}
            disabled={!!formSuccess}
          >
            <UserPlus className="w-4 h-4" />
            <span>Sign Up</span>
          </Button>
        </form>

        {/* Footer info */}
        <div className="border-t border-neutral-100 pt-4 text-center text-xs text-muted-dtc">
          <span>Already have an account? </span>
          <Link href="/auth/login" className="font-bold text-accent-dtc hover:underline uppercase tracking-wider text-[10px]">
            Sign In
          </Link>
        </div>

      </div>
    </div>
  );
}
