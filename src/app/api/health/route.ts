import { NextResponse } from "next/server";
import { primusCredentials } from "@/lib/secrets";

export const dynamic = "force-dynamic";

export async function GET() {
  const creds = primusCredentials();
  return NextResponse.json({
    ok: true,
    service: "Bookclasp",
    mode: creds.live ? "live" : "preview",
    primusConfigured: creds.live,
    venues: ["Kraken", "OKX"],
    timestamp: new Date().toISOString(),
  });
}