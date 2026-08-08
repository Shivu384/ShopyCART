"use client";

import React, { useState } from "react";
import Image, { ImageProps } from "next/image";
import { Package } from "lucide-react";

interface ImageWithFallbackProps extends Omit<ImageProps, "onError"> {
  fallbackSrc?: string;
  alt: string;
}

export function ImageWithFallback({
  src,
  alt,
  fallbackSrc,
  className,
  ...rest
}: ImageWithFallbackProps) {
  const [error, setError] = useState(false);

  if (error || !src) {
    return (
      <div className={`w-full h-full min-h-[140px] bg-neutral-100 dark:bg-[#1A2620] border border-border-dtc dark:border-neutral-800 flex flex-col items-center justify-center p-4 text-center ${className || ""}`}>
        <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-accent-dtc dark:text-emerald-400 flex items-center justify-center mb-2">
          <Package className="w-5 h-5 stroke-[1.5]" />
        </div>
        <span className="font-serif-dtc text-[11px] font-bold tracking-widest text-neutral-400 uppercase">
          ShopyCart
        </span>
        <span className="text-[10px] text-neutral-400 dark:text-neutral-500 line-clamp-1 mt-0.5">
          {alt || "Product image"}
        </span>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      className={className}
      onError={() => setError(true)}
      {...rest}
    />
  );
}
