"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { api, OrderResponse } from "@/lib/api";
import { formatPrice } from "@/lib/utils";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { Package, User, MapPin, Calendar, Clock, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { MOCK_ORDERS } from "@/lib/mock-data";

export default function AccountDashboardPage() {
  const { user, logout } = useAuth();
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  useEffect(() => {
    if (user) {
      setFirstName(user.first_name || "");
      setLastName(user.last_name || "");
    }
  }, [user]);

  useEffect(() => {
    async function getOrders() {
      try {
        const data = await api.orders.list();
        const results = Array.isArray(data) ? data : (data as any)?.results || [];
        setOrders(results.length > 0 ? results : MOCK_ORDERS);
      } catch (err) {
        console.error("Failed to load orders history:", err);
        setOrders(MOCK_ORDERS);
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
      
      setProfileSuccess("Profile details updated successfully.");
      setTimeout(() => setProfileSuccess(null), 3000);
    } catch (err: any) {
      alert(err.message || "Failed to update profile details.");
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 font-sans-dtc text-foreground transition-colors">
      
      {/* Title Header with Initials Avatar */}
      <div className="border-b border-border-dtc dark:border-neutral-800 pb-6 mb-12 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-4">
          <UserAvatar
            name={`${user?.first_name || ""} ${user?.last_name || ""}`.trim() || user?.username}
            email={user?.email}
            size="lg"
          />
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-accent-dtc dark:text-emerald-400">
              Account Concierge
            </span>
            <h1 className="font-serif-dtc font-extrabold text-2xl sm:text-3xl mt-0.5">
              Welcome, {user?.first_name || user?.username.split("@")[0]}
            </h1>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={logout} className="text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 border-red-200 dark:border-red-900">
          Sign Out
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 items-start">
        
        {/* Left Column: Profile */}
        <div className="space-y-8">
          <div className="bg-white dark:bg-[#16221C] border border-border-dtc dark:border-neutral-800 p-6 space-y-6">
            <h3 className="text-xs uppercase tracking-wider font-bold border-b border-border-dtc dark:border-neutral-800 pb-3 flex items-center gap-2">
              <User className="w-4 h-4 text-accent-dtc dark:text-emerald-400" />
              <span>Personal Details</span>
            </h3>

            {profileSuccess && (
              <div className="bg-emerald-50 dark:bg-emerald-950/40 border-l-2 border-emerald-500 p-3 text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                {profileSuccess}
              </div>
            )}

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <Input
                label="Email (Account ID)"
                type="email"
                value={user?.email || ""}
                disabled
                className="bg-neutral-50 dark:bg-[#0F1713] text-muted-dtc"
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

          <div className="bg-white dark:bg-[#16221C] border border-border-dtc dark:border-neutral-800 p-6 text-xs text-muted-dtc dark:text-neutral-400 leading-relaxed space-y-2">
            <h4 className="font-bold uppercase tracking-wide text-foreground">Saved Address Book</h4>
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-accent-dtc dark:text-emerald-400 flex-shrink-0" />
              <span>Your primary delivery address will be stored here automatically after your first checkout.</span>
            </p>
          </div>
        </div>

        {/* Right Columns: Order History */}
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white dark:bg-[#16221C] border border-border-dtc dark:border-neutral-800 p-6 space-y-6">
            <h3 className="text-xs uppercase tracking-wider font-bold border-b border-border-dtc dark:border-neutral-800 pb-3 flex items-center gap-2">
              <Package className="w-4 h-4 text-accent-dtc dark:text-emerald-400" />
              <span>Order History</span>
            </h3>

            {isLoadingOrders ? (
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <div key={i} className="h-28 animate-pulse bg-neutral-100 dark:bg-[#0F1713] border border-border-dtc dark:border-neutral-800" />
                ))}
              </div>
            ) : orders.length === 0 ? (
              <div className="text-center py-12">
                <ShoppingBag className="w-8 h-8 text-neutral-300 dark:text-neutral-600 mx-auto mb-3" />
                <p className="text-xs font-bold uppercase tracking-wider text-muted-dtc dark:text-neutral-400">No orders placed yet</p>
                <Link href="/products" className="text-xs font-bold uppercase tracking-widest text-accent-dtc dark:text-emerald-400 hover:underline mt-4 inline-block">
                  Explore Catalog
                </Link>
              </div>
            ) : (
              <div className="space-y-6">
                {orders.map((order) => (
                  <div key={order.order_id} className="border border-border-dtc dark:border-neutral-800 p-5 bg-warm-sand dark:bg-[#0F1713] flex flex-col gap-4 text-xs font-medium">
                    
                    <div className="flex flex-col sm:flex-row justify-between border-b border-border-dtc dark:border-neutral-800 pb-3 gap-2 text-muted-dtc dark:text-neutral-400">
                      <div className="flex flex-wrap gap-4">
                        <span className="flex items-center gap-1.5 font-bold text-foreground">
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
                        <span className="font-bold text-foreground">Total: {formatPrice(order.amount)}</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="text-[10px] uppercase tracking-wider text-muted-dtc dark:text-neutral-400 font-bold">Selected Items</span>
                      <div className="space-y-1">
                        {(order.items_json as any[] || []).map((item, idx) => (
                          <div key={idx} className="flex justify-between items-center text-[11px]">
                            <span>{item.name} <span className="text-muted-dtc dark:text-neutral-400">× {item.qty}</span></span>
                            <span>{formatPrice(item.price * item.qty)}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-3 border-t border-border-dtc dark:border-neutral-800">
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-muted-dtc dark:text-neutral-400 font-bold mb-1">Payment Status</span>
                        <div className="flex items-center gap-2">
                          <span className={`inline-block px-2 py-0.5 font-bold text-[10px] tracking-wide uppercase ${
                            order.paymentstatus === "PAID" 
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300" 
                              : order.paymentstatus === "FAILED"
                              ? "bg-red-100 text-red-800 dark:bg-red-950/80 dark:text-red-300"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                          }`}>
                            {order.paymentstatus}
                          </span>
                          {order.oid && (
                            <span className="text-[10px] text-muted-dtc dark:text-neutral-400 font-mono">ID: {order.oid}</span>
                          )}
                        </div>
                      </div>

                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-muted-dtc dark:text-neutral-400 font-bold mb-2">Dispatch Updates</span>
                        {order.updates && order.updates.length > 0 ? (
                          <div className="space-y-3 relative border-l border-neutral-300 dark:border-neutral-700 pl-4 py-1 ml-1.5">
                            {order.updates.map((update, idx) => (
                              <div key={idx} className="relative">
                                <div className="absolute -left-[21px] top-1.5 w-2 h-2 rounded-full bg-accent-dtc dark:bg-emerald-400 border border-white dark:border-neutral-900" />
                                <span className="block font-bold text-[11px]">{update.update_desc}</span>
                                <span className="block text-[9px] text-muted-dtc dark:text-neutral-400 mt-0.5">
                                  {new Date(update.timestamp).toLocaleDateString()}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[11px] text-muted-dtc dark:text-neutral-400">No dispatch updates yet.</p>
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
