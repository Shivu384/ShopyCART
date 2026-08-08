import React from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, ShoppingBag, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function CheckoutFailurePage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center font-sans-dtc">
      <div className="bg-white dark:bg-[#16221C] border border-border-dtc dark:border-neutral-800 p-8 sm:p-12 shadow-md">
        
        {/* Warning Icon */}
        <div className="w-16 h-16 rounded-full bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto mb-6 border border-red-100 dark:border-red-900/50">
          <AlertTriangle className="w-8 h-8 stroke-[1.5]" />
        </div>

        <h1 className="text-xl sm:text-2xl font-serif-dtc font-bold uppercase tracking-wide text-neutral-900 dark:text-neutral-100 mb-2">
          Payment Was Not Completed
        </h1>

        <p className="text-xs sm:text-sm text-muted-dtc dark:text-neutral-400 leading-relaxed max-w-md mx-auto mb-8">
          Something went sideways during payment processing. No charges were made to your account. You can retry your order or update your payment details.
        </p>

        {/* Common Troubleshooting Steps */}
        <div className="bg-warm-sand dark:bg-[#0F1713] p-4 text-left border border-border-dtc dark:border-neutral-800 mb-8 space-y-2 text-xs">
          <h4 className="font-bold uppercase tracking-wider text-muted-dtc dark:text-neutral-400 text-[10px]">
            Common Next Steps:
          </h4>
          <ul className="list-disc list-inside text-neutral-700 dark:text-neutral-300 space-y-1">
            <li>Verify your card numbers or UPI handle details.</li>
            <li>Ensure sufficient balance or credit limit on your payment method.</li>
            <li>If your session timed out, your cart items are still safely saved.</li>
          </ul>
        </div>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row justify-center gap-4">
          <Link href="/checkout">
            <Button variant="primary" size="md" className="w-full sm:w-auto flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4" />
              <span>Retry Payment</span>
            </Button>
          </Link>

          <Link href="/cart">
            <Button variant="outline" size="md" className="w-full sm:w-auto flex items-center justify-center gap-2">
              <ShoppingBag className="w-4 h-4" />
              <span>Return to Cart</span>
            </Button>
          </Link>
        </div>

      </div>
    </div>
  );
}
