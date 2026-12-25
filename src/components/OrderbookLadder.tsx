"use client";

import React from "react";
import type { TradeSide, VenueOrderbookSnapshot } from "@/lib/types";
import { formatCompactUsd, formatPrice } from "@/lib/simulation";

function VenueLadderCard({
  venue,
  side,
  priceDecimals,
  sizeDecimals,
  levelsConsumed,
}: {
  venue: VenueOrderbookSnapshot;
  side: TradeSide;
  priceDecimals: number;
  sizeDecimals: number;
  levelsConsumed: number;
}) {
  const maxCum = Math.max(
    venue.bids[venue.bids.length - 1]?.cumulativeUsd ?? 1,
    venue.asks[venue.asks.length - 1]?.cumulativeUsd ?? 1,
    1
  );

  return (
    <div className="glass-card-subtle rounded-2xl p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div>
          <h4 className="font-display font-bold text-base text-white">
            {venue.venueLabel} 10 Level Book
          </h4>
          <p className="text-xs text-slate-400">
            {venue.pairLabel} Live Top 10 Bids and Asks
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full text-xs font-mono bg-slate-800/80 border border-slate-700/70 text-slate-200">
          {levelsConsumed} of 10 levels used
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-emerald-300/90 font-semibold pb-2 border-b border-slate-800">
            <span>Bid Price</span>
            <span>Size</span>
            <span>Total USD</span>
          </div>
          <div className="mt-1.5 space-y-1">
            {venue.bids.map((lvl, idx) => {
              const barPct = Math.min(100, (lvl.cumulativeUsd / maxCum) * 100);
              const hit = side === "sell" && idx < levelsConsumed;
              return (
                <div
                  key={`bid${idx}`}
                  className={`relative overflow-hidden rounded-md px-2 py-1 text-xs font-mono flex items-center justify-between ${
                    hit ? "ring-1 ring-amber-400/60" : ""
                  }`}
                >
                  <div
                    className="absolute inset-y-0 right-0 bg-emerald-500/18 pointer-events-none"
                    style={{ width: `${barPct}%` }}
                  />
                  <span className="relative text-emerald-300 font-medium">
                    {formatPrice(lvl.price, priceDecimals)}
                  </span>
                  <span className="relative text-slate-300">
                    {lvl.quantity.toFixed(sizeDecimals)}
                  </span>
                  <span className="relative text-slate-200">
                    {formatCompactUsd(lvl.cumulativeUsd)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-rose-300/90 font-semibold pb-2 border-b border-slate-800">
            <span>Ask Price</span>
            <span>Size</span>
            <span>Total USD</span>
          </div>
          <div className="mt-1.5 space-y-1">
            {venue.asks.map((lvl, idx) => {
              const barPct = Math.min(100, (lvl.cumulativeUsd / maxCum) * 100);
              const hit = side === "buy" && idx < levelsConsumed;
              return (
                <div
                  key={`ask${idx}`}
                  className={`relative overflow-hidden rounded-md px-2 py-1 text-xs font-mono flex items-center justify-between ${
                    hit ? "ring-1 ring-amber-400/60" : ""
                  }`}
                >
                  <div
                    className="absolute inset-y-0 left-0 bg-rose-500/18 pointer-events-none"
                    style={{ width: `${barPct}%` }}
                  />
                  <span className="relative text-rose-300 font-medium">
                    {formatPrice(lvl.price, priceDecimals)}
                  </span>
                  <span className="relative text-slate-300">
                    {lvl.quantity.toFixed(sizeDecimals)}
                  </span>
                  <span className="relative text-slate-200">
                    {formatCompactUsd(lvl.cumulativeUsd)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function OrderbookLadder({
  kraken,
  okx,
  side,
  priceDecimals,
  sizeDecimals,
  krakenLevelsConsumed,
  okxLevelsConsumed,
}: {
  kraken: VenueOrderbookSnapshot;
  okx: VenueOrderbookSnapshot;
  side: TradeSide;
  priceDecimals: number;
  sizeDecimals: number;
  krakenLevelsConsumed: number;
  okxLevelsConsumed: number;
}) {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <VenueLadderCard
        venue={kraken}
        side={side}
        priceDecimals={priceDecimals}
        sizeDecimals={sizeDecimals}
        levelsConsumed={krakenLevelsConsumed}
      />
      <VenueLadderCard
        venue={okx}
        side={side}
        priceDecimals={priceDecimals}
        sizeDecimals={sizeDecimals}
        levelsConsumed={okxLevelsConsumed}
      />
    </div>
  );
}
