# 0009: Bot info from a secret instead of `getMe`

## Decision

- The Worker never calls `getMe`. The bot's info, the `result` of `getMe`, is the Worker secret
  `BOT_INFO` (JSON) and is passed to grammY as `botInfo`, as in grammY's
  [guide for Cloudflare Workers](https://grammy.dev/hosting/cloudflare-workers-nodejs).
- `BOT_INFO` is listed in `secrets.required` in `wrangler.jsonc` and set in `.dev.vars` and
  `.prod.vars` like the other secrets. It is fetched once by hand with `getMe` (README, "Bots").
- This replaces the cache of `getMe`'s result per token in
  [ADR 0008](0008-new-bot-per-request.md). A new bot is still created for each request.

## Why

- grammY initializes the bot (`getMe`) before its webhook timeout starts and retries `getMe`,
  e.g. after a `429` for `retry_after` seconds. On a cold start, the answer to Telegram could
  therefore take much longer than 10 s, and Telegram would resend the update (SPEC.md,
  "Errors"). The same was found in a review of the mensa-bot, which is built the same way.
- Bounding `getMe` instead would not help: if it fails, the Worker would have to tell valid
  updates from other requests before grammY checks the secret token, i.e. check it itself.

## What changes

- `src/index.ts`: the bot gets `botInfo` from `BOT_INFO`; the cache of `getMe`'s result goes.
- `wrangler.jsonc`, `.dev.vars.example`, `.prod.vars.example`, README: the new secret.
- SPEC.md: the exception for a failing `getMe` on a cold start goes.
- AGENTS.md: the bot's info comes from `BOT_INFO`.

## Risks

- If the bot's name or username changes and `BOT_INFO` is not updated, the bot uses the old
  values.
- A missing or invalid `BOT_INFO` makes every update fail. `secrets.required` makes a deployment
  without it fail, but does not check its content.

## Open questions

- None.
