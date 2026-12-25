import type {
  BookLevel,
  ExecutionMetrics,
  PairDefinition,
  RoutingVerdict,
  TradeSide,
  VenueId,
  VenueOrderbookSnapshot,
} from "./types";

export const SUPPORTED_PAIRS: PairDefinition[] = [
  { id: "BTC", name: "Bitcoin", symbol: "BTC", krakenPair: "XXBTZUSD", okxInstId: "BTC-USDT", displayPair: "BTC / USD", priceDecimals: 2, sizeDecimals: 4 },
  { id: "ETH", name: "Ethereum", symbol: "ETH", krakenPair: "XETHZUSD", okxInstId: "ETH-USDT", displayPair: "ETH / USD", priceDecimals: 2, sizeDecimals: 3 },
  { id: "SOL", name: "Solana", symbol: "SOL", krakenPair: "SOLUSD", okxInstId: "SOL-USDT", displayPair: "SOL / USD", priceDecimals: 2, sizeDecimals: 2 },
  { id: "XRP", name: "XRP", symbol: "XRP", krakenPair: "XXRPZUSD", okxInstId: "XRP-USDT", displayPair: "XRP / USD", priceDecimals: 4, sizeDecimals: 1 },
  { id: "DOGE", name: "Dogecoin", symbol: "DOGE", krakenPair: "XDGUSD", okxInstId: "DOGE-USDT", displayPair: "DOGE / USD", priceDecimals: 5, sizeDecimals: 0 },
  { id: "LINK", name: "Chainlink", symbol: "LINK", krakenPair: "LINKUSD", okxInstId: "LINK-USDT", displayPair: "LINK / USD", priceDecimals: 3, sizeDecimals: 2 },
];

export function getPairDefinition(id: string): PairDefinition {
  const found = SUPPORTED_PAIRS.find((p) => p.id === id.toUpperCase());
  return found ?? SUPPORTED_PAIRS[0];
}

export function buildBookLevels(rawLevels: [string, string, ...unknown[]][]): BookLevel[] {
  let cumulativeUsd = 0;
  return rawLevels.slice(0, 10).map((entry) => {
    const price = Number(entry[0]);
    const quantity = Number(entry[1]);
    const notionalUsd = price * quantity;
    cumulativeUsd += notionalUsd;
    return { price, quantity, notionalUsd, cumulativeUsd };
  });
}

export function simulateOrderExecution(
  bids: BookLevel[],
  asks: BookLevel[],
  side: TradeSide,
  orderSizeUsd: number
): ExecutionMetrics {
  const safeOrderUsd = Math.max(100, Number.isFinite(orderSizeUsd) ? orderSizeUsd : 50000);
  const bestBid = bids[0]?.price ?? 0;
  const bestAsk = asks[0]?.price ?? 0;
  const midPrice = bestBid > 0 && bestAsk > 0 ? (bestBid + bestAsk) / 2 : bestAsk || bestBid;
  const levels = side === "buy" ? asks : bids;
  const referencePrice = side === "buy" ? bestAsk : bestBid;

  let remainingUsd = safeOrderUsd;
  let filledUsd = 0;
  let totalBaseQuantity = 0;
  let levelsConsumed = 0;

  for (const level of levels) {
    if (remainingUsd <= 0) break;
    if (level.price <= 0 || level.notionalUsd <= 0) continue;
    levelsConsumed += 1;
    const takeUsd = Math.min(remainingUsd, level.notionalUsd);
    const takeQty = takeUsd / level.price;
    filledUsd += takeUsd;
    totalBaseQuantity += takeQty;
    remainingUsd -= takeUsd;
  }

  const executionVwap = totalBaseQuantity > 0 ? filledUsd / totalBaseQuantity : referencePrice;
  const fillCoveragePct = Math.min(100, (filledUsd / safeOrderUsd) * 100);
  const fullyFilledInTop10 = remainingUsd <= 0.01;

  const rawImpactRatio =
    midPrice > 0
      ? side === "buy"
        ? Math.max(0, (executionVwap - midPrice) / midPrice)
        : Math.max(0, (midPrice - executionVwap) / midPrice)
      : 0;

  const slippagePct = rawImpactRatio * 100;
  const slippageBps = rawImpactRatio * 10000;
  const estimatedCostUsd = safeOrderUsd * rawImpactRatio;

  return {
    orderSizeUsd: safeOrderUsd,
    side,
    executionVwap,
    referencePrice,
    midPrice,
    slippageBps,
    slippagePct,
    estimatedCostUsd,
    totalBaseQuantity,
    filledUsd,
    fillCoveragePct,
    levelsConsumed,
    fullyFilledInTop10,
  };
}

export function buildVenueSnapshot(options: {
  venue: VenueId;
  venueLabel: string;
  pairLabel: string;
  bids: BookLevel[];
  asks: BookLevel[];
  side: TradeSide;
  orderSizeUsd: number;
}): VenueOrderbookSnapshot {
  const { venue, venueLabel, pairLabel, bids, asks, side, orderSizeUsd } = options;
  const bestBid = bids[0]?.price ?? 0;
  const bestAsk = asks[0]?.price ?? 0;
  const midPrice = bestBid > 0 && bestAsk > 0 ? (bestBid + bestAsk) / 2 : bestAsk || bestBid;
  const spreadUsd = Math.max(0, bestAsk - bestBid);
  const spreadBps = midPrice > 0 ? (spreadUsd / midPrice) * 10000 : 0;

  const totalBidLiquidityUsd = bids.reduce((sum, l) => sum + l.notionalUsd, 0);
  const totalAskLiquidityUsd = asks.reduce((sum, l) => sum + l.notionalUsd, 0);
  const totalDepth = totalBidLiquidityUsd + totalAskLiquidityUsd;
  const bidShare = totalDepth > 0 ? (totalBidLiquidityUsd / totalDepth) * 100 : 50;
  const imbalancePct = Math.abs(bidShare - 50) * 2;
  const imbalanceSide: "Buy Heavy" | "Sell Heavy" | "Balanced" =
    bidShare >= 56 ? "Buy Heavy" : bidShare <= 44 ? "Sell Heavy" : "Balanced";

  const execution = simulateOrderExecution(bids, asks, side, orderSizeUsd);

  return {
    venue,
    venueLabel,
    pairLabel,
    bestBid,
    bestAsk,
    midPrice,
    spreadUsd,
    spreadBps,
    totalBidLiquidityUsd,
    totalAskLiquidityUsd,
    imbalancePct,
    imbalanceSide,
    bids,
    asks,
    execution,
  };
}

export function computeRoutingVerdict(
  kraken: VenueOrderbookSnapshot,
  okx: VenueOrderbookSnapshot,
  side: TradeSide,
  orderSizeUsd: number
): RoutingVerdict {
  const kExec = kraken.execution;
  const oExec = okx.execution;

  let bestVenue: VenueId;
  if (Math.abs(kExec.fillCoveragePct - oExec.fillCoveragePct) > 5) {
    bestVenue = kExec.fillCoveragePct >= oExec.fillCoveragePct ? "kraken" : "okx";
  } else if (side === "buy") {
    bestVenue = kExec.executionVwap <= oExec.executionVwap ? "kraken" : "okx";
  } else {
    bestVenue = kExec.executionVwap >= oExec.executionVwap ? "kraken" : "okx";
  }

  const best = bestVenue === "kraken" ? kraken : okx;
  const alt = bestVenue === "kraken" ? okx : kraken;

  const vwapGapUsd = Math.abs(alt.execution.executionVwap - best.execution.executionVwap);
  const avgMid = (kraken.midPrice + okx.midPrice) / 2;
  const usdSaved = avgMid > 0 ? (vwapGapUsd / avgMid) * orderSizeUsd : 0;
  const slippageAdvantageBps = Math.max(0, alt.execution.slippageBps - best.execution.slippageBps);

  const avgSpreadBps = (kraken.spreadBps + okx.spreadBps) / 2;
  const bestCoverage = Math.max(kExec.fillCoveragePct, oExec.fillCoveragePct);
  const bestSlippage = Math.min(kExec.slippageBps, oExec.slippageBps);
  const combinedSideDepth =
    side === "buy"
      ? kraken.totalAskLiquidityUsd + okx.totalAskLiquidityUsd
      : kraken.totalBidLiquidityUsd + okx.totalBidLiquidityUsd;

  const coverageScore = (bestCoverage / 100) * 45;
  const spreadScore = Math.max(0, 25 - avgSpreadBps * 2.2);
  const slippageScore = Math.max(0, 20 - bestSlippage * 0.9);
  const depthRatioScore = Math.min(10, (combinedSideDepth / Math.max(orderSizeUsd, 1)) * 4);
  const liquidityHealthScore = Math.round(
    Math.max(12, Math.min(100, coverageScore + spreadScore + slippageScore + depthRatioScore))
  );

  const healthGrade: RoutingVerdict["healthGrade"] =
    liquidityHealthScore >= 82
      ? "Deep Institutional"
      : liquidityHealthScore >= 64
        ? "Healthy Depth"
        : liquidityHealthScore >= 44
          ? "Moderate Depth"
          : "Thin Book";

  const sideText = side === "buy" ? "buy" : "sell";
  const summary =
    usdSaved >= 1
      ? best.venueLabel + " delivers superior " + sideText + " execution for this order size, saving approximately $" + usdSaved.toFixed(2) + " compared with " + alt.venueLabel + " across the top 10 attested levels."
      : best.venueLabel + " edges ahead for this " + sideText + " order with tight dual venue parity and " + best.execution.slippageBps.toFixed(2) + " bps price impact.";

  return {
    bestVenue,
    bestVenueLabel: best.venueLabel,
    altVenueLabel: alt.venueLabel,
    usdSaved,
    slippageAdvantageBps,
    vwapGapUsd,
    liquidityHealthScore,
    healthGrade,
    summary,
  };
}

export function formatUsd(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return "$0.00";
  const abs = Math.abs(value);
  return "$" + abs.toLocaleString("en-US", {
    minimumFractionDigits: maxDecimals === 0 ? 0 : Math.min(2, maxDecimals),
    maximumFractionDigits: maxDecimals,
  });
}

export function formatPrice(value: number, decimals: number): string {
  if (!Number.isFinite(value)) return "$0.00";
  return "$" + Math.abs(value).toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatCompactUsd(value: number): string {
  if (!Number.isFinite(value)) return "$0";
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return "$" + (abs / 1_000_000).toFixed(2) + "M";
  if (abs >= 1_000) return "$" + (abs / 1_000).toFixed(1) + "K";
  return "$" + abs.toFixed(0);
}

export function formatReadableTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Just now";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZone: "UTC",
    hour12: true,
  }) + " UTC";
}