"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Layers,
  Loader2,
  Lock,
  Scale,
  ShieldCheck,
  Sliders,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  SUPPORTED_PAIRS,
  computeRoutingVerdict,
  formatCompactUsd,
  formatPrice,
  formatReadableTimestamp,
  formatUsd,
  getPairDefinition,
  simulateOrderExecution,
} from "@/lib/simulation";
import type { PairId, SignedBookclaspReceipt, TradeSide } from "@/lib/types";
import { DepthWallChart } from "./DepthWallChart";
import { OrderbookLadder } from "./OrderbookLadder";

const HERO_WORDS = [
  "Execution Slippage",
  "Orderbook Liquidity",
  "Routing Savings",
  "OTC Fill Fairness",
];

const SIZE_PRESETS = [10000, 50000, 250000, 1000000];

export function ExecutionDesk({
  initialMode,
}: {
  initialMode: "live" | "preview";
}) {
  const [wordIndex, setWordIndex] = useState(0);
  const [pair, setPair] = useState<PairId>("BTC");
  const [side, setSide] = useState<TradeSide>("buy");
  const [orderSizeInput, setOrderSizeInput] = useState("250000");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<SignedBookclaspReceipt | null>(null);
  const [simSizeUsd, setSimSizeUsd] = useState(250000);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setWordIndex((prev) => (prev + 1) % HERO_WORDS.length);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  const parsedInputSize = useMemo(() => {
    const cleaned = Number(orderSizeInput.replace(/[^0-9.]/g, ""));
    return Number.isFinite(cleaned) && cleaned >= 1000 ? cleaned : 50000;
  }, [orderSizeInput]);

  const handleRunAudit = async (overrideSize?: number) => {
    const sizeToUse = overrideSize ?? parsedInputSize;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pair, side, orderSizeUsd: sizeToUse }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        receipt?: SignedBookclaspReceipt;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.receipt) {
        throw new Error(data.error || "Unable to complete dual orderbook attestation.");
      }
      setReceipt(data.receipt);
      setSimSizeUsd(Math.min(1000000, Math.max(5000, Math.round(data.receipt.payload.orderSizeUsd))));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Network request failed while fetching exchange orderbooks."
      );
    } finally {
      setLoading(false);
    }
  };

  // Client side interactive order size simulator on top of the attested 10 level books
  const liveSim = useMemo(() => {
    if (!receipt) return null;
    const { payload } = receipt;
    const kExec = simulateOrderExecution(
      payload.kraken.bids,
      payload.kraken.asks,
      payload.side,
      simSizeUsd
    );
    const oExec = simulateOrderExecution(
      payload.okx.bids,
      payload.okx.asks,
      payload.side,
      simSizeUsd
    );
    const kSnap = { ...payload.kraken, execution: kExec };
    const oSnap = { ...payload.okx, execution: oExec };
    const verdict = computeRoutingVerdict(kSnap, oSnap, payload.side, simSizeUsd);
    return { kraken: kSnap, okx: oSnap, verdict };
  }, [receipt, simSizeUsd]);

  const activePairDef = getPairDefinition(receipt?.payload.pair ?? pair);

  const shareUrl = receipt
    ? `/r/${receipt.payload.id}#p=${receipt.token}`
    : "";

  const handleCopyShareLink = async () => {
    if (!receipt) return;
    const full = window.location.origin + shareUrl;
    try {
      await navigator.clipboard.writeText(full);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadJson = () => {
    if (!receipt) return;
    const blob = new Blob(
      [
        JSON.stringify(
          {
            payload: receipt.payload,
            payloadSha256: receipt.payloadSha256,
            hmacSignature: receipt.hmacSignature,
          },
          null,
          2
        ),
      ],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bookclasp${receipt.payload.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-8">
      {/* Hero Section */}
      <section className="text-center max-w-4xl mx-auto mb-10 sm:mb-12">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 text-emerald-200 text-xs sm:text-sm font-semibold mb-5">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
          <span>Dual Exchange Orderbook Attestation Powered by Primus zkTLS</span>
        </div>

        <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl tracking-tight text-white leading-[1.08]">
          Cryptographically Prove{" "}
          <span
            key={wordIndex}
            className="animate-word-reveal inline-block text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-teal-200 to-sky-300"
          >
            {HERO_WORDS[wordIndex]}
          </span>
        </h1>

        <p className="mt-5 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
          Stop debating screenshots during OTC settlements, DAO treasury swaps, or large spot trades. Bookclasp seals live 10 level Kraken and OKX orderbooks in parallel to prove exact VWAP, slippage, and optimal routing savings.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-xs sm:text-sm text-slate-300">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-card-subtle">
            <Layers className="w-3.5 h-3.5 text-emerald-400" />
            Kraken and OKX Top 10 Depth
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-card-subtle">
            <Scale className="w-3.5 h-3.5 text-sky-400" />
            Level by Level VWAP Matching
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-card-subtle">
            <Lock className="w-3.5 h-3.5 text-amber-400" />
            Tamper Proof Shareable Certificates
          </span>
        </div>
      </section>

      {/* Control Desk */}
      <section className="glass-panel rounded-3xl p-5 sm:p-7 lg:p-8 mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="font-display font-bold text-xl sm:text-2xl text-white">
              Dual Venue Liquidity and Slippage Desk
            </h2>
            <p className="text-sm text-slate-400 mt-0.5">
              Choose a spot pair, order direction, and USD trade size to seal both orderbooks at the same instant.
            </p>
          </div>
          <div className="text-xs font-mono text-slate-400 bg-slate-900/70 border border-slate-700/60 px-3 py-1.5 rounded-full self-start md:self-auto">
            {initialMode === "live"
              ? "Primus ProxyTLS Attestation Ready"
              : "Preview Mode Active (Live Exchange Feeds)"}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
          {/* Step 1: Asset */}
          <div className="lg:col-span-5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
              1. Select Spot Asset
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 gap-2">
              {SUPPORTED_PAIRS.map((item) => {
                const active = pair === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPair(item.id)}
                    className={`px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? "border-emerald-400/70 bg-emerald-500/15 text-white shadow-lg shadow-emerald-950/40"
                        : "border-slate-700/60 bg-slate-900/55 text-slate-300 hover:border-slate-500 hover:text-white"
                    }`}
                  >
                    <div className="font-display font-bold text-sm">{item.symbol}</div>
                    <div className="text-[11px] text-slate-400 truncate">{item.name}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Side */}
          <div className="lg:col-span-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
              2. Execution Side
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSide("buy")}
                className={`px-4 py-3.5 rounded-xl border font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  side === "buy"
                    ? "border-emerald-400/70 bg-emerald-500/20 text-emerald-200"
                    : "border-slate-700/60 bg-slate-900/55 text-slate-300 hover:border-slate-500"
                }`}
              >
                <TrendingUp className="w-4 h-4" />
                <span>Buy Order</span>
              </button>
              <button
                type="button"
                onClick={() => setSide("sell")}
                className={`px-4 py-3.5 rounded-xl border font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  side === "sell"
                    ? "border-rose-400/70 bg-rose-500/20 text-rose-200"
                    : "border-slate-700/60 bg-slate-900/55 text-slate-300 hover:border-slate-500"
                }`}
              >
                <TrendingDown className="w-4 h-4" />
                <span>Sell Order</span>
              </button>
            </div>
          </div>

          {/* Step 3: Order Size */}
          <div className="lg:col-span-4">
            <label
              htmlFor="orderSizeInput"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5"
            >
              3. Order Size (USD)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-slate-400 text-sm">
                $
              </span>
              <input
                id="orderSizeInput"
                type="text"
                inputMode="numeric"
                value={orderSizeInput}
                onChange={(e) => setOrderSizeInput(e.target.value.replace(/[^0-9]/g, ""))}
                placeholder="250000"
                className="w-full pl-8 pr-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700/80 text-white font-mono text-base focus:outline-none focus:border-emerald-400/80"
              />
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {SIZE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setOrderSizeInput(String(preset))}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono border transition-colors cursor-pointer ${
                    parsedInputSize === preset
                      ? "border-sky-400/70 bg-sky-500/20 text-sky-200"
                      : "border-slate-700/60 bg-slate-900/60 text-slate-400 hover:text-white"
                  }`}
                >
                  {formatCompactUsd(preset)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-700/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs sm:text-sm text-slate-400">
            Fetches live 10 level spot books from <span className="text-slate-200 font-medium">Kraken</span> and{" "}
            <span className="text-slate-200 font-medium">OKX</span>, simulates exact VWAP fills, and signs a portable verification receipt.
          </div>
          <button
            type="button"
            onClick={() => handleRunAudit()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-display font-bold text-sm sm:text-base shadow-lg shadow-emerald-900/40 transition-all cursor-pointer shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Sealing Dual Orderbooks...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-5 h-5" />
                <span>Seal Dual Orderbook Proof</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}
      </section>

      {/* Live Proof Output */}
      {receipt && liveSim ? (
        <section className="space-y-6 mb-14">
          {/* Routing Verdict Banner */}
          <div className="glass-panel rounded-3xl p-5 sm:p-7 border border-emerald-400/30">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-2 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-semibold">
                    <Award className="w-3.5 h-3.5" />
                    Best Execution Venue: {liveSim.verdict.bestVenueLabel}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700/70 text-slate-300 text-xs font-mono">
                    Receipt {receipt.payload.id}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-sky-500/15 border border-sky-400/35 text-sky-200 text-xs font-semibold">
                    {liveSim.verdict.healthGrade}
                  </span>
                </div>

                <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                  {receipt.payload.pairName} ({receipt.payload.pair}){" "}
                  {receipt.payload.side === "buy" ? "Buy" : "Sell"} Execution Proof
                </h3>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  {liveSim.verdict.summary}
                </p>
                <p className="text-xs text-slate-400 font-mono">
                  Attested {formatReadableTimestamp(receipt.payload.issuedAt)}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 shrink-0">
                <div className="glass-card-subtle rounded-2xl p-4 text-center">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    Routing Savings
                  </div>
                  <div className="font-display font-extrabold text-2xl text-emerald-300 mt-1">
                    {formatUsd(liveSim.verdict.usdSaved, 2)}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    vs {liveSim.verdict.altVenueLabel}
                  </div>
                </div>

                <div className="glass-card-subtle rounded-2xl p-4 text-center">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    Liquidity Score
                  </div>
                  <div className="font-display font-extrabold text-2xl text-sky-300 mt-1">
                    {liveSim.verdict.liquidityHealthScore} / 100
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Dual Book Health
                  </div>
                </div>

                <div className="glass-card-subtle rounded-2xl p-4 text-center col-span-2 sm:col-span-1">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    VWAP Gap
                  </div>
                  <div className="font-display font-extrabold text-2xl text-amber-300 mt-1">
                    {formatPrice(liveSim.verdict.vwapGapUsd, activePairDef.priceDecimals)}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Per {receipt.payload.pair} Unit
                  </div>
                </div>
              </div>
            </div>

            {/* Action Bar */}
            <div className="mt-6 pt-5 border-t border-slate-700/40 flex flex-wrap items-center gap-3">
              <Link
                href={shareUrl}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-slate-950 font-semibold text-sm hover:bg-slate-200 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Open Shareable Certificate</span>
              </Link>
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-600/70 bg-slate-900/70 hover:bg-slate-800 text-slate-200 font-semibold text-sm transition-colors cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Certificate Link Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy Certificate Link</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-600/70 bg-slate-900/70 hover:bg-slate-800 text-slate-200 font-semibold text-sm transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Signed JSON</span>
              </button>
              <Link
                href="/verify"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-400/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-200 font-semibold text-sm transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Open Tamper Verifier</span>
              </Link>
            </div>
          </div>

          {/* Interactive Order Size Slippage Simulator */}
          <div className="glass-panel rounded-3xl p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center">
                  <Sliders className="w-4 h-4 text-amber-300" />
                </div>
                <div>
                  <h4 className="font-display font-bold text-lg text-white">
                    Live Order Size Slippage Simulator
                  </h4>
                  <p className="text-xs text-slate-400">
                    Drag to stress test Kraken versus OKX execution across the exact attested 10 level orderbooks.
                  </p>
                </div>
              </div>
              <div className="font-mono font-bold text-xl text-amber-300 bg-slate-900/80 border border-slate-700/70 px-4 py-1.5 rounded-xl self-start sm:self-auto">
                {formatUsd(simSizeUsd, 0)}
              </div>
            </div>

            <input
              type="range"
              min={5000}
              max={1000000}
              step={5000}
              value={simSizeUsd}
              onChange={(e) => setSimSizeUsd(Number(e.target.value))}
              aria-label="Simulated Order Size in USD"
              className="w-full bookclasp-slider"
            />

            <div className="flex items-center justify-between text-xs font-mono text-slate-400 mt-2">
              <span>$5,000</span>
              <span>$250,000</span>
              <span>$500,000</span>
              <span>$750,000</span>
              <span>$1,000,000</span>
            </div>
          </div>

          {/* Side by Side Venue Execution Comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[liveSim.kraken, liveSim.okx].map((venue) => {
              const isWinner = liveSim.verdict.bestVenue === venue.venue;
              return (
                <div
                  key={venue.venue}
                  className={`glass-panel rounded-3xl p-5 sm:p-6 border ${
                    isWinner ? "border-emerald-400/50" : "border-slate-700/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-display font-bold text-xl text-white">
                          {venue.venueLabel}
                        </h4>
                        <span className="text-xs font-mono text-slate-400">
                          {venue.pairLabel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Mid {formatPrice(venue.midPrice, activePairDef.priceDecimals)} and Spread {venue.spreadBps.toFixed(2)} bps
                      </p>
                    </div>
                    {isWinner && (
                      <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-semibold">
                        Optimal Fill
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="glass-card-subtle rounded-xl p-3.5">
                      <div className="text-[11px] text-slate-400 uppercase font-semibold">
                        Execution VWAP
                      </div>
                      <div className="font-mono font-semibold text-lg text-white mt-1">
                        {formatPrice(venue.execution.executionVwap, activePairDef.priceDecimals)}
                      </div>
                    </div>

                    <div className="glass-card-subtle rounded-xl p-3.5">
                      <div className="text-[11px] text-slate-400 uppercase font-semibold">
                        Price Impact
                      </div>
                      <div className="font-mono font-semibold text-lg text-amber-300 mt-1">
                        {venue.execution.slippageBps.toFixed(2)} bps
                      </div>
                    </div>

                    <div className="glass-card-subtle rounded-xl p-3.5">
                      <div className="text-[11px] text-slate-400 uppercase font-semibold">
                        Top 10 Fill Coverage
                      </div>
                      <div className="font-mono font-semibold text-lg text-emerald-300 mt-1">
                        {venue.execution.fillCoveragePct.toFixed(1)}%
                      </div>
                    </div>

                    <div className="glass-card-subtle rounded-xl p-3.5">
                      <div className="text-[11px] text-slate-400 uppercase font-semibold">
                        Estimated Slippage Cost
                      </div>
                      <div className="font-mono font-semibold text-lg text-sky-300 mt-1">
                        {formatUsd(venue.execution.estimatedCostUsd, 2)}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Dual Exchange Depth Wall SVG Chart */}
          <DepthWallChart
            kraken={liveSim.kraken}
            okx={liveSim.okx}
            priceDecimals={activePairDef.priceDecimals}
            orderSizeUsd={simSizeUsd}
          />

          {/* Side by Side 10 Level Orderbook Ladders */}
          <OrderbookLadder
            kraken={liveSim.kraken}
            okx={liveSim.okx}
            side={receipt.payload.side}
            priceDecimals={activePairDef.priceDecimals}
            sizeDecimals={activePairDef.sizeDecimals}
            krakenLevelsConsumed={liveSim.kraken.execution.levelsConsumed}
            okxLevelsConsumed={liveSim.okx.execution.levelsConsumed}
          />
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-14">
          <div className="glass-card-subtle rounded-2xl p-5">
            <div className="text-xs font-mono text-emerald-300 uppercase tracking-wider mb-2">
              Step 01
            </div>
            <h3 className="font-display font-bold text-lg text-white">
              Parallel Exchange Capture
            </h3>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Bookclasp queries Kraken and OKX 10 level spot depth endpoints simultaneously so both venues reflect the exact same market second.
            </p>
          </div>
          <div className="glass-card-subtle rounded-2xl p-5">
            <div className="text-xs font-mono text-sky-300 uppercase tracking-wider mb-2">
              Step 02
            </div>
            <h3 className="font-display font-bold text-lg text-white">
              Deterministic VWAP Matching
            </h3>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Your USD trade size walks down each orderbook level by level to calculate real execution VWAP, slippage in bps, fill coverage, and routing savings.
            </p>
          </div>
          <div className="glass-card-subtle rounded-2xl p-5">
            <div className="text-xs font-mono text-amber-300 uppercase tracking-wider mb-2">
              Step 03
            </div>
            <h3 className="font-display font-bold text-lg text-white">
              Portable Cryptographic Proof
            </h3>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Every audit produces a signed receipt URL and JSON bundle that counterparties, auditors, or DAOs can independently verify for tampering.
            </p>
          </div>
        </section>
      )}

      {/* How Bookclasp Works and Primus Architecture */}
      <section id="architecture" className="glass-panel rounded-3xl p-6 sm:p-8 lg:p-10">
        <div className="max-w-3xl mb-8">
          <span className="text-xs font-mono uppercase tracking-widest text-emerald-300">
            Architecture and Primus zkTLS Standards
          </span>
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-white mt-2">
            Why Verifiable Dual Orderbook Liquidity Matters
          </h2>
          <p className="text-sm sm:text-base text-slate-300 mt-3 leading-relaxed">
            A single spot ticker price never tells the whole story for real capital. When an OTC desk fills a $250,000 order or a DAO treasury rebalances stablecoins, true execution quality depends on orderbook depth across multiple exchanges. Bookclasp replaces editable screenshots with cryptographically attested orderbook proofs.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="glass-card-subtle rounded-2xl p-5">
            <h3 className="font-display font-bold text-base text-white">
              Compact TLS 1.2 Attestation Payloads
            </h3>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Both Kraken and OKX 10 level depth responses stay under 850 bytes over clean HTTPS, making them ideal for fast Primus ProxyTLS attestation without payload truncation.
            </p>
          </div>

          <div className="glass-card-subtle rounded-2xl p-5">
            <h3 className="font-display font-bold text-base text-white">
              Zero Trust Counterparty Audits
            </h3>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Every receipt seals the canonical JSON payload with a SHA256 digest, HMAC signature, and Primus attestor proofs in live mode so altering even one cent breaks verification.
            </p>
          </div>

          <div className="glass-card-subtle rounded-2xl p-5">
            <h3 className="font-display font-bold text-base text-white">
              Interactive Stress Testing
            </h3>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Once both 10 level books are captured, traders can slide order sizes from $5,000 to $1,000,000 to visualize exact fill walls and venue savings in real time.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
