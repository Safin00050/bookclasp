import crypto from "crypto";
import { canonicalJson, sha256Hex, signHmacHex, verifyHmacHex } from "./hmac";
import { attestSourceUrl, verifyPrimusRecord } from "./primus";
import { primusCredentials } from "./secrets";
import { buildBookLevels, buildVenueSnapshot, computeRoutingVerdict, getPairDefinition } from "./simulation";
import type { BookclaspReceiptPayload, PairId, SignedBookclaspReceipt, SourceProofRecord, TradeSide } from "./types";

async function fetchDirectJson(url: string): Promise<{ text: string; json: unknown; status: number }> {
  const res = await fetch(url, { method: "GET", headers: { Accept: "application/json" }, cache: "no-store" });
  const text = await res.text();
  if (!res.ok) {
    throw new Error("Upstream venue request returned status " + res.status + ".");
  }
  return { text, json: JSON.parse(text), status: res.status };
}

function extractKrakenBook(raw: unknown, krakenPair: string): { bids: [string, string, ...unknown[]][]; asks: [string, string, ...unknown[]][] } {
  const obj = (raw ?? {}) as Record<string, unknown>;
  if (Array.isArray(obj.bids) && Array.isArray(obj.asks)) {
    return { bids: obj.bids as [string, string, ...unknown[]][], asks: obj.asks as [string, string, ...unknown[]][] };
  }
  const result = (obj.result ?? {}) as Record<string, unknown>;
  const key = result[krakenPair] ? krakenPair : Object.keys(result)[0];
  const book = (key ? result[key] : {}) as Record<string, unknown>;
  if (!Array.isArray(book.bids) || !Array.isArray(book.asks)) {
    throw new Error("Kraken depth payload did not contain bid and ask levels.");
  }
  return { bids: book.bids as [string, string, ...unknown[]][], asks: book.asks as [string, string, ...unknown[]][] };
}

function extractOkxBook(raw: unknown): { bids: [string, string, ...unknown[]][]; asks: [string, string, ...unknown[]][] } {
  const obj = (raw ?? {}) as Record<string, unknown>;
  if (Array.isArray(obj.bids) && Array.isArray(obj.asks)) {
    return { bids: obj.bids as [string, string, ...unknown[]][], asks: obj.asks as [string, string, ...unknown[]][] };
  }
  const data = Array.isArray(obj.data) ? (obj.data[0] as Record<string, unknown>) : null;
  if (!data || !Array.isArray(data.bids) || !Array.isArray(data.asks)) {
    throw new Error("OKX depth payload did not contain bid and ask levels.");
  }
  return { bids: data.bids as [string, string, ...unknown[]][], asks: data.asks as [string, string, ...unknown[]][] };
}

function generateReceiptId(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return "BC" + y + m + d + rand;
}

export function encodeReceiptToken(receipt: Omit<SignedBookclaspReceipt, "token">): string {
  return Buffer.from(JSON.stringify(receipt), "utf8").toString("base64url");
}

export function decodeReceiptToken(token: string): Omit<SignedBookclaspReceipt, "token"> | null {
  try {
    const raw = Buffer.from(token, "base64url").toString("utf8");
    const parsed = JSON.parse(raw) as Omit<SignedBookclaspReceipt, "token">;
    if (!parsed || !parsed.payload || !parsed.payloadSha256 || !parsed.hmacSignature) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function runDualOrderbookAudit(input: { pair: PairId; side: TradeSide; orderSizeUsd: number }): Promise<SignedBookclaspReceipt> {
  const pairDef = getPairDefinition(input.pair);
  const side: TradeSide = input.side === "sell" ? "sell" : "buy";
  const orderSizeUsd = Math.max(1000, Math.min(25_000_000, Number(input.orderSizeUsd) || 50000));

  const krakenUrl = "https://api.kraken.com/0/public/Depth?pair=" + pairDef.krakenPair + "&count=10";
  const okxUrl = "https://www.okx.com/api/v5/market/books?instId=" + pairDef.okxInstId + "&sz=10";

  const creds = primusCredentials();
  let krakenRaw: unknown;
  let okxRaw: unknown;
  let sources: SourceProofRecord[];
  const mode: "live" | "preview" = creds.live ? "live" : "preview";

  if (creds.live) {
    const [kAtt, oAtt] = await Promise.all([
      attestSourceUrl({ source: "kraken", sourceLabel: "Kraken Spot Orderbook", url: krakenUrl, parsePath: "$.result." + pairDef.krakenPair }),
      attestSourceUrl({ source: "okx", sourceLabel: "OKX Spot Orderbook", url: okxUrl, parsePath: "$.data[0]" }),
    ]);
    krakenRaw = kAtt.revealedJson;
    okxRaw = oAtt.revealedJson;
    sources = [kAtt.proof, oAtt.proof];
  } else {
    const [kRes, oRes] = await Promise.all([fetchDirectJson(krakenUrl), fetchDirectJson(okxUrl)]);
    krakenRaw = kRes.json;
    okxRaw = oRes.json;
    const nowIso = new Date().toISOString();
    sources = [
      { source: "kraken", sourceLabel: "Kraken Spot Orderbook", url: krakenUrl, fetchedAt: nowIso, httpStatus: kRes.status, responseSha256: sha256Hex(kRes.text), mode: "preview", primusVerified: false },
      { source: "okx", sourceLabel: "OKX Spot Orderbook", url: okxUrl, fetchedAt: nowIso, httpStatus: oRes.status, responseSha256: sha256Hex(oRes.text), mode: "preview", primusVerified: false },
    ];
  }

  const kBook = extractKrakenBook(krakenRaw, pairDef.krakenPair);
  const oBook = extractOkxBook(okxRaw);

  const kraken = buildVenueSnapshot({
    venue: "kraken",
    venueLabel: "Kraken",
    pairLabel: pairDef.symbol + " / USD",
    bids: buildBookLevels(kBook.bids),
    asks: buildBookLevels(kBook.asks),
    side,
    orderSizeUsd,
  });

  const okx = buildVenueSnapshot({
    venue: "okx",
    venueLabel: "OKX",
    pairLabel: pairDef.symbol + " / USDT",
    bids: buildBookLevels(oBook.bids),
    asks: buildBookLevels(oBook.asks),
    side,
    orderSizeUsd,
  });

  const verdict = computeRoutingVerdict(kraken, okx, side, orderSizeUsd);

  const payload: BookclaspReceiptPayload = {
    id: generateReceiptId(),
    version: "1.0",
    mode,
    issuedAt: new Date().toISOString(),
    pair: pairDef.id,
    pairName: pairDef.name,
    side,
    orderSizeUsd,
    kraken,
    okx,
    verdict,
    sources,
  };

  const canonical = canonicalJson(payload);
  const payloadSha256 = sha256Hex(canonical);
  const hmacSignature = signHmacHex(payloadSha256);
  const unsigned = { payload, payloadSha256, hmacSignature };
  const token = encodeReceiptToken(unsigned);

  return { ...unsigned, token };
}

export async function verifyReceiptBundle(input: {
  payload?: BookclaspReceiptPayload;
  payloadSha256?: string;
  hmacSignature?: string;
  token?: string;
}): Promise<{
  valid: boolean;
  checks: { structureValid: boolean; digestMatch: boolean; hmacValid: boolean; primusChecks: { source: string; mode: string; verified: boolean }[] };
  reason: string;
}> {
  let payload = input.payload;
  let payloadSha256 = input.payloadSha256;
  let hmacSignature = input.hmacSignature;

  if (!payload && input.token) {
    const decoded = decodeReceiptToken(input.token);
    if (decoded) {
      payload = decoded.payload;
      payloadSha256 = decoded.payloadSha256;
      hmacSignature = decoded.hmacSignature;
    }
  }

  if (!payload || !payloadSha256 || !hmacSignature) {
    return {
      valid: false,
      checks: { structureValid: false, digestMatch: false, hmacValid: false, primusChecks: [] },
      reason: "Receipt JSON is incomplete or malformed.",
    };
  }

  const recomputedDigest = sha256Hex(canonicalJson(payload));
  const digestMatch = recomputedDigest === payloadSha256;
  const hmacValid = verifyHmacHex(recomputedDigest, hmacSignature);

  const primusChecks: { source: string; mode: string; verified: boolean }[] = [];
  let primusAllValid = true;
  const sources = Array.isArray(payload.sources) ? payload.sources : [];

  for (const src of sources) {
    if (src.mode === "live" && src.attestation) {
      const ok = await verifyPrimusRecord(src.attestation);
      primusChecks.push({ source: src.sourceLabel, mode: "live", verified: ok });
      if (!ok) primusAllValid = false;
    } else {
      primusChecks.push({ source: src.sourceLabel, mode: "preview", verified: false });
    }
  }

  const valid = digestMatch && hmacValid && (payload.mode === "live" ? primusAllValid : true);
  let reason = "Cryptographic digest and receipt signature are intact.";
  if (!digestMatch) {
    reason = "Payload SHA256 digest mismatch detected. One or more fields were altered after signing.";
  } else if (!hmacValid) {
    reason = "Receipt HMAC signature verification failed. The signature does not match this payload.";
  } else if (payload.mode === "live" && !primusAllValid) {
    reason = "One or more Primus zkTLS attestor signatures failed verification.";
  }

  return {
    valid,
    checks: { structureValid: true, digestMatch, hmacValid, primusChecks },
    reason,
  };
}