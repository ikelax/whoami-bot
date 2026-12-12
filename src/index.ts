import { webhookCallback } from "grammy/web";
import type { BotFullInfo } from "grammy/types";

import { createBot } from "./bot.ts";

/** `getMe`'s result and the token it is for, kept for the isolate's lifetime. */
let botInfo: { token: string; info: BotFullInfo } | undefined;

/**
 * Worker entry. Passes Telegram updates to the bot; grammY rejects requests without the
 * matching secret token header with 401.
 */
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // A new bot for each request: a deployment that only changes bindings may keep the isolate,
    // and a bot kept from an earlier request would still use the old values (Cloudflare,
    // "Making changes to bindings"). `getMe` usually still runs once per isolate and token;
    // requests that overlap while no result for the token is kept yet each call it.
    // API calls time out before grammY's webhook does (after 10 s), so the error boundary
    // handles the error and Telegram does not resend the update (SPEC.md, "Errors").
    const bot = createBot(env.BOT_TOKEN, {
      client: { timeoutSeconds: 5 },
      ...(botInfo?.token === env.BOT_TOKEN && { botInfo: botInfo.info }),
    });
    const handleUpdate = webhookCallback(bot, "cloudflare-mod", {
      secretToken: env.WEBHOOK_SECRET,
    });
    const response = await handleUpdate(request);
    botInfo = { token: env.BOT_TOKEN, info: bot.botInfo };
    return response;
  },
};
