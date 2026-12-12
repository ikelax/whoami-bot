import { webhookCallback } from "grammy/web";
import type { BotFullInfo } from "grammy/types";

import { createBot } from "./bot.ts";

/**
 * Worker entry. Passes Telegram updates to the bot; grammY rejects requests without the
 * matching secret token header with 401.
 */
export default {
  fetch(request: Request, env: Env): Promise<Response> {
    // A new bot for each request: a deployment that only changes bindings may keep the isolate,
    // and a bot kept from an earlier request would still use the old values (Cloudflare,
    // "Making changes to bindings"). The bot info comes from `BOT_INFO`, so the Worker never
    // calls `getMe` (ADR 0008).
    // API calls time out before grammY's webhook does (after 10 s), so the error boundary
    // handles the error and Telegram does not resend the update (SPEC.md, "Errors").
    const bot = createBot(env.BOT_TOKEN, {
      client: { timeoutSeconds: 5 },
      // The result of `getMe`, copied into `BOT_INFO` (README, "Configuration").
      botInfo: JSON.parse(env.BOT_INFO) as BotFullInfo,
    });
    const handleUpdate = webhookCallback(bot, "cloudflare-mod", {
      secretToken: env.WEBHOOK_SECRET,
    });
    return handleUpdate(request);
  },
};
