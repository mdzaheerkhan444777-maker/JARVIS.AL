import assert from "node:assert/strict";
import test from "node:test";
import { classifyIntent } from "../lib/intent-classifier.ts";

test("classifies natural time requests", () => {
  assert.equal(classifyIntent("Could you tell me what time it is?").intent, "check_time");
  assert.equal(classifyIntent("What is the time in Bihar?").intent, "check_time");
});

test("classifies app-launch requests, including unlisted apps", () => {
  assert.equal(classifyIntent("Please open Google Calendar").intent, "open_app");
  assert.equal(classifyIntent("Open Notepad").intent, "open_app");
});

test("recognizes help and rejects out-of-scope requests", () => {
  assert.equal(classifyIntent("I need help").intent, "help");
  assert.equal(classifyIntent("How warm is it outside?").intent, "unknown");
});
