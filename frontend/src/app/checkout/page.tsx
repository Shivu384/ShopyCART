"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { ArrowLeft, ArrowRight, ShoppingBag, ShieldCheck, CreditCard, CheckCircle, PackageCheck } from "lucide-react";
import { useCartStore } from "@/lib/store";
import { useAuth } from "@/lib/auth-context";
import { formatPrice } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import Link from "next/link";
import { DEMO_USER } from "@/lib/mock-data";

const shippingSchema = z.object({
  name: z.string().min(2, "Please share your full name for delivery"),
  email: z.string().email("Please provide a valid email address"),
  address1: z.string().min(5, "Please enter your street address"),
  address2: z.string().optional(),
  city: z.string().min(2, "City is required"),
  state: z.string().min(2, "State is required"),
  zip_code: z.string().min(5, "Postal / ZIP code is required"),
  phone: z.string().min(10, "Please enter a valid 10-digit phone number"),
});

type ShippingFormValues = z.infer<typeof shippingSchema>;

export default function CheckoutPage() {
  const router = useRouter();
  const { items, getTotal, clearCart } = useCartStore();
  const { user } = useAuth();
  const [step, setStep] = useState<"shipping" | "review" | "payment">("shipping");
  const [isSimulatingPayment, setIsSimulatingPayment] = useState(false);
  const [confirmedOrderId, setConfirmedOrderId] = useState<string | null>(null);
  const formRef = React.useRef<HTMLFormElement>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    getValues,
  } = useForm<ShippingFormValues>({
    resolver: zodResolver(shippingSchema),
    defaultValues: {
      name: user ? `${user.first_name} ${user.last_name}`.trim() || user.username : "Alex Morgan",
      email: user ? user.email : DEMO_USER.email,
      address1: "742 Evergreen Terrace",
      address2: "Suite 4B",
      city: "Springfield",
      state: "Oregon",
      zip_code: "97477",
      phone: "+1 555-0199",
    },
  });

  const onShippingSubmit = () => {
    setStep("review");
  };

  const handleDemoInstantCheckout = async () => {
    setIsSimulatingPayment(true);
    const orderId = `ORD-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    try {
      // Post order to proxy endpoint
      await fetch("/api/v1/orders/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...getValues(),
          amt: getTotal(),
          itemsJson: items.map((i) => ({ name: i.product.product_name, qty: i.quantity, price: i.product.price })),
        }),
      });
    } catch {
      // ignore
    }

    // Simulate payment processing delay
    setTimeout(async () => {
      await clearCart(false);
      setIsSimulatingPayment(false);
      setConfirmedOrderId(orderId);
    }, 1200);
  };

  const handlePaytmSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formRef.current) {
      formRef.current.submit();
    }
  };

  const shippingValues = getValues();
  const backendUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

  const itemsJsonString = JSON.stringify(
    items.map((item) => ({
      name: item.product.product_name,
      qty: item.quantity,
      price: item.product.price,
    }))
  );

  const getStepNumber = () => {
    if (step === "shipping") return 1;
    if (step === "review") return 2;
    return 3;
  };

  // Order Confirmed State
  if (confirmedOrderId) {
    return (
      <div className="max-w-xl mx-auto py-20 px-4 text-center font-sans-dtc text-foreground transition-colors">
        <div className="bg-white dark:bg-[#16221C] border border-emerald-300 dark:border-emerald-800/80 p-8 sm:p-12 shadow-lg space-y-6">
          <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950/60 rounded-full flex items-center justify-center mx-auto text-emerald-600 dark:text-emerald-400">
            <PackageCheck className="w-9 h-9 stroke-2" />
          </div>

          <div className="space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
              Payment & Order Verified
            </span>
            <h1 className="font-serif-dtc font-extrabold text-3xl sm:text-4xl">
              Thank You For Your Order!
            </h1>
            <p className="text-xs text-muted-dtc dark:text-neutral-400 max-w-md mx-auto">
              Your simulated transaction was processed successfully. Order ID: <span className="font-mono font-bold text-foreground">{confirmedOrderId}</span>
            </p>
          </div>

          <div className="bg-warm-sand dark:bg-[#0F1713] p-4 border border-border-dtc dark:border-neutral-800 text-xs text-left space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-dtc dark:text-neutral-400">Recipient:</span>
              <span className="font-bold">{shippingValues.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-dtc dark:text-neutral-400">Destination:</span>
              <span className="font-bold">{shippingValues.city}, {shippingValues.state}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-dtc dark:text-neutral-400">Estimated Delivery:</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">2–3 Business Days (Express)</span>
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/account" className="w-full sm:w-auto">
              <Button variant="primary" className="w-full py-3">
                View in Account Dashboard
              </Button>
            </Link>
            <Link href="/products" className="w-full sm:w-auto">
              <Button variant="secondary" className="w-full py-3">
                Continue Shopping
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-md mx-auto py-24 px-4 text-center font-sans-dtc text-foreground">
        <ShoppingBag className="w-12 h-12 text-neutral-300 dark:text-neutral-600 mx-auto mb-4 stroke-1" />
        <h2 className="text-sm font-bold uppercase tracking-wider">Your cart is empty</h2>
        <p className="text-xs text-muted-dtc dark:text-neutral-400 mt-1">Discover curated items to fill your cart before checkout.</p>
        <Link href="/products" className="inline-block mt-6">
          <Button variant="primary" size="md">Explore Catalog</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 font-sans-dtc text-foreground transition-colors">
      
      {/* Page Title */}
      <div className="border-b border-border-dtc dark:border-neutral-800 pb-6 mb-8">
        <span className="text-[10px] font-bold uppercase tracking-widest text-accent-dtc dark:text-emerald-400">
          Encrypted Checkout
        </span>
        <h1 className="font-serif-dtc font-extrabold text-3xl sm:text-4xl mt-1">
          Complete Purchase
        </h1>
      </div>

      {/* Mobile Compact Progress Bar */}
      <div className="block sm:hidden bg-warm-sand dark:bg-[#0F1713] p-3 border border-border-dtc dark:border-neutral-800 mb-8 text-center">
        <span className="text-xs font-bold uppercase tracking-wider text-accent-dtc dark:text-emerald-400">
          Step {getStepNumber()} of 3: {step === "shipping" ? "Shipping Details" : step === "review" ? "Order Review" : "Secure Payment"}
        </span>
      </div>

      {/* Desktop Progress Indicator */}
      <div className="hidden sm:flex justify-between items-center max-w-lg mx-auto mb-12 text-[10px] font-bold uppercase tracking-wider text-muted-dtc dark:text-neutral-400">
        <button
          onClick={() => setStep("shipping")}
          className={`flex items-center gap-1.5 cursor-pointer ${
            step === "shipping" ? "text-accent-dtc dark:text-emerald-400 font-extrabold underline" : ""
          }`}
        >
          <span>1. Shipping</span>
        </button>
        <div className="flex-1 h-[1px] bg-border-dtc dark:bg-neutral-800 mx-4" />
        <button
          disabled={step === "shipping"}
          onClick={() => setStep("review")}
          className={`flex items-center gap-1.5 disabled:opacity-50 cursor-pointer ${
            step === "review" ? "text-accent-dtc dark:text-emerald-400 font-extrabold underline" : ""
          }`}
        >
          <span>2. Review</span>
        </button>
        <div className="flex-1 h-[1px] bg-border-dtc dark:bg-neutral-800 mx-4" />
        <button
          disabled={step !== "payment"}
          className={`flex items-center gap-1.5 disabled:opacity-50 ${
            step === "payment" ? "text-accent-dtc dark:text-emerald-400 font-extrabold underline" : ""
          }`}
        >
          <span>3. Payment</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 items-start">
        
        {/* Step-by-Step Forms */}
        <div className="lg:col-span-2">
          
          {/* Step 1: Shipping Form */}
          {step === "shipping" && (
            <form onSubmit={handleSubmit(onShippingSubmit)} className="bg-white dark:bg-[#16221C] border border-border-dtc dark:border-neutral-800 p-6 space-y-6">
              <h3 className="text-xs uppercase tracking-wider font-bold border-b border-border-dtc dark:border-neutral-800 pb-3">
                Shipping & Recipient Details
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Full Name" error={errors.name?.message} {...register("name")} />
                <Input label="Email Address" error={errors.email?.message} {...register("email")} />
              </div>

              <Input label="Address Line 1" error={errors.address1?.message} {...register("address1")} />
              <Input label="Address Line 2 (Optional)" error={errors.address2?.message} {...register("address2")} />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input label="City" error={errors.city?.message} {...register("city")} />
                <Input label="State" error={errors.state?.message} {...register("state")} />
                <Input label="ZIP / Postal Code" error={errors.zip_code?.message} {...register("zip_code")} />
              </div>

              <Input label="Phone Number" error={errors.phone?.message} {...register("phone")} />

              <div className="pt-4 flex justify-between items-center">
                <Link href="/cart" className="text-xs uppercase tracking-wider font-bold text-muted-dtc dark:text-neutral-400 hover:text-primary flex items-center gap-1">
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Return to Cart</span>
                </Link>
                <Button type="submit" variant="primary" className="flex items-center gap-2">
                  <span>Continue to Review</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </form>
          )}

          {/* Step 2: Review Order */}
          {step === "review" && (
            <div className="bg-white dark:bg-[#16221C] border border-border-dtc dark:border-neutral-800 p-6 space-y-6">
              <h3 className="text-xs uppercase tracking-wider font-bold border-b border-border-dtc dark:border-neutral-800 pb-3">
                Review Order & Dispatch Details
              </h3>

              {/* Shipping Review */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs leading-relaxed border-b border-border-dtc dark:border-neutral-800 pb-6">
                <div>
                  <h4 className="font-bold uppercase tracking-wider text-muted-dtc dark:text-neutral-400 mb-2">Recipient</h4>
                  <p className="font-semibold">{shippingValues.name}</p>
                  <p>{shippingValues.email}</p>
                  <p>{shippingValues.phone}</p>
                </div>
                <div>
                  <h4 className="font-bold uppercase tracking-wider text-muted-dtc dark:text-neutral-400 mb-2">Shipping Destination</h4>
                  <p>{shippingValues.address1}</p>
                  {shippingValues.address2 && <p>{shippingValues.address2}</p>}
                  <p>{shippingValues.city}, {shippingValues.state} — {shippingValues.zip_code}</p>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-4">
                <h4 className="text-[10px] uppercase tracking-wider text-muted-dtc dark:text-neutral-400 font-bold">Selected Items</h4>
                {items.map((item) => (
                  <div key={item.id} className="flex justify-between items-center text-xs border-b border-border-dtc dark:border-neutral-800 pb-3">
                    <div>
                      <span className="font-bold uppercase tracking-wide">{item.product.product_name}</span>
                      <span className="block text-[10px] text-muted-dtc dark:text-neutral-400 mt-0.5">{item.quantity} × {formatPrice(item.product.price)}</span>
                    </div>
                    <span className="font-bold">{formatPrice(item.subtotal)}</span>
                  </div>
                ))}
              </div>

              <div className="pt-4 flex justify-between items-center">
                <button
                  onClick={() => setStep("shipping")}
                  className="text-xs uppercase tracking-wider font-bold text-muted-dtc dark:text-neutral-400 hover:text-primary flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Edit Details</span>
                </button>
                <Button
                  onClick={() => setStep("payment")}
                  variant="primary"
                  className="flex items-center gap-2"
                >
                  <span>Proceed to Payment</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Payment Step */}
          {step === "payment" && (
            <div className="bg-white dark:bg-[#16221C] border border-border-dtc dark:border-neutral-800 p-6 text-center space-y-6">
              <CreditCard className="w-12 h-12 text-accent-dtc dark:text-emerald-400 mx-auto stroke-1" />
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider">Select Payment Method</h3>
                <p className="text-xs text-muted-dtc dark:text-neutral-400 mt-1 max-w-sm mx-auto leading-relaxed">
                  Choose 1-Click Instant Demo Checkout for zero-friction evaluation, or Paytm Gateway for live backend testing.
                </p>
              </div>

              <div className="space-y-4 max-w-md mx-auto">
                {/* 1-Click Demo Checkout Option */}
                <div className="bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 p-4 text-left space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle className="w-4 h-4" />
                      <span>Instant Demo Checkout</span>
                    </span>
                    <span className="text-[9px] bg-emerald-200 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 px-2 py-0.5 font-bold uppercase tracking-widest">
                      Recommended
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-900/80 dark:text-emerald-200/80 leading-relaxed">
                    Instantly places your simulated order, records tracking details, and updates your account dashboard without requiring third-party payment gateways.
                  </p>
                  <Button
                    onClick={handleDemoInstantCheckout}
                    isLoading={isSimulatingPayment}
                    variant="primary"
                    className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white flex items-center justify-center gap-2"
                  >
                    <span>Complete Order ({formatPrice(getTotal())})</span>
                    <ShieldCheck className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Hidden Form targeting Django checkout handler if live */}
              <form
                ref={formRef}
                action={`${backendUrl}/checkout/`}
                method="POST"
                onSubmit={handlePaytmSubmit}
                className="hidden"
              >
                <input type="hidden" name="name" value={shippingValues.name} />
                <input type="hidden" name="email" value={shippingValues.email} />
                <input type="hidden" name="phone" value={shippingValues.phone} />
                <input type="hidden" name="address1" value={shippingValues.address1} />
                <input type="hidden" name="address2" value={shippingValues.address2 || ""} />
                <input type="hidden" name="city" value={shippingValues.city} />
                <input type="hidden" name="state" value={shippingValues.state} />
                <input type="hidden" name="zip_code" value={shippingValues.zip_code} />
                <input type="hidden" name="amt" value={getTotal()} />
                <input type="hidden" name="itemsJson" value={itemsJsonString} />
              </form>

              <div className="pt-4 flex justify-between items-center border-t border-border-dtc dark:border-neutral-800">
                <button
                  onClick={() => setStep("review")}
                  className="text-xs uppercase tracking-wider font-bold text-muted-dtc dark:text-neutral-400 hover:text-primary flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Review</span>
                </button>
                <button
                  onClick={handlePaytmSubmit}
                  className="text-[11px] uppercase tracking-wider font-semibold text-muted-dtc hover:text-foreground cursor-pointer underline"
                >
                  Pay via Live Paytm Gateway
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Order Summary Sidebar */}
        <div className="bg-white dark:bg-[#16221C] border border-border-dtc dark:border-neutral-800 p-6 space-y-6">
          <h3 className="text-xs uppercase tracking-wider font-bold border-b border-border-dtc dark:border-neutral-800 pb-3">
            Order Summary
          </h3>

          <div className="space-y-4 text-xs font-medium">
            <div className="flex justify-between text-muted-dtc dark:text-neutral-400">
              <span>Selected items</span>
              <span>{items.length}</span>
            </div>
            <div className="flex justify-between text-muted-dtc dark:text-neutral-400">
              <span>Standard delivery</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-bold uppercase text-[9px] tracking-wider">Free Dispatch</span>
            </div>
            <div className="border-t border-border-dtc dark:border-neutral-800 pt-4 flex justify-between items-center text-sm font-bold">
              <span>Total Amount</span>
              <span>{formatPrice(getTotal())}</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
