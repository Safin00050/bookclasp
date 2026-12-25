"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ExternalLink, ShieldCheck } from "lucide-react";
import { BookclaspLogo } from "@/components/BookclaspLogo";
import { TwilightBackdrop } from "@/components/TwilightBackdrop";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

interface WalletOption {
  id: string;
  name: string;
  logo: string;
  downloadUrl: string;
  detect: () => boolean;
}

const WALLETS: WalletOption[] = [
  {
    id: "metamask",
    name: "MetaMask",
    logo: "/wallets/metamask.svg",
    downloadUrl: "https://metamask.io/download/",
    detect: () => Boolean((window as unknown as { ethereum?: { isMetaMask?: boolean } }).ethereum?.isMetaMask),
  },
  {
    id: "rabby",
    name: "Rabby Wallet",
    logo: "/wallets/rabby.svg",
    downloadUrl: "https://rabby.io/",
    detect: () => Boolean((window as unknown as { ethereum?: { isRabby?: boolean } }).ethereum?.isRabby),
  },
  {
    id: "coinbase",
    name: "Coinbase Wallet",
    logo: "/wallets/coinbase.png",
    downloadUrl: "https://www.coinbase.com/wallet/downloads",
    detect: () => Boolean((window as unknown as { ethereum?: { isCoinbaseWallet?: boolean } }).ethereum?.isCoinbaseWallet),
  },
  {
    id: "bitget",
    name: "Bitget Wallet",
    logo: "/wallets/bitget.png",
    downloadUrl: "https://web3.bitget.com/en/wallet-download",
    detect: () => Boolean((window as unknown as { bitkeep?: unknown }).bitkeep),
  },
  {
    id: "trust",
    name: "Trust Wallet",
    logo: "/wallets/trust.png",
    downloadUrl: "https://trustwallet.com/download",
    detect: () => Boolean((window as unknown as { ethereum?: { isTrust?: boolean } }).ethereum?.isTrust),
  },
];

const SOCIALS = [
  { id: "discord", name: "Discord", logo: "/social/discord.svg", placeholder: "Enter Discord username" },
  { id: "gmail", name: "Gmail", logo: "/social/gmail.svg", placeholder: "Enter Gmail address" },
  { id: "x", name: "X", logo: "/social/x.svg", placeholder: "Enter X handle" },
];

export default function LoginPage() {
  const router = useRouter();
  const [selectedSocial, setSelectedSocial] = useState(SOCIALS[0]);
  const [handleInput, setHandleInput] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const saveSession = (provider: string, label: string) => {
    try {
      localStorage.setItem("bookclaspSession", JSON.stringify({ provider, label }));
    } catch {
      // ignore storage errors
    }
    setStatusMessage(`Signed in as ${label} via ${provider}. Redirecting to desk...`);
    setTimeout(() => router.push("/"), 700);
  };

  const handleWalletConnect = async (wallet: WalletOption) => {
    const eth = (window as unknown as { ethereum?: { request: (args: { method: string }) => Promise<string[]> } }).ethereum;
    if (eth && typeof eth.request === "function") {
      try {
        const accounts = await eth.request({ method: "eth_requestAccounts" });
        if (accounts?.[0]) {
          const shortAddr = accounts[0].slice(0, 6) + "..." + accounts[0].slice(-4);
          saveSession(wallet.name, shortAddr);
          return;
        }
      } catch {
        setStatusMessage(`Wallet connection request was canceled in ${wallet.name}.`);
        return;
      }
    }
    setStatusMessage(`${wallet.name} extension was not detected. Use the install link to add it, or sign in with a social handle below.`);
  };

  const handleSocialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = handleInput.trim();
    if (!cleaned) {
      setStatusMessage("Please enter your handle or email before continuing.");
      return;
    }
    saveSession(selectedSocial.name, cleaned);
  };

  return (
    <div className="relative min-h-screen flex flex-col">
      <TwilightBackdrop />
      <Navbar mode="preview" />

      <main className="relative z-10 flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 pt-12 pb-16">
        <div className="glass-panel rounded-3xl p-6 sm:p-8">
          <div className="text-center mb-7">
            <div className="flex justify-center mb-3">
              <BookclaspLogo size={46} />
            </div>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
              Sign In to Bookclasp Desk
            </h1>
            <p className="text-sm text-slate-300 mt-1.5">
              Connect an EVM wallet or desk identity to label your signed orderbook liquidity receipts.
            </p>
          </div>

          {statusMessage && (
            <div className="mb-5 rounded-xl border border-emerald-400/40 bg-emerald-500/12 px-4 py-3 text-sm text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {/* Wallet Providers */}
          <div className="mb-7">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Browser Wallets
            </h2>
            <div className="space-y-2.5">
              {WALLETS.map((wallet) => (
                <div
                  key={wallet.id}
                  className="glass-card-subtle rounded-2xl px-4 py-3 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => handleWalletConnect(wallet)}
                    className="flex items-center gap-3 text-left flex-1 cursor-pointer group"
                  >
                    <img
                      src={wallet.logo}
                      alt={wallet.name}
                      width={28}
                      height={28}
                      className="w-7 h-7 rounded-lg object-contain bg-white/95 p-1"
                    />
                    <div>
                      <div className="font-semibold text-sm text-white group-hover:text-emerald-300 transition-colors">
                        {wallet.name}
                      </div>
                      <div className="text-xs text-slate-400">
                        Connect browser wallet
                      </div>
                    </div>
                  </button>

                  <a
                    href={wallet.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white transition-colors px-2.5 py-1.5 rounded-lg border border-slate-700/70"
                  >
                    <span>Install</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          </div>

          {/* Social Sign In */}
          <div className="pt-6 border-t border-slate-700/50">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Desk Social Identity
            </h2>
            <div className="grid grid-cols-3 gap-2.5 mb-4">
              {SOCIALS.map((soc) => {
                const active = selectedSocial.id === soc.id;
                return (
                  <button
                    key={soc.id}
                    type="button"
                    onClick={() => setSelectedSocial(soc)}
                    className={`px-3 py-2.5 rounded-xl border flex items-center justify-center gap-2 text-sm font-semibold transition-all cursor-pointer ${
                      active
                        ? "border-emerald-400/60 bg-emerald-500/15 text-white"
                        : "border-slate-700/60 bg-slate-900/60 text-slate-300 hover:text-white"
                    }`}
                  >
                    <img
                      src={soc.logo}
                      alt={soc.name}
                      width={18}
                      height={18}
                      className="w-4 h-4 object-contain brightness-0 invert"
                    />
                    <span>{soc.name}</span>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSocialSubmit} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={handleInput}
                onChange={(e) => setHandleInput(e.target.value)}
                placeholder={selectedSocial.placeholder}
                className="flex-1 rounded-xl bg-slate-950/80 border border-slate-700/80 px-4 py-3 text-sm text-white focus:outline-none focus:border-emerald-400/70"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-sm transition-colors cursor-pointer shrink-0"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Continue</span>
              </button>
            </form>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
