import { beforeEach, expect, it, vi } from "vitest";

import worker from "../../src/index.ts";
import { BOT_INFO, privateMessage, USER_ID } from "../helpers.ts";

const env = { BOT_TOKEN: "test-token", WEBHOOK_SECRET: "secret" };

// The bot is created on the first request and captures `fetch` then, so the stub stays the
// same for the whole file.
const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(
  (url) => {
    const result = url.endsWith("/getMe") ? BOT_INFO : true;
    return Promise.resolve(Response.json({ ok: true, result }));
  },
);
vi.stubGlobal("fetch", fetchMock);

beforeEach(() => {
  fetchMock.mockClear();
});

function update(secret?: string): Request {
  return new Request("https://whoami.example.com", {
    method: "POST",
    headers: secret ? { "X-Telegram-Bot-Api-Secret-Token": secret } : {},
    body: JSON.stringify(privateMessage({ text: "hello" })),
  });
}

/** Names of the called Bot API methods. */
function methods(): string[] {
  return fetchMock.mock.calls.map(([url]) => url.split("/").at(-1) ?? "");
}

it("rejects requests without the correct secret token", async () => {
  expect((await worker.fetch(update(), env)).status).toBe(401);
  expect((await worker.fetch(update("wrong"), env)).status).toBe(401);
  expect(methods()).not.toContain("sendMessage");
});

it("passes updates with the correct secret token to the bot", async () => {
  const response = await worker.fetch(update("secret"), env);
  expect(response.status).toBe(200);
  expect(methods()).toEqual(["sendMessage"]);
  // grammY sends JSON payloads as a string body.
  const body = fetchMock.mock.calls[0]?.[1]?.body as string;
  expect(JSON.parse(body)).toMatchObject({
    chat_id: USER_ID,
    text: String(USER_ID),
  });
});
