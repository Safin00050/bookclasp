import { NextResponse } from "next/server";
import { runDualOrderbookAudit } from "@/lib/orderbook";
import type { PairId, TradeSide } from "@/lib/types";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { pair?: string; side?: string; orderSizeUsd?: number };
    const pair = (body.pair || "BTC").toUpperCase() as PairId;
    const side: TradeSide = body.side === "sell" ? "sell" : "buy";
    const orderSizeUsd = Number(body.orderSizeUsd ?? 50000);

    const receipt = await runDualOrderbookAudit({ pair, side, orderSizeUsd });
    return NextResponse.json({ ok: true, receipt });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to attest dual exchange orderbooks.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}