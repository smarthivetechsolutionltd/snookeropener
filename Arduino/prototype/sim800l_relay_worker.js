/**
 * Smarthive Pool — SIM800L HTTP-to-HTTPS Relay (Cloudflare Worker)
 *
 * Why this exists:
 *   SIM800L's built-in AT+HTTPACTION stack only supports plain HTTP (or old TLS 1.0),
 *   while https://adrenalinerecreationhub.com/ enforces modern HTTPS (TLS 1.2+).
 *   Deploy this 25-line Worker on Cloudflare's free tier (100,000 req/day free):
 *     - SIM800L POSTs plain HTTP to: http://<your-worker>.workers.dev/api/snooker/sync
 *     - This Worker validates the x-device-token header and forwards over TLS 1.3
 *       to https://adrenalinerecreationhub.com/api/snooker/sync
 *
 * Deploy in 60 seconds:
 *   1. Go to https://dash.cloudflare.com -> Workers & Pages -> Create Worker
 *   2. Paste this file and click Deploy
 *   3. Copy your http://<worker-name>.<subdomain>.workers.dev/api/snooker/sync URL
 *      into Settings -> Cellular Failover (SIM800L) on your ESP32 / ESP8266!
 */

const UPSTREAM_URL = "https://adrenalinerecreationhub.com/api/snooker/sync";
const ALLOWED_TOKEN = "adrenaline_snooker_secret_2026";

export default {
  async fetch(request) {
    if (request.method !== "POST") {
      return new Response(JSON.stringify({ ok: true, relay: "smarthive-sim800l" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    const token = request.headers.get("x-device-token") || "";
    if (token !== ALLOWED_TOKEN) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    const body = await request.text();
    const upstreamResp = await fetch(UPSTREAM_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-device-token": token,
      },
      body,
    });

    const respText = await upstreamResp.text();
    return new Response(respText, {
      status: upstreamResp.status,
      headers: { "Content-Type": "application/json" },
    });
  },
};
