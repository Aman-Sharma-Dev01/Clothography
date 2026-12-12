import assert from "node:assert/strict";
import { test } from "node:test";
import { getBroadcastConfiguration } from "../utils/resendBroadcast.js";

test("broadcast configuration requires an API key and a non-test sender", () => {
  assert.deepEqual(getBroadcastConfiguration({
    RESEND_API_KEY: "re_test_key",
    RESEND_FROM_EMAIL: "onboarding@resend.dev",
  }), { apiKeyConfigured: true, senderConfigured: false });

  assert.deepEqual(getBroadcastConfiguration({
    RESEND_API_KEY: "re_test_key",
    RESEND_FROM_EMAIL: "promotions@example.com",
  }), { apiKeyConfigured: true, senderConfigured: true });

  assert.deepEqual(getBroadcastConfiguration({
    RESEND_FROM_EMAIL: "promotions@example.com",
  }), { apiKeyConfigured: false, senderConfigured: true });
});
