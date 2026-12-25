# Bookclasp

Bookclasp verifies live top ten orderbook depth and execution slippage across Kraken and OKX using Primus zkTLS. Traders, OTC desks, and protocol treasuries can prove exact fill prices, venue routing savings, and real market liquidity at any moment with a tamper proof receipt.

Live application: https://bookclasp.vercel.app
Source repository: https://github.com/Safin00050/bookclasp

## What Bookclasp Solves

Large spot trades, treasury swaps, and OTC settlements often trigger disputes over whether liquidity really existed on major exchanges at the moment of execution. Screenshots can be edited and price tickers only show a single top of book quote. Bookclasp solves this by requesting live ten level bid and ask orderbooks from both Kraken and OKX through Primus zkTLS ProxyTLS, computing exact volume weighted average execution prices, and binding the full result into a verifiable receipt.

## Core Capabilities

1. Dual Exchange Live Attestation
Bookclasp queries live ten level orderbooks from Kraken and OKX for BTC, ETH, SOL, XRP, DOGE, and LINK through Primus zkTLS. Both exchange responses are cryptographically attested inside one audit run.

2. Execution VWAP and Slippage Calculator
Select buy or sell and enter any dollar order size from five thousand to one million dollars. Bookclasp walks both ten level books level by level to calculate exact fill price, slippage in basis points, fill coverage percentage, best execution venue, and estimated dollar savings.

3. Interactive Depth Wall and Ten Level Ladder
Compare cumulative bid and ask depth walls side by side across Kraken and OKX, inspect every price level in the ten level orderbook table, and drag the slippage simulator slider to see how execution impact changes across order sizes.

4. Shareable Receipts and Tamper Verifier
Every audit produces a portable receipt link and downloadable proof bundle. Anyone can paste a receipt into the built in verifier page to confirm the SHA256 digest, HMAC signature, and Primus attestor signatures. Changing even a single digit causes verification to fail immediately.

## Architecture Overview

1. Frontend Workspace
Built with Next.js, React, TypeScript, and Tailwind CSS with responsive desktop and mobile layouts, wallet and social sign in flows, interactive SVG depth charts, and a dedicated verifier page.

2. Primus zkTLS Attestation Layer
Server routes run the Primus zkTLS Core SDK in ProxyTLS mode against Kraken and OKX public orderbook endpoints, verifying attestor signatures before returning structured liquidity analytics.

3. Receipt Integrity Layer
Each audit payload is hashed with SHA256 and signed with HMAC so shared certificate links and exported JSON bundles remain tamper evident.

## Running Locally

1. Install dependencies with npm install.
2. Configure your Primus App ID, Primus App Secret, and signing secret in your runtime environment.
3. Build the application with npm run build.
4. Start the server with npm run start and open http://localhost:3000.

## Primus Labs Ecosystem

Built with Primus zkTLS by Primus Labs.

Medium: https://medium.com/@primuslabs
Discord: https://discord.gg/AYGSqCkZTz
X: https://x.com/primuslabs
