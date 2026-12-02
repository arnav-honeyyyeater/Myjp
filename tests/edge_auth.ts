import { handleReminderRequest } from "../supabase/functions/myjp-reminders/index.ts";
Deno.test("scheduler authenticates before reading claims", async () => {
  const secret = crypto.randomUUID();
  Deno.env.set("MYJP_CRON_SECRET", secret);
  for (const token of ["", "Bearer wrong"]) {
    const result = await handleReminderRequest(
      new Request("http://localhost", {
        method: "POST",
        headers: { Authorization: token },
      }),
    );
    if (result.status !== 403) throw Error("Accepted an unauthorized request");
  }
  Deno.env.set("MYJP_VAPID_PRIVATE_JWK", "{}");
  Deno.env.set("MYJP_VAPID_PUBLIC", "test-public");
  Deno.env.set("MYJP_VAPID_SUBJECT", "mailto:test@example.test");
  Deno.env.set("SUPABASE_URL", "http://localhost");
  const original = globalThis.fetch;
  globalThis.fetch = async (input) => {
    if (String(input) !== "http://localhost/rest/v1/rpc/claim_reminders") {
      throw Error("Unexpected outbound request");
    }
    return Response.json([]);
  };
  try {
    const result = await handleReminderRequest(
      new Request("http://localhost", {
        method: "POST",
        headers: { Authorization: "Bearer " + secret },
      }),
    );
    if (result.status !== 200 || (await result.json()).claimed !== 0) {
      throw Error("Scheduler request failed");
    }
  } finally {
    globalThis.fetch = original;
  }
});
