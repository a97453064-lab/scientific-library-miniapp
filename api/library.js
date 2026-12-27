const ALLOWED_ORIGINS = new Set([
  "https://scientific-library-miniapp-a97453064-1247.vercel.app",
  "https://scientific-library-miniapp.vercel.app",
  "https://a97453064-lab.github.io"
]);

function send(res, status, value) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(value));
}

module.exports = async function handler(req, res) {
  const origin = String(req.headers.origin || "");
  res.setHeader("Vary", "Origin");
  if (ALLOWED_ORIGINS.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Max-Age", "86400");
  } else if (origin) {
    return send(res, 403, { ok: false, message: "Origin not allowed" });
  }

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    return res.end();
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    return send(res, 405, { ok: false, message: "Method not allowed" });
  }

  const webhook = process.env.TBC_MINIAPP_WEBHOOK_URL;
  if (!webhook || !webhook.startsWith("https://api.telebotcreator.com/")) {
    return send(res, 503, { ok: false, message: "Library service is not configured" });
  }

  try {
    let payload = req.body;
    if (typeof payload === "string") {
      if (Buffer.byteLength(payload, "utf8") > 32000) {
        return send(res, 413, { ok: false, message: "Request too large" });
      }
      payload = JSON.parse(payload);
    } else if (Buffer.byteLength(JSON.stringify(payload || {}), "utf8") > 32000) {
      return send(res, 413, { ok: false, message: "Request too large" });
    }

    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return send(res, 400, { ok: false, message: "Invalid request body" });
    }

    const initData = String(payload.init_data || "");
    const method = String(payload.method || "GET").toUpperCase();
    const path = String(payload.path || "").replace(/^\/+|\/+$/g, "");
    const query = payload.query && typeof payload.query === "object" && !Array.isArray(payload.query) ? payload.query : {};
    const body = payload.body && typeof payload.body === "object" && !Array.isArray(payload.body) ? payload.body : {};

    if (!initData || initData.length > 12000 || path.length > 220 || path.includes("..") || path.includes("\\")) {
      return send(res, 400, { ok: false, message: "Invalid request" });
    }

    const allowed =
      (method === "GET" && (
        path === "bootstrap" ||
        path === "content" ||
        path === "popular" ||
        path === "search" ||
        path === "me/favorites" ||
        path === "me/recent" ||
        path === "me/preferences" ||
        path === "owner/dashboard" ||
        path === "owner/themes" ||
        path === "owner/app-settings" ||
        path === "owner/app-settings/history" ||
        path === "owner/analytics" ||
        /^content\/[A-Za-z0-9:_-]+$/.test(path)
      )) ||
      ((method === "PUT" || method === "DELETE") && /^me\/favorites\/[A-Za-z0-9:_-]+$/.test(path)) ||
      (method === "PUT" && (
        path === "me/preferences" ||
        path === "owner/themes" ||
        path === "owner/app-settings"
      )) ||
      (method === "POST" && ["delivery-requests","view-events","ad-events","support-reports","owner/app-settings/restore"].includes(path));

    if (!allowed) {
      return send(res, 404, { ok: false, message: "Unsupported library route" });
    }

    const upstream = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ init_data: initData, method, path, query, body }),
      signal: AbortSignal.timeout(20000)
    });

    const raw = await upstream.text();
    if (raw.length > 1000000) {
      return send(res, 502, { ok: false, message: "Invalid upstream response" });
    }

    let envelope;
    try {
      envelope = JSON.parse(raw);
    } catch (_) {
      return send(res, 502, { ok: false, message: "Invalid library response" });
    }

    const result = envelope && envelope.result && typeof envelope.result === "object"
      ? envelope.result
      : envelope;

    if (!result || typeof result.ok !== "boolean") {
      return send(res, 502, { ok: false, message: "Invalid library response" });
    }

    res.statusCode = upstream.ok ? 200 : 502;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    return res.end(JSON.stringify(result));
  } catch (_) {
    return send(res, 502, { ok: false, message: "Library service is temporarily unavailable" });
  }
};
