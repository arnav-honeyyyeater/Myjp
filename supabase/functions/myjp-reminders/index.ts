import { sendPush } from "./push.js";
const env = (k: string) => Deno.env.get(k) || "";
async function authorized(request: Request) {
  const secret = env("MYJP_CRON_SECRET");
  if (secret.length < 32) return false;
  const hash = async (s: string) =>
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    );
  const [actual, want] = await Promise.all([
    hash(request.headers.get("Authorization") || ""),
    hash("Bearer " + secret),
  ]);
  return actual.reduce((acc, n, i) => acc | (n ^ want[i]), 0) === 0;
}
export async function handleReminderRequest(request: Request) {
  if (request.method !== "POST" || !await authorized(request)) {
    return new Response(null, { status: 403 });
  }
  const secret = env("SUPABASE_SERVICE_ROLE_KEY");
  const api = async (path: string, method: string, body?: unknown) => {
    const result = await fetch(env("SUPABASE_URL") + "/rest/v1/" + path, {
      method,
      redirect: "error",
      headers: {
        apikey: secret,
        Authorization: "Bearer " + secret,
        "Content-Type": "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!result.ok) throw Error("Database request failed");
    return result;
  };
  try {
    const config = {
      jwk: JSON.parse(env("MYJP_VAPID_PRIVATE_JWK")),
      publicKey: env("MYJP_VAPID_PUBLIC"),
      subject: env("MYJP_VAPID_SUBJECT"),
    };
    if (!config.publicKey || !config.subject) {
      throw Error("VAPID configuration missing");
    }
    const claims = await (await api("rpc/claim_reminders", "POST", {})).json();
    for (const { endpoint, study_day } of claims) {
      const byEndpoint = "endpoint=eq." + encodeURIComponent(endpoint);
      try {
        const result = await sendPush(endpoint, config);
        if ([404, 410].includes(result.status)) {
          await api("reminder_devices?" + byEndpoint, "DELETE");
        } else if (result.status === 429 || result.status >= 500) {
          throw Error("Retry delivery");
        } else if (!result.ok) {
          console.error("Push provider rejected reminder", result.status);
        }
      } catch {
        await api(
          "reminder_deliveries?" + byEndpoint + "&study_day=eq." + study_day,
          "DELETE",
        );
      }
    }
    return Response.json({ claimed: claims.length });
  } catch {
    return new Response("Reminder worker unavailable", { status: 503 });
  }
}
if (import.meta.main) Deno.serve(handleReminderRequest);
