"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, UserCircle2, LogOut } from "lucide-react";
import { BookclaspLogo } from "./BookclaspLogo";

interface StoredSession {
  provider: string;
  label: string;
}

export function Navbar({ mode = "preview" }: { mode?: "live" | "preview" }) {
  const pathname = usePathname();
  const [session, setSession] = useState<StoredSession | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("bookclaspSession");
      if (raw) {
        const parsed = JSON.parse(raw) as StoredSession;
        if (parsed?.label) setSession(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleSignOut = () => {
    try {
      localStorage.removeItem("bookclaspSession");
    } catch {
      // ignore
    }
    setSession(null);
  };

  const navLinks = [
    { href: "/", label: "Execution Desk" },
    { href: "/verify", label: "Verify Proof" },
    { href: "/#architecture", label: "How It Works" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-700/40 bg-[#0B1224]/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="hover:opacity-90 transition-opacity shrink-0">
          <BookclaspLogo size={34} showWordmark />
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-white/10 text-white"
                    : "text-slate-300 hover:text-white hover:bg-white/5"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <div
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold ${
              mode === "live"
                ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                : "border-amber-400/35 bg-amber-500/15 text-amber-200"
            }`}
          >
            <img
              src="/brand/primus-github-avatar.png"
              alt="Primus Labs"
              width={16}
              height={16}
              className="w-4 h-4 rounded-full object-cover"
            />
            <span className="relative flex h-2 w-2">
              <span
                className={`animate-pulse-ring absolute inline-flex h-full w-full rounded-full ${
                  mode === "live" ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  mode === "live" ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
            </span>
            <span>{mode === "live" ? "Live on Primus" : "Preview Mode"}</span>
          </div>

          {session ? (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-600/50 bg-slate-900/70 text-xs font-medium text-slate-200">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span className="max-w-[110px] truncate">{session.label}</span>
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign Out"
                className="text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-slate-600/60 bg-slate-900/70 hover:bg-slate-800/80 text-xs sm:text-sm font-semibold text-white transition-colors"
            >
              <UserCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Sign In</span>
            </Link>
          )}
        </div>
      </div>

      <div className="md:hidden border-t border-slate-800/80 px-4 py-2 flex items-center justify-center gap-4 text-xs font-medium">
        {navLinks.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="text-slate-300 hover:text-white transition-colors"
          >
            {item.label}
          </Link>
        ))}
      </div>
    </header>
  );
}
