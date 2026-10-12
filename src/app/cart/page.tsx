"use client";

import Image from "next/image";
import Link from "next/link";
import OrderTotals from "@/components/OrderTotals";
import PromoCodeForm from "@/components/PromoCodeForm";
import { useCart } from "@/lib/cart-context";

export default function CartPage() {
  const { items, updateQuantity, removeItem, totalItems } = useCart();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-bold text-slate-700/80 mb-8 dark:text-slate-200">Your Cart</h1>

      {items.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-md p-10 text-center border border-purple-100 dark:bg-slate-900 dark:border-slate-700">
          <p className="text-slate-700/80 mb-6 dark:text-slate-300">Your cart is empty.</p>
          <Link
            href="/"
            className="inline-block bg-gradient-to-r from-purple-400 via-pink-300 to-teal-300 text-slate-700/80 px-6 py-3 rounded-full font-medium hover:brightness-105 hover:shadow-md transition-all"
          >
            Start shopping
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-md border border-purple-100 overflow-hidden dark:bg-slate-900 dark:border-slate-700">
          <ul className="divide-y divide-purple-100 dark:divide-slate-700">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-4 p-4">
                <div className="w-20 h-20 bg-gradient-to-br from-purple-100 to-pink-50 rounded-lg flex items-center justify-center shrink-0">
                  <Image src={item.image} alt={item.name} width={56} height={56} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-purple-900 truncate dark:text-purple-200">
                    {item.name}
                  </p>
                  <p className="text-sm text-purple-500 dark:text-purple-300">
                    ${item.price.toFixed(2)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    className="w-8 h-8 rounded-full bg-purple-100 text-purple-700 hover:bg-purple-200 cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span className="w-6 text-center font-medium dark:text-slate-200">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    className="w-8 h-8 rounded-full bg-purple-100 text-purple-700 hover:bg-purple-200 cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
                <div className="w-20 text-right font-bold text-purple-700 dark:text-purple-300">
                  ${(item.price * item.quantity).toFixed(2)}
                </div>
                <button
                  onClick={() => removeItem(item.id)}
                  className="text-pink-500 hover:text-pink-700 text-sm font-medium cursor-pointer"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
          <div className="p-6 bg-purple-50/50 grid gap-6 sm:grid-cols-2 sm:items-start dark:bg-slate-800/60">
            <PromoCodeForm />
            <div className="space-y-4">
              <p className="text-sm text-purple-700 dark:text-purple-300">
                <span className="font-medium">{totalItems}</span> item
                {totalItems === 1 ? "" : "s"}
              </p>
              <OrderTotals />
              <Link
                href="/checkout"
                className="block text-center bg-gradient-to-r from-purple-400 via-pink-300 to-teal-300 text-slate-700/80 px-6 py-3 rounded-full font-medium hover:brightness-105 hover:shadow-md transition-all"
              >
                Checkout →
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
