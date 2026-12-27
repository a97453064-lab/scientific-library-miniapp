const ALLOWED_ORIGINS = new Set([
  "https://scientific-library-miniapp.vercel.app",
  "https://scientific-library-miniapp-a97453064-1247.vercel.app"
]);
const WEBHOOK_PREFIX = "https://api.telebotcreator.com/";

function send(res, status, value) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(value));
}

async function verifyOwner(initData) {
  if (!initData || initData.length > 12000) return false;
  const webhook = process.env.TBC_MINIAPP_WEBHOOK_URL;
  if (!webhook || !webhook.startsWith(WEBHOOK_PREFIX)) return false;
  try {
    const upstream = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        init_data: initData,
        method: "GET",
        path: "owner/dashboard",
        query: {},
        body: {}
      }),
      signal: AbortSignal.timeout(15000)
    });
    if (!upstream.ok) return false;
    const envelope = await upstream.json();
    const result = envelope && envelope.result && typeof envelope.result === "object"
      ? envelope.result
      : envelope;
    return Boolean(result && result.ok === true);
  } catch (_) {
    return false;
  }
}

module.exports = async function handler(req, res) {
  const origin = String(req.headers.origin || "");
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const isCompletion = body.type === "blob.upload-completed";

  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    return send(res, 403, { error: "النطاق غير مسموح له برفع الصور." });
  }
  if (!origin && !isCompletion) {
    return send(res, 403, { error: "يجب فتح لوحة المالك من تطبيق المكتبة." });
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return send(res, 405, { error: "طريقة الطلب غير مدعومة." });
  }

  try {
    const { handleUpload } = await import("@vercel/blob/client");
    const response = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const allowedPath = /^admin-images\/(logo|icon|cover|cover2|ad)\/[A-Za-z0-9._-]{1,140}$/.test(pathname);
        if (!allowedPath) throw new Error("مسار رفع الصورة غير مسموح.");
        if (!(await verifyOwner(String(clientPayload || "")))) {
          throw new Error("يجب تسجيل الدخول بحساب مالك البوت لرفع الصور.");
        }
        return {
          allowedContentTypes: ["image/jpeg", "image/png", "image/webp"],
          maximumSizeInBytes: 5 * 1024 * 1024,
          addRandomSuffix: true,
          cacheControlMaxAge: 31536000
        };
      },
      onUploadCompleted: async () => {}
    });
    return send(res, 200, response);
  } catch (error) {
    const message = String(error && error.message || "");
    const safeMessage = message.includes("مالك البوت")
      ? message
      : "تعذر إكمال رفع الصورة. تحقق من إعداد التخزين ثم أعد المحاولة.";
    return send(res, 400, { error: safeMessage });
  }
};
