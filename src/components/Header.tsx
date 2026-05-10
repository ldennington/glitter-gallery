"use client";

import Link from "next/link";
import Image from "next/image";
import { useFlags } from "launchdarkly-react-client-sdk";
import { useCart } from "@/lib/cart-context";
import ThemeToggle from "@/components/ThemeToggle";
import SearchBar from "@/components/SearchBar";
import UserSwitcher from "@/components/UserSwitcher";

export default function Header() {
  const { totalItems } = useCart();
  const { darkMode } = useFlags();

  return (
    <header className="bg-white/95 border-b border-slate-100 sticky top-0 z-50 backdrop-blur dark:bg-slate-950/95 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-24">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-3 group">
              <Image
                src="/logo.svg"
                alt="Glitter Gallery"
                width={88}
                height={88}
                priority
                className="group-hover:scale-105 transition-transform"
              />
              <span className="text-4xl font-semibold tracking-tight bg-gradient-to-r from-purple-400 via-pink-300 to-teal-300 bg-clip-text text-transparent">
                Glitter Gallery
              </span>
            </Link>
            <UserSwitcher />
          </div>

          <nav className="flex items-center gap-6">
            <SearchBar />
            {darkMode && <ThemeToggle />}
            <Link
              href="/cart"
              aria-label={`Cart (${totalItems} items)`}
              className="relative text-slate-700 hover:text-slate-900 transition-colors dark:text-slate-300 dark:hover:text-slate-100"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-6 h-6"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"
                />
              </svg>
              {totalItems > 0 && (
                <span className="absolute -top-2 -right-2 bg-slate-900 text-white text-xs font-medium rounded-full min-w-[20px] h-5 px-1.5 flex items-center justify-center dark:bg-slate-200 dark:text-slate-900">
                  {totalItems}
                </span>
              )}
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
}
