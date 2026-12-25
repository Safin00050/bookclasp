import React from "react";

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-slate-800/80 bg-[#080E1D]/90 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <img
            src="/brand/primus-logo.svg"
            alt="Primus Labs"
            width={118}
            height={28}
            className="h-7 w-auto opacity-95"
          />
          <span className="text-xs text-slate-400">
            Dual Exchange Orderbook Liquidity Proofs
          </span>
        </div>

        <div className="flex items-center gap-3">
          <a
            href="https://medium.com/@primuslabs"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Primus Labs Medium"
            className="w-10 h-10 rounded-full border border-slate-700/70 bg-slate-900/70 hover:border-emerald-400/50 hover:bg-slate-800/80 flex items-center justify-center transition-colors"
          >
            <img
              src="/social/medium.svg"
              alt="Medium"
              width={18}
              height={18}
              className="w-4 h-4 brightness-0 invert opacity-85"
            />
          </a>
          <a
            href="https://discord.com/invite/pdrNxRrApX"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Primus Labs Discord"
            className="w-10 h-10 rounded-full border border-slate-700/70 bg-slate-900/70 hover:border-emerald-400/50 hover:bg-slate-800/80 flex items-center justify-center transition-colors"
          >
            <img
              src="/social/discord.svg"
              alt="Discord"
              width={18}
              height={18}
              className="w-4 h-4 brightness-0 invert opacity-85"
            />
          </a>
          <a
            href="https://x.com/primus_labs"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Primus Labs X"
            className="w-10 h-10 rounded-full border border-slate-700/70 bg-slate-900/70 hover:border-emerald-400/50 hover:bg-slate-800/80 flex items-center justify-center transition-colors"
          >
            <img
              src="/social/x.svg"
              alt="X"
              width={18}
              height={18}
              className="w-4 h-4 brightness-0 invert opacity-85"
            />
          </a>
        </div>
      </div>
    </footer>
  );
}
