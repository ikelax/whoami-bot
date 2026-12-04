// Sets the webhook, commands and descriptions once after deploying (SPEC.md, "Setup").
// Run with `npm run setup`, which loads .dev.vars.
import { Api } from "grammy/web";

import { setUpTelegram } from "../src/bot.ts";

// Widened because the generated Worker types declare the secrets as always set.
const env: Record<string, string | undefined> = process.env;
const { BOT_TOKEN, WEBHOOK_URL, WEBHOOK_SECRET } = env;
if (!BOT_TOKEN || !WEBHOOK_URL || !WEBHOOK_SECRET) {
  throw new Error("Set BOT_TOKEN, WEBHOOK_URL and WEBHOOK_SECRET in .dev.vars");
}

await setUpTelegram(new Api(BOT_TOKEN), {
  webhookUrl: WEBHOOK_URL,
  webhookSecret: WEBHOOK_SECRET,
});
console.log(`Webhook set to ${WEBHOOK_URL}`);
