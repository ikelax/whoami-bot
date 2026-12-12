# 0008: A new bot for each request, bot info from a secret

## Decision

- The Worker creates a new bot and webhook handler for each request.
- The Worker never calls `getMe`. The bot's info, the `result` of `getMe`, is the Worker secret
  `BOT_INFO` (JSON) and is passed to grammY as `botInfo`, as in grammY's
  [guide for Cloudflare Workers](https://grammy.dev/hosting/cloudflare-workers-nodejs).
- `BOT_INFO` is listed in `secrets.required` in `wrangler.jsonc` and set in `.dev.vars` and
  `.prod.vars` like the other secrets. It is fetched once by hand with `getMe` (README, "Bots").
- This replaces the decision in [ADR 0001](0001-cloudflare-workers.md) that the bot and the
  webhook handler are created on the first request and kept for the isolate's lifetime.

## Why

- A deployment that only changes bindings (e.g. a new `WEBHOOK_SECRET` or `BOT_TOKEN`) may keep
  the running isolate (Cloudflare,
  [Making changes to bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/#making-changes-to-bindings)).
  A bot kept from an earlier request would still use the old values: it would reject updates
  with the new secret token and send replies with the old bot token.
- grammY initializes the bot (`getMe`) before its webhook timeout starts and retries `getMe`,
  e.g. after a `429` for `retry_after` seconds. On a cold start, the answer to Telegram could
  therefore take much longer than 10 s, and Telegram would resend the update (SPEC.md,
  "Errors"). The same was found in a review of the mensa-bot, which is built the same way.
- Bounding `getMe` instead would not help: if it fails, the Worker would have to tell valid
  updates from other requests before grammY checks the secret token, i.e. check it itself.

## What changes

- `src/index.ts`: a new bot for each request; the bot gets `botInfo` from `BOT_INFO`.
- `wrangler.jsonc`, `.dev.vars.example`, `.prod.vars.example`, README: the new secret.
- SPEC.md: the exception for a failing `getMe` on a cold start goes.
- AGENTS.md: the bot is no longer created once per isolate; its info comes from `BOT_INFO`.

## Risks

- If the bot's name or username changes and `BOT_INFO` is not updated, the bot uses the old
  values.
- A missing or invalid `BOT_INFO` makes every update fail. `secrets.required` makes a deployment
  without it fail, but does not check its content.

## Open questions

- None.
