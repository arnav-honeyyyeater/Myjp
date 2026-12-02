import { copyFile, mkdir, writeFile } from "node:fs/promises";
const url = process.env.MYJP_SUPABASE_URL || "";
const key = process.env.MYJP_PUBLISHABLE_KEY || "";
if (
  Boolean(url) !== Boolean(key) || (key && !key.startsWith("sb_publishable_"))
) {
  throw new Error("Supply both the Myjp URL and its publishable key.");
}
if (
  url && !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url) &&
  !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(url)
) {
  throw new Error("Use the dedicated Supabase project URL or localhost.");
}
await mkdir("public/vendor", { recursive: true });
await copyFile(
  "node_modules/@supabase/supabase-js/dist/umd/supabase.js",
  "public/vendor/supabase.js",
);
await copyFile(
  "node_modules/@supabase/supabase-js/LICENSE",
  "public/vendor/SUPABASE-LICENSE",
);
await writeFile(
  "public/cloud-config.js",
  "window.MYJP_CONFIG = " +
    JSON.stringify({ url, key, vapid: process.env.MYJP_VAPID_PUBLIC || "" }) +
    ";\n",
);
