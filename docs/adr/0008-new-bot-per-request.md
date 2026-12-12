# 0008: A new bot for each request

## Decision

- The Worker creates a new bot and webhook handler for each request. It keeps `getMe`'s result
  and the token it is for for the isolate's lifetime and passes it to the new bot as `botInfo`,
  so `getMe` usually runs once per isolate and token. Requests that overlap while no result for
  the token is kept yet each call `getMe`.
- This replaces the decision in [ADR 0001](0001-cloudflare-workers.md) that the bot and the
  webhook handler are created on the first request and kept for the isolate's lifetime.

## Why

- A deployment that only changes bindings (e.g. a new `WEBHOOK_SECRET` or `BOT_TOKEN`) may keep
  the running isolate (Cloudflare,
  [Making changes to bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/#making-changes-to-bindings)).
  A bot kept from an earlier request would still use the old values: it would reject updates
  with the new secret token and send replies with the old bot token.
- Creating a bot makes no request; only `getMe` calls Telegram, and it is skipped once its result
  is kept.

## What changes

- `src/index.ts`: a new bot for each request; `getMe`'s result is kept per token.
- AGENTS.md: the bot is no longer created once per isolate; only `getMe`'s result is kept.

## Risks

- If the bot's identity changes without a new token (e.g. a new name set in @BotFather), the
  Worker uses the old `getMe` result until the isolate restarts. This was already so before.

## Open questions

- None.
