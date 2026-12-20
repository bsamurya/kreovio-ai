# Kreovio media provider boundary

This folder is an integration boundary, not a live provider integration.

- `catalog.ts` contains transparent, editable published list-price assumptions and a pure local estimator.
- `paid-generation-guard.ts` defaults to deny and requires a server-side kill switch plus an approval token.
- No provider SDK, API key, network request, credit usage or hosted generation is invoked here.

Before implementing live adapters:
1. Re-check provider pricing, Hindi voice availability, commercial-use terms and output rights.
2. Add authenticated user/job ownership and per-job approval records; do not treat a client boolean as approval.
3. Implement quota/rate limits, idempotency, usage logging and spending caps.
4. Store generated assets in private object storage and pass only allowlisted HTTPS URLs to the render worker.
5. Add provider contract tests with mocked HTTP responses. Live smoke tests require explicit user approval.

The estimate endpoint is a gross list-price estimate. It does not know the customer's remaining free quota, discounts, taxes or billing status.
