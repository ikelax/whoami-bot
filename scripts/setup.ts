// Sets the webhook, commands and descriptions once after deploying (SPEC.md, "Setup").
// Run with `npm run setup` (test bot, loads .dev.vars) or `npm run setup:prod` (production bot,
// loads .prod.vars).
import { Api } from "grammy/web";
import type { BotCommand } from "grammy/types";

/** Description shown in an empty chat with the bot. */
const DESCRIPTION =
  "I tell you your Telegram ID and the IDs of users, groups and channels you pick.";

/** Short description shown on the bot's profile. */
const SHORT_DESCRIPTION =
  "Shows the Telegram IDs of users, groups and channels.";

/** Command menu of private chats. */
const COMMANDS: BotCommand[] = [
  { command: "start", description: "Start the bot" },
  { command: "help", description: "Show usage help" },
];

/**
 * Sets the webhook, the command menu and the descriptions. Only messages are requested, since
 * the bot handles nothing else.
 */
async function setUpTelegram(
  api: Api,
  config: { webhookUrl: string; webhookSecret: string },
): Promise<void> {
  await api.setWebhook(config.webhookUrl, {
    secret_token: config.webhookSecret,
    allowed_updates: ["message"],
  });
  await api.setMyCommands(COMMANDS, { scope: { type: "all_private_chats" } });
  await api.setMyDescription(DESCRIPTION);
  await api.setMyShortDescription(SHORT_DESCRIPTION);
}

// Widened because the generated Worker types declare the secrets as always set.
const env: Record<string, string | undefined> = process.env;
const { BOT_TOKEN, WEBHOOK_URL, WEBHOOK_SECRET } = env;
if (!BOT_TOKEN || !WEBHOOK_URL || !WEBHOOK_SECRET) {
  throw new Error(
    "Set BOT_TOKEN, WEBHOOK_URL and WEBHOOK_SECRET in .dev.vars or .prod.vars",
  );
}

await setUpTelegram(new Api(BOT_TOKEN), {
  webhookUrl: WEBHOOK_URL,
  webhookSecret: WEBHOOK_SECRET,
});
console.log(`Webhook set to ${WEBHOOK_URL}`);
