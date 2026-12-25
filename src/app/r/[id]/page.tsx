"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Copy,
  Download,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { BookclaspLogo } from "@/components/BookclaspLogo";
import { TwilightBackdrop } from "@/components/TwilightBackdrop";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { DepthWallChart } from "@/components/DepthWallChart";
import {
  formatCompactUsd,
  formatPrice,
  formatReadableTimestamp,
  formatUsd,
  getPairDefinition,
} from "@/lib/simulation";
import type { BookclaspReceiptPayload } from "@/lib/types";

interface DecodedReceipt {
  payload: BookclaspReceiptPayload;
  payloadSha256: string;
  hmacSignature: string;
}

interface VerifyResponse {
  ok: boolean;
  valid: boolean;
  reason: string;
  checks: {
    structureValid: boolean;
    digestMatch: boolean;
    hmacValid: boolean;
    primusChecks: { source: string; mode: string; verified: boolean }[];
  };
}

function decodeBase64UrlJson(token: string): DecodedReceipt | null {
  try {
    const base64 = token.replace(/-/g, "+").replace(/_/g, "/");
    const pad = base64.length % 4 === 0 ? "" : "=".repeat(4 - (base64.length % 4));
    const binary = atob(base64 + pad);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const jsonText = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(jsonText) as DecodedReceipt;
    if (!parsed?.payload || !parsed?.payloadSha256 || !parsed?.hmacSignature) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export default function ReceiptPage() {
  const params = useParams<{ id: string }>();
  const [receipt, setReceipt] = useState<DecodedReceipt | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(true);
  const [verifyResult, setVerifyResult] = useState<VerifyResponse | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const hash = window.location.hash || "";
    const match = hash.match(/p=([^&]+)/);
    if (!match?.[1]) {
      setParseError("No signed receipt token was found in this certificate link.");
      setVerifying(false);
      return;
    }
    const decoded = decodeBase64UrlJson(match[1]);
    if (!decoded) {
      setParseError("The certificate payload could not be decoded.");
      setVerifying(false);
      return;
    }
    setReceipt(decoded);

    fetch("/api/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(decoded),
    })
      .then((res) => res.json())
      .then((data: VerifyResponse) => {
        setVerifyResult(data);
      })
      .catch(() => {
        setVerifyResult({
          ok: false,
          valid: false,
          reason: "Unable to reach the verification service.",
          checks: {
            structureValid: false,
            digestMatch: false,
            hmacValid: false,
            primusChecks: [],
          },
        });
      })
      .finally(() => setVerifying(false));
  }, []);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  const handleDownload = () => {
    if (!receipt) return;
    const blob = new Blob([JSON.stringify(receipt, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bookclasp${receipt.payload.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const mode = receipt?.payload.mode ?? "preview";
  const pairDef = getPairDefinition(receipt?.payload.pair ?? "BTC");

  return (
    <div className="relative min-h-screen flex flex-col">
      <TwilightBackdrop />
      <Navbar mode={mode} />

      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12">
        <div className="mb-6 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Execution Desk</span>
          </Link>
          <span className="text-xs font-mono text-slate-400">
            Certificate {params?.id || "Proof"}
          </span>
        </div>

        {parseError ? (
          <div className="glass-panel rounded-3xl p-8 text-center">
            <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto mb-3" />
            <h1 className="font-display font-bold text-2xl text-white">
              Certificate Payload Missing
            </h1>
            <p className="text-sm text-slate-300 mt-2 max-w-md mx-auto">
              {parseError}
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm"
            >
              Create a New Orderbook Proof
            </Link>
          </div>
        ) : !receipt ? (
          <div className="glass-panel rounded-3xl p-10 flex items-center justify-center gap-3 text-slate-300">
            <Loader2 className="w-5 h-5 animate-spin text-emerald-400" />
            <span>Decoding Signed Liquidity Certificate...</span>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Certificate Header */}
            <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-emerald-400/35">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-700/50">
                <div className="flex items-center gap-3">
                  <BookclaspLogo size={42} />
                  <div>
                    <div className="text-xs uppercase tracking-widest text-emerald-300 font-semibold">
                      Signed Execution Liquidity Certificate
                    </div>
                    <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                      {receipt.payload.pairName} ({receipt.payload.pair}){" "}
                      {formatUsd(receipt.payload.orderSizeUsd, 0)}{" "}
                      {receipt.payload.side === "buy" ? "Buy" : "Sell"}
                    </h1>
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <div className="text-xs font-mono text-slate-400">
                    Receipt ID {receipt.payload.id}
                  </div>
                  <div className="text-xs font-mono text-slate-300 mt-1">
                    {formatReadableTimestamp(receipt.payload.issuedAt)}
                  </div>
                </div>
              </div>

              {/* Cryptographic Verification Status */}
              <div
                className={`mt-6 rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  verifying
                    ? "border-slate-700 bg-slate-900/60"
                    : verifyResult?.valid
                      ? "border-emerald-400/40 bg-emerald-500/12"
                      : "border-rose-400/45 bg-rose-500/15"
                }`}
              >
                <div className="flex items-center gap-3">
                  {verifying ? (
                    <Loader2 className="w-5 h-5 animate-spin text-sky-300 shrink-0" />
                  ) : verifyResult?.valid ? (
                    <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-6 h-6 text-rose-400 shrink-0" />
                  )}
                  <div>
                    <div className="font-display font-bold text-sm sm:text-base text-white">
                      {verifying
                        ? "Verifying Cryptographic Signature..."
                        : verifyResult?.valid
                          ? "Authentic Unmodified Liquidity Proof"
                          : "Verification Failed or Payload Tampered"}
                    </div>
                    <div className="text-xs text-slate-300">
                      {verifyResult?.reason || "Checking canonical SHA256 digest and HMAC seal."}
                    </div>
                  </div>
                </div>

                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-950/70 border border-slate-700/70 text-slate-200 self-start sm:self-auto">
                  {receipt.payload.mode === "live" ? "Live Primus Attestation" : "Preview Mode Seal"}
                </span>
              </div>

              {/* Summary Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
                <div className="glass-card-subtle rounded-2xl p-4">
                  <div className="flex items-center gap-1.5 text-xs text-emerald-300 font-semibold">
                    <Award className="w-4 h-4" />
                    <span>Best Execution Venue</span>
                  </div>
                  <div className="font-display font-extrabold text-2xl text-white mt-1.5">
                    {receipt.payload.verdict.bestVenueLabel}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Saves {formatUsd(receipt.payload.verdict.usdSaved, 2)} vs {receipt.payload.verdict.altVenueLabel}
                  </div>
                </div>

                <div className="glass-card-subtle rounded-2xl p-4">
                  <div className="text-xs text-sky-300 font-semibold">
                    Liquidity Health Score
                  </div>
                  <div className="font-display font-extrabold text-2xl text-white mt-1.5">
                    {receipt.payload.verdict.liquidityHealthScore} / 100
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {receipt.payload.verdict.healthGrade}
                  </div>
                </div>

                <div className="glass-card-subtle rounded-2xl p-4">
                  <div className="text-xs text-amber-300 font-semibold">
                    Combined Top 10 Depth
                  </div>
                  <div className="font-display font-extrabold text-2xl text-white mt-1.5">
                    {formatCompactUsd(
                      receipt.payload.kraken.totalBidLiquidityUsd +
                        receipt.payload.kraken.totalAskLiquidityUsd +
                        receipt.payload.okx.totalBidLiquidityUsd +
                        receipt.payload.okx.totalAskLiquidityUsd
                    )}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Kraken and OKX Attested Books
                  </div>
                </div>
              </div>

              {/* Venue Table */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                {[receipt.payload.kraken, receipt.payload.okx].map((venue) => (
                  <div key={venue.venue} className="glass-card-subtle rounded-2xl p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-display font-bold text-lg text-white">
                        {venue.venueLabel}
                      </span>
                      <span className="text-xs font-mono text-slate-400">
                        {venue.pairLabel}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-400">Execution VWAP</span>
                      <span className="font-mono text-white">
                        {formatPrice(venue.execution.executionVwap, pairDef.priceDecimals)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-400">Price Impact</span>
                      <span className="font-mono text-amber-300">
                        {venue.execution.slippageBps.toFixed(2)} bps
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-400">Fill Coverage</span>
                      <span className="font-mono text-emerald-300">
                        {venue.execution.fillCoveragePct.toFixed(1)}%
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-400">Spread</span>
                      <span className="font-mono text-slate-200">
                        {venue.spreadBps.toFixed(2)} bps
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Actions */}
              <div className="mt-6 pt-5 border-t border-slate-700/50 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-slate-950 font-semibold text-sm hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Link Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Share Link</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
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
                  <span>Test in Tamper Verifier</span>
                </Link>
              </div>
            </div>

            {/* Depth Wall Chart */}
            <DepthWallChart
              kraken={receipt.payload.kraken}
              okx={receipt.payload.okx}
              priceDecimals={pairDef.priceDecimals}
              orderSizeUsd={receipt.payload.orderSizeUsd}
            />

            {/* Cryptographic Provenance */}
            <div className="glass-panel rounded-3xl p-6 space-y-4">
              <h2 className="font-display font-bold text-lg text-white">
                Cryptographic Provenance and Source Digests
              </h2>
              <div className="grid grid-cols-1 gap-3 text-xs font-mono">
                <div className="glass-card-subtle rounded-xl p-3.5 break-all">
                  <div className="text-slate-400 uppercase mb-1">Payload SHA256 Digest</div>
                  <div className="text-emerald-300">{receipt.payloadSha256}</div>
                </div>
                <div className="glass-card-subtle rounded-xl p-3.5 break-all">
                  <div className="text-slate-400 uppercase mb-1">Receipt HMAC Signature</div>
                  <div className="text-sky-300">{receipt.hmacSignature}</div>
                </div>
                {receipt.payload.sources.map((src) => (
                  <div key={src.source} className="glass-card-subtle rounded-xl p-3.5 break-all">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-white font-semibold">{src.sourceLabel}</span>
                      <span className="text-slate-400">HTTP {src.httpStatus}</span>
                    </div>
                    <div className="text-slate-400">
                      Response SHA256: <span className="text-slate-200">{src.responseSha256}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
