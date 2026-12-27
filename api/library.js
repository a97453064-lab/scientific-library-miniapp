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
    return send(res, 403, { ok: false, code: "ORIGIN_NOT_ALLOWED", message: "هذا النطاق غير مسموح له بالاتصال بخدمة المكتبة." });
  }

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    return res.end();
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    return send(res, 405, { ok: false, code: "METHOD_NOT_ALLOWED", message: "طريقة الطلب غير مدعومة." });
  }

  const webhook = process.env.TBC_MINIAPP_WEBHOOK_URL;
  if (!webhook || !webhook.startsWith("https://api.telebotcreator.com/")) {
    return send(res, 503, { ok: false, code: "WEBHOOK_NOT_CONFIGURED", message: "نقطة اتصال البوت غير مهيأة في بيئة الإنتاج." });
  }

  try {
    let payload = req.body;
    if (typeof payload === "string") {
      if (Buffer.byteLength(payload, "utf8") > 32000) {
        return send(res, 413, { ok: false, code: "REQUEST_TOO_LARGE", message: "بيانات الطلب أكبر من الحد المسموح." });
      }
      payload = JSON.parse(payload);
    } else if (Buffer.byteLength(JSON.stringify(payload || {}), "utf8") > 32000) {
      return send(res, 413, { ok: false, code: "REQUEST_TOO_LARGE", message: "بيانات الطلب أكبر من الحد المسموح." });
    }

    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      console.warn("[miniapp-api-reject]", JSON.stringify({
        code: "INVALID_REQUEST_BODY",
        method: req.method,
        originPresent: Boolean(origin),
        contentType: String(req.headers["content-type"] || ""),
        bodyType: typeof req.body
      }));
      return send(res, 400, { ok: false, code: "INVALID_REQUEST_BODY", message: "صيغة جسم الطلب غير صالحة أو فارغة." });
    }

    const initData = String(payload.init_data || "");
    const method = String(payload.method || "GET").toUpperCase();
    const path = String(payload.path || "").replace(/^\/+|\/+$/g, "");
    const query = payload.query && typeof payload.query === "object" && !Array.isArray(payload.query) ? payload.query : {};
    const body = payload.body && typeof payload.body === "object" && !Array.isArray(payload.body) ? payload.body : {};

    if (!initData) {
      console.warn("[miniapp-api-reject]", JSON.stringify({
        code: "MISSING_TELEGRAM_INITDATA",
        method,
        path,
        originPresent: Boolean(origin),
        contentType: String(req.headers["content-type"] || ""),
        bodyType: typeof req.body
      }));
      return send(res, 400, { ok: false, code: "MISSING_TELEGRAM_INITDATA", message: "لم تصل بيانات جلسة Telegram إلى خادم المكتبة. أعد فتح التطبيق من داخل البوت." });
    }
    if (initData.length > 12000) {
      console.warn("[miniapp-api-reject]", JSON.stringify({
        code: "TELEGRAM_INITDATA_TOO_LARGE",
        method,
        path,
        initDataLength: initData.length
      }));
      return send(res, 400, { ok: false, code: "TELEGRAM_INITDATA_TOO_LARGE", message: "بيانات جلسة Telegram تجاوزت الحد المسموح." });
    }
    if (!path || path.length > 220 || path.includes("..") || path.includes("\\")) {
      console.warn("[miniapp-api-reject]", JSON.stringify({
        code: "INVALID_API_PATH",
        method,
        pathLength: path.length,
        initDataPresent: true
      }));
      return send(res, 400, { ok: false, code: "INVALID_API_PATH", message: "مسار طلب المكتبة غير صالح.", method, pathLength: path.length });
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
      ((method === "PUT" || method === "DELETE") && (path === "me/favorites" || /^me\/favorites\/[A-Za-z0-9:_-]+$/.test(path))) ||
      (method === "PUT" && (
        path === "me/preferences" ||
        path === "owner/themes" ||
        path === "owner/app-settings"
      )) ||
      (method === "POST" && ["delivery-requests","view-events","ad-events","support-reports","owner/app-settings/restore"].includes(path));

    if (!allowed) {
      return send(res, 404, { ok: false, code: "UNSUPPORTED_LIBRARY_ROUTE", message: "مسار خدمة المكتبة غير مدعوم." });
    }

    const upstream = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ init_data: initData, method, path, query, body }),
      signal: AbortSignal.timeout(20000)
    });

    const raw = await upstream.text();
    if (raw.length > 1000000) {
      return send(res, 502, { ok: false, code: "UPSTREAM_RESPONSE_TOO_LARGE", message: "ردّ البوت تجاوز الحجم المسموح." });
    }

    let envelope;
    try {
      envelope = JSON.parse(raw);
    } catch (_) {
      return send(res, 502, { ok: false, code: "UPSTREAM_INVALID_RESPONSE", message: "صيغة الرد القادمة من البوت غير صالحة." });
    }

    const result = envelope && envelope.result && typeof envelope.result === "object"
      ? envelope.result
      : envelope;

    if (!result || typeof result.ok !== "boolean") {
      return send(res, 502, { ok: false, code: "UPSTREAM_INVALID_RESPONSE", message: "صيغة الرد القادمة من البوت غير صالحة." });
    }

    if (!upstream.ok) {
      return send(res, 502, {
        ok: false,
        code: "UPSTREAM_HTTP_" + upstream.status,
        upstreamStatus: upstream.status,
        message: "رفض خادم البوت الطلب برمز HTTP " + upstream.status + ". تحقق من تنفيذ أمر scm_miniapp_api."
      });
    }
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    return res.end(JSON.stringify(result));
  } catch (_) {
    return send(res, 502, { ok: false, code: "PROXY_UPSTREAM_EXCEPTION", message: "تعذر على وسيط المكتبة إكمال الاتصال بخادم البوت." });
  }
};
