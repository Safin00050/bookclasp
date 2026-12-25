"use client";

import React from "react";
import type { VenueOrderbookSnapshot } from "@/lib/types";
import { formatCompactUsd, formatPrice } from "@/lib/simulation";

function SingleVenueDepthSvg({
  venue,
  priceDecimals,
  orderSizeUsd,
}: {
  venue: VenueOrderbookSnapshot;
  priceDecimals: number;
  orderSizeUsd: number;
}) {
  const width = 460;
  const height = 190;
  const padX = 16;
  const padTop = 18;
  const padBottom = 30;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;
  const midX = padX + plotW / 2;

  const bids = venue.bids;
  const asks = venue.asks;
  const maxCum = Math.max(
    bids[bids.length - 1]?.cumulativeUsd ?? 1,
    asks[asks.length - 1]?.cumulativeUsd ?? 1,
    1
  );

  // Bid points go from center (best bid) toward left edge (deepest bid)
  const bidPoints: { x: number; y: number }[] = [];
  bids.forEach((lvl, idx) => {
    const frac = (idx + 1) / Math.max(bids.length, 1);
    const x = midX - 6 - frac * (plotW / 2 - 10);
    const y = padTop + plotH - (lvl.cumulativeUsd / maxCum) * plotH;
    bidPoints.push({ x, y });
  });

  // Ask points go from center (best ask) toward right edge (deepest ask)
  const askPoints: { x: number; y: number }[] = [];
  asks.forEach((lvl, idx) => {
    const frac = (idx + 1) / Math.max(asks.length, 1);
    const x = midX + 6 + frac * (plotW / 2 - 10);
    const y = padTop + plotH - (lvl.cumulativeUsd / maxCum) * plotH;
    askPoints.push({ x, y });
  });

  const baseY = padTop + plotH;

  const bidLinePath =
    bidPoints.length > 0
      ? bidPoints.map((pt, i) => (i === 0 ? `M ${pt.x} ${pt.y}` : `H ${pt.x} V ${pt.y}`)).join(" ")
      : "";
  const bidAreaPath =
    bidPoints.length > 0
      ? `M ${bidPoints[0].x} ${baseY} L ${bidPoints[0].x} ${bidPoints[0].y} ` +
        bidPoints
          .slice(1)
          .map((pt) => `H ${pt.x} V ${pt.y}`)
          .join(" ") +
        ` L ${bidPoints[bidPoints.length - 1].x} ${baseY} Z`
      : "";

  const askLinePath =
    askPoints.length > 0
      ? askPoints.map((pt, i) => (i === 0 ? `M ${pt.x} ${pt.y}` : `H ${pt.x} V ${pt.y}`)).join(" ")
      : "";
  const askAreaPath =
    askPoints.length > 0
      ? `M ${askPoints[0].x} ${baseY} L ${askPoints[0].x} ${askPoints[0].y} ` +
        askPoints
          .slice(1)
          .map((pt) => `H ${pt.x} V ${pt.y}`)
          .join(" ") +
        ` L ${askPoints[askPoints.length - 1].x} ${baseY} Z`
      : "";

  const orderLineY =
    orderSizeUsd <= maxCum
      ? padTop + plotH - (orderSizeUsd / maxCum) * plotH
      : null;

  return (
    <div className="glass-card-subtle rounded-2xl p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div>
          <h4 className="font-display font-bold text-base text-white">
            {venue.venueLabel} Depth Wall
          </h4>
          <p className="text-xs text-slate-400">
            {venue.pairLabel} Top 10 Cumulative Liquidity
          </p>
        </div>
        <div className="text-right">
          <div className="text-xs font-mono text-emerald-300">
            Spread {venue.spreadBps.toFixed(2)} bps
          </div>
          <div className="text-[11px] text-slate-400">
            {venue.imbalanceSide}
          </div>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto"
        role="img"
        aria-label={`${venue.venueLabel} Cumulative Orderbook Depth Chart`}
      >
        <defs>
          <linearGradient id={`bidFill${venue.venue}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0.03" />
          </linearGradient>
          <linearGradient id={`askFill${venue.venue}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#F43F5E" stopOpacity="0.03" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = padTop + plotH - ratio * plotH;
          return (
            <g key={ratio}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="rgba(148,163,184,0.12)"
                strokeWidth="1"
              />
              <text
                x={padX + 2}
                y={y - 3}
                fill="rgba(148,163,184,0.75)"
                fontSize="9.5"
                fontFamily="var(--font-mono)"
              >
                {formatCompactUsd(maxCum * ratio)}
              </text>
            </g>
          );
        })}

        <line
          x1={midX}
          y1={padTop}
          x2={midX}
          y2={baseY}
          stroke="rgba(148,163,184,0.35)"
          strokeDasharray="3 3"
          strokeWidth="1"
        />

        {orderLineY !== null && (
          <g>
            <line
              x1={padX}
              y1={orderLineY}
              x2={width - padX}
              y2={orderLineY}
              stroke="#F59E0B"
              strokeDasharray="4 3"
              strokeWidth="1.25"
            />
            <text
              x={width - padX - 4}
              y={Math.max(padTop + 10, orderLineY - 4)}
              textAnchor="end"
              fill="#FBBF24"
              fontSize="9.5"
              fontFamily="var(--font-mono)"
            >
              Order {formatCompactUsd(orderSizeUsd)}
            </text>
          </g>
        )}

        {bidAreaPath && <path d={bidAreaPath} fill={`url(#bidFill${venue.venue})`} />}
        {bidLinePath && (
          <path d={bidLinePath} fill="none" stroke="#10B981" strokeWidth="2" />
        )}

        {askAreaPath && <path d={askAreaPath} fill={`url(#askFill${venue.venue})`} />}
        {askLinePath && (
          <path d={askLinePath} fill="none" stroke="#F43F5E" strokeWidth="2" />
        )}

        <text
          x={padX}
          y={height - 8}
          fill="#6EE7B7"
          fontSize="10"
          fontFamily="var(--font-mono)"
        >
          Bid Wall {formatCompactUsd(venue.totalBidLiquidityUsd)}
        </text>
        <text
          x={midX}
          y={height - 8}
          textAnchor="middle"
          fill="#E2E8F0"
          fontSize="10"
          fontFamily="var(--font-mono)"
        >
          Mid {formatPrice(venue.midPrice, priceDecimals)}
        </text>
        <text
          x={width - padX}
          y={height - 8}
          textAnchor="end"
          fill="#FDA4AF"
          fontSize="10"
          fontFamily="var(--font-mono)"
        >
          Ask Wall {formatCompactUsd(venue.totalAskLiquidityUsd)}
        </text>
      </svg>
    </div>
  );
}

export function DepthWallChart({
  kraken,
  okx,
  priceDecimals,
  orderSizeUsd,
}: {
  kraken: VenueOrderbookSnapshot;
  okx: VenueOrderbookSnapshot;
  priceDecimals: number;
  orderSizeUsd: number;
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <SingleVenueDepthSvg
        venue={kraken}
        priceDecimals={priceDecimals}
        orderSizeUsd={orderSizeUsd}
      />
      <SingleVenueDepthSvg
        venue={okx}
        priceDecimals={priceDecimals}
        orderSizeUsd={orderSizeUsd}
      />
    </div>
  );
}
