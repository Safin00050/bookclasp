import { NextResponse } from "next/server";
import { verifyReceiptBundle } from "@/lib/orderbook";
import type { BookclaspReceiptPayload } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      payload?: BookclaspReceiptPayload;
      payloadSha256?: string;
      hmacSignature?: string;
      token?: string;
    };
    const result = await verifyReceiptBundle(body);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Receipt verification failed.";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}