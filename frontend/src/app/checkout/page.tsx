"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { ArrowLeft, ArrowRight, ShoppingBag, ShieldCheck, CreditCard } from "lucide-react";
import { useCartStore } from "@/lib/store";
import { useAuth } from "@/lib/auth-context";
import { formatPrice } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import Link from "next/link";

// Zod schema for shipping address validation
const shippingSchema = z.object({
  name:     z.string().min(2, "Name must be at least 2 characters"),
  email:    z.string().email("Invalid email address"),
  address1: z.string().min(5, "Address must be at least 5 characters"),
  address2: z.string().optional(),
  city:     z.string().min(2, "City must be at least 2 characters"),
  state:    z.string().min(2, "State must be at least 2 characters"),
  zip_code: z.string().min(5, "Zip code must be at least 5 characters"),
  phone:    z.string().min(10, "Phone number must be at least 10 digits"),
});

type ShippingFormValues = z.infer<typeof shippingSchema>;

export default function CheckoutPage() {
  const { items, getTotal } = useCartStore();
  const { user } = useAuth();
  const [step, setStep] = useState<"shipping" | "review" | "payment">("shipping");
  const formRef = React.useRef<HTMLFormElement>(null);

  // Pre-fill email and name from auth context if available
  const {
    register,
    handleSubmit,
    formState: { errors },
    getValues,
  } = useForm<ShippingFormValues>({
    resolver: zodResolver(shippingSchema),
    defaultValues: {
      name:  user ? `${user.first_name} ${user.last_name}`.trim() || user.username : "",
      email: user ? user.email : "",
      address1: "",
      address2: "",
      city: "",
      state: "",
      zip_code: "",
      phone: "",
    },
  });

  if (items.length === 0) {
    return (
      <div className="max-w-md mx-auto py-24 px-4 text-center font-sans-dtc">
        <ShoppingBag className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
        <h2 className="text-sm font-bold uppercase tracking-wider">Your bag is empty</h2>
        <p className="text-xs text-muted-dtc mt-1">Add products to your bag before checking out.</p>
        <Link href="/products" className="inline-block mt-6">
          <Button variant="primary" size="md">Shop Now</Button>
        </Link>
      </div>
    );
  }

  const onShippingSubmit = () => {
    // If shipping form is valid, advance to review step
    setStep("review");
  };

  const handlePaytmSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formRef.current) {
      // Trigger native HTML form submission to Django endpoint
      formRef.current.submit();
    }
  };

  const shippingValues = getValues();
  const backendUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

  // Format cart items JSON for Django order handler
  const itemsJsonString = JSON.stringify(
    items.map((item) => ({
      name:  item.product.product_name,
      qty:   item.quantity,
      price: item.product.price,
    }))
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 font-sans-dtc">
      
      {/* Page Title */}
      <div className="border-b border-border-dtc pb-6 mb-8">
        <span className="text-[10px] font-bold uppercase tracking-widest text-accent-dtc">
          Secure Checkout
        </span>
        <h1 className="font-serif-dtc font-extrabold text-3xl sm:text-4xl text-neutral-900 mt-1">
          Complete Purchase
        </h1>
      </div>

      {/* Progress Indicator */}
      <div className="flex justify-between items-center max-w-lg mx-auto mb-12 text-[10px] font-bold uppercase tracking-wider text-muted-dtc">
        <button
          onClick={() => setStep("shipping")}
          className={`flex items-center gap-1.5 cursor-pointer ${
            step === "shipping" ? "text-accent-dtc font-extrabold underline" : ""
          }`}
        >
          <span>1. Shipping</span>
        </button>
        <div className="flex-1 h-[1px] bg-border-dtc mx-4" />
        <button
          disabled={step === "shipping"}
          onClick={() => setStep("review")}
          className={`flex items-center gap-1.5 disabled:opacity-50 cursor-pointer ${
            step === "review" ? "text-accent-dtc font-extrabold underline" : ""
          }`}
        >
          <span>2. Review</span>
        </button>
        <div className="flex-1 h-[1px] bg-border-dtc mx-4" />
        <button
          disabled={step !== "payment"}
          className={`flex items-center gap-1.5 disabled:opacity-50 ${
            step === "payment" ? "text-accent-dtc font-extrabold underline" : ""
          }`}
        >
          <span>3. Payment</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 items-start">
        
        {/* Step-by-Step Forms */}
        <div className="lg:col-span-2">
          
          {/* Step 1: Shipping Form (react-hook-form + zod) */}
          {step === "shipping" && (
            <form onSubmit={handleSubmit(onShippingSubmit)} className="bg-white border border-border-dtc p-6 space-y-6">
              <h3 className="text-xs uppercase tracking-wider font-bold border-b border-neutral-100 pb-3">
                Shipping Details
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
                <Link href="/cart" className="text-xs uppercase tracking-wider font-bold text-muted-dtc hover:text-primary flex items-center gap-1">
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Bag</span>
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
            <div className="bg-white border border-border-dtc p-6 space-y-6">
              <h3 className="text-xs uppercase tracking-wider font-bold border-b border-neutral-100 pb-3">
                Review Shipping & Items
              </h3>

              {/* Shipping Review */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs leading-relaxed border-b border-neutral-100 pb-6">
                <div>
                  <h4 className="font-bold uppercase tracking-wider text-muted-dtc mb-2">Recipient</h4>
                  <p className="font-semibold text-neutral-800">{shippingValues.name}</p>
                  <p>{shippingValues.email}</p>
                  <p>{shippingValues.phone}</p>
                </div>
                <div>
                  <h4 className="font-bold uppercase tracking-wider text-muted-dtc mb-2">Shipping Address</h4>
                  <p>{shippingValues.address1}</p>
                  {shippingValues.address2 && <p>{shippingValues.address2}</p>}
                  <p>{shippingValues.city}, {shippingValues.state} — {shippingValues.zip_code}</p>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-4">
                <h4 className="text-[10px] uppercase tracking-wider text-muted-dtc font-bold">Selected Items</h4>
                {items.map((item) => (
                  <div key={item.id} className="flex justify-between items-center text-xs border-b border-neutral-50 pb-3">
                    <div>
                      <span className="font-bold uppercase tracking-wide">{item.product.product_name}</span>
                      <span className="block text-[10px] text-muted-dtc mt-0.5">{item.quantity} × {formatPrice(item.product.price)}</span>
                    </div>
                    <span className="font-bold">{formatPrice(item.subtotal)}</span>
                  </div>
                ))}
              </div>

              <div className="pt-4 flex justify-between items-center">
                <button
                  onClick={() => setStep("shipping")}
                  className="text-xs uppercase tracking-wider font-bold text-muted-dtc hover:text-primary flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Edit Shipping</span>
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

          {/* Step 3: Payment Step (forms native action submission) */}
          {step === "payment" && (
            <div className="bg-white border border-border-dtc p-6 text-center space-y-6">
              <CreditCard className="w-12 h-12 text-accent-dtc mx-auto stroke-1" />
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider">Paytm Payment Gateway</h3>
                <p className="text-xs text-muted-dtc mt-1 max-w-sm mx-auto">
                  Clicking pay will securely redirect your browser to the Paytm processing sandbox. Do not refresh or exit.
                </p>
              </div>

              {/* HIDDEN FORM DIRECTED TO DJANGO CHECKOUT TEMPLATE ENDPOINT */}
              <form
                ref={formRef}
                action={`${backendUrl}/checkout/`}
                method="POST"
                onSubmit={handlePaytmSubmit}
                className="hidden"
              >
                {/* Maps exactly to variables expected by backend views.py checkout() */}
                <input type="hidden" name="name"      value={shippingValues.name} />
                <input type="hidden" name="email"     value={shippingValues.email} />
                <input type="hidden" name="phone"     value={shippingValues.phone} />
                <input type="hidden" name="address1"  value={shippingValues.address1} />
                <input type="hidden" name="address2"  value={shippingValues.address2 || ""} />
                <input type="hidden" name="city"      value={shippingValues.city} />
                <input type="hidden" name="state"     value={shippingValues.state} />
                <input type="hidden" name="zip_code"  value={shippingValues.zip_code} />
                <input type="hidden" name="amt"       value={getTotal()} />
                <input type="hidden" name="itemsJson" value={itemsJsonString} />
              </form>

              <div className="pt-4 flex justify-between items-center border-t border-neutral-100">
                <button
                  onClick={() => setStep("review")}
                  className="text-xs uppercase tracking-wider font-bold text-muted-dtc hover:text-primary flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Review</span>
                </button>
                <Button
                  onClick={handlePaytmSubmit}
                  variant="secondary"
                  className="flex items-center gap-2 px-8 py-3.5"
                >
                  <span>Pay {formatPrice(getTotal())} via Paytm</span>
                  <ShieldCheck className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

        </div>

        {/* Order Summary Sidebar */}
        <div className="bg-white border border-border-dtc p-6 space-y-6">
          <h3 className="text-xs uppercase tracking-wider font-bold border-b border-neutral-100 pb-3">
            Summary
          </h3>

          <div className="space-y-4 text-xs font-medium">
            <div className="flex justify-between text-muted-dtc">
              <span>Selected items</span>
              <span>{items.length}</span>
            </div>
            <div className="flex justify-between text-muted-dtc">
              <span>Standard delivery</span>
              <span className="text-green-600 font-bold uppercase text-[9px] tracking-wider">Free</span>
            </div>
            <div className="border-t border-neutral-100 pt-4 flex justify-between items-center text-sm font-bold text-neutral-900">
              <span>Total Due</span>
              <span>{formatPrice(getTotal())}</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
