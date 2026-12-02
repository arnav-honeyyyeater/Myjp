import assert from "node:assert/strict";
import { test } from "node:test";
import {
  pushURL,
  sendPush,
} from "../supabase/functions/myjp-reminders/push.js";

test("signed RFC 8292 request to the subscribed provider does not follow redirects", async () => {
  const endpoint = "https://fcm.googleapis.com/fcm/send/test-device";
  const keys = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"],
  );
  const jwk = await crypto.subtle.exportKey("jwk", keys.privateKey);
  const publicKey = Buffer.from(
    await crypto.subtle.exportKey("raw", keys.publicKey),
  ).toString("base64url");
  const res = await sendPush(endpoint, {
    jwk,
    publicKey,
    subject: "mailto:test@example.test",
  }, async (url, opts) => {
    assert.equal(url.href, endpoint);
    assert.equal(opts.redirect, "manual");
    const [h, p, s] = opts.headers.Authorization.match(/^vapid t=(.+), k=/)[1]
      .split(".");
    assert.equal(JSON.parse(Buffer.from(p, "base64url")).aud, url.origin);
    assert(
      await crypto.subtle.verify(
        { name: "ECDSA", hash: "SHA-256" },
        keys.publicKey,
        Buffer.from(s, "base64url"),
        new TextEncoder().encode(h + "." + p),
      ),
    );
    return new Response(null, { status: 307 });
  });
  assert.equal(res.status, 307);
});
test("endpoint restrictions", () => {
  for (
    const endpoint of [
      "https://example.test/push",
      "http://fcm.googleapis.com/fcm/send/a",
      "https://fcm.googleapis.com:8888/fcm/send/b",
      "https://fcm.googleapis.com/other",
      "https://user@fcm.googleapis.com/fcm/send/c",
    ]
  ) assert.throws(() => pushURL(endpoint));
});
