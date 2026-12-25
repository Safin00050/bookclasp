export type PairId = "BTC" | "ETH" | "SOL" | "XRP" | "DOGE" | "LINK";
export type TradeSide = "buy" | "sell";
export type VenueId = "kraken" | "okx";

export interface PairDefinition {
  id: PairId;
  name: string;
  symbol: string;
  krakenPair: string;
  okxInstId: string;
  displayPair: string;
  priceDecimals: number;
  sizeDecimals: number;
}

export interface BookLevel {
  price: number;
  quantity: number;
  notionalUsd: number;
  cumulativeUsd: number;
}

export interface ExecutionMetrics {
  orderSizeUsd: number;
  side: TradeSide;
  executionVwap: number;
  referencePrice: number;
  midPrice: number;
  slippageBps: number;
  slippagePct: number;
  estimatedCostUsd: number;
  totalBaseQuantity: number;
  filledUsd: number;
  fillCoveragePct: number;
  levelsConsumed: number;
  fullyFilledInTop10: boolean;
}

export interface VenueOrderbookSnapshot {
  venue: VenueId;
  venueLabel: string;
  pairLabel: string;
  bestBid: number;
  bestAsk: number;
  midPrice: number;
  spreadUsd: number;
  spreadBps: number;
  totalBidLiquidityUsd: number;
  totalAskLiquidityUsd: number;
  imbalancePct: number;
  imbalanceSide: "Buy Heavy" | "Sell Heavy" | "Balanced";
  bids: BookLevel[];
  asks: BookLevel[];
  execution: ExecutionMetrics;
}

export interface RoutingVerdict {
  bestVenue: VenueId;
  bestVenueLabel: string;
  altVenueLabel: string;
  usdSaved: number;
  slippageAdvantageBps: number;
  vwapGapUsd: number;
  liquidityHealthScore: number;
  healthGrade: "Deep Institutional" | "Healthy Depth" | "Moderate Depth" | "Thin Book";
  summary: string;
}

export interface PrimusAttestationRecord {
  recipient: string;
  timestamp: number;
  data: string;
  signatures: string[];
  attestors: { attestorAddr: string; url: string }[];
  requestUrl: string;
  requestMethod: string;
  request: {
    url: string;
    header: string;
    method: string;
    body: string;
  };
  reponseResolve: {
    keyName: string;
    parseType: string;
    parsePath: string;
  }[];
  attConditions: string;
  additionParams: string;
}

export interface SourceProofRecord {
  source: VenueId;
  sourceLabel: string;
  url: string;
  fetchedAt: string;
  httpStatus: number;
  responseSha256: string;
  mode: "live" | "preview";
  primusVerified: boolean;
  attestation?: PrimusAttestationRecord;
}

export interface BookclaspReceiptPayload {
  id: string;
  version: "1.0";
  mode: "live" | "preview";
  issuedAt: string;
  pair: PairId;
  pairName: string;
  side: TradeSide;
  orderSizeUsd: number;
  kraken: VenueOrderbookSnapshot;
  okx: VenueOrderbookSnapshot;
  verdict: RoutingVerdict;
  sources: SourceProofRecord[];
}

export interface SignedBookclaspReceipt {
  payload: BookclaspReceiptPayload;
  payloadSha256: string;
  hmacSignature: string;
  token: string;
}