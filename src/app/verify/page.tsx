"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileJson,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { TwilightBackdrop } from "@/components/TwilightBackdrop";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import type { SignedBookclaspReceipt } from "@/lib/types";

interface VerifyResult {
  valid: boolean;
  reason: string;
  checks: {
    structureValid: boolean;
    digestMatch: boolean;
    hmacValid: boolean;
    primusChecks: { source: string; mode: string; verified: boolean }[];
  };
}

export default function VerifyPage() {
  const [jsonInput, setJsonInput] = useState("");
  const [loadingSample, setLoadingSample] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tamperedNotice, setTamperedNotice] = useState(false);

  const runVerification = async (rawText: string) => {
    setVerifying(true);
    setError(null);
    try {
      const parsed = JSON.parse(rawText);
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      const data = (await res.json()) as VerifyResult & { ok?: boolean; error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Verification request failed.");
      }
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(
        err instanceof Error
          ? err.message
          : "Invalid JSON format. Paste a complete Bookclasp receipt JSON."
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleLoadSample = async () => {
    setLoadingSample(true);
    setError(null);
    setTamperedNotice(false);
    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pair: "BTC", side: "buy", orderSizeUsd: 100000 }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        receipt?: SignedBookclaspReceipt;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.receipt) {
        throw new Error(data.error || "Could not generate a live sample proof.");
      }
      const bundle = {
        payload: data.receipt.payload,
        payloadSha256: data.receipt.payloadSha256,
        hmacSignature: data.receipt.hmacSignature,
      };
      const formatted = JSON.stringify(bundle, null, 2);
      setJsonInput(formatted);
      await runVerification(formatted);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load sample proof.");
    } finally {
      setLoadingSample(false);
    }
  };

  const handleTamperDemo = async () => {
    if (!jsonInput.trim()) {
      setError("Load a live sample proof first, then test tampering a single field.");
      return;
    }
    try {
      const parsed = JSON.parse(jsonInput);
      if (parsed?.payload?.verdict) {
        parsed.payload.verdict.usdSaved = Number(parsed.payload.verdict.usdSaved || 0) + 250;
      } else if (parsed?.payload) {
        parsed.payload.orderSizeUsd = Number(parsed.payload.orderSizeUsd || 0) + 1;
      }
      const modified = JSON.stringify(parsed, null, 2);
      setJsonInput(modified);
      setTamperedNotice(true);
      await runVerification(modified);
    } catch {
      setError("Could not parse the current JSON to run the tamper demonstration.");
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col">
      <TwilightBackdrop />
      <Navbar mode="preview" />

      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-emerald-400/30 bg-emerald-500/10 text-emerald-200 text-xs font-semibold mb-3">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Independent Receipt Integrity Auditor</span>
          </div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white">
            Tamper Proof Orderbook Verifier
          </h1>
          <p className="text-sm sm:text-base text-slate-300 mt-2 leading-relaxed">
            Paste any signed Bookclasp receipt JSON below to recompute its canonical SHA256 digest, validate the HMAC signature, and detect even a single altered digit.
          </p>
        </div>

        <div className="glass-panel rounded-3xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <FileJson className="w-4 h-4 text-emerald-400" />
              <span>Signed Receipt JSON Bundle</span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleLoadSample}
                disabled={loadingSample}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                {loadingSample ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>Load Live Sample Proof</span>
              </button>

              <button
                type="button"
                onClick={handleTamperDemo}
                disabled={verifying || !jsonInput.trim()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 disabled:opacity-50 border border-rose-400/40 text-rose-200 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Tamper 1 Field Demo</span>
              </button>
            </div>
          </div>

          <textarea
            rows={12}
            value={jsonInput}
            onChange={(e) => {
              setJsonInput(e.target.value);
              setTamperedNotice(false);
            }}
            placeholder="Paste a Bookclasp signed receipt JSON bundle here, or click Load Live Sample Proof above."
            className="w-full rounded-2xl bg-slate-950/85 border border-slate-700/80 p-4 font-mono text-xs text-slate-200 focus:outline-none focus:border-emerald-400/70"
          />

          <div className="flex items-center justify-between gap-4">
            <div className="text-xs text-slate-400">
              {tamperedNotice
                ? "Simulated tamper applied: routing savings increased by $250 without re signing."
                : "Verification runs server side using constant time cryptographic comparison."}
            </div>
            <button
              type="button"
              onClick={() => runVerification(jsonInput)}
              disabled={verifying || !jsonInput.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-display font-bold text-sm transition-colors cursor-pointer shrink-0"
            >
              {verifying ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Verify Proof JSON</span>
                </>
              )}
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
              {error}
            </div>
          )}

          {result && (
            <div
              className={`rounded-2xl p-5 border ${
                result.valid
                  ? "border-emerald-400/45 bg-emerald-500/12"
                  : "border-rose-400/50 bg-rose-500/15"
              }`}
            >
              <div className="flex items-start gap-3">
                {result.valid ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <h2 className="font-display font-bold text-lg text-white">
                    {result.valid
                      ? "Proof Authentic: Zero Tampering Detected"
                      : "Proof Rejected: Tampering Detected"}
                  </h2>
                  <p className="text-sm text-slate-200">{result.reason}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                <div className="glass-card-subtle rounded-xl p-3">
                  <div className="text-[11px] uppercase text-slate-400 font-semibold">
                    Receipt Structure
                  </div>
                  <div
                    className={`font-mono text-sm font-semibold mt-1 ${
                      result.checks.structureValid ? "text-emerald-300" : "text-rose-300"
                    }`}
                  >
                    {result.checks.structureValid ? "Passed" : "Failed"}
                  </div>
                </div>

                <div className="glass-card-subtle rounded-xl p-3">
                  <div className="text-[11px] uppercase text-slate-400 font-semibold">
                    SHA256 Payload Digest
                  </div>
                  <div
                    className={`font-mono text-sm font-semibold mt-1 ${
                      result.checks.digestMatch ? "text-emerald-300" : "text-rose-300"
                    }`}
                  >
                    {result.checks.digestMatch ? "Exact Match" : "Mismatch"}
                  </div>
                </div>

                <div className="glass-card-subtle rounded-xl p-3">
                  <div className="text-[11px] uppercase text-slate-400 font-semibold">
                    HMAC Signature Seal
                  </div>
                  <div
                    className={`font-mono text-sm font-semibold mt-1 ${
                      result.checks.hmacValid ? "text-emerald-300" : "text-rose-300"
                    }`}
                  >
                    {result.checks.hmacValid ? "Valid Seal" : "Invalid Seal"}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
