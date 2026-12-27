module.exports = function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.statusCode = 200;
  res.end(JSON.stringify({
    ok: true,
    service: "scientific-library-miniapp",
    proxyConfigured: Boolean(process.env.TBC_MINIAPP_WEBHOOK_URL)
  }));
};
