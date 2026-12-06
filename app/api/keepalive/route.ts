import { createClient } from "redis";
import { REDIS_URL } from "@/lib/ratelimit";

// Free Upstash databases are archived after a stretch without traffic, which
// turns off the rate limit. Vercel Cron calls this daily (vercel.json) and it
// sends one PING, so the database counts as active even when the widget is quiet.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  if (!REDIS_URL) {
    return new Response("No Redis configured", { status: 500 });
  }

  const client = createClient({ url: REDIS_URL });
  client.on("error", () => undefined);
  try {
    await client.connect();
    await client.ping();
  } catch (error) {
    return new Response(`Redis ping failed: ${error}`, { status: 502 });
  } finally {
    if (client.isOpen) {
      await client.quit();
    }
  }
  return new Response("ok");
}
