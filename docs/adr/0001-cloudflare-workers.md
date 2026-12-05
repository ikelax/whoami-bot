# 0001: Host on Cloudflare Workers

## Context

The bot only answers each message with an ID: no state, no long-running work, little traffic.
It should cost nothing to run and need no server to maintain.

## Decision

- The bot runs as a Cloudflare Worker and receives updates via a webhook
  (`webhookCallback(bot, "cloudflare-mod", { secretToken })`). Requests without the matching
  secret token get `401`.
- Code imports `grammy/web`, the build that uses the global `fetch` Workers provide.
- The bot and the webhook handler are created on the first request and kept for the isolate's
  lifetime, so `getMe` runs once per isolate instead of once per update.
- Workers have no startup step, so `setWebhook`, `setMyCommands`, `setMyDescription` and
  `setMyShortDescription` are called by a one-off script (`npm run setup:prod`) after deploying.
- Secrets (`BOT_TOKEN`, `WEBHOOK_SECRET`) are Worker secrets, listed in `secrets.required` in
  `wrangler.jsonc`. `npm run deploy` uploads them from `.prod.vars`
  (`wrangler deploy --secrets-file`), so the setup script and the Worker always use the same
  values. `WEBHOOK_URL` is uploaded too, since the whole file is; the Worker doesn't use it.
- Local testing uses a separate test bot, whose webhook points to a tunnel to `wrangler dev`.
  Since a webhook is set per bot, this never affects the production bot. The test bot's values
  are in `.dev.vars` (`npm run dev`, `npm run setup`), the production bot's in `.prod.vars`
  (`npm run setup:prod`).
- Workers Logs are enabled (`observability`), so errors logged by the bot are visible.

## Consequences

- Free on the Workers free plan and no server to maintain.
- No long polling; testing against Telegram needs a deployed Worker or a public tunnel.
- The setup script must be run again whenever the webhook secret, URL, commands or descriptions
  change.
