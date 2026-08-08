"use client";

import React from "react";

interface UserAvatarProps {
  name?: string;
  email?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function UserAvatar({ name, email, size = "md", className = "" }: UserAvatarProps) {
  const getInitials = () => {
    if (name && name.trim()) {
      const parts = name.trim().split(" ");
      if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      }
      return parts[0].slice(0, 2).toUpperCase();
    }
    if (email && email.trim()) {
      return email.slice(0, 2).toUpperCase();
    }
    return "SC";
  };

  const sizeClasses = {
    sm: "w-7 h-7 text-xs",
    md: "w-9 h-9 text-sm",
    lg: "w-12 h-12 text-base font-semibold",
  };

  return (
    <div
      className={`rounded-full bg-gradient-to-br from-emerald-800 to-accent-dtc dark:from-emerald-600 dark:to-teal-800 text-white font-serif-dtc font-bold flex items-center justify-center shadow-sm border border-emerald-700/30 ${sizeClasses[size]} ${className}`}
      aria-label={`Avatar for ${name || email || "User"}`}
    >
      <span>{getInitials()}</span>
    </div>
  );
}
