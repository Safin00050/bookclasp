function normalizeHexSecret(raw: string | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  if (/^0x[0-9a-fA-F]{1,64}$/.test(trimmed)) {
    return "0x" + trimmed.slice(2).padStart(64, "0");
  }
  return trimmed;
}

export function primusCredentials(): {
  live: boolean;
  appId: string | null;
  appSecret: string | null;
} {
  const appId = process.env.BOOKCLASP_PRIMUS_APP_ID?.trim() || null;
  const appSecret = normalizeHexSecret(process.env.BOOKCLASP_PRIMUS_APP_SECRET);
  return {
    live: Boolean(appId && appSecret),
    appId,
    appSecret,
  };
}

export function tokenSecret(): string {
  return (
    process.env.BOOKCLASP_TOKEN_SECRET?.trim() ||
    "bookclaspPreviewSigningKey2026Default"
  );
}
