import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api, CartItemResponse, ProductResponse } from "./api";

interface LocalCartItem {
  id: number; // product id as local unique identifier
  product: ProductResponse;
  quantity: number;
  subtotal: number;
}

interface CartState {
  items: LocalCartItem[];
  isLoading: boolean;
  error: string | null;
  
  // Actions
  fetchCart: (isAuthenticated: boolean) => Promise<void>;
  addToCart: (product: ProductResponse, quantity: number, isAuthenticated: boolean) => Promise<void>;
  updateQuantity: (productId: number, quantity: number, isAuthenticated: boolean) => Promise<void>;
  removeFromCart: (productId: number, isAuthenticated: boolean) => Promise<void>;
  clearCart: (isAuthenticated: boolean) => Promise<void>;
  syncCartWithBackend: () => Promise<void>;
  
  // Computed values
  getItemCount: () => number;
  getTotal: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isLoading: false,
      error: null,

      fetchCart: async (isAuthenticated) => {
        if (!isAuthenticated) return;
        set({ isLoading: true, error: null });
        try {
          const res = await api.cart.get();
          // Transform CartItemResponse to LocalCartItem format
          const mappedItems = res.items.map((item: CartItemResponse) => ({
            id: item.product.id, // map using product ID for state management consistency
            product: item.product,
            quantity: item.quantity,
            subtotal: item.subtotal,
          }));
          set({ items: mappedItems, isLoading: false });
        } catch (err: any) {
          set({ error: err.message || "Failed to fetch cart", isLoading: false });
        }
      },

      addToCart: async (product, quantity, isAuthenticated) => {
        if (isAuthenticated) {
          set({ isLoading: true, error: null });
          try {
            const res = await api.cart.add(product.id, quantity);
            const mappedItems = res.items.map((item: CartItemResponse) => ({
              id: item.product.id,
              product: item.product,
              quantity: item.quantity,
              subtotal: item.subtotal,
            }));
            set({ items: mappedItems, isLoading: false });
          } catch (err: any) {
            set({ error: err.message || "Failed to add to cart", isLoading: false });
          }
        } else {
          // Local/Guest Cart Logic
          const currentItems = [...get().items];
          const existingItemIndex = currentItems.findIndex((item) => item.product.id === product.id);

          if (existingItemIndex > -1) {
            const existingItem = currentItems[existingItemIndex];
            const newQty = existingItem.quantity + quantity;
            currentItems[existingItemIndex] = {
              ...existingItem,
              quantity: newQty,
              subtotal: product.price * newQty,
            };
          } else {
            currentItems.push({
              id: product.id,
              product,
              quantity,
              subtotal: product.price * quantity,
            });
          }
          set({ items: currentItems });
        }
      },

      updateQuantity: async (productId, quantity, isAuthenticated) => {
        if (quantity < 1) return;
        
        // Optimistic UI updates
        const previousItems = get().items;
        const updatedItems = previousItems.map((item) =>
          item.product.id === productId
            ? { ...item, quantity, subtotal: item.product.price * quantity }
            : item
        );
        set({ items: updatedItems });

        if (isAuthenticated) {
          try {
            // Find the DB item mapping (the DRF cart item API removes/updates by the primary key of the CartItem instance)
            const cartData = await api.cart.get();
            const dbItem = cartData.items.find((item) => item.product.id === productId);
            if (dbItem) {
              const res = await api.cart.update(dbItem.id, quantity);
              const mappedItems = res.items.map((item: CartItemResponse) => ({
                id: item.product.id,
                product: item.product,
                quantity: item.quantity,
                subtotal: item.subtotal,
              }));
              set({ items: mappedItems });
            }
          } catch (err: any) {
            // Rollback optimistic update on failure
            set({ items: previousItems, error: err.message || "Failed to update quantity" });
          }
        }
      },

      removeFromCart: async (productId, isAuthenticated) => {
        // Optimistic UI updates
        const previousItems = get().items;
        const updatedItems = previousItems.filter((item) => item.product.id !== productId);
        set({ items: updatedItems });

        if (isAuthenticated) {
          try {
            const cartData = await api.cart.get();
            const dbItem = cartData.items.find((item) => item.product.id === productId);
            if (dbItem) {
              const res = await api.cart.remove(dbItem.id);
              const mappedItems = res.items.map((item: CartItemResponse) => ({
                id: item.product.id,
                product: item.product,
                quantity: item.quantity,
                subtotal: item.subtotal,
              }));
              set({ items: mappedItems });
            }
          } catch (err: any) {
            // Rollback on failure
            set({ items: previousItems, error: err.message || "Failed to remove item" });
          }
        }
      },

      clearCart: async (isAuthenticated) => {
        const previousItems = get().items;
        set({ items: [] });
        
        if (isAuthenticated) {
          try {
            await api.cart.clear();
          } catch (err: any) {
            set({ items: previousItems, error: err.message || "Failed to clear cart" });
          }
        }
      },

      syncCartWithBackend: async () => {
        const localItems = get().items;
        if (localItems.length === 0) {
          // just fetch whatever is in the DB
          await get().fetchCart(true);
          return;
        }

        set({ isLoading: true, error: null });
        try {
          // Push each local item to backend cart
          for (const item of localItems) {
            await api.cart.add(item.product.id, item.quantity);
          }
          // Fetch final merged state from DB
          const res = await api.cart.get();
          const mappedItems = res.items.map((item: CartItemResponse) => ({
            id: item.product.id,
            product: item.product,
            quantity: item.quantity,
            subtotal: item.subtotal,
          }));
          set({ items: mappedItems, isLoading: false });
        } catch (err: any) {
          set({ error: err.message || "Failed to sync cart", isLoading: false });
        }
      },

      getItemCount: () => {
        return get().items.reduce((sum, item) => sum + item.quantity, 0);
      },

      getTotal: () => {
        return get().items.reduce((sum, item) => sum + item.subtotal, 0);
      },
    }),
    {
      name: "shopycart-local-cart", // key for localStorage persistence
      partialize: (state) => ({ items: state.items }), // only persist items array
    }
  )
);
