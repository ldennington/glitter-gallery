"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLDClient } from "launchdarkly-react-client-sdk";
import { useCart } from "@/lib/cart-context";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, totalPrice, clearCart } = useCart();
  const ldClient = useLDClient();
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    // TODO: POST to /api/orders when implemented.
    await new Promise((r) => setTimeout(r, 400));
    ldClient?.track(
      "revenue-per-user",
      { itemCount: items.length },
      totalPrice
    );
    clearCart();
    router.push("/checkout/success");
  }

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <p className="text-purple-600 dark:text-purple-300">Your cart is empty.</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-bold text-purple-900 mb-8 dark:text-purple-100">Checkout</h1>
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl shadow-md border border-purple-100 p-6 space-y-4 dark:bg-slate-900 dark:border-slate-700"
      >
        <div>
          <label className="block text-sm font-medium text-purple-800 mb-1 dark:text-purple-200">
            Name
          </label>
          <input
            required
            name="name"
            className="w-full rounded-lg border border-purple-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-purple-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-purple-800 mb-1 dark:text-purple-200">
            Email
          </label>
          <input
            required
            type="email"
            name="email"
            className="w-full rounded-lg border border-purple-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-purple-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-purple-800 mb-1 dark:text-purple-200">
            Shipping address
          </label>
          <textarea
            required
            name="address"
            rows={3}
            className="w-full rounded-lg border border-purple-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-purple-500"
          />
        </div>

        <div className="border-t border-purple-100 pt-4 flex items-center justify-between dark:border-slate-700">
          <span className="text-purple-700 font-medium dark:text-purple-300">Total</span>
          <span className="text-xl font-bold text-purple-900 dark:text-purple-100">
            ${totalPrice.toFixed(2)}
          </span>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-gradient-to-r from-purple-400 via-pink-300 to-teal-300 text-slate-700/80 px-6 py-3 rounded-full font-medium hover:brightness-105 hover:shadow-md transition-all cursor-pointer disabled:opacity-60"
        >
          {submitting ? "Placing order…" : "Place order"}
        </button>
      </form>
    </div>
  );
}
