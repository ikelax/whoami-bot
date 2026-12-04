import { Api } from "grammy/web";
import { expect, it } from "vitest";

import { recordCalls } from "../tests/helpers.ts";
import {
  COMMANDS,
  DESCRIPTION,
  SHORT_DESCRIPTION,
  setUpTelegram,
} from "./bot.ts";

it("sets the webhook, commands and descriptions", async () => {
  const api = new Api("test-token");
  const calls = recordCalls(api);
  await setUpTelegram(api, {
    webhookUrl: "https://bot.example.com",
    webhookSecret: "secret",
  });
  expect(calls).toEqual([
    {
      method: "setWebhook",
      payload: {
        url: "https://bot.example.com",
        secret_token: "secret",
        allowed_updates: ["message"],
      },
    },
    {
      method: "setMyCommands",
      payload: { commands: COMMANDS, scope: { type: "all_private_chats" } },
    },
    { method: "setMyDescription", payload: { description: DESCRIPTION } },
    {
      method: "setMyShortDescription",
      payload: { short_description: SHORT_DESCRIPTION },
    },
  ]);
});
