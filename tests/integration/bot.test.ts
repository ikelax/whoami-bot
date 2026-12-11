import { afterEach, describe, expect, it, vi } from "vitest";

import { createBot, REQUEST_ID } from "../../src/bot.ts";
import {
  BOT_INFO,
  command,
  privateMessage,
  recordCalls,
  USER_ID,
} from "../helpers.ts";

function setUp() {
  const bot = createBot("test-token", { botInfo: BOT_INFO });
  const calls = recordCalls(bot.api);
  return { bot, calls };
}

/** The buttons every reply carries (SPEC.md, "Private chat"). */
const BUTTONS = [
  [
    {
      text: "Choose user",
      request_users: { request_id: REQUEST_ID.user, max_quantity: 1 },
    },
    {
      text: "Choose group",
      request_chat: { request_id: REQUEST_ID.group, chat_is_channel: false },
    },
    {
      text: "Choose channel",
      request_chat: { request_id: REQUEST_ID.channel, chat_is_channel: true },
    },
  ],
];

/** Text and keyboard of every `sendMessage` call. */
function replies(calls: ReturnType<typeof setUp>["calls"]) {
  return calls.map(({ method, payload }) => {
    expect(method).toBe("sendMessage");
    const { chat_id, text, reply_markup } = payload as {
      chat_id: number;
      text: string;
      reply_markup: unknown;
    };
    expect(chat_id).toBe(USER_ID);
    expect(reply_markup).toMatchObject({ keyboard: BUTTONS });
    // Telegram requires the request IDs within a message to be unique.
    const { keyboard } = reply_markup as {
      keyboard: {
        request_users?: { request_id: number };
        request_chat?: { request_id: number };
      }[][];
    };
    const ids = keyboard
      .flat()
      .map(
        (button) =>
          button.request_users?.request_id ?? button.request_chat?.request_id,
      );
    expect(new Set(ids).size).toBe(ids.length);
    return text;
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("private chat", () => {
  it("replies to /start and /help with their messages", async () => {
    const { bot, calls } = setUp();
    await bot.handleUpdate(privateMessage(command("/start")));
    await bot.handleUpdate(privateMessage(command("/help")));
    expect(replies(calls)).toEqual([
      "Hi! Send me any message and I'll reply with your Telegram ID.\n\n" +
        "Use the buttons below to get the ID of a user, group or channel. /help shows more.",
      "How to use me:\n" +
        "• Send any message: I reply with your own ID.\n" +
        "• Choose user, Choose group or Choose channel: pick one and I reply with its ID.",
    ]);
  });

  it("replies to any other message with the sender's own ID", async () => {
    const { bot, calls } = setUp();
    await bot.handleUpdate(privateMessage({ text: "hello" }));
    await bot.handleUpdate(
      privateMessage({
        sticker: {
          file_id: "s",
          file_unique_id: "s",
          type: "regular",
          width: 512,
          height: 512,
          is_animated: false,
          is_video: false,
        },
      }),
    );
    expect(replies(calls)).toEqual([String(USER_ID), String(USER_ID)]);
  });

  it("replies with the ID of a chosen user", async () => {
    const { bot, calls } = setUp();
    await bot.handleUpdate(
      privateMessage({
        users_shared: {
          request_id: REQUEST_ID.user,
          users: [{ user_id: 2002 }],
        },
      }),
    );
    expect(replies(calls)).toEqual(["2002"]);
  });

  it("replies with the ID of a chosen group or channel", async () => {
    const { bot, calls } = setUp();
    await bot.handleUpdate(
      privateMessage({
        chat_shared: { request_id: REQUEST_ID.group, chat_id: -1001234 },
      }),
    );
    await bot.handleUpdate(
      privateMessage({
        chat_shared: { request_id: REQUEST_ID.channel, chat_id: -1005678 },
      }),
    );
    expect(replies(calls)).toEqual(["-1001234", "-1005678"]);
  });

  it("replies to unknown commands with the sender's own ID", async () => {
    const { bot, calls } = setUp();
    await bot.handleUpdate(privateMessage(command("/id")));
    await bot.handleUpdate(privateMessage(command("/foo")));
    expect(replies(calls)).toEqual([String(USER_ID), String(USER_ID)]);
  });

  it("logs errors instead of throwing them", async () => {
    const bot = createBot("test-token", { botInfo: BOT_INFO });
    bot.api.config.use(() => Promise.reject(new Error("network down")));
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    await expect(
      bot.handleUpdate(privateMessage({ text: "hello" })),
    ).resolves.toBeUndefined();
    expect(log).toHaveBeenCalledExactlyOnceWith(
      "could not handle update",
      1,
      expect.any(Error),
    );
  });
});

describe("other chats", () => {
  it("ignores messages in groups", async () => {
    const { bot, calls } = setUp();
    await bot.handleUpdate({
      update_id: 1,
      message: {
        message_id: 1,
        date: 0,
        chat: { id: -100, type: "group", title: "Group" },
        from: { id: USER_ID, is_bot: false, first_name: "Alice" },
        text: "hello",
      },
    });
    expect(calls).toEqual([]);
  });
});
