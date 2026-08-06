"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { api, OrderResponse } from "@/lib/api";
import { formatPrice } from "@/lib/utils";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Package, User, MapPin, Calendar, Clock, ShoppingBag } from "lucide-react";
import Link from "next/link";

export default function AccountDashboardPage() {
  const { user, logout } = useAuth();
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  
  // Profile Form States
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  useEffect(() => {
    if (user) {
      setFirstName(user.first_name || "");
      setLastName(user.last_name || "");
    }
  }, [user]);

  // Fetch Order History
  useEffect(() => {
    async function getOrders() {
      try {
        const data = await api.orders.list();
        setOrders(data);
      } catch (err) {
        console.error("Failed to load orders history:", err);
      } finally {
        setIsLoadingOrders(false);
      }
    }
    getOrders();
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdatingProfile(true);
    setProfileSuccess(null);
    try {
      const res = await fetch("/api/v1/auth/me/", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          first_name: firstName,
          last_name:  lastName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Profile update failed");
      
      setProfileSuccess("Profile updated successfully!");
      setTimeout(() => setProfileSuccess(null), 3000);
    } catch (err: any) {
      alert(err.message || "Failed to update profile");
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 font-sans-dtc">
      
      {/* Title */}
      <div className="border-b border-border-dtc pb-6 mb-12 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-accent-dtc">
            Account Dashboard
          </span>
          <h1 className="font-serif-dtc font-extrabold text-3xl sm:text-4xl text-neutral-900 mt-1">
            Welcome, {user?.first_name || user?.username.split("@")[0]}
          </h1>
        </div>
        <Button variant="outline" size="sm" onClick={logout} className="text-red-500 hover:bg-red-50 border-red-200">
          Sign Out
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 items-start">
        
        {/* Left Column: Editable Profile info */}
        <div className="space-y-8">
          <div className="bg-white border border-border-dtc p-6 space-y-6">
            <h3 className="text-xs uppercase tracking-wider font-bold border-b border-neutral-100 pb-3 flex items-center gap-2">
              <User className="w-4 h-4 text-accent-dtc" />
              <span>Personal Details</span>
            </h3>

            {profileSuccess && (
              <div className="bg-green-50 border-l-2 border-green-500 p-3 text-xs text-green-700 font-medium">
                {profileSuccess}
              </div>
            )}

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <Input
                label="Email (Read Only)"
                type="email"
                value={user?.email || ""}
                disabled
                className="bg-neutral-50 text-neutral-500"
              />
              <Input
                label="First Name"
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
              <Input
                label="Last Name"
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
              <Button type="submit" variant="primary" className="w-full py-3" isLoading={isUpdatingProfile}>
                Save Changes
              </Button>
            </form>
          </div>

          {/* Delivery Note */}
          <div className="bg-white border border-border-dtc p-6 text-xs text-muted-dtc leading-relaxed space-y-2">
            <h4 className="font-bold text-neutral-800 uppercase tracking-wide">Saved Addresses</h4>
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-accent-dtc flex-shrink-0" />
              <span>Your primary delivery address will be saved here dynamically after your first checkout.</span>
            </p>
          </div>
        </div>

        {/* Right Columns: Order History */}
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white border border-border-dtc p-6 space-y-6">
            <h3 className="text-xs uppercase tracking-wider font-bold border-b border-neutral-100 pb-3 flex items-center gap-2">
              <Package className="w-4 h-4 text-accent-dtc" />
              <span>Order History</span>
            </h3>

            {isLoadingOrders ? (
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <div key={i} className="h-28 animate-pulse bg-neutral-50 border border-neutral-100" />
                ))}
              </div>
            ) : orders.length === 0 ? (
              <div className="text-center py-12">
                <ShoppingBag className="w-8 h-8 text-neutral-300 mx-auto mb-3" />
                <p className="text-xs font-bold uppercase tracking-wider text-muted-dtc">No orders placed yet</p>
                <Link href="/products" className="text-xs font-bold uppercase tracking-widest text-accent-dtc hover:underline mt-4 inline-block">
                  Explore Catalog
                </Link>
              </div>
            ) : (
              <div className="space-y-6">
                {orders.map((order) => (
                  <div key={order.order_id} className="border border-border-dtc p-5 bg-warm-sand flex flex-col gap-4 text-xs font-medium">
                    
                    {/* Header info */}
                    <div className="flex flex-col sm:flex-row justify-between border-b border-neutral-200/60 pb-3 gap-2 text-muted-dtc">
                      <div className="flex flex-wrap gap-4">
                        <span className="flex items-center gap-1.5 font-bold text-neutral-800">
                          Order #{order.order_id}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>{new Date(order.created_at).toLocaleDateString()}</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </span>
                      </div>
                      <div>
                        <span className="font-bold text-neutral-800">Total: {formatPrice(order.amount)}</span>
                      </div>
                    </div>

                    {/* Bought Items list */}
                    <div className="space-y-2">
                      <span className="text-[10px] uppercase tracking-wider text-muted-dtc font-bold">Items Bought</span>
                      <div className="space-y-1">
                        {(order.items_json as any[] || []).map((item, idx) => (
                          <div key={idx} className="flex justify-between items-center text-[11px]">
                            <span>{item.name} <span className="text-muted-dtc">× {item.qty}</span></span>
                            <span>{formatPrice(item.price * item.qty)}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Paytm Status & Timeline Updates */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-3 border-t border-neutral-200/60">
                      
                      {/* Paytm info */}
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-muted-dtc font-bold mb-1">Payment Status</span>
                        <div className="flex items-center gap-2">
                          <span className={`inline-block px-2 py-0.5 rounded-none font-bold text-[10px] tracking-wide uppercase ${
                            order.paymentstatus === "PAID" 
                              ? "bg-green-100 text-green-800" 
                              : order.paymentstatus === "FAILED"
                              ? "bg-red-100 text-red-800"
                              : "bg-amber-100 text-amber-800"
                          }`}>
                            {order.paymentstatus}
                          </span>
                          {order.oid && (
                            <span className="text-[10px] text-muted-dtc font-mono">ID: {order.oid}</span>
                          )}
                        </div>
                        {order.paymentstatus === "PAID" && (
                          <span className="block text-[10px] text-accent-dtc font-semibold mt-2 underline cursor-pointer">
                            Download Invoice PDF
                          </span>
                        )}
                      </div>

                      {/* Timeline updates */}
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-muted-dtc font-bold mb-2">Tracking Updates</span>
                        {order.updates && order.updates.length > 0 ? (
                          <div className="space-y-3 relative border-l border-neutral-300 pl-4 py-1 ml-1.5">
                            {order.updates.map((update, idx) => (
                              <div key={idx} className="relative">
                                {/* Dot */}
                                <div className="absolute -left-[21px] top-1.5 w-2 h-2 rounded-full bg-accent-dtc border border-white" />
                                <span className="block font-bold text-[11px]">{update.update_desc}</span>
                                <span className="block text-[9px] text-muted-dtc mt-0.5">
                                  {new Date(update.timestamp).toLocaleDateString()}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[11px] text-muted-dtc">No updates yet.</p>
                        )}
                      </div>

                    </div>

                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
