// Payload-free RFC 8030 push. The service worker supplies the fixed reminder copy.
const providers = new Map([
  ["fcm.googleapis.com", /^\/(?:fcm\/send|wp)\/[\w.:~-]+$/],
  ["updates.push.services.mozilla.com", /^\/wpush\/v[12]\/[\w.~-]+$/],
  ["web.push.apple.com", /^\/[\w.~-]+$/],
]);
export function pushURL(value) {
  const url = new URL(value);
  if (
    url.protocol !== "https:" || url.username || url.password || url.port ||
    url.search || url.hash || !providers.get(url.hostname)?.test(url.pathname)
  ) {
    throw new Error("Unsupported push service");
  }
  return url;
}
const b64 = (bytes) =>
  btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_")
    .replace(/=+$/, "");
const encode = (obj) => b64(new TextEncoder().encode(JSON.stringify(obj)));
export async function sendPush(endpoint, config, send = fetch) {
  const url = pushURL(endpoint);
  const key = await crypto.subtle.importKey(
    "jwk",
    config.jwk,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
  const header = encode({ typ: "JWT", alg: "ES256" });
  const body = encode({
    aud: url.origin,
    exp: Math.floor(Date.now() / 1000) + 3600,
    sub: config.subject,
  });
  const token = header + "." + body;
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    key,
    new TextEncoder().encode(token),
  );
  return await send(url, {
    method: "POST",
    redirect: "manual",
    headers: {
      Authorization: "vapid t=" + token + "." + b64(new Uint8Array(signature)) +
        ", k=" + config.publicKey,
      TTL: "300",
    },
  });
}
