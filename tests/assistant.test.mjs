import assert from "node:assert/strict";
import test from "node:test";
import { getCurrentTime, interpretCommand } from "../lib/assistant.ts";

const fixedNow = new Date("2026-12-10T12:34:00.000Z");

function expectedTime(locale, timeZone, now = fixedNow) {
  return new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
    timeZoneName: "short",
  }).format(now);
}

test("formats the current time for the requested locale and time zone", () => {
  assert.equal(
    getCurrentTime({ locale: "en-IN", timeZone: "Asia/Kolkata", now: fixedNow }),
    expectedTime("en-IN", "Asia/Kolkata"),
  );
});

test("falls back safely when locale and time zone are invalid", () => {
  assert.equal(
    getCurrentTime({ locale: "not_a_locale", timeZone: "Mars/Olympus", now: fixedNow }),
    expectedTime("en-US", "UTC"),
  );
});

test("reports the current time in response to a clock command", () => {
  const result = interpretCommand("What time is it?", {
    locale: "en-US",
    timeZone: "UTC",
    now: fixedNow,
  });

  assert.equal(result.intent, "check_time");
  assert.equal(result.response, `It is ${expectedTime("en-US", "UTC")}.`);
  assert.equal(result.action, null);
});

test("returns a fixed YouTube launch action for an app command", () => {
  const result = interpretCommand("Please open YouTube in a new tab");

  assert.equal(result.intent, "open_app");
  assert.equal(result.response, "Opening YouTube in a new tab.");
  assert.deepEqual(result.action, {
    type: "open_url",
    app: "YouTube",
    url: "https://www.youtube.com/",
  });
});

test("does not create an action for an unapproved app", () => {
  const result = interpretCommand("Open Notepad");

  assert.equal(result.intent, "open_app");
  assert.equal(result.action, null);
  assert.match(result.response, /can't launch Notepad/i);
});
