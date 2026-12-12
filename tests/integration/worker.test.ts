import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { BOT_INFO, privateMessage, USER_ID } from "../helpers.ts";

const env = { BOT_TOKEN: "test-token", WEBHOOK_SECRET: "secret" };

/** Answers like Telegram: `getMe` with the bot's identity, every other method with `true`. */
function telegram(url: string): Promise<Response> {
  const result = url.endsWith("/getMe") ? BOT_INFO : true;
  return Promise.resolve(Response.json({ ok: true, result }));
}

// The Worker creates a bot for each request and the bot captures `fetch` then, so the stub
// stays the same for the whole file.
const fetchMock =
  vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(telegram);
vi.stubGlobal("fetch", fetchMock);

beforeEach(() => {
  fetchMock.mockClear();
});

afterEach(() => {
  fetchMock.mockImplementation(telegram);
  vi.restoreAllMocks();
  vi.useRealTimers();
});

/**
 * A freshly loaded Worker, as after a cold start. The Worker keeps `getMe`'s result for the
 * isolate's lifetime, so without this a test would depend on the tests before it.
 */
async function coldWorker() {
  vi.resetModules();
  const { default: worker } = await import("../../src/index.ts");
  return worker;
}

function update(secret: string): Request {
  return new Request("https://whoami.example.com", {
    method: "POST",
    headers: { "X-Telegram-Bot-Api-Secret-Token": secret },
    body: JSON.stringify(privateMessage({ text: "hello" })),
  });
}

/** Names of the called Bot API methods. */
function methods(): string[] {
  return fetchMock.mock.calls.map(([url]) => url.split("/").at(-1) ?? "");
}

it("rejects requests without the correct secret token", async () => {
  const worker = await coldWorker();
  expect((await worker.fetch(update("wrong"), env)).status).toBe(401);
  expect(methods()).not.toContain("sendMessage");
});

it("passes updates with the correct secret token to the bot", async () => {
  const worker = await coldWorker();
  const response = await worker.fetch(update("secret"), env);
  expect(response.status).toBe(200);
  // A second update in the same isolate reuses `getMe`'s result, so `getMe` runs only once.
  expect((await worker.fetch(update("secret"), env)).status).toBe(200);
  expect(methods()).toEqual(["getMe", "sendMessage", "sendMessage"]);
  // grammY sends JSON payloads as a string body.
  const body = fetchMock.mock.lastCall?.[1]?.body as string;
  expect(JSON.parse(body)).toMatchObject({
    chat_id: USER_ID,
    text: String(USER_ID),
  });
});

it("uses changed bindings in the same isolate", async () => {
  const worker = await coldWorker();
  expect((await worker.fetch(update("secret"), env)).status).toBe(200);
  // A deployment that only changes bindings may keep the isolate.
  const changed = { ...env, BOT_TOKEN: "new-token", WEBHOOK_SECRET: "new" };
  expect((await worker.fetch(update("secret"), changed)).status).toBe(401);
  expect((await worker.fetch(update("new"), changed)).status).toBe(200);
  expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
    "https://api.telegram.org/bottest-token/getMe",
    "https://api.telegram.org/bottest-token/sendMessage",
    "https://api.telegram.org/botnew-token/getMe",
    "https://api.telegram.org/botnew-token/sendMessage",
  ]);
});

it("logs the error and answers 200 when Telegram does not answer in time", async () => {
  const worker = await coldWorker();
  vi.useFakeTimers();
  fetchMock.mockImplementation((url) =>
    url.endsWith("/sendMessage")
      ? new Promise<Response>(() => undefined)
      : telegram(url),
  );
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  const response = worker.fetch(update("secret"), env);
  // grammY's webhook times out after 10 seconds.
  await vi.advanceTimersByTimeAsync(10_000);
  expect((await response).status).toBe(200);
  expect(log).toHaveBeenCalledExactlyOnceWith(
    "could not handle update",
    1,
    expect.any(Error),
  );
});
